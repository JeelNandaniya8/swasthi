"""What a doctor would ask, kept ready. Swasthi stores the words and numbers and never interprets them.

Nothing here is given to the AI."""
from contextlib import contextmanager
from decimal import Decimal, InvalidOperation
from functools import wraps
from uuid import UUID

from flask import jsonify, request

FACTS = ('blood', 'allergies', 'conditions', 'medicines')
GROUPS = ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
# Wide limits that only catch a slip of the finger. They say nothing about what is healthy.
# A thermometer may show Fahrenheit or Celsius; the two never overlap, so the number tells which.
LIMITS = {'pressure': ((50, 300),), 'sugar': ((20, 900),), 'weight': ((1, 400),), 'temperature': ((86, 113), (30, 45)), 'oxygen': ((40, 100),)}
KEPT = 12
READING_LIMIT = 5000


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
        return jsonify(facts=facts, readings=readings)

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
