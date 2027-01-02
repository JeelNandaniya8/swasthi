"""What today can hold: the money a person has, less the bills on the way, divided over the days it must last.

Nothing here can enter a bank. The person says what they have and what they spent, or brings a statement file (statement.py)."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import ROUND_FLOOR, Decimal, InvalidOperation
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
from bills import next_due
from together import read_all, together

LONGEST = 366
ENTRY_LIMIT = 5000
RUPEE = Decimal(1)


def amount_of(value):
    try:
        amount = Decimal(str(value))
    except InvalidOperation:
        raise ValueError('Enter an amount.') from None
    if isinstance(value, bool) or not amount.is_finite() or not 0 < amount < 10**10 or amount != round(amount, 2):
        raise ValueError('Enter an amount.')
    return amount


def client_id_of(data):
    try:
        return str(UUID(str(data.get('client_id'))))
    except ValueError:
        raise ValueError('Check the money details.') from None


def bill_dates(bill, last):
    """Every unpaid date of one bill up to and including the last day, late ones too."""
    due, dates = bill['due_date'], []
    while due and due <= last and len(dates) < 400:
        dates.append(due)
        due = next_due(due, bill['due_day'], bill['repeats'])
    return dates


def plan(left, spent_today, kept, days):
    """Today's share is fixed by the morning, so spending changes what is left of it and never the share itself.

    A share is rounded down to a whole rupee: a promise that is a little small is kinder than one that is a little large."""
    share = ((left + spent_today - kept) / days).quantize(RUPEE, ROUND_FLOOR)
    if share < 0:
        share = Decimal(0)
    later = None
    if days > 1:
        # Money saved today is carried on; money overspent today is shared by all the days after it.
        later = max(Decimal(0), ((left - kept - max(Decimal(0), share - spent_today)) / (days - 1)).quantize(RUPEE, ROUND_FLOOR))
    return {'share': share, 'today_left': share - spent_today, 'later': later, 'short': max(Decimal(0), kept - left)}


def state(cur, uid, today):
    """The current period with everything the page and Today need, or None."""
    cur.execute('SELECT * FROM money_periods WHERE user_id=%s ORDER BY id DESC LIMIT 1', (uid,))
    period = cur.fetchone()
    if not period:
        return None
    cur.execute('''SELECT COALESCE(SUM(amount) FILTER (WHERE kind='came'),0) AS came,COALESCE(SUM(amount) FILTER (WHERE kind='spent'),0) AS spent,
        COALESCE(SUM(amount) FILTER (WHERE kind='spent' AND happened_on=%s),0) AS today,
        (SELECT COALESCE(SUM(amount),0) FROM bill_payments WHERE user_id=%s AND paid_at>=%s) AS paid,
        (SELECT COALESCE(SUM(amount),0) FROM dream_moves WHERE user_id=%s AND created_at>=%s) AS aside FROM money_entries WHERE user_id=%s AND period_id=%s''',
        (today, uid, period['created_at'], uid, period['created_at'], uid, period['id']))
    sums = cur.fetchone()
    # A bill paid after the person counted their money has already left it, and so has what they put aside for a dream.
    left = period['amount'] + sums['came'] - sums['spent'] - sums['paid'] - sums['aside']
    base = {'id': period['id'], 'starts_on': period['starts_on'].isoformat(), 'ends_on': period['ends_on'].isoformat(),
            'amount': str(period['amount']), 'left': str(left), 'aside': str(sums['aside']), 'over': period['ends_on'] < today}
    if base['over']:
        return base
    cur.execute('SELECT title,amount,due_date,due_day,repeats FROM bills WHERE user_id=%s AND active AND due_date<=%s ORDER BY due_date,id', (uid, period['ends_on']))
    due = [(day, bill['title'], bill['amount']) for bill in cur.fetchall() for day in bill_dates(bill, period['ends_on'])]
    kept = sum((amount for _, _, amount in due if amount is not None), Decimal(0))
    days = (period['ends_on'] - today).days + 1
    numbers = plan(left, sums['today'], kept, days)
    return {**base, 'days': days, 'kept': str(kept), 'unknown': sum(amount is None for _, _, amount in due), 'spent_today': str(sums['today']),
            **{name: None if value is None else str(value) for name, value in numbers.items()},
            'bills': [{'title': title, 'amount': str(amount), 'due_date': day.isoformat()} for day, title, amount in sorted(due, key=lambda item: item[0]) if amount is not None][:40]}


def write(cur, uid, client_id, kind, amount, note, day):
    """One line of money, in the period its day belongs to."""
    cur.execute('SELECT COUNT(*) AS n FROM money_entries WHERE user_id=%s', (uid,))
    if cur.fetchone()['n'] >= ENTRY_LIMIT:
        raise ValueError('You have reached the limit for saved entries.')
    cur.execute('SELECT id,starts_on,ends_on FROM money_periods WHERE user_id=%s ORDER BY id DESC LIMIT 1', (uid,))
    period = cur.fetchone()
    inside = period and period['starts_on'] <= day <= period['ends_on']
    cur.execute('''INSERT INTO money_entries(user_id,period_id,client_id,kind,amount,note,happened_on) VALUES(%s,%s,%s,%s,%s,%s,%s)
        ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING id''', (uid, period['id'] if inside else None, client_id, kind, amount, note, day))
    return cur.fetchone()['id']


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
            raise ValueError('Check the money details.')
        return data

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.get('/api/money')
    @private
    def money(uid):
        with db() as (_, cur):
            today = local_today(cur, uid)
            # The month that is going on and the two before it, each name once.
            since = (today.replace(day=1) - timedelta(days=45)).replace(day=1)
            now, (entries, spent, where) = together(cur, lambda c: state(c, uid, today), lambda c: read_all(c, [
                ('SELECT id,kind,amount,note,happened_on FROM money_entries WHERE user_id=%s ORDER BY happened_on DESC,id DESC LIMIT 60', (uid,)),
                ("""SELECT happened_on,SUM(amount) AS spent FROM money_entries WHERE user_id=%s AND kind='spent'
                    AND period_id=(SELECT MAX(id) FROM money_periods WHERE user_id=%s) GROUP BY happened_on ORDER BY happened_on""", (uid, uid)),
                ("""SELECT * FROM (SELECT date_trunc('month',happened_on)::date AS month,MIN(note) AS note,SUM(amount) AS amount,COUNT(*) AS many,
                    SUM(SUM(amount)) OVER (PARTITION BY date_trunc('month',happened_on)::date) AS whole,
                    ROW_NUMBER() OVER (PARTITION BY date_trunc('month',happened_on)::date ORDER BY SUM(amount) DESC,MIN(note)) AS place
                    FROM money_entries WHERE user_id=%s AND kind='spent' AND happened_on>=%s GROUP BY 1,lower(note)) names
                    WHERE place<=8 ORDER BY month DESC,place""", (uid, since))]))
        months = {}
        for row in where:
            month = months.setdefault(row['month'].isoformat(), {'month': row['month'].isoformat(), 'whole': str(row['whole']), 'names': []})
            month['names'].append({'note': row['note'], 'amount': str(row['amount']), 'many': row['many']})
        entries = [{'id': row['id'], 'kind': row['kind'], 'amount': str(row['amount']), 'note': row['note'], 'day': row['happened_on'].isoformat()} for row in entries]
        days = {row['happened_on'].isoformat(): str(row['spent']) for row in spent}
        return jsonify(today=today.isoformat(), period=now, entries=entries, days=days, where=list(months.values()))

    @app.post('/api/money/period')
    @private
    def begin(uid):
        data = body()
        amount, client_id = amount_of(data.get('amount')), client_id_of(data)
        try:
            ends = date.fromisoformat(data.get('ends_on'))
        except (TypeError, ValueError):
            raise ValueError('Choose until when it must last.') from None
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if not today <= ends <= today + timedelta(days=LONGEST):
                raise ValueError('Choose a date from today up to one year ahead.')
            cur.execute('INSERT INTO money_periods(user_id,client_id,amount,starts_on,ends_on) VALUES(%s,%s,%s,%s,%s) ON CONFLICT(user_id,client_id) DO NOTHING', (uid, client_id, amount, today, ends))
            conn.commit()
            now = state(cur, uid, today)
        return jsonify(period=now), 201

    @app.delete('/api/money/period/<int:period_id>')
    @private
    def unsay(uid, period_id):
        """Takes back the newest count. What was written since then returns to the count before it."""
        with db() as (conn, cur):
            cur.execute('SELECT id,starts_on,ends_on FROM money_periods WHERE user_id=%s ORDER BY id DESC LIMIT 2 FOR UPDATE', (uid,))
            rows = cur.fetchall()
            if rows and rows[0]['id'] == period_id:
                before = rows[1] if len(rows) > 1 else None
                if before:
                    cur.execute('UPDATE money_entries SET period_id=%s WHERE user_id=%s AND period_id=%s AND happened_on BETWEEN %s AND %s',
                                (before['id'], uid, period_id, before['starts_on'], before['ends_on']))
                cur.execute('DELETE FROM money_periods WHERE id=%s AND user_id=%s', (period_id, uid))
                conn.commit()
        return jsonify(ok=True)

    def told(data):
        amount, note = amount_of(data.get('amount')), data.get('note')
        note = ' '.join(note.split()) if isinstance(note, str) else ''
        if len(note) > 80:
            raise ValueError('Keep the note under 80 characters.')
        try:
            return amount, note, date.fromisoformat(data.get('day'))
        except (TypeError, ValueError):
            raise ValueError('Check the money details.') from None

    @app.post('/api/money/entries')
    @private
    def enter(uid):
        data = body()
        amount, note, day = told(data)
        client_id = client_id_of(data)
        if data.get('kind') not in ('spent', 'came'):
            raise ValueError('Check the money details.')
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if not today - timedelta(days=31) <= day <= today:
                raise ValueError('Choose a day in the last month.')
            entry = write(cur, uid, client_id, data['kind'], amount, note, day)
            conn.commit()
        return jsonify(id=entry), 201

    @app.put('/api/money/entries/<int:entry_id>')
    @private
    def correct(uid, entry_id):
        """A wrong sum, name or day is put right in its place. Money that went out never becomes money that came in."""
        amount, note, day = told(body())
        with db() as (conn, cur):
            today = local_today(cur, uid)
            cur.execute('''SELECT e.happened_on,e.period_id,p.starts_on,p.ends_on FROM money_entries e LEFT JOIN money_periods p ON p.id=e.period_id
                WHERE e.id=%s AND e.user_id=%s FOR UPDATE OF e''', (entry_id, uid))
            was = cur.fetchone()
            if not was:
                return jsonify(error='This is no longer here.'), 404
            period = was['period_id']
            if day != was['happened_on']:
                if not today - timedelta(days=31) <= day <= today:
                    raise ValueError('Choose a day in the last month.')
                # It stays in its own count while the new day is inside it, and otherwise belongs to the count of that day.
                if not (period and was['starts_on'] <= day <= was['ends_on']):
                    cur.execute('SELECT id,starts_on,ends_on FROM money_periods WHERE user_id=%s ORDER BY id DESC LIMIT 1', (uid,))
                    now = cur.fetchone()
                    period = now['id'] if now and now['starts_on'] <= day <= now['ends_on'] else None
            cur.execute('UPDATE money_entries SET amount=%s,note=%s,happened_on=%s,period_id=%s WHERE id=%s AND user_id=%s', (amount, note, day, period, entry_id, uid))
            conn.commit()
        return jsonify(ok=True)

    @app.delete('/api/money/entries/<int:entry_id>')
    @private
    def forget(uid, entry_id):
        with db() as (conn, cur):
            cur.execute('DELETE FROM money_entries WHERE id=%s AND user_id=%s', (entry_id, uid))
            conn.commit()
        return jsonify(ok=True)
