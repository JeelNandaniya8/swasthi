"""Classes: the weekly timetable, and how many a student can still miss before the college's own rule is broken."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
from together import read_all

LIMIT, TIMES, BACK = 24, 14, 6
STATES = ('there', 'missed', 'off')


def room(need, held, there):
    """(how many can be missed now, how many in a row bring it back). One of them is always None."""
    if not need or not held:
        return None, None
    if 100 * there >= need * held:
        return (100 * there - need * held) // need, None
    # After any miss, a rule of every single class cannot be met again.
    return None, None if need == 100 else -((100 * there - need * held) // (100 - need))


def clean(data):
    def words(name):
        value = data.get(name)
        value = ' '.join(value.split()) if isinstance(value, str) else ''
        if len(value) > 80:
            raise ValueError('Keep it under 80 characters.')
        return value
    name, place = words('name'), words('place')
    if not name:
        raise ValueError('Say which class it is.')
    need, held, there, times = (data.get(key) for key in ('need', 'held', 'there', 'times'))
    if any(type(value) is not int for value in (need, held, there)) or not 0 <= need <= 100:
        raise ValueError('Check the details.')
    if not 0 <= there <= held <= 1000:
        raise ValueError('The classes you were at cannot be more than the classes held.')
    if not isinstance(times, list) or len(times) > TIMES:
        raise ValueError('Check the days and times.')
    slots = set()
    for item in times:
        if not isinstance(item, dict) or type(item.get('weekday')) is not int or not 0 <= item['weekday'] <= 6:
            raise ValueError('Check the days and times.')
        slots.add((item['weekday'], clock(item.get('starts'))))
    return name, place, need, held, there, sorted(slots)


def clock(value):
    try:
        return datetime.strptime(value, '%H:%M').time()
    except (TypeError, ValueError):
        raise ValueError('Check the days and times.') from None


def load(cur, uid, now, zone):
    local = now.astimezone(zone)
    today, first = local.date(), local.date() - timedelta(days=BACK)
    rows, times, totals, marks, off = read_all(cur, [
        ('SELECT * FROM classes WHERE user_id=%s ORDER BY LOWER(name),id', (uid,)),
        ('SELECT t.* FROM class_times t JOIN classes c ON c.id=t.class_id WHERE c.user_id=%s ORDER BY t.weekday,t.starts,t.class_id', (uid,)),
        ("SELECT m.class_id,m.state,COUNT(*) AS n FROM class_marks m JOIN classes c ON c.id=m.class_id WHERE c.user_id=%s AND m.state<>'off' GROUP BY m.class_id,m.state", (uid,)),
        ('SELECT m.* FROM class_marks m JOIN classes c ON c.id=m.class_id WHERE c.user_id=%s AND m.day>=%s', (uid, first)),
        ('SELECT from_on,until_on FROM days_off WHERE user_id=%s AND until_on>=%s AND from_on<=%s', (uid, first, today))])
    closed = lambda on: any(row['from_on'] <= on <= row['until_on'] for row in off)
    count = {(row['class_id'], row['state']): row['n'] for row in totals}
    marked = {(row['class_id'], row['day'], row['starts']): row['state'] for row in marks}
    classes, born = [], {}
    for row in rows:
        there = row['before_there'] + count.get((row['id'], 'there'), 0)
        held = row['before_held'] + count.get((row['id'], 'there'), 0) + count.get((row['id'], 'missed'), 0)
        spare, climb = room(row['need'], held, there)
        born[row['id']] = row['created_at'].astimezone(zone).date()
        classes.append({'id': row['id'], 'name': row['name'], 'place': row['place'], 'need': row['need'], 'held': held, 'there': there, 'spare': spare, 'climb': climb,
                        'times': [{'weekday': t['weekday'], 'starts': t['starts'].strftime('%H:%M')} for t in times if t['class_id'] == row['id']]})
    day, left = [], []
    for back in range(BACK, -1, -1):
        on = today - timedelta(days=back)
        for slot in times:
            if slot['weekday'] != on.weekday():
                continue
            state = marked.get((slot['class_id'], on, slot['starts']))
            # Nobody is asked about a class on a day off. What was already marked stays.
            if not state and closed(on):
                continue
            item = {'class_id': slot['class_id'], 'day': on.isoformat(), 'starts': slot['starts'].strftime('%H:%M'), 'state': state}
            if not back:
                day.append({**item, 'begun': slot['starts'] <= local.time().replace(tzinfo=None)})
            elif not state and on >= born[slot['class_id']]:
                left.append(item)
    return {'classes': classes, 'today': today.isoformat(), 'weekday': today.weekday(), 'day': day, 'left': left, 'closed': closed(today)}


def today(cur, uid, local_date, zone):
    """What meets today, for the sky on Today. A class that did not happen is left out."""
    cur.execute('''SELECT c.id,c.name,c.place,t.starts FROM class_times t JOIN classes c ON c.id=t.class_id
        WHERE c.user_id=%s AND t.weekday=%s AND NOT EXISTS(SELECT 1 FROM class_marks m WHERE m.class_id=c.id AND m.day=%s AND m.starts=t.starts AND m.state='off')
        AND NOT EXISTS(SELECT 1 FROM days_off o WHERE o.user_id=c.user_id AND %s BETWEEN o.from_on AND o.until_on)
        ORDER BY t.starts,c.id LIMIT 12''', (uid, local_date.weekday(), local_date, local_date))
    return [{'kind': 'class', 'id': row['id'], 'title': row['name'] + (', ' + row['place'] if row['place'] else ''), 'at': datetime.combine(local_date, row['starts'], zone).isoformat()} for row in cur.fetchall()]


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

    def owned(cur, uid, class_id):
        cur.execute('SELECT * FROM classes WHERE id=%s AND user_id=%s FOR UPDATE', (class_id, uid))
        return cur.fetchone()

    def meet(cur, class_id, slots):
        cur.execute('DELETE FROM class_times WHERE class_id=%s', (class_id,))
        for weekday, starts in slots:
            cur.execute('INSERT INTO class_times(class_id,weekday,starts) VALUES(%s,%s,%s)', (class_id, weekday, starts))

    missing = lambda: (jsonify(error='This class is no longer here.'), 404)

    @app.route('/api/classes', methods=['GET', 'POST'])
    @private
    def class_list(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                return jsonify(load(cur, uid, datetime.now(timezone.utc), alerts.zone_of(cur, uid)))
            data = details()
            name, place, need, held, there, slots = clean(data)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            # One account at a time, so the limit holds and a repeated press adds nothing.
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT id FROM classes WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM classes WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO classes(user_id,client_id,name,place,need,before_held,before_there) VALUES(%s,%s,%s,%s,%s,%s,%s) RETURNING id',
                            (uid, client_id, name, place, need, held, there))
                row = cur.fetchone()
                meet(cur, row['id'], slots)
            conn.commit()
        return jsonify(id=row['id']), 201

    @app.route('/api/classes/<int:class_id>', methods=['PUT', 'DELETE'])
    @private
    def class_one(uid, class_id):
        with db() as (conn, cur):
            if not owned(cur, uid, class_id):
                return missing()
            if request.method == 'DELETE':
                cur.execute('DELETE FROM classes WHERE id=%s', (class_id,))
                conn.commit()
                return jsonify(ok=True)
            name, place, need, held, there, slots = clean(details())
            # The person corrects the totals. What was marked day by day stays as it is.
            cur.execute("SELECT COUNT(*) FILTER (WHERE state='there') AS there,COUNT(*) FILTER (WHERE state<>'off') AS held FROM class_marks WHERE class_id=%s", (class_id,))
            marks = cur.fetchone()
            cur.execute('UPDATE classes SET name=%s,place=%s,need=%s,before_held=%s,before_there=%s,updated_at=NOW() WHERE id=%s',
                        (name, place, need, held - marks['held'], there - marks['there'], class_id))
            meet(cur, class_id, slots)
            conn.commit()
        return jsonify(ok=True)

    @app.put('/api/classes/<int:class_id>/mark')
    @private
    def class_mark(uid, class_id):
        data = details()
        state, starts = data.get('state'), clock(data.get('starts'))
        try:
            day = date.fromisoformat(data.get('day'))
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        if state is not None and state not in STATES:
            raise ValueError('Check the details.')
        with db() as (conn, cur):
            if not owned(cur, uid, class_id):
                return missing()
            today_ = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
            if not today_ - timedelta(days=BACK) <= day <= today_:
                raise ValueError('Only the last seven days can be marked here. Use Edit to correct the count.')
            if state is None:
                cur.execute('DELETE FROM class_marks WHERE class_id=%s AND day=%s AND starts=%s', (class_id, day, starts))
            else:
                cur.execute('SELECT 1 FROM class_times WHERE class_id=%s AND weekday=%s AND starts=%s', (class_id, day.weekday(), starts))
                if not cur.fetchone():
                    return jsonify(error='This has already changed. Please look again.'), 409
                cur.execute('INSERT INTO class_marks(class_id,day,starts,state) VALUES(%s,%s,%s,%s) ON CONFLICT(class_id,day,starts) DO UPDATE SET state=EXCLUDED.state', (class_id, day, starts, state))
            conn.commit()
        return jsonify(ok=True)
