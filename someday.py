"""What a person would like to do one day. It has no date, it is never late, and nobody is reminded of it. It waits until there is an evening for it."""
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

KINDS = ('watch', 'read', 'go', 'learn', 'do')
LIMIT = 500


def words(data, name, longest):
    value = data.get(name, '')
    value = ' '.join(value.split()) if isinstance(value, str) else None
    if value is None or len(value) > longest:
        raise ValueError('Keep the name shorter.')
    return value


def clean(data):
    kind, title, told = data.get('kind'), words(data, 'title', 120), words(data, 'told_by', 80)
    if not title:
        raise ValueError('Say what it is.')
    if kind not in KINDS:
        raise ValueError('Check the details.')
    return kind, title, told


def wish_dict(row):
    return {'id': row['id'], 'kind': row['kind'], 'title': row['title'], 'told_by': row['told_by'], 'lived_on': row['lived_on'] and row['lived_on'].isoformat()}


def load(cur, uid):
    cur.execute('SELECT * FROM someday WHERE user_id=%s ORDER BY lived_on DESC NULLS FIRST,id DESC', (uid,))
    return [wish_dict(row) for row in cur.fetchall()]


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

    @app.route('/api/someday', methods=['GET', 'POST'])
    @private
    def someday_list(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                return jsonify(wishes=load(cur, uid))
            data = details()
            kind, title, told = clean(data)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
            cur.execute('SELECT * FROM someday WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if row:
                return jsonify(wish=wish_dict(row)), 201
            # The same wish said twice is one wish.
            cur.execute('SELECT * FROM someday WHERE user_id=%s AND kind=%s AND LOWER(title)=LOWER(%s) AND lived_on IS NULL', (uid, kind, title))
            row = cur.fetchone()
            if row:
                return jsonify(wish=wish_dict(row), known=True), 201
            cur.execute('SELECT COUNT(*) AS n FROM someday WHERE user_id=%s', (uid,))
            if cur.fetchone()['n'] >= LIMIT:
                raise ValueError('You have reached the limit for saved entries.')
            cur.execute('INSERT INTO someday(user_id,client_id,kind,title,told_by) VALUES(%s,%s,%s,%s,%s) RETURNING *', (uid, client_id, kind, title, told))
            row = cur.fetchone()
            conn.commit()
        return jsonify(wish=wish_dict(row)), 201

    @app.route('/api/someday/<int:wish_id>', methods=['PUT', 'DELETE'])
    @private
    def someday_one(uid, wish_id):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM someday WHERE id=%s AND user_id=%s RETURNING *', (wish_id, uid))
            else:
                cur.execute('UPDATE someday SET kind=%s,title=%s,told_by=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *', (*clean(details()), wish_id, uid))
            row = cur.fetchone()
            conn.commit()
        return jsonify(wish=wish_dict(row)) if row else missing()

    @app.post('/api/someday/<int:wish_id>/lived')
    @private
    def someday_lived(uid, wish_id):
        """It happened, or it turns out that it did not."""
        lived = details().get('lived')
        if type(lived) is not bool:
            raise ValueError('Check the details.')
        with db() as (conn, cur):
            today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
            cur.execute('UPDATE someday SET lived_on=CASE WHEN %s THEN COALESCE(lived_on,%s) END,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *', (lived, today, wish_id, uid))
            row = cur.fetchone()
            conn.commit()
        return jsonify(wish=wish_dict(row)) if row else missing()
