"""What a doctor would ask, kept ready. Swasthi stores the words and numbers and never interprets them.

Nothing here is given to the AI."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

FACTS = ('blood', 'allergies', 'conditions', 'medicines')
GROUPS = ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
# Wide limits that only catch a slip of the finger. They say nothing about what is healthy.
# A thermometer may show Fahrenheit or Celsius; the two never overlap, so the number tells which.
LIMITS = {'pressure': ((50, 300),), 'sugar': ((20, 900),), 'weight': ((1, 400),), 'temperature': ((86, 113), (30, 45)), 'oxygen': ((40, 100),)}
KEPT = 12
READING_LIMIT = 5000
ACHE_LIMIT = 2000
PAST_ACHES = 20
ACHES = 'SELECT id,words,began_on,ended_on FROM body_aches WHERE user_id=%s'


def number(value, ranges):
    try:
        found = Decimal(str(value))
    except InvalidOperation:
        raise ValueError('Check the number and try again.') from None
    if isinstance(value, bool) or not found.is_finite() or found != round(found, 2) or not any(low <= found <= high for low, high in ranges):
        raise ValueError('Check the number and try again.')
    return found


def plain(value):
    return None if value is None else format(value.normalize(), 'f')


def ache_dict(row, today):
    """One thing that hurts. The first day counts, so what began yesterday has been there for two days."""
    last = row['ended_on'] or today
    return {'id': row['id'], 'words': row['words'], 'began_on': row['began_on'].isoformat(), 'ended_on': row['ended_on'] and row['ended_on'].isoformat(),
            'days': max(1, (last - row['began_on']).days + 1)}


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
            raise ValueError('Check the health details.')
        return data

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.get('/api/body')
    @private
    def body_card(uid):
        with db() as (_, cur):
            cur.execute('SELECT kind,value FROM body_facts WHERE user_id=%s', (uid,))
            facts = {row['kind']: row['value'] for row in cur.fetchall()}
            cur.execute('''SELECT id,kind,value,second,meal,taken_at FROM (
                SELECT *,ROW_NUMBER() OVER (PARTITION BY kind ORDER BY taken_at DESC,id DESC) AS place FROM body_readings WHERE user_id=%s) latest
                WHERE place<=%s ORDER BY taken_at DESC,id DESC''', (uid, KEPT))
            readings = [{'id': row['id'], 'kind': row['kind'], 'value': plain(row['value']), 'second': plain(row['second']),
                         'meal': row['meal'], 'taken_at': row['taken_at'].isoformat()} for row in cur.fetchall()]
            today = local_today(cur, uid)
            cur.execute('''SELECT id,words,began_on,ended_on FROM (SELECT *,ROW_NUMBER() OVER (PARTITION BY ended_on IS NULL ORDER BY COALESCE(ended_on,began_on) DESC,id DESC) AS place FROM body_aches WHERE user_id=%s) all_of_them
                WHERE ended_on IS NULL OR place<=%s ORDER BY ended_on IS NOT NULL,place''', (uid, PAST_ACHES))
            aches = [ache_dict(row, today) for row in cur.fetchall()]
        return jsonify(facts=facts, readings=readings, aches=aches)

    @app.put('/api/body/facts/<kind>')
    @private
    def body_fact(uid, kind):
        value = details().get('value')
        value = ' '.join(value.split()) if isinstance(value, str) else None
        if kind not in FACTS or value is None or len(value) > 400 or (kind == 'blood' and value and value not in GROUPS):
            raise ValueError('Check the health details.')
        with db() as (conn, cur):
            if value:
                cur.execute('''INSERT INTO body_facts(user_id,kind,value) VALUES(%s,%s,%s)
                    ON CONFLICT(user_id,kind) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()''', (uid, kind, value))
            else:
                cur.execute('DELETE FROM body_facts WHERE user_id=%s AND kind=%s', (uid, kind))
            conn.commit()
        return jsonify(ok=True)

    @app.post('/api/body/readings')
    @private
    def body_measure(uid):
        data = details()
        kind, meal = data.get('kind'), data.get('meal') or ''
        if kind not in LIMITS or meal not in ('', 'fasting', 'after') or (meal and kind != 'sugar'):
            raise ValueError('Check the health details.')
        value = number(data.get('value'), LIMITS[kind])
        second = number(data.get('second'), ((20, 200),)) if kind == 'pressure' else None
        if second and second >= value:
            raise ValueError('The first number of blood pressure is the larger one.')
        try:
            client_id = str(UUID(str(data.get('client_id'))))
        except ValueError:
            raise ValueError('Check the health details.') from None
        with db() as (conn, cur):
            cur.execute('SELECT COUNT(*) AS n FROM body_readings WHERE user_id=%s', (uid,))
            if cur.fetchone()['n'] >= READING_LIMIT:
                raise ValueError('You have reached the limit for saved entries.')
            cur.execute('''INSERT INTO body_readings(user_id,client_id,kind,value,second,meal) VALUES(%s,%s,%s,%s,%s,%s)
                ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING id''', (uid, client_id, kind, value, second, meal))
            entry = cur.fetchone()['id']
            conn.commit()
        return jsonify(id=entry), 201

    @app.delete('/api/body/readings/<int:reading_id>')
    @private
    def body_forget(uid, reading_id):
        with db() as (conn, cur):
            cur.execute('DELETE FROM body_readings WHERE id=%s AND user_id=%s', (reading_id, uid))
            conn.commit()
        return jsonify(ok=True)

    @app.post('/api/body/aches')
    @private
    def ache_begins(uid):
        data = details()
        words = data.get('words')
        words = ' '.join(words.split()) if isinstance(words, str) else ''
        if not words or len(words) > 120:
            raise ValueError('Say in a few words what hurts.')
        try:
            client_id, began = str(UUID(str(data.get('client_id')))), date.fromisoformat(str(data.get('began_on')))
        except ValueError:
            raise ValueError('Check the health details.') from None
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if not today - timedelta(days=3650) <= began <= today:
                raise ValueError('It has to have begun today or before.')
            cur.execute('SELECT COUNT(*) AS n FROM body_aches WHERE user_id=%s', (uid,))
            if cur.fetchone()['n'] >= ACHE_LIMIT:
                raise ValueError('You have reached the limit for saved entries.')
            # Said again while it still hurts, it is the same one. It may turn out to have begun earlier.
            cur.execute('''INSERT INTO body_aches(user_id,client_id,words,began_on) SELECT %s,%s,%s,%s WHERE NOT EXISTS(SELECT 1 FROM body_aches WHERE user_id=%s AND client_id=%s)
                ON CONFLICT(user_id,LOWER(words)) WHERE ended_on IS NULL DO UPDATE SET began_on=LEAST(body_aches.began_on,EXCLUDED.began_on) RETURNING id''', (uid, client_id, words, began, uid, client_id))
            row = cur.fetchone()
            cur.execute(ACHES + (' AND id=%s' if row else ' AND client_id=%s'), (uid, row['id'] if row else client_id))
            ache = ache_dict(cur.fetchone(), today)
            conn.commit()
        return jsonify(ache=ache), 201

    @app.put('/api/body/aches/<int:ache_id>')
    @private
    def ache_changes(uid, ache_id):
        ended = details().get('ended')
        if not isinstance(ended, bool):
            raise ValueError('Check the health details.')
        with db() as (conn, cur):
            today = local_today(cur, uid)
            # Taking it back while the same words were written anew would leave two of them.
            cur.execute('''UPDATE body_aches a SET ended_on=CASE WHEN %s THEN COALESCE(ended_on,GREATEST(began_on,%s)) END WHERE id=%s AND user_id=%s
                AND (%s OR NOT EXISTS(SELECT 1 FROM body_aches o WHERE o.user_id=a.user_id AND o.id<>a.id AND o.ended_on IS NULL AND LOWER(o.words)=LOWER(a.words))) RETURNING id,words,began_on,ended_on''',
                        (ended, today, ache_id, uid, ended))
            row = cur.fetchone()
            conn.commit()
        if not row:
            return jsonify(error='This changed in another window. Look at it again.'), 409
        return jsonify(ache=ache_dict(row, today))

    @app.delete('/api/body/aches/<int:ache_id>')
    @private
    def ache_forgets(uid, ache_id):
        with db() as (conn, cur):
            cur.execute('DELETE FROM body_aches WHERE id=%s AND user_id=%s', (ache_id, uid))
            conn.commit()
        return jsonify(ok=True)
