"""The house remembers: where a thing is kept, and when it next needs someone (gas, filter, warranty, passport)."""
import calendar
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

LIMIT = 300


def later(today, months, day):
    """The chosen day of the month, so many months from now. A short month gives its last day."""
    index = today.month - 1 + months
    year, month = today.year + index // 12, index % 12 + 1
    return date(year, month, min(day, calendar.monthrange(year, month)[1]))


def comes_back(row, due, today):
    """The next time after today. Months and days count from today, but a weekday someone chose stays that weekday."""
    if row['every_months']:
        return later(today, row['every_months'], today.day)
    days = row['every_days']
    if not days:
        return None
    if days % 7:
        return today + timedelta(days=days)
    return due + timedelta(days=days * max(1, (today - due).days // days + 1))


def clean(data):
    def words(name):
        value = data.get(name)
        value = ' '.join(value.split()) if isinstance(value, str) else ''
        if len(value) > 120:
            raise ValueError('Keep it under 120 characters.')
        return value
    title, place = words('title'), words('place')
    if not title:
        raise ValueError('Say what it is.')
    next_on = None
    if data.get('next_on'):
        try:
            next_on = date.fromisoformat(data['next_on'])
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        if not 2000 <= next_on.year <= 2100:
            raise ValueError('Choose a valid date.')
    months, days, remind = data.get('every_months'), data.get('every_days'), data.get('remind_days')
    if any(value is not None and (type(value) is not int or not 1 <= value <= most) for value, most in ((months, 24), (days, 365))) or (months and days) or (remind is not None and (type(remind) is not int or remind not in (0, 1, 7, 30))):
        raise ValueError('Check the details.')
    return title, place, next_on, months if next_on else None, days if next_on else None, remind if next_on else None


def thing_dict(row):
    return {'id': row['id'], 'title': row['title'], 'place': row['place'], 'next_on': row['next_on'] and row['next_on'].isoformat(),
            'every_months': row['every_months'], 'every_days': row['every_days'], 'remind_days': row['remind_days'], 'done_on': row['done_on'] and row['done_on'].isoformat()}


def soonest(cur, uid, today):
    cur.execute('SELECT title,next_on FROM home_things WHERE user_id=%s AND next_on IS NOT NULL ORDER BY next_on,id LIMIT 1', (uid,))
    row = cur.fetchone()
    return {'title': row['title'], 'days': (row['next_on'] - today).days} if row else None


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

    def owned(cur, uid, thing_id):
        cur.execute('SELECT * FROM home_things WHERE id=%s AND user_id=%s FOR UPDATE', (thing_id, uid))
        return cur.fetchone()

    def ring(cur, uid, row):
        at = None
        if row['next_on'] and row['remind_days'] is not None:
            at = alerts.moment(row['next_on'] - timedelta(days=row['remind_days']), 9, alerts.zone_of(cur, uid))
        alerts.put(cur, uid, 'home', row['id'], row['title'], at)

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)
    local_today = lambda cur, uid: datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.route('/api/home', methods=['GET', 'POST'])
    @private
    def home_things(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                cur.execute('SELECT * FROM home_things WHERE user_id=%s ORDER BY next_on NULLS LAST,LOWER(title),id', (uid,))
                things = [thing_dict(row) for row in cur.fetchall()]
                return jsonify(things=things, today=local_today(cur, uid).isoformat())
            data = details()
            title, place, next_on, months, days, remind = clean(data)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            cur.execute('SELECT * FROM home_things WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM home_things WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                cur.execute('''INSERT INTO home_things(user_id,client_id,title,place,next_on,next_day,every_months,every_days,remind_days) VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING *''',
                            (uid, client_id, title, place, next_on, next_on and next_on.day, months, days, remind))
                row = cur.fetchone()
                ring(cur, uid, row)
            conn.commit()
        return jsonify(thing=thing_dict(row)), 201

    @app.route('/api/home/<int:thing_id>', methods=['PATCH', 'DELETE'])
    @private
    def home_thing(uid, thing_id):
        with db() as (conn, cur):
            row = owned(cur, uid, thing_id)
            if not row:
                return missing()
            if request.method == 'DELETE':
                alerts.put(cur, uid, 'home', thing_id, '', None)
                cur.execute('DELETE FROM home_things WHERE id=%s AND user_id=%s', (thing_id, uid))
                conn.commit()
                return jsonify(ok=True)
            data = details()
            # A choice of months takes the place of days, also from a page that does not know about days yet.
            kept = {**thing_dict(row), **({'every_days': None} if data.get('every_months') else {})}
            title, place, next_on, months, days, remind = clean({**kept, **data})
            try:
                done_on = date.fromisoformat(data['done_on']) if data.get('done_on') else None if 'done_on' in data else row['done_on']
            except (TypeError, ValueError):
                raise ValueError('Choose a valid date.') from None
            # An unchanged date keeps its own day, so the 31st returns after a short month.
            day = row['next_day'] if next_on == row['next_on'] else next_on and next_on.day
            cur.execute('UPDATE home_things SET title=%s,place=%s,next_on=%s,next_day=%s,every_months=%s,every_days=%s,remind_days=%s,done_on=%s,updated_at=NOW() WHERE id=%s RETURNING *',
                        (title, place, next_on, day, months, days, remind, done_on, thing_id))
            row = cur.fetchone()
            ring(cur, uid, row)
            conn.commit()
        return jsonify(thing=thing_dict(row))

    @app.post('/api/home/<int:thing_id>/done')
    @private
    def home_done(uid, thing_id):
        """Taking care of it starts the next wait from today: a filter changed late is next changed later too."""
        expected = details().get('next_on')
        with db() as (conn, cur):
            row = owned(cur, uid, thing_id)
            if not row:
                return missing()
            if not row['next_on'] or row['next_on'].isoformat() != expected:
                return jsonify(error='This has already changed. Please look again.'), 409
            today = local_today(cur, uid)
            following = comes_back(row, row['next_on'], today)
            cur.execute('UPDATE home_things SET next_on=%s,next_day=%s,done_on=%s,updated_at=NOW() WHERE id=%s RETURNING *',
                        (following, following and (today.day if row['every_months'] else following.day), today, thing_id))
            row = cur.fetchone()
            ring(cur, uid, row)
            conn.commit()
        return jsonify(thing=thing_dict(row))
