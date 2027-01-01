"""Places someone has asked to take them, and how far each has come. A no is kept without a count and without a colour."""
from contextlib import contextmanager
from datetime import date, datetime, time, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

KEPT = 300
STAGES = ('ready', 'sent', 'called', 'yes', 'no')
OPEN = ('ready', 'sent', 'called')


def words(value, longest):
    value = ' '.join(value.split()) if isinstance(value, str) else ''
    if len(value) > longest:
        raise ValueError('Keep the name shorter.')
    return value


def shown(row):
    return {'id': row['id'], 'place': row['place'], 'role': row['role'], 'stage': row['stage'], 'day': row['day'] and row['day'].isoformat(),
            'at': row['at'] and row['at'].strftime('%H:%M'), 'sent_on': row['sent_on'] and row['sent_on'].isoformat(),
            'moved_on': row['moved_on'].isoformat(), 'note': row['note'], 'remind': row['remind']}


def load(cur, uid):
    """What is still in the air comes first, and within it whatever has the nearest day."""
    cur.execute('''SELECT * FROM applications WHERE user_id=%s ORDER BY stage IN ('yes','no'),day IS NULL,day,moved_on DESC,id DESC''', (uid,))
    return [shown(row) for row in cur.fetchall()]


def nearest(cur, uid, today):
    """For Today: a last date or an interview within three days."""
    cur.execute('''SELECT id,place,stage,day,at FROM applications WHERE user_id=%s AND stage IN ('ready','called') AND day BETWEEN %s AND %s
        ORDER BY day,at NULLS LAST,id LIMIT 1''', (uid, today, today + timedelta(days=3)))
    row = cur.fetchone()
    return row and {'id': row['id'], 'place': row['place'], 'stage': row['stage'], 'days': (row['day'] - today).days, 'at': row['at'] and row['at'].strftime('%H:%M')}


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

    def fields(today):
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the details.')
        place, role, note, stage = words(data.get('place'), 80), words(data.get('role'), 80), words(data.get('note'), 300), data.get('stage', 'sent')
        if not place:
            raise ValueError('Say where you are applying.')
        if stage not in STAGES or data.get('remind', True) not in (True, False):
            raise ValueError('Check the details.')
        try:
            day = date.fromisoformat(data['day']) if data.get('day') else None
            sent = date.fromisoformat(data['sent_on']) if data.get('sent_on') else None
            at = time.fromisoformat(data['at']) if data.get('at') else None
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        if at and at.tzinfo or day and not today - timedelta(days=800) <= day <= today + timedelta(days=800) or sent and not today - timedelta(days=800) <= sent <= today:
            raise ValueError('Choose a valid date.')
        # A day means something only while it is waited for: the last date to send it, or the day they called for.
        if stage not in ('ready', 'called'):
            day = None
        if stage == 'ready':
            sent = None
        elif stage == 'sent':
            sent = sent or today
        return data, {'place': place, 'role': role, 'stage': stage, 'day': day, 'at': at if day and stage == 'called' else None, 'sent_on': sent, 'note': note, 'remind': data.get('remind', True)}

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    def ring(cur, uid, row):
        """One alert, on the evening before. The name of the place is never in it."""
        due = row['remind'] and row['day'] and row['stage'] in ('ready', 'called')
        alerts.put(cur, uid, 'chance', row['id'], row['place'], alerts.moment(row['day'] - timedelta(days=1), 19, alerts.zone_of(cur, uid)) if due else None)

    def change(cur, uid, number, new, today):
        cur.execute('''UPDATE applications SET place=%(place)s,role=%(role)s,day=%(day)s,at=%(at)s,sent_on=%(sent_on)s,note=%(note)s,remind=%(remind)s,
            moved_on=CASE WHEN stage=%(stage)s THEN moved_on ELSE %(today)s END,stage=%(stage)s,updated_at=NOW() WHERE id=%(id)s AND user_id=%(uid)s RETURNING *''', {**new, 'today': today, 'id': number, 'uid': uid})
        row = cur.fetchone()
        if row:
            ring(cur, uid, row)
        return row

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/applications', methods=['GET', 'POST'])
    @private
    def applications_list(uid):
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if request.method == 'GET':
                return jsonify(today=today.isoformat(), applications=load(cur, uid))
            data, new = fields(today)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT * FROM applications WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row, before = cur.fetchone(), None
            if not row and data.get('news') is True:
                # "TCS said yes" is about the one already in the air, when there is exactly one of that name.
                cur.execute("SELECT * FROM applications WHERE user_id=%s AND LOWER(place)=LOWER(%s) AND stage IN ('ready','sent','called') LIMIT 2", (uid, new['place']))
                same = cur.fetchall()
                if len(same) == 1:
                    before = same[0]
                    row = change(cur, uid, before['id'], {**new, 'place': before['place'], 'role': new['role'] or before['role'], 'note': before['note'], 'remind': before['remind'],
                                                          'sent_on': before['sent_on'] or new['sent_on']}, today)
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM applications WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= KEPT:
                    raise ValueError('That is the most Swasthi can keep here. Remove an old one first.')
                cur.execute('''INSERT INTO applications(user_id,client_id,place,role,stage,day,at,sent_on,moved_on,note,remind)
                    VALUES(%(uid)s,%(client_id)s,%(place)s,%(role)s,%(stage)s,%(day)s,%(at)s,%(sent_on)s,%(today)s,%(note)s,%(remind)s) RETURNING *''', {**new, 'uid': uid, 'client_id': client_id, 'today': today})
                row = cur.fetchone()
                ring(cur, uid, row)
            conn.commit()
            return jsonify(application=shown(row), before=before and shown(before)), 201

    @app.route('/api/applications/<int:number>', methods=['PUT', 'DELETE'])
    @private
    def applications_one(uid, number):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM applications WHERE id=%s AND user_id=%s RETURNING id', (number, uid))
                if not cur.fetchone():
                    return missing()
                alerts.put(cur, uid, 'chance', number, '', None)
                conn.commit()
                return jsonify(ok=True)
            today = local_today(cur, uid)
            row = change(cur, uid, number, fields(today)[1], today)
            if not row:
                return missing()
            conn.commit()
            return jsonify(application=shown(row))
