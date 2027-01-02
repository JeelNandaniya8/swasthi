"""A week laid out: what has no day, or whose day has passed, is offered a day that still has room.

Plain rules, no AI. Nothing moves until the person says yes, and what was there before is handed back so one press
can undo it. What does not fit is left to wait: a week is never filled to the brim."""
from datetime import datetime, time, timedelta, timezone
from functools import wraps

from flask import jsonify, request

import alerts
import month
from together import read_all

DAYS, LOOSE, IN_ALL = 7, 60, 10
WEIGHT = {'class': 60, 'meeting': 60, 'exam': 240, 'chance': 90, 'task': 45, 'home': 30, 'bill': 10}
SHOWN = ('class', 'meeting', 'exam', 'chance', 'trip', 'task', 'home', 'bill', 'birthday', 'reminder')
WORKDAY, FREE_DAY = ('17:30', '19:00', '20:30', '16:00'), ('10:00', '11:30', '17:00', '18:30')
NEAR = 60


def minutes_of(clock):
    return int(clock[:2]) * 60 + int(clock[3:])


def room(day, items, travelling, before_exam, local):
    """How many more things a day can hold, and the one reason when it is fewer than usual."""
    kinds = {item['kind'] for item in items}
    if travelling or 'trip' in kinds:
        return 0, 'trip'
    if 'exam' in kinds:
        return 0, 'exam'
    if before_exam:
        return 0, 'eve'
    if day == local.date() and local.hour >= 20:
        return 0, 'late'
    load = sum(item.get('minutes') or WEIGHT[item['kind']] for item in items if item['kind'] in WEIGHT)
    space, why = (3, None) if load < 120 else (2, None) if load < 240 else (1, 'full') if load < 420 else (0, 'full')
    if (day.weekday() == 6 or 'off' in kinds) and space > 1:
        space, why = 1, 'rest'
    if day == local.date() and local.hour >= 16:
        space = min(space, 1)
    return space, why


def hours(day, items, local):
    """Free hours of a day in the order they suit it. The evening comes first on a day of classes or work."""
    busy = [(minutes_of(item['time']), item.get('minutes') or WEIGHT.get(item['kind'], 15)) for item in items if item['time'] and item['kind'] != 'off']
    since = local.hour * 60 + local.minute + 30 if day == local.date() else 0
    wanted = FREE_DAY if day.weekday() >= 5 or not any(item['kind'] in ('class', 'meeting') for item in items) else WORKDAY
    free = [clock for clock in wanted if minutes_of(clock) >= since and all(minutes_of(clock) + NEAR <= start or minutes_of(clock) >= start + long for start, long in busy)]
    return free or ['21:00']


def lay(days, tasks):
    """days: [{'day','room','hours'}], tasks most pressing first. Gives every task a place, or none."""
    held = {one['day']: 0 for one in days}
    placed = {}
    for task in tasks:
        open_days = [one for one in days if held[one['day']] < min(one['room'], len(one['hours']))]
        if not open_days or len(placed) >= IN_ALL:
            break
        # What matters goes to the first day with room. The rest spreads, so no day carries more than its share.
        one = open_days[0] if task['priority'] == 'high' else min(open_days, key=lambda day: held[day['day']])
        placed[task['id']] = (one['day'], one['hours'][held[one['day']]])
        held[one['day']] += 1
    return placed


def week(cur, uid, now, zone):
    local = now.astimezone(zone)
    today = local.date()
    last = today + timedelta(days=DAYS - 1)
    start = datetime.combine(today, time(), zone)
    found = month.gather(cur, uid, today, last + timedelta(days=1), zone, today, True)
    loose, trips = read_all(cur, [
        ('''SELECT id,title,priority,due_at FROM tasks WHERE user_id=%s AND NOT completed AND (due_at IS NULL OR due_at<%s)
            ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,due_at NULLS LAST,created_at,id LIMIT %s''', (uid, start, LOOSE)),
        ('SELECT place,leaves_on,back_on FROM trips WHERE user_id=%s AND back_on>=%s AND leaves_on<=%s', (uid, today, last))])
    by_day = {}
    for item in found:
        if not (item['quiet'] and item['kind'] == 'reminder'):
            by_day.setdefault(item['day'], []).append(item)
    days = []
    for number in range(DAYS):
        day = today + timedelta(days=number)
        items = by_day.get(day.isoformat(), [])
        away = next((trip for trip in trips if trip['leaves_on'] <= day <= trip['back_on']), None)
        eve = any(item['kind'] == 'exam' for item in by_day.get((day + timedelta(days=1)).isoformat(), []))
        space, why = room(day, items, away, eve, local)
        days.append({'day': day.isoformat(), 'room': space, 'why': why, 'hours': hours(day, items, local),
                     'items': [{'title': item['title'], 'time': item['time'], 'kind': item['kind']} for item in items if item['kind'] in SHOWN
                               and (number or not item['time'] or minutes_of(item['time']) >= local.hour * 60 + local.minute)]})
    places = lay(days, loose)
    return {'days': days, 'tasks': [{'id': task['id'], 'title': task['title'], 'late': bool(task['due_at']), 'high': task['priority'] == 'high',
                                     'day': places.get(task['id'], (None,))[0], 'time': places.get(task['id'], (None, None))[1]} for task in loose]}


def moves_of(data):
    moves = data.get('moves') if isinstance(data, dict) else None
    if not isinstance(moves, list) or not 1 <= len(moves) <= LOOSE:
        raise ValueError('Check the details.')
    wanted = {}
    for move in moves:
        if not isinstance(move, dict) or type(move.get('id')) is not int or not 0 < move['id'] < 2 ** 31 or 'due_at' not in move:
            raise ValueError('Check the details.')
        due = move['due_at']
        if due is not None:
            try:
                due = datetime.fromisoformat(str(due).replace('Z', '+00:00'))
            except ValueError:
                raise ValueError('Choose a valid date and time.') from None
            if due.tzinfo is None or not 2000 <= due.year <= 2100:
                raise ValueError('Choose a valid date and time.')
        wanted[move['id']] = due
    return wanted


def register(app, b):
    def private(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            uid = b['require_user_id']()
            if not uid:
                return jsonify(error='Please log in first.', login_required=True), 401
            conn = b['get_db']()
            try:
                with conn.cursor() as cur:
                    answer = fn(cur, uid, *args, **kwargs)
                conn.commit()
                return answer
            except ValueError as error:
                conn.rollback()
                return jsonify(error=str(error)), 400
            except Exception:
                conn.rollback()
                raise
            finally:
                conn.close()
        return wrapped

    @app.get('/api/week/lay')
    @private
    def week_laid(cur, uid):
        return jsonify(week(cur, uid, datetime.now(timezone.utc), alerts.zone_of(cur, uid)))

    @app.post('/api/week/lay')
    @private
    def week_lay(cur, uid):
        wanted = moves_of(request.get_json(silent=True))
        cur.execute('SELECT id,due_at FROM tasks WHERE user_id=%s AND NOT completed AND id=ANY(%s) ORDER BY id FOR UPDATE', (uid, list(wanted)))
        before = cur.fetchall()
        for row in before:
            cur.execute('UPDATE tasks SET due_at=%s,updated_at=%s WHERE id=%s AND user_id=%s', (wanted[row['id']], datetime.now(timezone.utc), row['id'], uid))
        return jsonify(before=[{'id': row['id'], 'due_at': row['due_at'] and row['due_at'].isoformat()} for row in before])
