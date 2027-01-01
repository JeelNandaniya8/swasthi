"""Days away from home: what must come along, and what falls due behind one's back. Nothing here knows where anyone is."""
from contextlib import contextmanager
from datetime import date, datetime, time, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
import month
from together import read_all

KEPT, THINGS, LONGEST = 200, 40, 366
AHEAD = 5


def words(value, longest):
    value = ' '.join(value.split()) if isinstance(value, str) else ''
    if len(value) > longest:
        raise ValueError('Keep the name shorter.')
    return value


def trip_dict(row, things):
    return {'id': row['id'], 'place': row['place'], 'leaves_on': row['leaves_on'].isoformat(), 'back_on': row['back_on'].isoformat(),
            'leaves_at': row['leaves_at'] and row['leaves_at'].strftime('%H:%M'), 'ticket': row['ticket'], 'remind': row['remind'],
            'things': [{'id': one['id'], 'name': one['name'], 'done': one['done']} for one in things]}


def load(cur, uid, today):
    """Journeys that are not over, the nearest first."""
    rows, things = read_all(cur, [
        ('SELECT * FROM trips WHERE user_id=%s AND back_on>=%s ORDER BY leaves_on,id', (uid, today)),
        ('SELECT g.* FROM trip_things g JOIN trips t ON t.id=g.trip_id WHERE t.user_id=%s AND t.back_on>=%s ORDER BY g.id', (uid, today))])
    return [trip_dict(row, [one for one in things if one['trip_id'] == row['id']]) for row in rows]


def nearest(cur, uid, today):
    """For Today: a journey that has begun or begins within a week."""
    cur.execute('''SELECT t.id,t.place,t.leaves_on,t.back_on,(SELECT COUNT(*) FROM trip_things g WHERE g.trip_id=t.id AND NOT g.done) AS left
        FROM trips t WHERE t.user_id=%s AND t.back_on>=%s AND t.leaves_on<=%s ORDER BY t.leaves_on,t.id LIMIT 1''', (uid, today, today + timedelta(days=7)))
    row = cur.fetchone()
    return row and {'id': row['id'], 'place': row['place'], 'days': (row['leaves_on'] - today).days, 'back': (row['back_on'] - today).days, 'left': row['left']}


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

    def fields(data, today):
        place, ticket = words(data.get('place'), 80), words(data.get('ticket'), 120)
        if not place:
            raise ValueError('Say where you are going.')
        try:
            first, last = date.fromisoformat(data['leaves_on']), date.fromisoformat(data.get('back_on') or data['leaves_on'])
            at = time.fromisoformat(data['leaves_at']) if data.get('leaves_at') else None
        except (KeyError, TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        if last < first:
            raise ValueError('You cannot be back before you leave.')
        if last < today or first < today - timedelta(days=LONGEST) or last - first > timedelta(days=LONGEST) or first > today + timedelta(days=1100):
            raise ValueError('Choose days that are still to come.')
        if at and at.tzinfo or data.get('remind', True) not in (True, False):
            raise ValueError('Check the details.')
        return place, first, last, at, ticket, data.get('remind', True)

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    def ring(cur, uid, row):
        """One alert, on the evening before. The name of the place is never in it."""
        alerts.put(cur, uid, 'trip', row['id'], row['place'], alerts.moment(row['leaves_on'] - timedelta(days=1), 19, alerts.zone_of(cur, uid)) if row['remind'] else None)

    def whole(cur, uid, trip_id, today):
        return next((one for one in load(cur, uid, today) if one['id'] == trip_id), None)

    def put_things(cur, trip_id, names):
        if not isinstance(names, list) or len(names) > THINGS:
            raise ValueError('Check the details.')
        names = [name for name in (words(name, 80) for name in names) if name]
        cur.execute('SELECT COUNT(*) AS n FROM trip_things WHERE trip_id=%s', (trip_id,))
        if cur.fetchone()['n'] + len(names) > THINGS:
            raise ValueError('That is enough for one bag. Take something off first.')
        for name in names:
            cur.execute('INSERT INTO trip_things(trip_id,name) VALUES(%s,%s) ON CONFLICT(trip_id,LOWER(name)) DO NOTHING', (trip_id, name))

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/trips', methods=['GET', 'POST'])
    @private
    def trips_list(uid):
        with db() as (conn, cur):
            zone = alerts.zone_of(cur, uid)
            today = datetime.now(timezone.utc).astimezone(zone).date()
            if request.method == 'GET':
                found = load(cur, uid, today)
                near = found[:AHEAD]
                if near:
                    # What falls on those days is read from where it already lives.
                    first, last = max(today, date.fromisoformat(near[0]['leaves_on'])), max(date.fromisoformat(one['back_on']) for one in near)
                    all_days = [item for item in month.gather(cur, uid, first, last, zone, today) if item['kind'] != 'trip' and not item['quiet']]
                    for one in near:
                        one['meanwhile'] = [item for item in all_days if one['leaves_on'] <= item['day'] <= one['back_on']][:20]
                been, usual, facts, comers = read_all(cur, [
                    ('SELECT id,place,leaves_on,back_on FROM trips WHERE user_id=%s AND back_on<%s ORDER BY back_on DESC,id DESC LIMIT 12', (uid, today)),
                    # What was taken before is the best guess for the next time.
                    ('''SELECT MIN(g.name) AS name FROM trip_things g JOIN trips t ON t.id=g.trip_id WHERE t.user_id=%s AND t.back_on<%s
                        GROUP BY LOWER(g.name) ORDER BY COUNT(*) DESC,MAX(g.id) DESC LIMIT 12''', (uid, today)),
                    ("SELECT 1 AS any FROM body_facts WHERE user_id=%s AND kind='medicines' AND value<>''", (uid,)),
                    ('SELECT name FROM daily_comers WHERE user_id=%s AND ended_on IS NULL ORDER BY id LIMIT 3', (uid,))])
                return jsonify(today=today.isoformat(), trips=found, been=[{'id': row['id'], 'place': row['place'], 'leaves_on': row['leaves_on'].isoformat(), 'back_on': row['back_on'].isoformat()} for row in been],
                               usual=[row['name'] for row in usual], medicines=bool(facts), comers=[row['name'] for row in comers])
            data = details()
            place, first, last, at, ticket, remind = fields(data, today)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT id FROM trips WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row = cur.fetchone()
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM trips WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= KEPT:
                    raise ValueError('That is the most Swasthi can keep here. Remove an old one first.')
                cur.execute('INSERT INTO trips(user_id,client_id,place,leaves_on,back_on,leaves_at,ticket,remind) VALUES(%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *',
                            (uid, client_id, place, first, last, at, ticket, remind))
                row = cur.fetchone()
                put_things(cur, row['id'], data.get('things', []))
                ring(cur, uid, row)
            conn.commit()
            return jsonify(trip=whole(cur, uid, row['id'], today)), 201

    @app.route('/api/trips/<int:trip_id>', methods=['PUT', 'DELETE'])
    @private
    def trips_one(uid, trip_id):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM trips WHERE id=%s AND user_id=%s RETURNING id', (trip_id, uid))
                if not cur.fetchone():
                    return missing()
                alerts.put(cur, uid, 'trip', trip_id, '', None)
                conn.commit()
                return jsonify(ok=True)
            today = local_today(cur, uid)
            cur.execute('UPDATE trips SET place=%s,leaves_on=%s,back_on=%s,leaves_at=%s,ticket=%s,remind=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *',
                        (*fields(details(), today), trip_id, uid))
            row = cur.fetchone()
            if not row:
                return missing()
            ring(cur, uid, row)
            conn.commit()
            return jsonify(trip=whole(cur, uid, trip_id, today))

    @app.post('/api/trips/<int:trip_id>/things')
    @private
    def trip_things_add(uid, trip_id):
        with db() as (conn, cur):
            cur.execute('SELECT id FROM trips WHERE id=%s AND user_id=%s FOR UPDATE', (trip_id, uid))
            if not cur.fetchone():
                return missing()
            put_things(cur, trip_id, details().get('names'))
            conn.commit()
            return jsonify(trip=whole(cur, uid, trip_id, local_today(cur, uid))), 201

    @app.route('/api/trips/things/<int:thing_id>', methods=['PUT', 'DELETE'])
    @private
    def trip_things_one(uid, thing_id):
        mine = 'FROM trips t WHERE t.id=g.trip_id AND t.user_id=%s AND g.id=%s RETURNING g.id'
        with db() as (conn, cur):
            if request.method == 'PUT':
                done = details().get('done')
                if not isinstance(done, bool):
                    raise ValueError('Check the details.')
                cur.execute('UPDATE trip_things g SET done=%s ' + mine, (done, uid, thing_id))
            else:
                cur.execute('DELETE FROM trip_things g USING trips t WHERE t.id=g.trip_id AND t.user_id=%s AND g.id=%s RETURNING g.id', (uid, thing_id))
            if not cur.fetchone():
                return missing()
            conn.commit()
            return jsonify(ok=True)
