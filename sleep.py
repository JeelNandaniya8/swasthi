"""When a person lay down and when they got up. Swasthi counts the hours and never says whether they are enough.

Nothing here is given to the AI."""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from functools import wraps

from flask import jsonify, request

from money import client_id_of

KEPT = 60
LIMIT = 5000
DAY = timedelta(hours=24)


def moment(value, now):
    """An exact time with its zone. A little room is left for a phone whose clock runs ahead."""
    try:
        at = datetime.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date and time.') from None
    if at.tzinfo is None or at.year < 2000:
        raise ValueError('Choose a valid date and time.')
    if at > now + timedelta(minutes=5):
        raise ValueError('That time has not come yet.')
    return min(at, now)


def clean(data, now):
    slept, woke = moment(data.get('slept_at'), now), data.get('woke_at')
    woke = None if woke is None else moment(woke, now)
    if woke is not None and not timedelta(0) < woke - slept <= DAY:
        raise ValueError('Check the two times. Getting up comes after lying down, within one day.')
    return slept, woke


def sleep_dict(row):
    return {'id': row['id'], 'slept_at': row['slept_at'].isoformat(), 'woke_at': row['woke_at'] and row['woke_at'].isoformat()}


def asleep(cur, uid):
    """The night that is still going on, for Today."""
    cur.execute('SELECT * FROM sleeps WHERE user_id=%s AND woke_at IS NULL', (uid,))
    row = cur.fetchone()
    return row and sleep_dict(row)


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

    def free(cur, uid, slept, woke, own=None):
        """One person cannot be asleep twice at the same time."""
        cur.execute('''SELECT 1 FROM sleeps WHERE user_id=%s AND id IS DISTINCT FROM %s
            AND slept_at<COALESCE(%s,'infinity'::timestamptz) AND COALESCE(woke_at,'infinity'::timestamptz)>%s LIMIT 1''', (uid, own, woke, slept))
        if cur.fetchone():
            raise ValueError('Another night is already written for these hours.')

    @app.route('/api/sleep', methods=['GET', 'POST'])
    @private
    def sleep_list(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                cur.execute('SELECT * FROM sleeps WHERE user_id=%s ORDER BY slept_at DESC LIMIT %s', (uid, KEPT))
                return jsonify(nights=[sleep_dict(row) for row in cur.fetchall()])
            data = details()
            client_id = client_id_of(data)
            slept, woke = clean(data, datetime.now(timezone.utc))
            # Two presses, or two phones, wait for each other here.
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT * FROM sleeps WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                free(cur, uid, slept, woke)
                cur.execute('SELECT COUNT(*) AS n FROM sleeps WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO sleeps(user_id,client_id,slept_at,woke_at) VALUES(%s,%s,%s,%s) RETURNING *', (uid, client_id, slept, woke))
                row = cur.fetchone()
            conn.commit()
        return jsonify(night=sleep_dict(row)), 201

    @app.route('/api/sleep/<int:night_id>', methods=['PUT', 'DELETE'])
    @private
    def sleep_one(uid, night_id):
        with db() as (conn, cur):
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT * FROM sleeps WHERE id=%s AND user_id=%s', (night_id, uid))
            if not cur.fetchone():
                return jsonify(error='This is no longer on your list.'), 404
            if request.method == 'DELETE':
                cur.execute('DELETE FROM sleeps WHERE id=%s', (night_id,))
                conn.commit()
                return jsonify(ok=True)
            slept, woke = clean(details(), datetime.now(timezone.utc))
            free(cur, uid, slept, woke, night_id)
            cur.execute('UPDATE sleeps SET slept_at=%s,woke_at=%s,updated_at=NOW() WHERE id=%s RETURNING *', (slept, woke, night_id))
            row = cur.fetchone()
            conn.commit()
        return jsonify(night=sleep_dict(row))
