"""What runs out: how much there is, how fast it goes, and so the day it ends. Swasthi only counts; it never says how much to use."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import ROUND_FLOOR, Decimal, InvalidOperation
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

LIMIT = 200
MOST = Decimal(99999)
CENT = Decimal('0.01')
# Nobody plans further than this. It also keeps every date inside the calendar.
FAR = 3650


def amount_of(value, least):
    try:
        found = Decimal(str(value).strip())
    except InvalidOperation:
        raise ValueError('Check the number and try again.') from None
    if isinstance(value, bool) or not found.is_finite() or found != round(found, 2) or not least <= found <= MOST:
        raise ValueError('Check the number and try again.')
    return found


def clean(data):
    def words(name, longest):
        value = data.get(name)
        value = ' '.join(value.split()) if isinstance(value, str) else ''
        if len(value) > longest:
            raise ValueError('Keep the name shorter.')
        return value
    name, unit = words('name', 80), words('unit', 20)
    if not name:
        raise ValueError('Say what it is.')
    amount, used = amount_of(data.get('amount'), CENT), amount_of(data.get('used'), CENT)
    every, remind = data.get('every_days'), data.get('remind_days')
    if type(every) is not int or every not in (1, 7, 30) or remind is not None and (type(remind) is not int or remind not in (1, 3, 7, 14)):
        raise ValueError('Check the details.')
    return name, unit, amount, used, every, remind


def ends(row):
    """The last day there is enough for. When there is not enough even for one day, it is the day before it was counted."""
    return row['counted_on'] + timedelta(days=min(FAR, int((row['amount'] * row['every_days'] / row['used']).to_integral_value(ROUND_FLOOR))) - 1)


def left(row, today):
    """What should be there this morning, before anything is used today."""
    gone = row['used'] * max(0, (today - row['counted_on']).days) / row['every_days']
    return max(Decimal(0), row['amount'] - gone).quantize(CENT)


def plain(value):
    return format(value.normalize(), 'f')


def supply_dict(row, today):
    end = ends(row)
    return {'id': row['id'], 'name': row['name'], 'unit': row['unit'], 'left': plain(left(row, today)), 'filled': plain(row['filled']), 'bought': plain(row['bought'] or row['filled']), 'used': plain(row['used']),
            'every_days': row['every_days'], 'remind_days': row['remind_days'], 'ends_on': end.isoformat(), 'days': (end - today).days + 1, 'counted_on': row['counted_on'].isoformat()}


# The same day in SQL, for pages that only need the date.
ENDS = f'(counted_on+LEAST({FAR},FLOOR(amount*every_days/used))::int-1)'


def load(cur, uid, today):
    """Soonest to end first."""
    cur.execute('SELECT * FROM supplies WHERE user_id=%s', (uid,))
    return sorted((supply_dict(row, today) for row in cur.fetchall()), key=lambda item: (item['ends_on'], item['id']))


def register(app, b):
    import bring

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

    def ring(cur, uid, row):
        """One alert before it ends. When that day has already passed, the next morning is still in time."""
        at = None
        if row['remind_days'] is not None:
            zone, end = alerts.zone_of(cur, uid), ends(row)
            now = datetime.now(timezone.utc)
            day = end - timedelta(days=row['remind_days'])
            while day <= end and alerts.moment(day, 9, zone) <= now:
                day += timedelta(days=1)
            at = alerts.moment(day, 9, zone) if day <= end else None
        alerts.put(cur, uid, 'supply', row['id'], row['name'], at)

    def owned(cur, uid, supply_id):
        cur.execute('SELECT * FROM supplies WHERE id=%s AND user_id=%s FOR UPDATE', (supply_id, uid))
        return cur.fetchone()

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/supplies', methods=['GET', 'POST'])
    @private
    def supply_list(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                return jsonify(supplies=load(cur, uid, local_today(cur, uid)))
            data = details()
            name, unit, amount, used, every, remind = clean(data)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            today = local_today(cur, uid)
            cur.execute('SELECT * FROM supplies WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM supplies WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('''INSERT INTO supplies(user_id,client_id,name,unit,amount,filled,bought,used,every_days,counted_on,remind_days) VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING *''', (uid, client_id, name, unit, amount, amount, amount, used, every, today, remind))
                row = cur.fetchone()
                ring(cur, uid, row)
            conn.commit()
        return jsonify(supply=supply_dict(row, today)), 201

    @app.route('/api/supplies/<int:supply_id>', methods=['PUT', 'DELETE'])
    @private
    def supply_one(uid, supply_id):
        with db() as (conn, cur):
            row = owned(cur, uid, supply_id)
            if not row:
                return missing()
            if request.method == 'DELETE':
                alerts.put(cur, uid, 'supply', supply_id, '', None)
                cur.execute('DELETE FROM supplies WHERE id=%s AND user_id=%s', (supply_id, uid))
                conn.commit()
                return jsonify(ok=True)
            # What is written now is what was counted now.
            data = details()
            name, unit, amount, used, every, remind = clean(data)
            today = local_today(cur, uid)
            # Taking back a purchase also brings back how full the jar once was, and what is usually bought.
            filled, bought = (amount_of(data[key], CENT) if data.get(key) is not None else None for key in ('filled', 'bought'))
            cur.execute('''UPDATE supplies SET name=%s,unit=%s,amount=%s,filled=GREATEST(%s,COALESCE(%s,CASE WHEN counted_on=%s THEN %s ELSE filled END)),
                bought=COALESCE(%s,CASE WHEN counted_on=%s AND bought=filled THEN %s ELSE bought END),used=%s,every_days=%s,counted_on=%s,remind_days=%s,updated_at=NOW() WHERE id=%s RETURNING *''',
                        (name, unit, amount, amount, filled, today, amount, bought, today, amount, used, every, today, remind, supply_id))
            row = cur.fetchone()
            ring(cur, uid, row)
            if type(data.get('brought')) is int:
                bring.reopen(cur, uid, data['brought'])
            conn.commit()
        return jsonify(supply=supply_dict(row, today))

    @app.post('/api/supplies/<int:supply_id>/gone')
    @private
    def supply_gone(uid, supply_id):
        """The jar is empty, whatever the count said."""
        with db() as (conn, cur):
            if not owned(cur, uid, supply_id):
                return missing()
            today = local_today(cur, uid)
            cur.execute('UPDATE supplies SET amount=0,counted_on=%s,updated_at=NOW() WHERE id=%s RETURNING *', (today, supply_id))
            row = cur.fetchone()
            ring(cur, uid, row)
            conn.commit()
        return jsonify(supply=supply_dict(row, today))

    @app.post('/api/supplies/<int:supply_id>/more')
    @private
    def supply_more(uid, supply_id):
        """More was bought. It is added to what is left. The page says what it saw, so a second press adds nothing."""
        data = details()
        added = amount_of(data.get('amount'), CENT)
        with db() as (conn, cur):
            row = owned(cur, uid, supply_id)
            if not row:
                return missing()
            today = local_today(cur, uid)
            if data.get('ends_on') != ends(row).isoformat():
                return jsonify(error='This has already changed. Please look again.'), 409
            total = left(row, today) + added
            if total > MOST:
                raise ValueError('Check the number and try again.')
            cur.execute('UPDATE supplies SET amount=%s,filled=%s,bought=%s,counted_on=%s,updated_at=NOW() WHERE id=%s RETURNING *', (total, total, added, today, supply_id))
            row = cur.fetchone()
            ring(cur, uid, row)
            brought = bring.brought_by_name(cur, uid, row['name'])
            conn.commit()
        return jsonify(supply=supply_dict(row, today), brought=brought)
