"""Meetings with a time, a place or link, and what was decided. Swasthi never contacts the other people."""
import re
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
from together import read_all, together

LIMIT = 200
ASKS = 20
# Places people come back from with "I forgot to ask". Found by words in the name, on this server, by plain rules.
KINDS = (('doctor', r'\bdoctors?\b|\bdr\b|\bclinic|\bhospital|\bdentist|\bcheck ?-?up|\bblood\b|\bdavakhan|ડૉક્ટર|ડોક્ટર|દવાખાન|હોસ્પિટલ|डॉक्टर|डाक्टर|अस्पताल|क्लिनिक'),
         ('interview', r'\binterview|ઇન્ટરવ્યૂ|ઈન્ટરવ્યૂ|ઇન્ટરવ્યુ|ઈન્ટરવ્યુ|इंटरव्यू|साक्षात्कार'),
         ('exam', r'\bexams?\b|\bexamination|\bviva\b|\btest\b|\bpariksha|પરીક્ષા|परीक्षा'))
WEEK = timedelta(days=7)


def kind_of(title):
    return next((kind for kind, words in KINDS if re.search(words, title, re.I)), None)


def around(row, now, zone):
    """The last finished occurrence and the current or next one, either of which may be None."""
    length = timedelta(minutes=row['minutes'])
    if row['repeats'] == 'once':
        return (row['starts_at'], None) if row['starts_at'] + length <= now else (None, row['starts_at'])
    first = row['starts_at'].astimezone(zone)
    at = lambda week: datetime.combine(first.date() + week * WEEK, first.time(), zone).astimezone(timezone.utc)
    week = max(0, (now - row['starts_at']) // WEEK - 1)
    while at(week) + length <= now:
        week += 1
    return (at(week - 1) if week else None), at(week)


def clean(data):
    title = data.get('title')
    title = ' '.join(title.split()) if isinstance(title, str) else ''
    if not 1 <= len(title) <= 120:
        raise ValueError('Give the meeting a name of up to 120 characters.')
    place = data.get('place') or ''
    place = ' '.join(place.split()) if isinstance(place, str) else None
    if place is None or len(place) > 500:
        raise ValueError('Keep the place or link under 500 characters.')
    try:
        start = datetime.fromisoformat(data.get('starts_at').replace('Z', '+00:00'))
        start = start.astimezone(timezone.utc).replace(second=0, microsecond=0) if start.tzinfo else None
    except (AttributeError, TypeError, ValueError, OverflowError):
        start = None
    if start is None or not 2000 <= start.year <= 2100:
        raise ValueError('Choose a valid date and time.')
    minutes, remind = data.get('minutes'), data.get('remind_minutes')
    if type(minutes) is not int or not 5 <= minutes <= 720:
        raise ValueError('Choose how long the meeting is.')
    if data.get('repeats') not in ('once', 'weekly'):
        raise ValueError('Choose how often the meeting repeats.')
    if remind is not None and (type(remind) is not int or remind not in (60, 180, 1440)):
        raise ValueError('Choose when to be alerted.')
    return title, place, start, minutes, data['repeats'], remind


def meeting_dict(row, now, zone):
    _, following = around(row, now, zone)
    return {'id': row['id'], 'title': row['title'], 'kind': kind_of(row['title']), 'place': row['place'], 'minutes': row['minutes'], 'repeats': row['repeats'],
            'remind_minutes': row['remind_minutes'], 'starts_at': (following or row['starts_at']).isoformat(), 'over': following is None}


def upcoming(cur, uid, now, zone):
    """Meetings still to come or in progress, soonest first."""
    cur.execute("""SELECT * FROM meetings WHERE user_id=%s AND (repeats='weekly' OR starts_at+minutes*INTERVAL '1 minute'>%s)""", (uid, now))
    return sorted((m for m in (meeting_dict(row, now, zone) for row in cur.fetchall()) if not m['over']), key=lambda m: (m['starts_at'], m['id']))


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
            raise ValueError('Check the meeting details.')
        return data

    def owned(cur, uid, meeting_id):
        cur.execute('SELECT * FROM meetings WHERE id=%s AND user_id=%s FOR UPDATE', (meeting_id, uid))
        return cur.fetchone()

    def schedule(cur, uid, row, now, zone):
        at = None
        if row['remind_minutes'] is not None:
            ahead = timedelta(minutes=row['remind_minutes'])
            at = around(row, now, zone)[1]
            at = at and at - ahead
            if at and at <= now and row['repeats'] == 'weekly':
                at += WEEK
        alerts.put(cur, uid, 'meeting', row['id'], row['title'], at)

    missing = lambda: (jsonify(error='This meeting no longer exists.'), 404)

    @app.route('/api/meetings', methods=['GET', 'POST'])
    @private
    def meetings(uid):
        now = datetime.now(timezone.utc)
        with db() as (conn, cur):
            zone = alerts.zone_of(cur, uid)
            if request.method == 'POST':
                data = body()
                values = clean(data)
                try:
                    client_id = str(UUID(str(data.get('client_id'))))
                except ValueError:
                    raise ValueError('Check the meeting details.') from None
                cur.execute('SELECT * FROM meetings WHERE user_id=%s AND client_id=%s', (uid, client_id))
                row = cur.fetchone()
                if not row:
                    if len(upcoming(cur, uid, now, zone)) >= LIMIT:
                        raise ValueError('You have reached the limit for saved meetings.')
                    cur.execute('''INSERT INTO meetings(user_id,client_id,title,place,starts_at,minutes,repeats,remind_minutes) VALUES(%s,%s,%s,%s,%s,%s,%s,%s)
                        ON CONFLICT(user_id,client_id) DO UPDATE SET client_id=EXCLUDED.client_id RETURNING *''', (uid, client_id, *values))
                    row = cur.fetchone()
                    schedule(cur, uid, row, now, zone)
                conn.commit()
                return jsonify(meeting=meeting_dict(row, now, zone)), 201
            (notes, started, held_before, asks), ahead = together(cur, lambda c: read_all(c, [('''SELECT n.*,m.title FROM meeting_notes n JOIN meetings m ON m.id=n.meeting_id
                WHERE n.user_id=%s ORDER BY n.held_at DESC,n.id DESC LIMIT 24''', (uid,)),
                ('SELECT * FROM meetings WHERE user_id=%s AND starts_at<%s ORDER BY starts_at DESC LIMIT %s', (uid, now, LIMIT)),
                ('SELECT meeting_id,held_at FROM meeting_notes WHERE user_id=%s', (uid,)),
                ('SELECT id,meeting_id,words,done_at FROM meeting_asks WHERE user_id=%s ORDER BY id', (uid,))]), lambda c: upcoming(c, uid, now, zone))
            past = [{'meeting_id': row['meeting_id'], 'title': row['title'], 'held_at': row['held_at'].isoformat(),
                     'note': row['note'], 'next_step': row['next_step'], 'open': False} for row in notes]
            # The latest finished occurrence can still be written down. It is asked about for two days, then only listed.
            ended = [(row, around(row, now, zone)[0]) for row in started]
            written = {(row['meeting_id'], row['held_at']) for row in held_before}
            past += [{'meeting_id': row['id'], 'title': row['title'], 'held_at': held.isoformat(), 'note': '', 'next_step': '',
                      'open': now - held < timedelta(days=2)} for row, held in ended if held and (row['id'], held) not in written]
            past.sort(key=lambda item: item['held_at'], reverse=True)
            lists = {}
            for row in asks:
                lists.setdefault(row['meeting_id'], []).append({'id': row['id'], 'words': row['words'], 'done': row['done_at'] is not None})
            for item in ahead:
                item['asks'] = lists.get(item['id'], [])
            past = past[:24]
            for item in past:
                item['asks'] = lists.get(item['meeting_id'], []) if item['open'] else []
            return jsonify(meetings=ahead, past=past)

    @app.route('/api/meetings/<int:meeting_id>', methods=['PATCH', 'DELETE'])
    @private
    def meeting(uid, meeting_id):
        now = datetime.now(timezone.utc)
        with db() as (conn, cur):
            row, zone = owned(cur, uid, meeting_id), alerts.zone_of(cur, uid)
            if not row:
                return missing()
            if request.method == 'DELETE':
                alerts.put(cur, uid, 'meeting', meeting_id, '', None)
                cur.execute('DELETE FROM meetings WHERE id=%s', (meeting_id,))
                conn.commit()
                return jsonify(ok=True)
            title, place, start, minutes, repeats, remind = clean({**meeting_dict(row, now, zone), **body()})
            # An unchanged time keeps the first occurrence, so last week's note can still be written.
            if repeats == row['repeats'] and start == around(row, now, zone)[1]:
                start = row['starts_at']
            cur.execute('''UPDATE meetings SET title=%s,place=%s,starts_at=%s,minutes=%s,repeats=%s,remind_minutes=%s,updated_at=NOW()
                WHERE id=%s RETURNING *''', (title, place, start, minutes, repeats, remind, meeting_id))
            row = cur.fetchone()
            schedule(cur, uid, row, now, zone)
            conn.commit()
        return jsonify(meeting=meeting_dict(row, now, zone))

    @app.put('/api/meetings/<int:meeting_id>/note')
    @private
    def write_note(uid, meeting_id):
        """Save what was decided once per occurrence. A new next step becomes one planner task."""
        data, now = body(), datetime.now(timezone.utc)
        note, step = data.get('note'), data.get('next_step')
        if not isinstance(note, str) or len(note) > 4000 or not isinstance(step, str) or len(step) > 200:
            raise ValueError('Keep the note under 4000 characters and the next step under 200.')
        note, step = note.strip(), ' '.join(step.split())
        try:
            held = datetime.fromisoformat(data.get('held_at'))
        except (TypeError, ValueError):
            raise ValueError('Check the meeting details.') from None
        if held.tzinfo is None:
            raise ValueError('Check the meeting details.')
        with db() as (conn, cur):
            row = owned(cur, uid, meeting_id)
            if not row:
                return missing()
            cur.execute('SELECT next_step FROM meeting_notes WHERE meeting_id=%s AND held_at=%s', (meeting_id, held))
            saved = cur.fetchone()
            if not saved and held != around(row, now, alerts.zone_of(cur, uid))[0]:
                return jsonify(error='This meeting changed. Reload and try again.'), 409
            cur.execute('''INSERT INTO meeting_notes(meeting_id,user_id,held_at,note,next_step) VALUES(%s,%s,%s,%s,%s)
                ON CONFLICT(meeting_id,held_at) DO UPDATE SET note=EXCLUDED.note,next_step=EXCLUDED.next_step,updated_at=NOW()''',
                        (meeting_id, uid, held, note, step))
            added = bool(step) and step != (saved or {}).get('next_step')
            if added:
                cur.execute('''INSERT INTO tasks(user_id,title,details,due_at,priority,completed,created_at,updated_at)
                    VALUES(%s,%s,'',NULL,'medium',FALSE,NOW(),NOW())''', (uid, step))
            if row['repeats'] == 'weekly':
                # What was asked is finished. What was not asked waits for next week.
                cur.execute('DELETE FROM meeting_asks WHERE meeting_id=%s AND done_at IS NOT NULL', (meeting_id,))
            conn.commit()
        return jsonify(ok=True, task_added=added)

    def ask_dict(row):
        return {'id': row['id'], 'words': row['words'], 'done': row['done_at'] is not None}

    @app.post('/api/meetings/<int:meeting_id>/asks')
    @private
    def add_ask(uid, meeting_id):
        words = body().get('words')
        words = ' '.join(words.split()) if isinstance(words, str) else ''
        if not 1 <= len(words) <= 200:
            raise ValueError('Write it in up to 200 characters.')
        with db() as (conn, cur):
            if not owned(cur, uid, meeting_id):
                return missing()
            cur.execute('SELECT COUNT(*) AS n FROM meeting_asks WHERE meeting_id=%s AND words<>%s', (meeting_id, words))
            if cur.fetchone()['n'] >= ASKS:
                raise ValueError('That is a full list. Finish or remove one first.')
            # The same words twice, or a tap sent twice, stay one line.
            cur.execute('''INSERT INTO meeting_asks(meeting_id,user_id,words) VALUES(%s,%s,%s)
                ON CONFLICT(meeting_id,words) DO UPDATE SET done_at=NULL RETURNING *''', (meeting_id, uid, words))
            row = cur.fetchone()
            conn.commit()
        return jsonify(ask=ask_dict(row)), 201

    @app.route('/api/meetings/<int:meeting_id>/asks/<int:ask_id>', methods=['PUT', 'DELETE'])
    @private
    def change_ask(uid, meeting_id, ask_id):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM meeting_asks WHERE id=%s AND meeting_id=%s AND user_id=%s RETURNING *', (ask_id, meeting_id, uid))
            else:
                done = body().get('done')
                if type(done) is not bool:
                    raise ValueError('Check the details.')
                cur.execute('''UPDATE meeting_asks SET done_at=CASE WHEN %s THEN COALESCE(done_at,NOW()) END
                    WHERE id=%s AND meeting_id=%s AND user_id=%s RETURNING *''', (done, ask_id, meeting_id, uid))
            row = cur.fetchone()
            if not row:
                return missing()
            conn.commit()
        return jsonify(ask=ask_dict(row))
