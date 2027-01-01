"""The health of the people someone looks after. Swasthi keeps what was seen and never says what it means.

Nothing here is given to the AI or shown in Family. The ages for a child's vaccines are those of India's national
schedule (health ministry table of March 2026 and UNICEF India, both read in January 2027)."""
import calendar
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
import body

PEOPLE, NOTES, SHOWN = 24, 5000, 400
FACTS, MEASURED = body.FACTS, tuple(body.LIMITS)
KINDS = (*MEASURED, *FACTS, 'ache', 'visit', 'rasi', 'word')
# step: (weeks, months) after birth at which it begins.
RASI = {'birth': (0, 0), '6w': (6, 0), '10w': (10, 0), '14w': (14, 0), '9m': (0, 9), '16m': (0, 16), '5y': (0, 60), '10y': (0, 120), '16y': (0, 192)}
SOON = 14


def due(born, step):
    weeks, months = RASI[step]
    if weeks:
        return born + timedelta(weeks=weeks)
    year, month = divmod(born.year * 12 + born.month - 1 + months, 12)
    return date(year, month + 1, min(born.day, calendar.monthrange(year, month + 1)[1]))


def rasi(born, given, today):
    """Every step for someone under seventeen, and the one that stands next. A step that passed unmarked is not called missed: it may only be unwritten."""
    if not born or (today - born).days > 17 * 366:
        return []
    return [{'step': step, 'day': due(born, step).isoformat(), 'given': given.get(step)} for step in RASI]


def next_rasi(steps, today):
    """The first unmarked step whose day is ahead or came within the last ninety days."""
    return next((one for one in steps if not one['given'] and one['day'] >= (today - timedelta(days=90)).isoformat()), None)


def note_dict(row):
    return {'id': row['id'], 'kind': row['kind'], 'value': body.plain(row['value']), 'second': body.plain(row['second']), 'words': row['words'], 'day': row['day'].isoformat()}


def load(cur, uid, today):
    cur.execute('SELECT * FROM kin WHERE user_id=%s ORDER BY id', (uid,))
    people = cur.fetchall()
    if not people:
        return []
    cur.execute('''SELECT * FROM (SELECT *,ROW_NUMBER() OVER (PARTITION BY kin_id ORDER BY day DESC,id DESC) AS place FROM kin_notes WHERE user_id=%s) n
        WHERE place<=%s OR kind IN ('blood','allergies','conditions','medicines','rasi') ORDER BY day DESC,id DESC''', (uid, SHOWN))
    notes, found = cur.fetchall(), []
    for row in people:
        mine = [note_dict(note) for note in notes if note['kin_id'] == row['id']]
        steps = rasi(row['born_on'], {note['words']: note['day'] for note in mine if note['kind'] == 'rasi'}, today)
        found.append({'id': row['id'], 'name': row['name'], 'born_on': row['born_on'] and row['born_on'].isoformat(), 'notes': mine, 'rasi': steps, 'next': next_rasi(steps, today)})
    return found


def remind(cur, uid, kin_id, zone):
    """One alert, the evening before the next vaccine. It is set again after every change to this person."""
    cur.execute("SELECT k.name,k.born_on,(SELECT JSON_OBJECT_AGG(n.words,n.day) FROM kin_notes n WHERE n.kin_id=k.id AND n.kind='rasi') AS given FROM kin k WHERE k.id=%s AND k.user_id=%s", (kin_id, uid))
    row, now = cur.fetchone(), datetime.now(timezone.utc)
    steps = rasi(row['born_on'], row['given'] or {}, now.astimezone(zone).date()) if row else []
    evenings = [alerts.moment(date.fromisoformat(one['day']) - timedelta(days=1), 18, zone) for one in steps if not one['given']]
    alerts.put(cur, uid, 'kin', kin_id, row['name'] if row else '', next((at for at in evenings if at > now), None))


def soonest(cur, uid, today):
    """For Today: a child's vaccine within two weeks."""
    cur.execute("SELECT k.id,k.name,k.born_on,(SELECT JSON_OBJECT_AGG(n.words,n.day) FROM kin_notes n WHERE n.kin_id=k.id AND n.kind='rasi') AS given FROM kin k WHERE k.user_id=%s AND k.born_on>%s", (uid, today - timedelta(days=17 * 366)))
    near = []
    for row in cur.fetchall():
        step = next_rasi(rasi(row['born_on'], row['given'] or {}, today), today)
        if step and step['day'] <= (today + timedelta(days=SOON)).isoformat():
            near.append({'id': row['id'], 'name': row['name'], 'days': (date.fromisoformat(step['day']) - today).days})
    return min(near, key=lambda one: one['days']) if near else None


def cleaned(data, name, longest):
    value = data.get(name) or ''
    value = ' '.join(value.split()) if isinstance(value, str) else None
    if value is None or len(value) > longest:
        raise ValueError('Keep it shorter.')
    return value


def birth(value, today):
    if value in (None, ''):
        return None
    try:
        born = date.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not date(1900, 1, 1) <= born <= today:
        raise ValueError('Choose a valid date.')
    return born


def told(data, today):
    """One thing that was seen: its kind, its numbers or its words, and its day."""
    kind, words = data.get('kind'), cleaned(data, 'words', 280)
    if kind not in KINDS:
        raise ValueError('Check the details.')
    day = birth(data.get('day'), today) or today
    value = second = None
    if kind in MEASURED:
        value = body.number(data.get('value'), ((1, 300),) if kind == 'weight' else body.LIMITS[kind])
        second = body.number(data.get('second'), ((20, 200),)) if kind == 'pressure' else None
        if second and second >= value:
            raise ValueError('The first number of blood pressure is the larger one.')
    elif not words or (kind == 'blood' and words not in body.GROUPS) or (kind == 'rasi' and words not in RASI):
        raise ValueError('Check the details.')
    return kind, value, second, words, day


def register(app, b):
    @contextmanager
    def db():
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                yield conn, cur
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def private(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            uid = b['require_user_id']()
            if not uid:
                return jsonify(error='Please log in first.', login_required=True), 401
            try:
                return fn(uid, *args, **kwargs)
            except ValueError as error:
                return jsonify(error=str(error)), 400
        return wrapped

    def details():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the details.')
        return data

    def key_of(data):
        try:
            return str(UUID(str(data.get('client_id'))))
        except ValueError:
            raise ValueError('Check the details.') from None

    today_of = lambda cur, uid: datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
    missing = lambda: (jsonify(error='This is no longer here.'), 404)

    def person(cur, uid, name, client_id, born=None):
        """The one by that name, or a new one. Returns (row, whether it is new)."""
        if not name:
            raise ValueError('Say whose it is.')
        cur.execute('SELECT * FROM kin WHERE user_id=%s AND (LOWER(name)=LOWER(%s) OR client_id=%s) ORDER BY LOWER(name)=LOWER(%s) DESC LIMIT 1', (uid, name, client_id, name))
        row = cur.fetchone()
        if row:
            return row, False
        cur.execute('SELECT COUNT(*) AS n FROM kin WHERE user_id=%s', (uid,))
        if cur.fetchone()['n'] >= PEOPLE:
            raise ValueError('You have reached the limit for saved entries.')
        cur.execute('INSERT INTO kin(user_id,client_id,name,born_on) VALUES(%s,%s,%s,%s) RETURNING *', (uid, client_id, name, born))
        return cur.fetchone(), True

    @app.route('/api/kin', methods=['GET', 'POST'])
    @private
    def kin_all(uid):
        with db() as (conn, cur):
            today = today_of(cur, uid)
            if request.method == 'GET':
                return jsonify(today=today.isoformat(), people=load(cur, uid, today))
            data = details()
            name, born = cleaned(data, 'name', 60), birth(data.get('born_on'), today)
            cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
            row, new = person(cur, uid, name, key_of(data), born)
            before = None if new else {'name': row['name'], 'born_on': row['born_on'] and row['born_on'].isoformat()}
            if born and not new:
                cur.execute('UPDATE kin SET born_on=%s,updated_at=NOW() WHERE id=%s', (born, row['id']))
            remind(cur, uid, row['id'], alerts.zone_of(cur, uid))
            conn.commit()
        return jsonify(person={'id': row['id'], 'name': row['name']}, before=before), 201

    @app.route('/api/kin/<int:kin_id>', methods=['PUT', 'DELETE'])
    @private
    def kin_one(uid, kin_id):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM kin WHERE id=%s AND user_id=%s RETURNING id', (kin_id, uid))
            else:
                data = details()
                name, born = cleaned(data, 'name', 60), birth(data.get('born_on'), today_of(cur, uid))
                if not name:
                    raise ValueError('Say whose it is.')
                cur.execute('SELECT 1 FROM kin WHERE user_id=%s AND LOWER(name)=LOWER(%s) AND id<>%s', (uid, name, kin_id))
                if cur.fetchone():
                    raise ValueError('Someone by this name is already here.')
                cur.execute('UPDATE kin SET name=%s,born_on=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING id', (name, born, kin_id, uid))
            row = cur.fetchone()
            remind(cur, uid, kin_id, alerts.zone_of(cur, uid))
            conn.commit()
        return jsonify(ok=True) if row else missing()

    @app.post('/api/kin/notes')
    @private
    def kin_note(uid):
        data = details()
        client_id = key_of(data)
        with db() as (conn, cur):
            today = today_of(cur, uid)
            name = cleaned(data, 'name', 60)
            if data.get('kind') == 'rasi' and not data.get('words'):
                # "Rasi was given" belongs to the step that stands next.
                row = next((one for one in load(cur, uid, today) if one['name'].lower() == name.lower()), None)
                if not row or not row['next']:
                    raise ValueError('Tell me first when the child was born.')
                data['words'] = row['next']['step']
            kind, value, second, words, day = told(data, today)
            cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
            cur.execute('SELECT * FROM kin_notes WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM kin_notes WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= NOTES:
                    raise ValueError('You have reached the limit for saved entries.')
                whose, _ = person(cur, uid, name, client_id)
                if kind == 'rasi':
                    cur.execute("DELETE FROM kin_notes WHERE kin_id=%s AND kind='rasi' AND words=%s", (whose['id'], words))
                cur.execute('INSERT INTO kin_notes(user_id,kin_id,client_id,kind,value,second,words,day) VALUES(%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *', (uid, whose['id'], client_id, kind, value, second, words, day))
                row = cur.fetchone()
                if kind == 'rasi':
                    remind(cur, uid, whose['id'], alerts.zone_of(cur, uid))
            conn.commit()
        return jsonify(note=note_dict(row), kin_id=row['kin_id']), 201

    @app.delete('/api/kin/notes/<int:note_id>')
    @private
    def kin_unsaid(uid, note_id):
        with db() as (conn, cur):
            cur.execute('DELETE FROM kin_notes WHERE id=%s AND user_id=%s RETURNING kin_id,client_id', (note_id, uid))
            row = cur.fetchone()
            if row:
                # Someone who came only with these words leaves with them.
                cur.execute('DELETE FROM kin k WHERE k.id=%s AND k.client_id=%s AND k.born_on IS NULL AND NOT EXISTS(SELECT 1 FROM kin_notes n WHERE n.kin_id=k.id)', (row['kin_id'], row['client_id']))
                remind(cur, uid, row['kin_id'], alerts.zone_of(cur, uid))
            conn.commit()
        return jsonify(ok=True) if row else missing()
