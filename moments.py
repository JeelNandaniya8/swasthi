"""Good moments: one line each, kept for a day that is dark. They are not counted, not scored and not given to the AI."""
from contextlib import contextmanager
from datetime import date, datetime, timezone
from functools import wraps

from flask import jsonify, request

import alerts
from money import client_id_of

LIMIT = 10000
PAGE = 60


def words_of(data):
    words = data.get('words')
    words = ' '.join(words.split()) if isinstance(words, str) else ''
    if not words:
        raise ValueError('Write one good thing first.')
    if len(words) > 280:
        raise ValueError('Keep it under 280 characters.')
    return words


def day_of(data, today):
    if not data.get('day'):
        return today
    try:
        day = date.fromisoformat(data['day'])
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not date(1900, 1, 1) <= day <= today:
        raise ValueError('Choose a valid date.')
    return day


moment_dict = lambda row: {'id': row['id'], 'words': row['words'], 'day': row['day'].isoformat()}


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

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/moments', methods=['GET', 'POST'])
    @private
    def moment_list(uid):
        if request.method == 'GET':
            after = request.args.get('after', type=int)
            with db() as (_, cur):
                # The next page starts where the last light of this one stands, so nothing is skipped or shown twice.
                cur.execute('''SELECT id,words,day FROM moments WHERE user_id=%s
                    AND (%s::bigint IS NULL OR (day,id)<(SELECT day,id FROM moments WHERE id=%s AND user_id=%s)) ORDER BY day DESC,id DESC LIMIT %s''',
                            (uid, after, after, uid, PAGE + 1))
                rows = cur.fetchall()
            return jsonify(moments=[moment_dict(row) for row in rows[:PAGE]], more=len(rows) > PAGE)
        data = details()
        client_id, words = client_id_of(data), words_of(data)
        with db() as (conn, cur):
            today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
            day = day_of(data, today)
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT id,words,day FROM moments WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM moments WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO moments(user_id,client_id,words,day) VALUES(%s,%s,%s,%s) RETURNING id,words,day', (uid, client_id, words, day))
                row = cur.fetchone()
            conn.commit()
        return jsonify(moment=moment_dict(row)), 201

    @app.get('/api/moments/any')
    @private
    def moment_any(uid):
        """One of them, by chance. The one being read now comes back only when there is no other."""
        with db() as (_, cur):
            cur.execute('SELECT id,words,day FROM moments WHERE user_id=%s ORDER BY id IS NOT DISTINCT FROM %s::bigint,random() LIMIT 1', (uid, request.args.get('but', type=int)))
            row = cur.fetchone()
        return jsonify(moment=row and moment_dict(row))

    @app.route('/api/moments/<int:moment_id>', methods=['PUT', 'DELETE'])
    @private
    def moment_one(uid, moment_id):
        words = None if request.method == 'DELETE' else words_of(details())
        with db() as (conn, cur):
            if words is None:
                cur.execute('DELETE FROM moments WHERE id=%s AND user_id=%s RETURNING id,words,day', (moment_id, uid))
            else:
                cur.execute('UPDATE moments SET words=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING id,words,day', (words, moment_id, uid))
            row = cur.fetchone()
            conn.commit()
        return jsonify(moment=moment_dict(row)) if row else missing()
