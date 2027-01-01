"""The menstrual cycle, for the person alone. Nothing here reaches Today, an alert, the family or the AI.

What is said about the next one comes only from the days this person wrote down, and always as a span of days. Nothing is said about
fertile days. The limits behind "talk to a doctor" follow the public pages of ACOG and the NHS: a period of 2 to 7 days, 21 to 35 days from
one to the next, up to 45 in the first years, and a doctor when none has come for three months."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from statistics import median
from uuid import UUID

from flask import jsonify, request

import alerts

LIMIT, NEAR, LONGEST, STILL = 600, 10, 90, 14


def day_of(value, today, missing=False):
    if missing and value in (None, ''):
        return None
    try:
        day = date.fromisoformat(value) if isinstance(value, str) and len(value) == 10 else None
    except ValueError:
        day = None
    if not day:
        raise ValueError('Choose the day.')
    if day > today:
        raise ValueError('That day has not come yet.')
    if day < today - timedelta(days=3660):
        raise ValueError('Choose a day in the last ten years.')
    return day


def span(began, ended):
    if ended and ended < began:
        raise ValueError('It cannot end before it began.')
    if ended and (ended - began).days >= LONGEST:
        raise ValueError('Check the two days again.')
    return began, ended


def cycle_dict(row):
    return {'id': row['id'], 'began_on': row['began_on'].isoformat(), 'ended_on': row['ended_on'] and row['ended_on'].isoformat(), 'note': row['note']}


def shape(rows, today):
    """Where this person is now, from their own days only. `rows` come newest first."""
    if not rows:
        return None
    last = rows[0]
    gaps = [(new['began_on'] - old['began_on']).days for new, old in zip(rows, rows[1:])]
    # Three months or more between two of them is more likely a month that was not written down.
    known = [gap for gap in gaps[:6] if gap < 90]
    bled = [(row['ended_on'] - row['began_on']).days + 1 for row in rows[:6] if row['ended_on']]
    day = (today - last['began_on']).days + 1
    found = {'day': day, 'open': not last['ended_on'] and day <= STILL, 'usual': round(median(known)) if known else None, 'bleeds': round(median(bled)) if bled else None,
             'from': None, 'to': None, 'late': 0, 'counted': len(known)}
    if known:
        low, high = min(known), max(known)
        slack = 3 if len(known) == 1 else 1 if high - low < 2 else 0
        low, high = low - slack, high + slack
        found |= {'from': (last['began_on'] + timedelta(days=low)).isoformat(), 'to': (last['began_on'] + timedelta(days=high)).isoformat(), 'late': max(0, day - 1 - high)}
    signs = []
    if day > 90:
        signs.append('gone')
    if (last['ended_on'] and bled[0] > 7) or (found['open'] and day > 7):
        signs.append('long')
    if sum(gap < 21 for gap in gaps[:3]) >= 2:
        signs.append('short')
    if sum(45 < gap < 90 for gap in gaps[:3]) >= 2:
        signs.append('far')
    return found | {'signs': signs}


def load(cur, uid):
    cur.execute('SELECT * FROM cycles WHERE user_id=%s ORDER BY began_on DESC', (uid,))
    return cur.fetchall()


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

    def note_of(data):
        note = data.get('note') or ''
        if not isinstance(note, str) or len(note.strip()) > 200:
            raise ValueError('Keep the note shorter.')
        return note.strip()

    today_of = lambda cur, uid: datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()
    missing = lambda: (jsonify(error='This is no longer here.'), 404)

    @app.route('/api/cycles', methods=['GET', 'POST'])
    @private
    def cycles_list(uid):
        with db() as (conn, cur):
            today = today_of(cur, uid)
            if request.method == 'GET':
                rows = load(cur, uid)
                return jsonify(today=today.isoformat(), cycles=[cycle_dict(row) for row in rows], now=shape(rows, today))
            data = details()
            began, ended = span(day_of(data.get('began_on'), today), day_of(data.get('ended_on'), today, True))
            note = note_of(data)
            try:
                client_id = str(UUID(str(data.get('client_id'))))
            except ValueError:
                raise ValueError('Check the details.') from None
            cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
            rows = load(cur, uid)
            row = next((row for row in rows if str(row['client_id']) == client_id), None)
            if row:
                return jsonify(cycle=cycle_dict(row)), 201
            # Two beginnings within ten days are one period, told twice. An earlier day corrects the first one.
            near = next((row for row in rows if abs((row['began_on'] - began).days) <= NEAR), None)
            if near:
                if began >= near['began_on']:
                    return jsonify(cycle=cycle_dict(near), known=True), 201
                cur.execute('UPDATE cycles SET began_on=%s,updated_at=NOW() WHERE id=%s RETURNING *', (began, near['id']))
                row = cur.fetchone()
                conn.commit()
                return jsonify(cycle=cycle_dict(row), before=cycle_dict(near)), 201
            if len(rows) >= LIMIT:
                raise ValueError('You have reached the limit for saved entries.')
            cur.execute('INSERT INTO cycles(user_id,client_id,began_on,ended_on,note) VALUES(%s,%s,%s,%s,%s) RETURNING *', (uid, client_id, began, ended, note))
            row = cur.fetchone()
            conn.commit()
        return jsonify(cycle=cycle_dict(row)), 201

    @app.post('/api/cycles/ended')
    @private
    def cycle_ended(uid):
        """The one that is going on has ended."""
        with db() as (conn, cur):
            today = today_of(cur, uid)
            day = day_of(details().get('day'), today)
            cur.execute('SELECT * FROM cycles WHERE user_id=%s AND began_on BETWEEN %s AND %s ORDER BY began_on DESC LIMIT 1 FOR UPDATE', (uid, day - timedelta(days=30), day))
            before = cur.fetchone()
            if not before:
                raise ValueError('Tell me first on which day it began.')
            cur.execute('UPDATE cycles SET ended_on=%s,updated_at=NOW() WHERE id=%s RETURNING *', (day, before['id']))
            row = cur.fetchone()
            conn.commit()
        return jsonify(cycle=cycle_dict(row), before=cycle_dict(before))

    @app.route('/api/cycles/<int:cycle_id>', methods=['PUT', 'DELETE'])
    @private
    def cycle_one(uid, cycle_id):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM cycles WHERE id=%s AND user_id=%s RETURNING *', (cycle_id, uid))
            else:
                data, today = details(), today_of(cur, uid)
                began, ended = span(day_of(data.get('began_on'), today), day_of(data.get('ended_on'), today, True))
                cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
                cur.execute('SELECT 1 FROM cycles WHERE user_id=%s AND began_on=%s AND id<>%s', (uid, began, cycle_id))
                if cur.fetchone():
                    raise ValueError('Another one already begins on that day.')
                cur.execute('UPDATE cycles SET began_on=%s,ended_on=%s,note=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *', (began, ended, note_of(data), cycle_id, uid))
            row = cur.fetchone()
            conn.commit()
        return jsonify(cycle=cycle_dict(row)) if row else missing()
