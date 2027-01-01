"""Bills with a next due date and their own payment history. Swasthi records payments; it never makes them."""
import calendar
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

LIMIT = 200


def next_due(due, day, repeats):
    """The same day next month or year, or the last day when that month is shorter."""
    if repeats == 'once':
        return None
    year, month = (due.year + 1, due.month) if repeats == 'yearly' else (due.year + due.month // 12, due.month % 12 + 1)
    return date(year, month, min(day, calendar.monthrange(year, month)[1]))


def clean(data):
    title = data.get('title')
    title = ' '.join(title.split()) if isinstance(title, str) else ''
    if not 1 <= len(title) <= 120:
        raise ValueError('Give the bill a name of up to 120 characters.')
    amount = data.get('amount')
    if amount in (None, ''):
        amount = None
    else:
        try:
            amount = Decimal(str(amount))
        except InvalidOperation:
            raise ValueError('Enter a valid amount, or leave it empty.') from None
        if not amount.is_finite() or not 0 < amount < 10**10 or amount != round(amount, 2):
            raise ValueError('Enter a valid amount, or leave it empty.')
    try:
        due = date.fromisoformat(data.get('due_date'))
    except (TypeError, ValueError):
        raise ValueError('Choose a valid due date.') from None
    if not 2000 <= due.year <= 2100:
        raise ValueError('Choose a valid due date.')
    if data.get('repeats') not in ('once', 'monthly', 'yearly'):
        raise ValueError('Choose how often the bill repeats.')
    remind = data.get('remind_days')
    if remind is not None and (type(remind) is not int or remind not in (0, 1, 3, 7)):
        raise ValueError('Choose when to be alerted.')
    return title, amount, due, data['repeats'], remind


def bill_dict(row):
    return {'id': row['id'], 'title': row['title'], 'amount': None if row['amount'] is None else str(row['amount']),
            'due_date': row['due_date'].isoformat(), 'repeats': row['repeats'], 'remind_days': row['remind_days']}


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

    def body():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the bill details.')
        return data

    def owned(cur, uid, bill_id):
        cur.execute('SELECT * FROM bills WHERE id=%s AND user_id=%s FOR UPDATE', (bill_id, uid))
        return cur.fetchone()

    def schedule(cur, uid, row):
        at = None
        if row['active'] and row['remind_days'] is not None:
            at = alerts.moment(row['due_date'] - timedelta(days=row['remind_days']), 9, alerts.zone_of(cur, uid))
        alerts.put(cur, uid, 'bill', row['id'], row['title'], at)

    missing = lambda: (jsonify(error='This bill no longer exists.'), 404)

    @app.route('/api/bills', methods=['GET', 'POST'])
    @private
    def bills(uid):
        with db() as (conn, cur):
            if request.method == 'POST':
                data = body()
                title, amount, due, repeats, remind = clean(data)
                try:
                    client_id = str(UUID(str(data.get('client_id'))))
                except ValueError:
                    raise ValueError('Check the bill details.') from None
                cur.execute('SELECT * FROM bills WHERE user_id=%s AND client_id=%s', (uid, client_id))
                row = cur.fetchone()
                if not row:
                    cur.execute('SELECT COUNT(*) AS n FROM bills WHERE user_id=%s AND active', (uid,))
                    if cur.fetchone()['n'] >= LIMIT:
                        raise ValueError('You have reached the limit for saved bills.')
                    cur.execute('''INSERT INTO bills(user_id,client_id,title,amount,due_date,due_day,repeats,remind_days) VALUES(%s,%s,%s,%s,%s,%s,%s,%s)
                        ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING *''',
                                (uid, client_id, title, amount, due, 31 if data.get('month_end') is True and repeats == 'monthly' and (due + timedelta(days=1)).day == 1 else due.day, repeats, remind))
                    row = cur.fetchone()
                    schedule(cur, uid, row)
                conn.commit()
                return jsonify(bill=bill_dict(row)), 201
            today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
            cur.execute('SELECT * FROM bills WHERE user_id=%s AND active ORDER BY due_date,id', (uid,))
            rows = [bill_dict(row) for row in cur.fetchall()]
            cur.execute('''SELECT p.bill_id,p.due_date,p.amount,p.paid_at,b.title,
                p.due_date=(SELECT MAX(due_date) FROM bill_payments latest WHERE latest.bill_id=p.bill_id) AS latest
                FROM bill_payments p JOIN bills b ON b.id=p.bill_id WHERE p.user_id=%s ORDER BY p.paid_at DESC,p.id DESC LIMIT 24''', (uid,))
            paid = [{'bill_id': row['bill_id'], 'title': row['title'], 'due_date': row['due_date'].isoformat(),
                     'amount': None if row['amount'] is None else str(row['amount']), 'paid_at': row['paid_at'].isoformat(),
                     'latest': row['latest']} for row in cur.fetchall()]
        return jsonify(bills=rows, paid=paid, today=today.isoformat())

    @app.route('/api/bills/<int:bill_id>', methods=['PATCH', 'DELETE'])
    @private
    def bill(uid, bill_id):
        with db() as (conn, cur):
            row = owned(cur, uid, bill_id)
            if not row:
                return missing()
            if request.method == 'DELETE':
                alerts.put(cur, uid, 'bill', bill_id, '', None)
                cur.execute('DELETE FROM bills WHERE id=%s AND user_id=%s', (bill_id, uid))
                conn.commit()
                return jsonify(ok=True)
            title, amount, due, repeats, remind = clean({**bill_dict(row), **body()})
            cur.execute('SELECT MAX(due_date) AS paid FROM bill_payments WHERE bill_id=%s', (bill_id,))
            paid = cur.fetchone()['paid']
            if paid and due <= paid:
                raise ValueError('That date is already paid. Choose a later one.')
            # An unchanged date keeps its own day, so the 31st returns after a short month.
            day = row['due_day'] if due == row['due_date'] else due.day
            cur.execute('UPDATE bills SET title=%s,amount=%s,due_date=%s,due_day=%s,repeats=%s,remind_days=%s,updated_at=NOW() WHERE id=%s RETURNING *',
                        (title, amount, due, day, repeats, remind, bill_id))
            row = cur.fetchone()
            schedule(cur, uid, row)
            conn.commit()
        return jsonify(bill=bill_dict(row))

    @app.post('/api/bills/<int:bill_id>/payment')
    @private
    def pay(uid, bill_id):
        """Record or undo one payment. The due date names the period, so a repeated tap cannot pay the next one."""
        data = body()
        try:
            due = date.fromisoformat(data.get('due_date'))
        except (TypeError, ValueError):
            raise ValueError('Choose a valid due date.') from None
        if type(data.get('paid')) is not bool:
            raise ValueError('Check the bill details.')
        with db() as (conn, cur):
            row = owned(cur, uid, bill_id)
            if not row:
                return missing()
            cur.execute('SELECT due_date FROM bill_payments WHERE bill_id=%s ORDER BY due_date DESC LIMIT 1', (bill_id,))
            last = cur.fetchone()
            cur.execute('SELECT 1 FROM bill_payments WHERE bill_id=%s AND due_date=%s', (bill_id, due))
            recorded = cur.fetchone() is not None
            if data['paid'] and not recorded:
                if due != row['due_date'] or not row['active']:
                    return jsonify(error='This bill changed. Check its date and try again.'), 409
                cur.execute('INSERT INTO bill_payments(bill_id,user_id,due_date,amount) VALUES(%s,%s,%s,%s)', (bill_id, uid, due, row['amount']))
                upcoming = next_due(due, row['due_day'], row['repeats'])
                cur.execute('UPDATE bills SET due_date=%s,active=%s,updated_at=NOW() WHERE id=%s', (upcoming or due, upcoming is not None, bill_id))
            elif not data['paid'] and recorded:
                if due != last['due_date']:
                    return jsonify(error='Undo the newest payment first.'), 409
                cur.execute('DELETE FROM bill_payments WHERE bill_id=%s AND due_date=%s', (bill_id, due))
                cur.execute('UPDATE bills SET due_date=%s,active=TRUE,updated_at=NOW() WHERE id=%s', (due, bill_id))
            schedule(cur, uid, owned(cur, uid, bill_id))
            conn.commit()
        return jsonify(ok=True)
