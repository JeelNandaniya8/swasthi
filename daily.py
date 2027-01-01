"""What comes to a home every day: milk, the paper, a helper. Only the days that were different are written, and the month adds itself up.

Swasthi never cuts anyone's pay. For a monthly pay it says how many days were missed, and leaves the sum to the people."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from functools import wraps
from uuid import UUID, uuid4

from flask import jsonify, request

import alerts
import money
from together import read_all

LIMIT = 40
BACK = 12
CENT = Decimal('0.01')


def first_of(day):
    return day.replace(day=1)


def after(month):
    return (month + timedelta(days=32)).replace(day=1)


def before(month, count):
    for _ in range(count):
        month = first_of(month - timedelta(days=1))
    return month


def number(value, least, most):
    try:
        found = Decimal(str(value).strip())
    except InvalidOperation:
        raise ValueError('Check the number and try again.') from None
    if isinstance(value, bool) or not found.is_finite() or found != round(found, 2) or not least <= found <= most:
        raise ValueError('Check the number and try again.')
    return found


def plain(value):
    return format(value.normalize(), 'f')


def sunday_first(day):
    return day.isoweekday() % 7


def clean(data):
    def words(name, longest):
        value = data.get(name)
        value = ' '.join(value.split()) if isinstance(value, str) else ''
        if len(value) > longest:
            raise ValueError('Keep the name shorter.')
        return value
    name, unit, monthly, rest = words('name', 60), words('unit', 20), data.get('monthly'), data.get('rest_days')
    if not name:
        raise ValueError('Say what it is.')
    if type(monthly) is not bool or not isinstance(rest, list) or any(type(one) is not int or not 0 <= one <= 6 for one in rest) or len(set(rest)) > 6:
        raise ValueError('Check the details.')
    return name, '' if monthly else unit, monthly, sorted(set(rest)), Decimal(1) if monthly else number(data.get('usual'), CENT, 9999), number(data.get('rate'), 0, 999999)


def month_of(value):
    try:
        found = date.fromisoformat(f'{value}-01') if isinstance(value, str) and len(value) == 7 else None
    except ValueError:
        found = None
    if not found:
        raise ValueError('Choose a valid date.')
    return found


def terms_on(terms, day):
    """The amount and the price that hold on a day. A day before the first of them takes the first."""
    held = [one for one in terms if one['from_day'] <= day]
    return held[-1] if held else terms[0]


def account(comer, terms, marks, month, today):
    """One month of one comer: each day, and what it all adds up to until today."""
    last, days, count, total, away, came = after(month) - timedelta(days=1), [], Decimal(0), Decimal(0), 0, 0
    day = max(month, comer['began_on'])
    while day <= min(last, comer['ended_on'] or last):
        term, mark = terms_on(terms, day), marks.get(day)
        rests = sunday_first(day) in comer['rest_days']
        usual = Decimal(0) if rests else term['usual']
        amount = usual if mark is None else mark
        days.append({'day': day.isoformat(), 'amount': plain(amount), 'usual': plain(usual), 'marked': mark is not None, 'rests': rests})
        if day <= today:
            count, came = count + amount, came + (amount > 0)
            away += amount == 0 and not rests
            if not comer['monthly']:
                total += amount * term['rate']
        day += timedelta(days=1)
    if comer['monthly'] and days:
        total = terms_on(terms, date.fromisoformat(days[-1]['day']))['rate']
    return {'month': month.isoformat()[:7], 'days': days, 'count': plain(count), 'came': came, 'away': away, 'total': str(total.quantize(CENT))}


def load(cur, uid, today, month=None):
    """Everyone who comes, each with one month and with the oldest month that is over and not yet settled."""
    month, now = month or first_of(today), first_of(today)
    since = min(month, before(now, BACK))
    mine = 'SELECT id FROM daily_comers WHERE user_id=%s'
    comers, terms, marks, paid = read_all(cur, [
        ('SELECT * FROM daily_comers WHERE user_id=%s ORDER BY id', (uid,)),
        (f'SELECT * FROM daily_terms WHERE comer_id IN ({mine}) ORDER BY comer_id,from_day', (uid,)),
        (f'SELECT * FROM daily_marks WHERE comer_id IN ({mine}) AND day>=%s', (uid, since)),
        (f'SELECT * FROM daily_paid WHERE comer_id IN ({mine}) AND month>=%s', (uid, since))])
    found = []
    for comer in comers:
        own_terms = [one for one in terms if one['comer_id'] == comer['id']]
        own_marks = {one['day']: one['amount'] for one in marks if one['comer_id'] == comer['id']}
        settled = {one['month']: one for one in paid if one['comer_id'] == comer['id']}
        due, at = None, max(before(now, BACK), first_of(comer['began_on']))
        # Someone who has stopped coming can be settled with before the month is over.
        while at < now or at == now and comer['ended_on'] and comer['ended_on'] <= today:
            if comer['ended_on'] and at > comer['ended_on']:
                break
            if at not in settled:
                sum_up = account(comer, own_terms, own_marks, at, today)
                if Decimal(sum_up['total']) > 0:
                    due = {key: sum_up[key] for key in ('month', 'total', 'count', 'came', 'away')}
                    break
            at = after(at)
        if comer['ended_on'] and not due and (month > first_of(comer['ended_on']) or month in settled and month == now):
            continue
        term, done = terms_on(own_terms, today), settled.get(month)
        found.append({'id': comer['id'], 'name': comer['name'], 'unit': comer['unit'], 'monthly': comer['monthly'], 'rest_days': comer['rest_days'], 'began_on': comer['began_on'].isoformat(),
                      'ended_on': comer['ended_on'] and comer['ended_on'].isoformat(), 'usual': plain(term['usual']), 'rate': str(term['rate']), 'due': due,
                      'paid': done and {'amount': str(done['amount']), 'on': done['paid_on'].isoformat()}, **account(comer, own_terms, own_marks, month, today)})
    return found


# The one whose last month is over and not yet settled, for the small line on Today.
UNSETTLED = '''SELECT c.id,c.name FROM daily_comers c WHERE c.user_id=%s AND c.began_on<%s AND (c.ended_on IS NULL OR c.ended_on>=%s)
    AND NOT EXISTS(SELECT 1 FROM daily_paid p WHERE p.comer_id=c.id AND p.month=%s) AND EXISTS(SELECT 1 FROM daily_terms t WHERE t.comer_id=c.id AND t.rate>0) ORDER BY c.id LIMIT 1'''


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

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    def owned(cur, uid, comer_id):
        cur.execute('SELECT * FROM daily_comers WHERE id=%s AND user_id=%s FOR UPDATE', (comer_id, uid))
        return cur.fetchone()

    def one(cur, uid, comer_id, today, month=None):
        return next((item for item in load(cur, uid, today, month) if item['id'] == comer_id), None)

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/daily', methods=['GET', 'POST'])
    @private
    def daily_list(uid):
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if request.method == 'GET':
                month = month_of(request.args['month']) if request.args.get('month') else first_of(today)
                if not before(first_of(today), BACK) <= month <= first_of(today):
                    raise ValueError('Choose a valid date.')
                return jsonify(today=today.isoformat(), month=month.isoformat()[:7], comers=load(cur, uid, today, month))
            data = details()
            name, unit, monthly, rest, usual, rate = clean(data)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            if data.get('since') not in ('month', 'today'):
                raise ValueError('Check the details.')
            began = first_of(today) if data['since'] == 'month' else today
            cur.execute('SELECT COUNT(*) AS n FROM daily_comers WHERE user_id=%s AND client_id<>%s', (uid, client_id))
            if cur.fetchone()['n'] >= LIMIT:
                raise ValueError('You have reached the limit for saved entries.')
            cur.execute('''INSERT INTO daily_comers(user_id,client_id,name,unit,monthly,rest_days,began_on) VALUES(%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING id''', (uid, client_id, name, unit, monthly, rest, began))
            comer_id = cur.fetchone()['id']
            cur.execute('INSERT INTO daily_terms(comer_id,from_day,usual,rate) SELECT %s,%s,%s,%s WHERE NOT EXISTS(SELECT 1 FROM daily_terms WHERE comer_id=%s)', (comer_id, began, usual, rate, comer_id))
            conn.commit()
            return jsonify(comer=one(cur, uid, comer_id, today)), 201

    @app.route('/api/daily/<int:comer_id>', methods=['PUT', 'DELETE'])
    @private
    def daily_one(uid, comer_id):
        with db() as (conn, cur):
            row = owned(cur, uid, comer_id)
            if not row:
                return missing()
            if request.method == 'DELETE':
                cur.execute('DELETE FROM daily_comers WHERE id=%s', (comer_id,))
                conn.commit()
                return jsonify(ok=True)
            data = details()
            name, unit, monthly, rest, usual, rate = clean(data)
            if monthly != row['monthly'] or data.get('since') not in ('month', 'today'):
                raise ValueError('Check the details.')
            today = local_today(cur, uid)
            start = max(row['began_on'], first_of(today) if data['since'] == 'month' else today)
            cur.execute('UPDATE daily_comers SET name=%s,unit=%s,rest_days=%s,updated_at=NOW() WHERE id=%s', (name, unit, rest, comer_id))
            cur.execute('SELECT usual,rate FROM daily_terms WHERE comer_id=%s ORDER BY from_day DESC LIMIT 1', (comer_id,))
            held = cur.fetchone()
            if data['since'] == 'month' or (held['usual'], held['rate']) != (usual, rate):
                cur.execute('DELETE FROM daily_terms WHERE comer_id=%s AND from_day>=%s', (comer_id, start))
                cur.execute('INSERT INTO daily_terms(comer_id,from_day,usual,rate) VALUES(%s,%s,%s,%s)', (comer_id, start, usual, rate))
            conn.commit()
            return jsonify(comer=one(cur, uid, comer_id, today))

    @app.post('/api/daily/<int:comer_id>/mark')
    @private
    def daily_mark(uid, comer_id):
        """A day that was different. Nothing in place of an amount makes it a usual day again."""
        data = details()
        try:
            day = date.fromisoformat(data.get('day'))
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        amount = None if data.get('amount') is None else number(data['amount'], 0, 9999)
        with db() as (conn, cur):
            row = owned(cur, uid, comer_id)
            if not row:
                return missing()
            today = local_today(cur, uid)
            if not max(row['began_on'], before(first_of(today), BACK)) <= day <= min(row['ended_on'] or date.max, after(after(first_of(today))) - timedelta(days=1)):
                raise ValueError('Choose a valid date.')
            cur.execute('SELECT 1 FROM daily_paid WHERE comer_id=%s AND month=%s', (comer_id, first_of(day)))
            if cur.fetchone():
                raise ValueError('This month is already settled.')
            cur.execute('SELECT amount FROM daily_marks WHERE comer_id=%s AND day=%s', (comer_id, day))
            old = cur.fetchone()
            if amount is None:
                cur.execute('DELETE FROM daily_marks WHERE comer_id=%s AND day=%s', (comer_id, day))
            else:
                cur.execute('INSERT INTO daily_marks(comer_id,day,amount) VALUES(%s,%s,%s) ON CONFLICT(comer_id,day) DO UPDATE SET amount=EXCLUDED.amount', (comer_id, day, amount))
            conn.commit()
            return jsonify(comer=one(cur, uid, comer_id, today, min(first_of(day), first_of(today))), was=old and plain(old['amount']))

    @app.route('/api/daily/<int:comer_id>/stop', methods=['POST', 'DELETE'])
    @private
    def daily_stop(uid, comer_id):
        """It no longer comes. Today is the last day, and what is owed stays until it is settled."""
        with db() as (conn, cur):
            row = owned(cur, uid, comer_id)
            if not row:
                return missing()
            today = local_today(cur, uid)
            cur.execute('UPDATE daily_comers SET ended_on=%s,updated_at=NOW() WHERE id=%s', (today if request.method == 'POST' else None, comer_id))
            conn.commit()
        return jsonify(ok=True)

    @app.route('/api/daily/<int:comer_id>/paid', methods=['POST', 'DELETE'])
    @private
    def daily_paid(uid, comer_id):
        """A month is settled. What was paid is money that went out, and taking it back takes that away too."""
        data = details()
        month = month_of(data.get('month'))
        with db() as (conn, cur):
            row = owned(cur, uid, comer_id)
            if not row:
                return missing()
            today = local_today(cur, uid)
            if request.method == 'DELETE':
                cur.execute('DELETE FROM daily_paid WHERE comer_id=%s AND month=%s RETURNING entry_id', (comer_id, month))
                gone = cur.fetchone()
                if gone and gone['entry_id']:
                    cur.execute('DELETE FROM money_entries WHERE id=%s AND user_id=%s', (gone['entry_id'], uid))
                conn.commit()
                return jsonify(comer=one(cur, uid, comer_id, today))
            amount = number(data.get('amount'), 0, 9999999)
            if not max(first_of(row['began_on']), before(first_of(today), BACK)) <= month <= first_of(today):
                raise ValueError('Choose a valid date.')
            cur.execute('SELECT 1 FROM daily_paid WHERE comer_id=%s AND month=%s', (comer_id, month))
            if not cur.fetchone():
                entry = money.write(cur, uid, str(uuid4()), 'spent', amount, row['name'], today) if amount else None
                cur.execute('INSERT INTO daily_paid(comer_id,month,amount,entry_id,paid_on) VALUES(%s,%s,%s,%s,%s)', (comer_id, month, amount, entry, today))
            conn.commit()
            return jsonify(comer=one(cur, uid, comer_id, today)), 201
