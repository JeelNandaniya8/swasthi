"""People who look after each other. Each one chooses what the other may see, and can stop at any time.

There is no tracking here: no location, no last seen, no history. A light is lit only by the person themselves."""
from contextlib import contextmanager
from datetime import datetime, time, timedelta, timezone
from functools import wraps

from flask import jsonify, request

import alerts
import bring
import supplies

LIMIT = 12
SHARES = ('light', 'bills', 'home', 'supplies', 'bring', 'health')
REST = timedelta(days=30)
AHEAD = timedelta(days=31)

MINE = '''SELECT t.*,u.name AS other_name,CASE WHEN t.owner_user_id=%(uid)s THEN t.contact_user_id ELSE t.owner_user_id END AS other_id,
    o.email AS owner_email,me.light AS my_light,me.bills AS my_bills,me.home AS my_home,me.supplies AS my_supplies,me.bring AS my_bring,me.health AS my_health,
    their.light AS their_light,their.bills AS their_bills,their.home AS their_home,their.supplies AS their_supplies,their.bring AS their_bring,their.health AS their_health
    FROM trusted_contacts t JOIN users o ON o.id=t.owner_user_id JOIN users self ON self.id=%(uid)s
    LEFT JOIN users u ON u.id=CASE WHEN t.owner_user_id=%(uid)s THEN t.contact_user_id ELSE t.owner_user_id END
    LEFT JOIN family_shares me ON me.contact_id=t.id AND me.user_id=%(uid)s
    LEFT JOIN family_shares their ON their.contact_id=t.id AND their.user_id<>%(uid)s
    WHERE (t.owner_user_id=%(uid)s OR (t.status='accepted' AND t.contact_user_id=%(uid)s) OR (t.status='pending' AND t.invited_email=self.email))'''


def state_of(row, uid):
    """An unanswered and a refused invitation look the same to the one who asked."""
    return 'close' if row['status'] == 'accepted' else 'invited' if row['owner_user_id'] == uid else 'asked'


def choices(row, whose):
    return {name: bool(row[f'{whose}_{name}']) for name in SHARES}


def load(cur, uid, zone, now):
    cur.execute(MINE + ' ORDER BY t.id LIMIT 60', {'uid': uid})
    rows = cur.fetchall()
    cur.execute('SELECT * FROM family_thoughts WHERE from_user=%s OR to_user=%s', (uid, uid))
    thoughts = {(row['contact_id'], row['from_user'] == uid): row for row in cur.fetchall()}
    cur.execute('SELECT * FROM family_lights WHERE user_id=ANY(%s)', ([uid, *(row['other_id'] for row in rows if row['status'] == 'accepted')],))
    lit = {row['user_id']: light_dict(row, zone, now) for row in cur.fetchall()}
    people = []
    for row in rows:
        state = state_of(row, uid)
        close = state == 'close'
        got, sent = thoughts.get((row['id'], False)), thoughts.get((row['id'], True))
        theirs = choices(row, 'their') if close else dict.fromkeys(SHARES, False)
        people.append({'id': row['id'], 'state': state, 'name': row['other_name'] if state != 'invited' else '',
                       'email': row['invited_email'] if state == 'invited' else row['owner_email'] if state == 'asked' else '',
                       'mine': choices(row, 'my'), 'theirs': theirs, 'light': lit.get(row['other_id']) if theirs['light'] else None,
                       'thought': bool(close and got and not got['seen_at']),
                       'sent_today': bool(close and sent and same_day(sent['sent_at'], now, zone))})
    return people, lit.get(uid)


def same_day(at, now, zone):
    return at.astimezone(zone).date() == now.astimezone(zone).date()


def light_dict(row, zone, now):
    return {'at': row['lit_at'].isoformat(), 'days': (now.astimezone(zone).date() - row['lit_at'].astimezone(zone).date()).days, 'words': row['words']}


def summary(cur, uid, zone):
    people, mine = load(cur, uid, zone, datetime.now(timezone.utc))
    return {'people': sum(p['state'] == 'close' for p in people), 'asked': sum(p['state'] == 'asked' for p in people),
            'thoughts': sum(p['thought'] for p in people), 'lit': sum(bool(p['light'] and p['light']['days'] == 0) for p in people),
            'mine': bool(mine and mine['days'] == 0)}


def kind_hour(zone, now):
    """A thought reaches a phone between 8 in the morning and 9 at night, never in someone's sleep."""
    local = now.astimezone(zone)
    if time(8) <= local.time() < time(21):
        return now + timedelta(minutes=1)
    return alerts.moment(local.date() + timedelta(days=local.hour >= 21), 8, zone)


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

    def chosen(data):
        picked = data.get('share')
        # A page that was open before this choice existed does not know it, and then it stays off.
        picked = {'supplies': False, 'bring': False, **picked} if isinstance(picked, dict) else picked
        if not isinstance(picked, dict) or set(picked) != set(SHARES) or any(type(value) is not bool for value in picked.values()):
            raise ValueError('Check the details.')
        return picked

    def owned(cur, uid, contact_id):
        cur.execute(MINE + ' AND t.id=%(id)s FOR UPDATE OF t', {'uid': uid, 'id': contact_id})
        return cur.fetchone()

    def keep(cur, uid, contact_id, picked):
        cur.execute('''INSERT INTO family_shares(contact_id,user_id,light,bills,home,supplies,bring,health) VALUES(%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT(contact_id,user_id) DO UPDATE SET light=EXCLUDED.light,bills=EXCLUDED.bills,home=EXCLUDED.home,supplies=EXCLUDED.supplies,bring=EXCLUDED.bring,health=EXCLUDED.health''',
                    (contact_id, uid, *(picked[name] for name in SHARES)))

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/family', methods=['GET', 'POST'])
    @private
    def family_circle(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                people, mine = load(cur, uid, alerts.zone_of(cur, uid), datetime.now(timezone.utc))
                return jsonify(people=people, light=mine)
            data = details()
            picked = chosen(data)
            email = str(data.get('email') or '').strip().lower()
            cur.execute('SELECT email FROM users WHERE id=%s FOR UPDATE', (uid,))
            own_email = cur.fetchone()['email']
            if not b['EMAIL_RE'].match(email) or len(email) > 200 or email == own_email:
                raise ValueError('Enter a different valid email address.')
            # When they have already asked, there is nothing to send: this person only has to answer.
            cur.execute('''SELECT t.id,t.status FROM trusted_contacts t JOIN users u ON u.id=t.owner_user_id
                WHERE u.email=%s AND ((t.status='pending' AND t.invited_email=%s) OR (t.status='accepted' AND t.contact_user_id=%s))''', (email, own_email, uid))
            known = cur.fetchone()
            if known:
                return jsonify(id=known['id'], waiting=known['status'] == 'pending')
            cur.execute('SELECT * FROM trusted_contacts WHERE owner_user_id=%s AND invited_email=%s FOR UPDATE', (uid, email))
            row = cur.fetchone()
            now = datetime.now(timezone.utc)
            if not row:
                cur.execute('SELECT COUNT(*) AS n FROM trusted_contacts WHERE owner_user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LIMIT:
                    raise ValueError('You have reached the limit for saved entries.')
                limited = b['limited']('trusted_contact_invite', str(uid), 10, 1440)
                if limited:
                    return limited
                cur.execute('''INSERT INTO trusted_contacts(owner_user_id,invited_email,status,allow_tasks,allow_reminders,created_at,updated_at)
                    VALUES(%s,%s,'pending',FALSE,FALSE,%s,%s) RETURNING *''', (uid, email, now, now))
                row = cur.fetchone()
            elif row['status'] == 'declined' and row['updated_at'] < now - REST:
                # Someone who said no is left in peace for a month before they can be asked again.
                cur.execute("UPDATE trusted_contacts SET status='pending',contact_user_id=NULL,updated_at=%s WHERE id=%s", (now, row['id']))
            if row['status'] != 'accepted':
                keep(cur, uid, row['id'], picked)
            conn.commit()
        return jsonify(id=row['id'], waiting=False), 201

    @app.route('/api/family/<int:contact_id>', methods=['PUT', 'DELETE'])
    @private
    def family_person(uid, contact_id):
        """PUT keeps what this person lets the other see. For someone who was asked, it is also the yes."""
        with db() as (conn, cur):
            row = owned(cur, uid, contact_id)
            if not row:
                return missing()
            state, now = state_of(row, uid), datetime.now(timezone.utc)
            if request.method == 'DELETE':
                cur.execute("DELETE FROM reminders WHERE kind='family' AND source_id IN (SELECT id FROM family_thoughts WHERE contact_id=%s)", (contact_id,))
                if state == 'asked':
                    cur.execute("UPDATE trusted_contacts SET status='declined',updated_at=%s WHERE id=%s", (now, contact_id))
                else:
                    cur.execute('DELETE FROM trusted_contacts WHERE id=%s', (contact_id,))
                conn.commit()
                return jsonify(ok=True)
            keep(cur, uid, contact_id, chosen(details()))
            if state == 'asked':
                cur.execute("UPDATE trusted_contacts SET status='accepted',contact_user_id=%s,updated_at=%s WHERE id=%s", (uid, now, contact_id))
                cur.execute("DELETE FROM trusted_contacts WHERE owner_user_id=%s AND invited_email=%s AND id<>%s", (uid, row['owner_email'], contact_id))
            conn.commit()
        return jsonify(ok=True)

    @app.route('/api/family/light', methods=['PUT', 'DELETE'])
    @private
    def family_light(uid):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM family_lights WHERE user_id=%s', (uid,))
            else:
                said = details().get('words', '')
                said = ' '.join(said.split()) if isinstance(said, str) else None
                if said is None or len(said) > 120:
                    raise ValueError('Keep it under 120 characters.')
                cur.execute('''INSERT INTO family_lights(user_id,words) VALUES(%s,%s)
                    ON CONFLICT(user_id) DO UPDATE SET words=EXCLUDED.words,lit_at=NOW()''', (uid, said))
            conn.commit()
        return jsonify(ok=True)

    @app.post('/api/family/<int:contact_id>/thought')
    @private
    def family_thought(uid, contact_id):
        """One wordless hello a day for each person, so kindness never becomes noise."""
        with db() as (conn, cur):
            row = owned(cur, uid, contact_id)
            if not row or state_of(row, uid) != 'close':
                return missing()
            now, zone = datetime.now(timezone.utc), alerts.zone_of(cur, uid)
            cur.execute('SELECT sent_at FROM family_thoughts WHERE contact_id=%s AND from_user=%s', (contact_id, uid))
            last = cur.fetchone()
            if not last or not same_day(last['sent_at'], now, zone):
                cur.execute('''INSERT INTO family_thoughts(contact_id,from_user,to_user,sent_at) VALUES(%s,%s,%s,%s)
                    ON CONFLICT(contact_id,from_user) DO UPDATE SET sent_at=EXCLUDED.sent_at,seen_at=NULL RETURNING id''', (contact_id, uid, row['other_id'], now))
                alerts.put(cur, row['other_id'], 'family', cur.fetchone()['id'], 'Thinking of you', kind_hour(alerts.zone_of(cur, row['other_id']), now))
            conn.commit()
        return jsonify(ok=True)

    @app.post('/api/family/<int:contact_id>/seen')
    @private
    def family_seen(uid, contact_id):
        with db() as (conn, cur):
            cur.execute('UPDATE family_thoughts SET seen_at=NOW() WHERE contact_id=%s AND to_user=%s AND seen_at IS NULL RETURNING id', (contact_id, uid))
            row = cur.fetchone()
            if row:
                alerts.put(cur, uid, 'family', row['id'], '', None)
            conn.commit()
        return jsonify(ok=True)

    @app.get('/api/family/<int:contact_id>/shared')
    @private
    def family_shared(uid, contact_id):
        """Only what the other person has switched on, read at this moment. Amounts of money are never included."""
        with db() as (_, cur):
            row = owned(cur, uid, contact_id)
            if not row or state_of(row, uid) != 'close':
                return missing()
            theirs, other, found = choices(row, 'their'), row['other_id'], {}
            today = datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, other)).date()
            if theirs['bills']:
                cur.execute('SELECT title,due_date FROM bills WHERE user_id=%s AND active AND due_date<=%s ORDER BY due_date,id LIMIT 20', (other, today + AHEAD))
                found['bills'] = [{'title': item['title'], 'day': item['due_date'].isoformat(), 'days': (item['due_date'] - today).days} for item in cur.fetchall()]
            if theirs['home']:
                cur.execute('SELECT title,place,next_on FROM home_things WHERE user_id=%s ORDER BY next_on NULLS LAST,LOWER(title),id LIMIT 200', (other,))
                found['home'] = [{'title': item['title'], 'place': item['place'], 'day': item['next_on'] and item['next_on'].isoformat(),
                                  'days': item['next_on'] and (item['next_on'] - today).days} for item in cur.fetchall()]
            if theirs['supplies']:
                # Only what and when. How much someone takes in a day stays with them.
                found['supplies'] = [{'id': item['id'], 'title': item['name'], 'day': item['ends_on'], 'days': item['days'] - 1} for item in supplies.load(cur, other, today)[:30]]
            if theirs['bring']:
                found['bring'] = bring.waiting(cur, other)
            if theirs['health']:
                cur.execute('SELECT kind,value FROM body_facts WHERE user_id=%s', (other,))
                facts = {item['kind']: item['value'] for item in cur.fetchall()}
                cur.execute('''SELECT DISTINCT ON (kind) kind,value,second,meal,taken_at FROM body_readings WHERE user_id=%s ORDER BY kind,taken_at DESC,id DESC''', (other,))
                found['health'] = {'facts': facts, 'readings': [{'kind': item['kind'], 'value': format(item['value'].normalize(), 'f'), 'second': item['second'] is not None and format(item['second'].normalize(), 'f') or None,
                                   'meal': item['meal'], 'taken_at': item['taken_at'].isoformat()} for item in cur.fetchall()]}
        return jsonify(found)
