"""One month of a life on one page: everything that has a day, gathered from where it already lives. Nothing is stored here."""
import calendar
import re
from datetime import date, datetime, time, timedelta, timezone

from flask import jsonify, request

import alerts
import bills
import household
import people
from together import read_all

WEEK = timedelta(days=7)
SHOWN = 400


def bounds(text, today):
    """The first and last day of 'YYYY-MM', or of this month."""
    if text and not re.fullmatch(r'20[0-9]{2}-(0[1-9]|1[0-2])', text):
        raise ValueError('Choose a valid date.')
    year, month = (int(text[:4]), int(text[5:])) if text else (today.year, today.month)
    return date(year, month, 1), date(year, month, calendar.monthrange(year, month)[1])


def gather(cur, uid, first, last, zone, today):
    found = []

    def add(kind, day, title, view, at=None, quiet=False):
        if first <= day <= last:
            found.append({'day': day.isoformat(), 'time': at and at.strftime('%H:%M'), 'kind': kind, 'title': title, 'view': view, 'quiet': quiet})

    def timed(kind, moment, title, view, quiet=False):
        local = moment.astimezone(zone)
        add(kind, local.date(), title, view, local.time(), quiet)

    begin, end = (datetime.combine(day, time(), zone).astimezone(timezone.utc) for day in (first, last + timedelta(days=1)))
    tasks, timed_meetings, reminders, due_bills, birthdays, house, exams, lessons, called_off = read_all(cur, [
        ('SELECT title,due_at FROM tasks WHERE user_id=%s AND NOT completed AND due_at>=%s AND due_at<%s ORDER BY due_at LIMIT %s', (uid, begin, end, SHOWN)),
        ("SELECT title,starts_at,repeats FROM meetings WHERE user_id=%s AND starts_at<%s AND (repeats='weekly' OR starts_at>=%s) LIMIT %s", (uid, end, begin, SHOWN)),
        ("SELECT title,next_run_at,recurrence FROM reminders WHERE user_id=%s AND kind='general' AND active AND next_run_at<%s LIMIT %s", (uid, end, SHOWN)),
        ('SELECT title,due_date,due_day,repeats FROM bills WHERE user_id=%s AND active AND due_date<=%s LIMIT %s', (uid, last, SHOWN)),
        ('SELECT name,birthday FROM people WHERE user_id=%s AND birthday IS NOT NULL', (uid,)),
        ('SELECT title,next_on,next_day,every_months FROM home_things WHERE user_id=%s AND next_on<=%s LIMIT %s', (uid, last, SHOWN)),
        ('SELECT title,exam_date FROM exam_plans WHERE user_id=%s AND exam_date BETWEEN %s AND %s LIMIT %s', (uid, first, last, SHOWN)),
        ('SELECT c.id,c.name,t.weekday,t.starts FROM class_times t JOIN classes c ON c.id=t.class_id WHERE c.user_id=%s LIMIT %s', (uid, SHOWN)),
        ("SELECT m.class_id,m.day,m.starts FROM class_marks m JOIN classes c ON c.id=m.class_id WHERE c.user_id=%s AND m.state='off' AND m.day BETWEEN %s AND %s", (uid, first, last)),
    ])
    for row in tasks:
        timed('task', row['due_at'], row['title'], 'tasks')
    for row in timed_meetings:
        local = row['starts_at'].astimezone(zone)
        day = local.date()
        if row['repeats'] == 'weekly' and day < first:
            day += WEEK * -(-(first - day).days // 7)
        while day <= last:
            add('meeting', day, row['title'], 'meetings', local.time())
            if row['repeats'] != 'weekly':
                break
            day += WEEK
    for row in reminders:
        local = row['next_run_at'].astimezone(zone)
        day, step = local.date(), {'daily': timedelta(days=1), 'weekly': WEEK}.get(row['recurrence'])
        while day <= last:
            # A daily reminder is listed but never lights the day, or every day would look full.
            add('reminder', day, row['title'], 'reminders', local.time(), row['recurrence'] == 'daily')
            if not step:
                break
            day += step
    for row in due_bills:
        due = row['due_date']
        while due and due <= last:
            add('bill', due, row['title'], 'bills')
            due = bills.next_due(due, row['due_day'], row['repeats'])
    for row in birthdays:
        add('birthday', people.next_birthday(row['birthday'], first), row['name'], 'people')
    for row in house:
        due = row['next_on']
        while due and due <= last:
            add('home', due, row['title'], 'home')
            due = household.later(due, row['every_months'], row['next_day'] or due.day) if row['every_months'] else None
    for row in exams:
        add('exam', row['exam_date'], row['title'], 'study')
    # A timetable repeats every week, so like a daily reminder it is listed without lighting the day.
    off = {(row['class_id'], row['day'], row['starts']) for row in called_off}
    for row in lessons:
        day = max(first, today) + timedelta(days=(row['weekday'] - max(first, today).weekday()) % 7)
        while day <= last:
            if (row['id'], day, row['starts']) not in off:
                add('class', day, row['name'], 'classes', row['starts'], True)
            day += WEEK
    return sorted(found, key=lambda item: (item['day'], item['time'] or '', item['title'].lower()))


def register(app, b):
    @app.get('/api/ahead')
    def week_ahead():
        """Today and the six days after it, for a phone that may lose the internet. Names and times, no amounts."""
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                zone = alerts.zone_of(cur, uid)
                today = datetime.now(timezone.utc).astimezone(zone).date()
                return jsonify(today=today.isoformat(), items=gather(cur, uid, today, today + timedelta(days=6), zone, today))
        finally:
            conn.close()

    @app.get('/api/calendar')
    def month_view():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                zone = alerts.zone_of(cur, uid)
                today = datetime.now(timezone.utc).astimezone(zone).date()
                first, last = bounds(request.args.get('month'), today)
                return jsonify(today=today.isoformat(), month=first.isoformat()[:7], items=gather(cur, uid, first, last, zone, today))
        except ValueError as error:
            return jsonify(error=str(error)), 400
        finally:
            conn.close()
