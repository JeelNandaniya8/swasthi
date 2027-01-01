"""The house remembers: where a thing is kept, and when it next needs someone (gas, filter, warranty, passport)."""
import calendar
import re
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID, uuid4

from flask import jsonify, request

import alerts
import money

LIMIT, LINES = 300, 6000
KINDS = ('done', 'broke', 'fixed', 'km', 'plan')
FAR = 2_000_000
# Words for looking after something. "AC service" is the AC, and "Car insurance" is something else.
WORK = re.compile(r'(?:servic(?:e|ing)|servis|cleaning|repair(?:ing)?|maintenance|vaccin(?:e|ation)|rasi|oil change|સર્વિસ|રિપેર|રસી|सर्विस|रिपेयर|टीका)', re.I)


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


def life(cur, uid, today):
    """What has happened to each thing: if it is broken now, how far it has run, and when it was last looked after."""
    cur.execute("""SELECT t.id,t.km_next,COUNT(e.id) FILTER (WHERE e.kind IN ('done','fixed')) AS times,COALESCE(SUM(e.cost),0) AS cost,
        (ARRAY_AGG(e.kind ORDER BY e.day DESC,e.id DESC) FILTER (WHERE e.kind IN ('broke','fixed')))[1] AS state,
        MAX(e.day) FILTER (WHERE e.kind='broke') AS broke_on,
        (ARRAY_AGG(e.day ORDER BY e.day DESC,e.id DESC) FILTER (WHERE e.kind IN ('done','fixed')))[1] AS last_on,
        (ARRAY_AGG(e.words ORDER BY e.day DESC,e.id DESC) FILTER (WHERE e.kind IN ('done','fixed')))[1] AS last_words,
        (ARRAY_AGG(e.km ORDER BY e.day DESC,e.id DESC) FILTER (WHERE e.km IS NOT NULL AND e.kind<>'plan'))[1] AS km,
        MAX(e.day) FILTER (WHERE e.km IS NOT NULL AND e.kind<>'plan') AS km_on,
        (ARRAY_AGG(e.km ORDER BY e.day,e.id) FILTER (WHERE e.km IS NOT NULL AND e.kind<>'plan' AND e.day>=%s))[1] AS first_km,
        MIN(e.day) FILTER (WHERE e.km IS NOT NULL AND e.kind<>'plan' AND e.day>=%s) AS first_on
        FROM home_things t LEFT JOIN home_events e ON e.thing_id=t.id WHERE t.user_id=%s GROUP BY t.id""", (today - timedelta(days=400), today - timedelta(days=400), uid))
    return {row['id']: told(row, today) for row in cur.fetchall()}


def told(row, today):
    near = None
    if row['km_next'] and row['km'] and row['km'] < row['km_next'] and row['first_on'] and (row['km_on'] - row['first_on']).days >= 7 and row['km'] > row['first_km']:
        # The way it has been driven so far says about when it gets there. Nothing is said about a day too far to mean anything.
        days = (row['km_next'] - row['km']) * (row['km_on'] - row['first_on']).days / (row['km'] - row['first_km'])
        near = max(today, row['km_on'] + timedelta(days=round(days))).isoformat() if days <= 730 else None
    return {'broke_on': row['broke_on'].isoformat() if row['state'] == 'broke' else None, 'times': row['times'], 'cost': str(row['cost']), 'km': row['km'], 'km_on': row['km_on'] and row['km_on'].isoformat(),
            'km_next': row['km_next'], 'km_near': near, 'last_on': row['last_on'] and row['last_on'].isoformat(), 'last_words': row['last_words'] or ''}


def event_dict(row):
    return {'id': row['id'], 'thing_id': row['thing_id'], 'kind': row['kind'], 'words': row['words'], 'cost': row['cost'] and str(row['cost']), 'km': row['km'], 'day': row['day'].isoformat()}


def happened(data, today):
    """One line of a thing's life, checked."""
    kind, said, km, cost = data.get('kind'), data.get('words', ''), data.get('km'), data.get('cost')
    said = ' '.join(said.split()) if isinstance(said, str) else ''
    if kind not in KINDS or (km is not None and (type(km) is not int or not 1 <= km <= FAR)) or (kind in ('km', 'plan') and km is None):
        raise ValueError('Check the details.')
    if len(said) > 80:
        raise ValueError('Keep it under 80 characters.')
    cost = money.amount_of(cost) if cost not in (None, '') and kind in ('done', 'fixed') else None
    try:
        day = date.fromisoformat(data['day']) if data.get('day') else today
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not 1990 <= day.year or day > today:
        raise ValueError('Choose a day up to today.')
    return kind, said, cost, km, day


def same_thing(cur, uid, title):
    """The thing with this name and, when there is one, the work that comes round for it: "AC" and "AC service"."""
    from answers import named
    names = re.findall(r"[^\W_]+(?:[^\W_]|[\u0900-\u0dff])*", title.lower())[:6]
    if not names:
        return None, None
    where, values = named('title', names)
    cur.execute(f'SELECT * FROM home_things WHERE user_id=%s{where} ORDER BY id FOR UPDATE', (uid, *values))
    rows = cur.fetchall()
    plain = [row for row in rows if len(row['title'].split()) == len(title.split())]
    work = [row for row in rows if row not in plain and WORK.search(row['title']) and len(WORK.sub(' ', row['title']).split()) <= len(title.split()) + 1]
    exact = [row for row in plain if row['title'].lower() == title.lower()] or plain
    return exact[0] if len(exact) == 1 or exact and exact[0]['title'].lower() == title.lower() else None, work[0] if len(work) == 1 else None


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
                rows, today = cur.fetchall(), local_today(cur, uid)
                known = life(cur, uid, today) if rows else {}
                return jsonify(things=[{**thing_dict(row), **known[row['id']]} for row in rows], today=today.isoformat())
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

    def made_room(cur, uid):
        cur.execute('SELECT COUNT(*) AS n FROM home_things WHERE user_id=%s', (uid,))
        if cur.fetchone()['n'] >= LIMIT:
            raise ValueError('You have reached the limit for saved entries.')

    @app.post('/api/home/events')
    @private
    def home_event(uid):
        """Something happened to a thing at home. It is found by its name, and begins its life here if it is new."""
        data = details()
        client_id = money.client_id_of(data)
        with db() as (conn, cur):
            today = local_today(cur, uid)
            kind, said, cost, km, day = happened(data, today)
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT * FROM home_events WHERE user_id=%s AND client_id=%s', (uid, client_id))
            event = cur.fetchone()
            if event:
                cur.execute('SELECT * FROM home_things WHERE id=%s', (event['thing_id'],))
                thing = cur.fetchone()
            else:
                cur.execute('SELECT COUNT(*) AS n FROM home_events WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] >= LINES:
                    raise ValueError('You have reached the limit for saved entries.')
                if type(data.get('thing_id')) is int:
                    thing = owned(cur, uid, data['thing_id'])
                    if not thing:
                        return missing()
                    if data.get('next_on') and (not thing['next_on'] or thing['next_on'].isoformat() != data['next_on']):
                        return jsonify(error='This has already changed. Please look again.'), 409
                    round_ = thing if data.get('next_on') else same_thing(cur, uid, thing['title'])[1]
                    title = thing['title']
                else:
                    title = clean({'title': data.get('title')})[0]
                    thing, round_ = same_thing(cur, uid, title)
                made = not thing
                if made:
                    made_room(cur, uid)
                    cur.execute('INSERT INTO home_things(user_id,client_id,title) VALUES(%s,%s,%s) RETURNING *', (uid, str(uuid4()), title))
                    thing = cur.fetchone()
                # Work that comes round starts its next wait from the day it was done.
                moved = (thing if thing['next_on'] and (thing['every_months'] or thing['every_days']) else round_ if round_ and round_['next_on'] else None) if kind == 'done' else None
                moved = None if moved and day < (moved['done_on'] or day) else moved
                following = moved and comes_back(moved, moved['next_on'], day)
                if moved:
                    cur.execute('UPDATE home_things SET next_on=%s,next_day=%s,done_on=%s,updated_at=NOW() WHERE id=%s RETURNING *', (following, following and following.day, day, moved['id']))
                    ring(cur, uid, cur.fetchone())
                # The same work may be waiting in the planner.
                task = None
                if kind in ('done', 'fixed'):
                    from answers import named
                    where, values = named('title', title.split()[:5])
                    cur.execute(f'SELECT id,title FROM tasks WHERE user_id=%s AND NOT completed{where} ORDER BY due_at NULLS LAST,id LIMIT 5', (uid, *values))
                    found = [row['id'] for row in cur.fetchall() if WORK.search(row['title'])]
                    if len(found) == 1:
                        task = found[0]
                        cur.execute('UPDATE tasks SET completed=TRUE,updated_at=NOW() WHERE id=%s', (task,))
                was_km = thing['km_next']
                if kind == 'plan':
                    # "Service after 3000 km", said of a car that has already run further, counts from where it is now.
                    last = life(cur, uid, today)[thing['id']]['km']
                    km = km if not last or km > last else min(FAR, last + km)
                    cur.execute('UPDATE home_things SET km_next=%s,updated_at=NOW() WHERE id=%s', (km, thing['id']))
                elif kind == 'done' and was_km:
                    cur.execute('UPDATE home_things SET km_next=NULL,updated_at=NOW() WHERE id=%s', (thing['id'],))
                entry = money.write(cur, uid, str(uuid4()), 'spent', cost, (thing['title'] + (' ' + said if said else ''))[:80], day) if cost else None
                cur.execute('''INSERT INTO home_events(user_id,thing_id,client_id,kind,words,cost,km,day,made,entry_id,task_id,moved_id,moved_from,moved_to,was_done,was_km)
                    VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *''',
                            (uid, thing['id'], client_id, kind, said, cost, km, day, made, entry, task, moved and moved['id'], moved and moved['next_on'], following, moved and moved['done_on'], was_km))
                event = cur.fetchone()
            covered = None
            if event['kind'] == 'broke':
                from answers import named
                where, values = named('title', thing['title'].split()[:5])
                cur.execute(f"SELECT title,next_on FROM home_things WHERE user_id=%s AND next_on>=%s AND title ~* '(warranty|guarantee|વોરંટી|ગેરંટી|वारंटी|गारंटी)'{where} ORDER BY next_on LIMIT 1", (uid, today, *values))
                row = cur.fetchone()
                covered = row and row['next_on'].isoformat()
            conn.commit()
        return jsonify(id=event['id'], event=event_dict(event), title=thing['title'], warranty=covered), 201

    @app.get('/api/home/<int:thing_id>/events')
    @private
    def home_life(uid, thing_id):
        with db() as (_, cur):
            cur.execute("SELECT * FROM home_events WHERE user_id=%s AND thing_id=%s AND kind<>'plan' ORDER BY day DESC,id DESC LIMIT 200", (uid, thing_id))
            return jsonify(events=[event_dict(row) for row in cur.fetchall()])

    @app.delete('/api/home/events/<int:event_id>')
    @private
    def home_event_gone(uid, event_id):
        """Takes one line back, and with it everything that line changed."""
        with db() as (conn, cur):
            cur.execute('DELETE FROM home_events WHERE id=%s AND user_id=%s RETURNING *', (event_id, uid))
            event = cur.fetchone()
            if not event:
                return missing()
            if event['entry_id']:
                cur.execute('DELETE FROM money_entries WHERE id=%s AND user_id=%s', (event['entry_id'], uid))
            if event['task_id']:
                cur.execute('UPDATE tasks SET completed=FALSE,updated_at=NOW() WHERE id=%s AND user_id=%s', (event['task_id'], uid))
            if event['moved_id']:
                # Only if nobody has chosen another day since.
                cur.execute('UPDATE home_things SET next_on=%s,next_day=%s,done_on=%s,updated_at=NOW() WHERE id=%s AND user_id=%s AND next_on IS NOT DISTINCT FROM %s RETURNING *',
                            (event['moved_from'], event['moved_from'].day, event['was_done'], event['moved_id'], uid, event['moved_to']))
                row = cur.fetchone()
                if row:
                    ring(cur, uid, row)
            if event['kind'] == 'plan' or event['was_km'] and event['kind'] == 'done':
                cur.execute('UPDATE home_things SET km_next=%s WHERE id=%s AND km_next IS NOT DISTINCT FROM %s', (event['was_km'], event['thing_id'], event['km'] if event['kind'] == 'plan' else None))
            if event['made']:
                cur.execute("DELETE FROM home_things t WHERE id=%s AND user_id=%s AND place='' AND next_on IS NULL AND NOT EXISTS(SELECT 1 FROM home_events e WHERE e.thing_id=t.id)", (event['thing_id'], uid))
            conn.commit()
        return jsonify(ok=True)
