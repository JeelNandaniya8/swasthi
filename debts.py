"""Lent and borrowed: what is between two people, kept by one of them. No interest, no due date, no reminders to the other person."""
from contextlib import contextmanager
from datetime import date, datetime, timezone
from decimal import Decimal
from functools import wraps

from flask import jsonify, request

import alerts
from money import amount_of, client_id_of

LIMIT = 500


def clean(data, today):
    def words(name):
        value = data.get(name)
        value = ' '.join(value.split()) if isinstance(value, str) else ''
        if len(value) > 80:
            raise ValueError('Keep it under 80 characters.')
        return value
    name, note, way = words('name'), words('note'), data.get('way')
    if not name:
        raise ValueError('Write their name.')
    if way not in ('lent', 'took'):
        raise ValueError('Check the details.')
    try:
        since = date.fromisoformat(data.get('since'))
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not 1950 <= since.year or since > today:
        raise ValueError('Choose a day up to today.')
    return way, name, amount_of(data.get('amount')), note, since


def debt_dict(row):
    return {'id': row['id'], 'way': row['way'], 'name': row['name'], 'amount': str(row['amount']), 'returned': str(row['returned']), 'note': row['note'],
            'since': row['since'].isoformat(), 'closed': row['closed'], 'closed_on': row['closed_on'] and row['closed_on'].isoformat()}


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

    def owned(cur, uid, debt_id):
        cur.execute('SELECT * FROM debts WHERE id=%s AND user_id=%s FOR UPDATE', (debt_id, uid))
        return cur.fetchone()

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)
    local_today = lambda cur, uid: datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.route('/api/debts', methods=['GET', 'POST'])
    @private
    def debt_list(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                cur.execute('''SELECT * FROM (SELECT * FROM debts WHERE user_id=%s AND closed IS NULL) open_ones
                    UNION ALL (SELECT * FROM debts WHERE user_id=%s AND closed IS NOT NULL ORDER BY closed_on DESC,id DESC LIMIT 30)''', (uid, uid))
                rows = sorted(cur.fetchall(), key=lambda row: row['id'])
                return jsonify(debts=[debt_dict(row) for row in rows], today=local_today(cur, uid).isoformat())
            data = details()
            client_id = client_id_of(data)
            way, name, amount, note, since = clean(data, local_today(cur, uid))
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT * FROM debts WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM debts WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('INSERT INTO debts(user_id,client_id,way,name,amount,note,since) VALUES(%s,%s,%s,%s,%s,%s,%s) RETURNING *', (uid, client_id, way, name, amount, note, since))
                row = cur.fetchone()
            conn.commit()
        return jsonify(debt=debt_dict(row)), 201

    @app.route('/api/debts/<int:debt_id>', methods=['PUT', 'DELETE'])
    @private
    def debt_one(uid, debt_id):
        with db() as (conn, cur):
            row = owned(cur, uid, debt_id)
            if not row:
                return missing()
            if request.method == 'DELETE':
                cur.execute('DELETE FROM debts WHERE id=%s', (debt_id,))
                conn.commit()
                return jsonify(ok=True)
            way, name, amount, note, since = clean(details(), local_today(cur, uid))
            if amount < row['returned']:
                raise ValueError('More than this has already come back.')
            cur.execute('UPDATE debts SET way=%s,name=%s,amount=%s,note=%s,since=%s,updated_at=NOW() WHERE id=%s RETURNING *', (way, name, amount, note, since, debt_id))
            row = cur.fetchone()
            conn.commit()
        return jsonify(debt=debt_dict(row))

    @app.put('/api/debts/<int:debt_id>/returned')
    @private
    def debt_returned(uid, debt_id):
        """Sets how much has come back in all. The page sends what it saw, so a second press cannot count twice."""
        data = details()
        gift = data.get('gift') is True
        try:
            total, seen = Decimal(str(data.get('total'))), Decimal(str(data.get('seen')))
        except ArithmeticError:
            raise ValueError('Enter an amount.') from None
        if not total.is_finite() or not seen.is_finite() or total < 0 or total != round(total, 2):
            raise ValueError('Enter an amount.')
        with db() as (conn, cur):
            row = owned(cur, uid, debt_id)
            if not row:
                return missing()
            if row['returned'] != seen or (row['closed'] or '') != (data.get('closed') or ''):
                return jsonify(error='This has already changed. Please look again.'), 409
            if total > row['amount']:
                raise ValueError('That is more than what was left.')
            closed = 'gift' if gift else 'even' if total == row['amount'] else None
            cur.execute('UPDATE debts SET returned=%s,closed=%s,closed_on=%s,updated_at=NOW() WHERE id=%s RETURNING *', (total, closed, closed and local_today(cur, uid), debt_id))
            row = cur.fetchone()
            conn.commit()
        return jsonify(debt=debt_dict(row))
