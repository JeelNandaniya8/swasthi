"""The few people someone wants to stay close to. The person decides who, how often, and says when they talked."""
import re
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID
from zoneinfo import ZoneInfo

from flask import jsonify, request

import alerts

LIMIT, HOUR, BIRTHDAY_HOUR = 20, 18, 9


def next_birthday(birthday, start):
    """The first one on or after start. Someone born on 29 February is remembered on the 28th in other years."""
    month, day = int(birthday[:2]), int(birthday[3:])
    for year in (start.year, start.year + 1):
        try:
            found = date(year, month, day)
        except ValueError:
            found = date(year, 2, 28)
        if found >= start:
            return found


def birthday_moment(birthday, zone, now):
    at = alerts.moment(next_birthday(birthday, now.astimezone(zone).date()), BIRTHDAY_HOUR, zone)
    return at if at > now else alerts.moment(next_birthday(birthday, now.astimezone(zone).date() + timedelta(days=1)), BIRTHDAY_HOUR, zone)


def next_year(cur, now):
    """Move birthday alerts that have had their day to the next one."""
    cur.execute('''SELECT r.id,r.next_run_at,p.birthday,COALESCE(w.timezone,'Asia/Kolkata') AS zone FROM reminders r JOIN people p ON p.id=r.source_id
        LEFT JOIN workspace_preferences w ON w.user_id=p.user_id
        WHERE r.kind='birthday' AND r.active AND r.next_run_at<%s AND p.birthday IS NOT NULL LIMIT 200''', (now - timedelta(days=1),))
    for row in cur.fetchall():
        cur.execute('UPDATE reminders SET next_run_at=%s WHERE id=%s AND next_run_at=%s',
                    (birthday_moment(row['birthday'], ZoneInfo(row['zone']), now), row['id'], row['next_run_at']))


def clean(data, today):
    name = data.get('name')
    name = ' '.join(name.split()) if isinstance(name, str) else ''
    if not 1 <= len(name) <= 80:
        raise ValueError('Write a name of up to 80 characters.')
    phone = data.get('phone') or ''
    phone = re.sub(r'[\s().-]', '', phone) if isinstance(phone, str) else 'x'
    if phone and not re.fullmatch(r'\+?[0-9]{3,15}', phone):
        raise ValueError('Check the phone number, or leave it empty.')
    every = data.get('every_days')
    if type(every) is not int or not 1 <= every <= 365:
        raise ValueError('Choose how often you want to talk.')
    try:
        since = date.fromisoformat(data.get('since'))
    except (TypeError, ValueError):
        raise ValueError('Choose when you last talked.') from None
    if since > today or since.year < 1950:
        raise ValueError('Choose when you last talked.')
    birthday = data.get('birthday') or None
    if birthday is not None:
        try:
            if not re.fullmatch(r'[0-9]{2}-[0-9]{2}', birthday):
                raise ValueError
            date.fromisoformat('2024-' + birthday)
        except (TypeError, ValueError):
            raise ValueError('Check the day and month of the birthday.') from None
    return name, phone, every, since, birthday


def person_dict(row, today):
    last = max(row['since'], row['talked'] or row['since'])
    due = max(last + timedelta(days=row['every_days']), row['quiet_until'] or last)
    birthday_in = (next_birthday(row['birthday'], today) - today).days if row['birthday'] else None
    if birthday_in == 0 and row['talked'] != today and not (row['quiet_until'] and row['quiet_until'] > today):
        due = min(due, today)
    return {'id': row['id'], 'name': row['name'], 'phone': row['phone'], 'every_days': row['every_days'], 'since': row['since'].isoformat(),
            'last': last.isoformat(), 'days': (today - last).days, 'due': not row['paused'] and due <= today, 'due_on': due.isoformat(),
            'paused': row['paused'], 'birthday': row['birthday'], 'birthday_in': birthday_in, 'talked_today': row['talked'] == today, 'asked': row['asked']}


ROWS = '''SELECT p.*,(SELECT MAX(talked_on) FROM person_talks t WHERE t.person_id=p.id) AS talked,
    ARRAY(SELECT s.question FROM stories s WHERE s.person_id=p.id AND s.question<>'')::text[] AS asked FROM people p WHERE p.user_id=%s'''


def load(cur, uid, today):
    cur.execute(ROWS + ' ORDER BY p.paused,p.id', (uid,))
    return sorted((person_dict(row, today) for row in cur.fetchall()), key=lambda p: (p['paused'], not (p['due'] and p['birthday_in'] == 0), p['due_on'], p['id']))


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
            raise ValueError('Check these details.')
        return data

    def local(cur, uid):
        zone = alerts.zone_of(cur, uid)
        return zone, datetime.now(timezone.utc).astimezone(zone).date()

    def lock(cur, uid):
        # Alert days are chosen across all of someone's people, so changes run one at a time.
        cur.execute('SELECT pg_advisory_xact_lock(83,%s)', (uid,))

    def owned(cur, uid, person_id, today):
        cur.execute(ROWS + ' AND p.id=%s', (uid, person_id))
        row = cur.fetchone()
        return row and person_dict(row, today)

    def schedule(cur, uid, person, zone, today):
        at = None
        if not person['paused']:
            first = max(date.fromisoformat(person['due_on']), today)
            at = alerts.moment(alerts.free_day(cur, uid, person['id'], first, HOUR, zone), HOUR, zone)
        alerts.put(cur, uid, 'person', person['id'], person['name'], at)
        remember = person['birthday'] and not person['paused']
        alerts.put(cur, uid, 'birthday', person['id'], person['name'], birthday_moment(person['birthday'], zone, datetime.now(timezone.utc)) if remember else None)

    @app.route('/api/people', methods=['GET', 'POST'])
    @private
    def people(uid):
        with db() as (conn, cur):
            zone, today = local(cur, uid)
            if request.method == 'GET':
                return jsonify(people=load(cur, uid, today), today=today.isoformat())
            data = body()
            name, phone, every, since, birthday = clean(data, today)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check these details.') from None
            lock(cur, uid)
            cur.execute('SELECT id FROM people WHERE user_id=%s AND client_id=%s', (uid, client_id))
            row, known = cur.fetchone(), False
            if not row and data.get('same') is True:
                # A name said in passing is the person already here, not a second one. The list itself may hold two Rameshs.
                cur.execute('SELECT id FROM people WHERE user_id=%s AND LOWER(name)=LOWER(%s) ORDER BY id LIMIT 1', (uid, name))
                row = cur.fetchone()
                known = bool(row)
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM people WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('Keep this list to the people closest to you. It holds 20.')
                cur.execute('INSERT INTO people(user_id,client_id,name,phone,every_days,since,birthday) VALUES(%s,%s,%s,%s,%s,%s,%s) RETURNING id',
                            (uid, client_id, name, phone, every, since, birthday))
                row = cur.fetchone()
                schedule(cur, uid, owned(cur, uid, row['id'], today), zone, today)
            person = owned(cur, uid, row['id'], today)
            conn.commit()
        return jsonify(person=person, known=known), 201

    @app.route('/api/people/<int:person_id>', methods=['PATCH', 'DELETE'])
    @private
    def person(uid, person_id):
        with db() as (conn, cur):
            zone, today = local(cur, uid)
            lock(cur, uid)
            current = owned(cur, uid, person_id, today)
            if not current:
                return jsonify(error='This person is no longer on your list.'), 404
            if request.method == 'DELETE':
                for kind in ('person', 'birthday'):
                    alerts.put(cur, uid, kind, person_id, '', None)
                # What they told stays, under the name they had here.
                cur.execute('UPDATE stories SET who=%s WHERE person_id=%s AND user_id=%s', (current['name'], person_id, uid))
                cur.execute('DELETE FROM people WHERE id=%s AND user_id=%s', (person_id, uid))
                conn.commit()
                return jsonify(ok=True)
            data = {**current, **body()}
            name, phone, every, since, birthday = clean(data, today)
            if type(data['paused']) is not bool:
                raise ValueError('Check these details.')
            cur.execute('UPDATE people SET name=%s,phone=%s,every_days=%s,since=%s,birthday=%s,paused=%s,quiet_until=NULL,updated_at=NOW() WHERE id=%s',
                        (name, phone, every, since, birthday, data['paused'], person_id))
            current = owned(cur, uid, person_id, today)
            schedule(cur, uid, current, zone, today)
            conn.commit()
        return jsonify(person=current)

    @app.post('/api/people/<int:person_id>/talk')
    @private
    def talk(uid, person_id):
        """answer: 'talked', 'undo' (today only) or 'later' (ask again in two days)."""
        answer = body().get('answer')
        if answer not in ('talked', 'undo', 'later'):
            raise ValueError('Check these details.')
        with db() as (conn, cur):
            zone, today = local(cur, uid)
            lock(cur, uid)
            if not owned(cur, uid, person_id, today):
                return jsonify(error='This person is no longer on your list.'), 404
            if answer == 'talked':
                cur.execute('INSERT INTO person_talks(person_id,user_id,talked_on) VALUES(%s,%s,%s) ON CONFLICT DO NOTHING', (person_id, uid, today))
            elif answer == 'undo':
                cur.execute('DELETE FROM person_talks WHERE person_id=%s AND talked_on=%s', (person_id, today))
            cur.execute('UPDATE people SET quiet_until=%s,updated_at=NOW() WHERE id=%s', (today + timedelta(days=2) if answer == 'later' else None, person_id))
            current = owned(cur, uid, person_id, today)
            schedule(cur, uid, current, zone, today)
            conn.commit()
        return jsonify(person=current)
