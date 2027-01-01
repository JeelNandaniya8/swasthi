"""Something to save for. Swasthi holds no money: it only remembers what the person put aside, wherever they keep it."""
from contextlib import contextmanager
from datetime import date, datetime, timezone
from decimal import ROUND_CEILING, Decimal
from functools import wraps

from flask import jsonify, request

import alerts
from money import amount_of, client_id_of

LIMIT = 50
MOVES = 3000
SEEN = '''SELECT d.*,(SELECT COALESCE(SUM(m.amount),0) FROM dream_moves m WHERE m.dream_id=d.id) AS saved FROM dreams d'''


def clean(data, today):
    name = data.get('name')
    name = ' '.join(name.split()) if isinstance(name, str) else ''
    if not name:
        raise ValueError('Write what you are saving for.')
    if len(name) > 80:
        raise ValueError('Keep it under 80 characters.')
    hoped = data.get('hoped_by') or None
    if hoped is not None:
        try:
            hoped = date.fromisoformat(hoped)
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        if not 2000 <= hoped.year <= today.year + 60:
            raise ValueError('Choose a valid date.')
    return name, amount_of(data.get('amount')), hoped


def a_month(left, hoped, today):
    """What to put aside each month to be there in time, this month included. Rounded up, so the last month is not a surprise."""
    if not hoped or hoped < today or left <= 0:
        return None
    months = max(1, (hoped.year - today.year) * 12 + hoped.month - today.month)
    return (left / months).quantize(Decimal(1), ROUND_CEILING)


def dream_dict(row, today):
    monthly = a_month(row['amount'] - row['saved'], row['hoped_by'], today)
    return {'id': row['id'], 'name': row['name'], 'amount': str(row['amount']), 'saved': str(row['saved']), 'hoped_by': row['hoped_by'] and row['hoped_by'].isoformat(),
            'came_true': row['came_true'] and row['came_true'].isoformat(), 'monthly': monthly and str(monthly)}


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

    def owned(cur, uid, dream_id):
        # The dream is locked first, so two devices cannot take out the same money.
        cur.execute('SELECT id FROM dreams WHERE id=%s AND user_id=%s FOR UPDATE', (dream_id, uid))
        return one(cur, dream_id) if cur.fetchone() else None

    def one(cur, dream_id):
        cur.execute(SEEN + ' WHERE d.id=%s', (dream_id,))
        return cur.fetchone()

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)
    local_today = lambda cur, uid: datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.route('/api/dreams', methods=['GET', 'POST'])
    @private
    def dream_list(uid):
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if request.method == 'GET':
                cur.execute(SEEN + ' WHERE d.user_id=%s ORDER BY d.id', (uid,))
                return jsonify(dreams=[dream_dict(row, today) for row in cur.fetchall()], today=today.isoformat())
            data = details()
            client_id = client_id_of(data)
            name, amount, hoped = clean(data, today)
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT id FROM dreams WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM dreams WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO dreams(user_id,client_id,name,amount,hoped_by) VALUES(%s,%s,%s,%s,%s) RETURNING id', (uid, client_id, name, amount, hoped))
                row = cur.fetchone()
            row = one(cur, row['id'])
            conn.commit()
        return jsonify(dream=dream_dict(row, today)), 201

    @app.route('/api/dreams/<int:dream_id>', methods=['PUT', 'DELETE'])
    @private
    def dream_one(uid, dream_id):
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if not owned(cur, uid, dream_id):
                return missing()
            if request.method == 'DELETE':
                cur.execute('DELETE FROM dreams WHERE id=%s', (dream_id,))
                conn.commit()
                return jsonify(ok=True)
            data = details()
            if 'came_true' in data:
                if type(data['came_true']) is not bool:
                    raise ValueError('Check the details.')
                cur.execute('UPDATE dreams SET came_true=%s,updated_at=NOW() WHERE id=%s', (today if data['came_true'] else None, dream_id))
            else:
                cur.execute('UPDATE dreams SET name=%s,amount=%s,hoped_by=%s,updated_at=NOW() WHERE id=%s', (*clean(data, today), dream_id))
            row = one(cur, dream_id)
            conn.commit()
        return jsonify(dream=dream_dict(row, today))

    @app.post('/api/dreams/<int:dream_id>/moves')
    @private
    def dream_move(uid, dream_id):
        data = details()
        amount, client_id = amount_of(data.get('amount')), client_id_of(data)
        if data.get('way') not in ('in', 'out'):
            raise ValueError('Check the details.')
        with db() as (conn, cur):
            today, row = local_today(cur, uid), owned(cur, uid, dream_id)
            if not row:
                return missing()
            cur.execute('SELECT id FROM dream_moves WHERE user_id=%s AND client_id=%s', (uid, client_id))
            made = cur.fetchone()
            if not made:
                if data['way'] == 'out' and amount > row['saved']:
                    raise ValueError('That is more than what is there.')
                if data['way'] == 'in' and row['saved'] + amount >= 10**10:
                    raise ValueError('Enter an amount.')
                cur.execute('SELECT COUNT(*) AS n FROM dream_moves WHERE dream_id=%s', (dream_id,))
                if cur.fetchone()['n'] >= MOVES:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO dream_moves(dream_id,user_id,client_id,amount) VALUES(%s,%s,%s,%s) RETURNING id', (dream_id, uid, client_id, amount if data['way'] == 'in' else -amount))
                made = cur.fetchone()
            row = one(cur, dream_id)
            conn.commit()
        return jsonify(dream=dream_dict(row, today), move=made['id']), 201

    @app.delete('/api/dreams/<int:dream_id>/moves/<int:move_id>')
    @private
    def dream_undo(uid, dream_id, move_id):
        """Takes back the last step only, so the total never falls below nothing."""
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if not owned(cur, uid, dream_id):
                return missing()
            cur.execute('DELETE FROM dream_moves WHERE id=%s AND id=(SELECT MAX(id) FROM dream_moves WHERE dream_id=%s) RETURNING id', (move_id, dream_id))
            if not cur.fetchone():
                return jsonify(error='This has already changed. Please look again.'), 409
            row = one(cur, dream_id)
            conn.commit()
        return jsonify(dream=dream_dict(row, today))
