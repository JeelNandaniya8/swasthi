"""Days off. School, college or work is closed, so classes do not meet and nobody is asked if they went."""
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

LIMIT, LONGEST = 300, 120


def off_dict(row):
    return {'id': row['id'], 'from': row['from_on'].isoformat(), 'until': row['until_on'].isoformat(), 'words': row['words']}


def nearest(cur, uid, today):
    """The day off that is on now, or the next one within sixty days."""
    cur.execute('SELECT * FROM days_off WHERE user_id=%s AND until_on>=%s AND from_on<=%s ORDER BY from_on,id LIMIT 1', (uid, today, today + timedelta(days=60)))
    row = cur.fetchone()
    return row and {**off_dict(row), 'days': (row['from_on'] - today).days, 'left': (row['until_on'] - today).days}


def register(app, b):
    def private(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            uid = b['require_user_id']()
            if not uid:
                return jsonify(error='Please log in first.', login_required=True), 401
            conn = b['get_db']()
            try:
                with conn.cursor() as cur:
                    answer = fn(cur, uid, *args, **kwargs)
                conn.commit()
                return answer
            except ValueError as error:
                conn.rollback()
                return jsonify(error=str(error)), 400
            except Exception:
                conn.rollback()
                raise
            finally:
                conn.close()
        return wrapped

    @app.post('/api/days-off')
    @private
    def day_off_add(cur, uid):
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the details.')
        try:
            client_id = str(UUID(str(data.get('client_id'))))
            first, last = date.fromisoformat(data.get('from')), date.fromisoformat(data.get('until'))
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        words = data.get('words') or ''
        if not isinstance(words, str) or len(words.strip()) > 80:
            raise ValueError('Keep it under 80 characters.')
        today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
        if not 0 <= (last - first).days <= LONGEST or not today - timedelta(days=31) <= first <= today + timedelta(days=400):
            raise ValueError('Choose a valid date.')
        cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
        cur.execute('SELECT * FROM days_off WHERE user_id=%s AND client_id=%s', (uid, client_id))
        row = cur.fetchone()
        if row:
            return jsonify(off=off_dict(row)), 201
        # Days that are already off stay as they were written the first time.
        cur.execute('SELECT * FROM days_off WHERE user_id=%s AND from_on<=%s AND until_on>=%s LIMIT 1', (uid, first, last))
        row = cur.fetchone()
        if row:
            return jsonify(off=off_dict(row), known=True), 201
        cur.execute('SELECT COUNT(*) AS n FROM days_off WHERE user_id=%s', (uid,))
        if cur.fetchone()['n'] >= LIMIT:
            raise ValueError('You have reached the limit for saved entries.')
        cur.execute('INSERT INTO days_off(user_id,client_id,from_on,until_on,words) VALUES(%s,%s,%s,%s,%s) RETURNING *', (uid, client_id, first, last, ' '.join(words.split())))
        return jsonify(off=off_dict(cur.fetchone())), 201

    @app.delete('/api/days-off/<int:off_id>')
    @private
    def day_off_remove(cur, uid, off_id):
        cur.execute('DELETE FROM days_off WHERE id=%s AND user_id=%s RETURNING *', (off_id, uid))
        row = cur.fetchone()
        return jsonify(off=off_dict(row)) if row else (jsonify(error='This is no longer here.'), 404)
