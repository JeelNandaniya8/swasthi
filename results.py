"""What the papers brought, and what is still needed. A result is never compared with anyone else's."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation, ROUND_CEILING
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
from together import read_all

SUBJECTS, EACH = 60, 60
CENT = Decimal('0.01')


def plain(value):
    return format(Decimal(value).normalize(), 'f')


def number(value, least, most):
    try:
        found = Decimal(str(value).strip())
    except InvalidOperation:
        raise ValueError('Check the number and try again.') from None
    if isinstance(value, bool) or not found.is_finite() or found != round(found, 2) or not least <= found <= most:
        raise ValueError('Check the number and try again.')
    return found


def words(data, name, longest):
    value = data.get(name, '')
    value = ' '.join(value.split()) if isinstance(value, str) else ''
    if len(value) > longest:
        raise ValueError('Keep the name shorter.')
    return value


def standing(total, aim, got, out_of):
    """What is still needed for the aim: the marks that are left, how many of them, and the best that can still come.

    Half a mark cannot always be had, so a need is rounded up to a half and never down."""
    left = max(Decimal(0), total - out_of)
    whole = max(total, out_of)
    need = ((whole * aim / 100 - got) * 2).to_integral_value(ROUND_CEILING) / 2
    return {'left': plain(left), 'need': plain(max(Decimal(0), need)), 'best': plain(((got + left) * 100 / whole).quantize(Decimal('0.1')))}


def subject_dict(row, tests):
    got, out_of = sum((one['got'] for one in tests), Decimal(0)), sum((one['out_of'] for one in tests), Decimal(0))
    return {'id': row['id'], 'name': row['name'], 'total': row['total'] and plain(row['total']), 'aim': row['aim'] and plain(row['aim']), 'got': plain(got), 'out_of': plain(out_of),
            'percent': plain((got * 100 / out_of).quantize(Decimal('0.1'))) if out_of else None, **(standing(row['total'], row['aim'], got, out_of) if row['total'] else {'left': None, 'need': None, 'best': None}),
            'tests': [{'id': one['id'], 'title': one['title'], 'got': plain(one['got']), 'out_of': plain(one['out_of']), 'day': one['day'].isoformat()} for one in tests]}


def load(cur, uid):
    subjects, tests = read_all(cur, [
        ('SELECT * FROM result_subjects WHERE user_id=%s ORDER BY id', (uid,)),
        ('SELECT r.* FROM results r JOIN result_subjects s ON s.id=r.subject_id WHERE s.user_id=%s ORDER BY r.day,r.id', (uid,))])
    return [subject_dict(row, [one for one in tests if one['subject_id'] == row['id']]) for row in subjects]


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

    def one(cur, uid, subject_id):
        return next((item for item in load(cur, uid) if item['id'] == subject_id), None)

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/results', methods=['GET', 'POST'])
    @private
    def results_list(uid):
        with db() as (conn, cur):
            today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
            if request.method == 'GET':
                return jsonify(today=today.isoformat(), subjects=load(cur, uid))
            data = details()
            name, title = words(data, 'subject', 80), words(data, 'title', 80)
            if not name:
                raise ValueError('Say which subject it is.')
            got, out_of = number(data.get('got'), 0, 9999), number(data.get('out_of'), CENT, 9999)
            if got > out_of:
                raise ValueError('The marks you got cannot be more than the whole paper.')
            try:
                client_id = str(UUID(str(data.get('client_id'))))
                day = date.fromisoformat(data['day']) if data.get('day') else today
            except (TypeError, ValueError):
                raise ValueError('Check the details.') from None
            if not today - timedelta(days=36525) <= day <= today:
                raise ValueError('Choose a day that has already come.')
            # One writer at a time, so two results sent together cannot make the same subject twice.
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT id FROM result_subjects WHERE user_id=%s AND LOWER(name)=LOWER(%s)', (uid, name))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM result_subjects WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= SUBJECTS:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO result_subjects(user_id,name) VALUES(%s,%s) RETURNING id', (uid, name))
                row = cur.fetchone()
            cur.execute('SELECT COUNT(*) AS n FROM results WHERE subject_id=%s AND client_id<>%s', (row['id'], client_id))
            if cur.fetchone()['n'] >= EACH:
                raise ValueError('You have reached the limit for saved entries.')
            cur.execute('''INSERT INTO results(subject_id,client_id,title,got,out_of,day) VALUES(%s,%s,%s,%s,%s,%s)
                ON CONFLICT(subject_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING id''', (row['id'], client_id, title, got, out_of, day))
            test_id = cur.fetchone()['id']
            conn.commit()
            return jsonify(subject=one(cur, uid, row['id']), id=test_id), 201

    @app.delete('/api/results/<int:test_id>')
    @private
    def results_one(uid, test_id):
        """A result is taken away. A subject that only held this one, and has no aim, goes with it."""
        with db() as (conn, cur):
            cur.execute('DELETE FROM results r USING result_subjects s WHERE r.id=%s AND s.id=r.subject_id AND s.user_id=%s RETURNING s.id', (test_id, uid))
            row = cur.fetchone()
            if not row:
                return missing()
            cur.execute('DELETE FROM result_subjects s WHERE s.id=%s AND s.total IS NULL AND NOT EXISTS(SELECT 1 FROM results r WHERE r.subject_id=s.id)', (row['id'],))
            conn.commit()
        return jsonify(ok=True)

    @app.route('/api/results/subjects/<int:subject_id>', methods=['PUT', 'DELETE'])
    @private
    def results_subject(uid, subject_id):
        with db() as (conn, cur):
            cur.execute('SELECT id FROM result_subjects WHERE id=%s AND user_id=%s FOR UPDATE', (subject_id, uid))
            if not cur.fetchone():
                return missing()
            if request.method == 'DELETE':
                cur.execute('DELETE FROM result_subjects WHERE id=%s', (subject_id,))
                conn.commit()
                return jsonify(ok=True)
            data = details()
            name = words(data, 'name', 80)
            if not name:
                raise ValueError('Say which subject it is.')
            total, aim = (None, None) if data.get('total') is None and data.get('aim') is None else (number(data.get('total'), 1, 9999), number(data.get('aim'), 1, 100))
            cur.execute('SELECT 1 FROM result_subjects WHERE user_id=%s AND LOWER(name)=LOWER(%s) AND id<>%s', (uid, name, subject_id))
            if cur.fetchone():
                raise ValueError('You already have a subject with this name.')
            cur.execute('UPDATE result_subjects SET name=%s,total=%s,aim=%s,updated_at=NOW() WHERE id=%s', (name, total, aim, subject_id))
            conn.commit()
            return jsonify(subject=one(cur, uid, subject_id))
