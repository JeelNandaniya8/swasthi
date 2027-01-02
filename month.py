"""One month of a life on one page: everything that has a day, gathered from where it already lives. Nothing is stored here."""
import calendar
import re
from datetime import date, datetime, time, timedelta, timezone

from flask import Response, jsonify, request

import alerts
import bills
import household
import people
import supplies
from together import read_all

WEEK = timedelta(days=7)
SHOWN = 400


def bounds(text, today):
    """The first and last day of 'YYYY-MM', or of this month."""
    if text and not re.fullmatch(r'20[0-9]{2}-(0[1-9]|1[0-2])', text):
        raise ValueError('Choose a valid date.')
    year, month = (int(text[:4]), int(text[5:])) if text else (today.year, today.month)
    return date(year, month, 1), date(year, month, calendar.monthrange(year, month)[1])


def gather(cur, uid, first, last, zone, today, marked=False):
    """marked also tells which row each item came from, how it repeats and how long it takes, when that is known."""
    found = []

    def add(kind, day, title, view, at=None, quiet=False, row=None, every=None):
        if first <= day <= last:
            found.append({'day': day.isoformat(), 'time': at and at.strftime('%H:%M'), 'kind': kind, 'title': title, 'view': view, 'quiet': quiet, **({'id': row and row['id'], 'every': every, 'minutes': row and row.get('minutes'), 'early': row and row.get('remind_minutes')} if marked else {})})

    def timed(kind, row, view):
        # Work that was given a day and no hour is due when the day ends, and has no hour to show.
        local = row['due_at'].astimezone(zone)
        add(kind, local.date(), row['title'], view, None if (local.hour, local.minute) == (23, 59) else local.time(), row=row)

    begin, end = (datetime.combine(day, time(), zone).astimezone(timezone.utc) for day in (first, last + timedelta(days=1)))
    tasks, timed_meetings, reminders, due_bills, birthdays, house, exams, lessons, called_off, ending, away, asked, closed = read_all(cur, [
        ('SELECT id,title,due_at FROM tasks WHERE user_id=%s AND NOT completed AND due_at>=%s AND due_at<%s ORDER BY due_at LIMIT %s', (uid, begin, end, SHOWN)),
        ("SELECT id,title,starts_at,repeats,minutes,remind_minutes FROM meetings WHERE user_id=%s AND starts_at<%s AND (repeats='weekly' OR starts_at>=%s) LIMIT %s", (uid, end, begin, SHOWN)),
        ("SELECT id,title,next_run_at,recurrence FROM reminders WHERE user_id=%s AND kind='general' AND active AND next_run_at<%s LIMIT %s", (uid, end, SHOWN)),
        ('SELECT id,title,due_date,due_day,repeats FROM bills WHERE user_id=%s AND active AND due_date<=%s LIMIT %s', (uid, last, SHOWN)),
        ('SELECT id,name,birthday FROM people WHERE user_id=%s AND birthday IS NOT NULL', (uid,)),
        ('SELECT id,title,next_on,next_day,every_months,every_days FROM home_things WHERE user_id=%s AND next_on<=%s LIMIT %s', (uid, last, SHOWN)),
        ('SELECT id,title,exam_date FROM exam_plans WHERE user_id=%s AND exam_date BETWEEN %s AND %s LIMIT %s', (uid, first, last, SHOWN)),
        ('SELECT c.id,c.name,t.weekday,t.starts FROM class_times t JOIN classes c ON c.id=t.class_id WHERE c.user_id=%s LIMIT %s', (uid, SHOWN)),
        ("SELECT m.class_id,m.day,m.starts FROM class_marks m JOIN classes c ON c.id=m.class_id WHERE c.user_id=%s AND m.state='off' AND m.day BETWEEN %s AND %s", (uid, first, last)),
        (f'SELECT id,name AS title,{supplies.ENDS} AS day FROM supplies WHERE user_id=%s AND {supplies.ENDS} BETWEEN %s AND %s LIMIT %s', (uid, first, last, SHOWN)),
        ('SELECT id,place AS title,leaves_on,leaves_at FROM trips WHERE user_id=%s AND leaves_on BETWEEN %s AND %s LIMIT %s', (uid, first, last, SHOWN)),
        ("SELECT id,place AS title,stage,day,at FROM applications WHERE user_id=%s AND stage IN ('ready','called') AND day BETWEEN %s AND %s LIMIT %s", (uid, first, last, SHOWN)),
        ('SELECT id,from_on,until_on,words FROM days_off WHERE user_id=%s AND until_on>=%s AND from_on<=%s ORDER BY from_on LIMIT %s', (uid, first, last, SHOWN)),
    ])
    shut = {}
    for row in closed:
        day = max(first, row['from_on'])
        while day <= min(last, row['until_on']):
            shut.setdefault(day, row)
            day += timedelta(days=1)
    for day, row in shut.items():
        add('off', day, row['words'], 'calendar', quiet=True, row=row)
        found[-1]['id'] = row['id']
    for row in tasks:
        timed('task', row, 'tasks')
    for row in timed_meetings:
        local = row['starts_at'].astimezone(zone)
        day = local.date()
        if row['repeats'] == 'weekly' and day < first:
            day += WEEK * -(-(first - day).days // 7)
        while day <= last:
            add('meeting', day, row['title'], 'meetings', local.time(), row=row, every=row['repeats'])
            if row['repeats'] != 'weekly':
                break
            day += WEEK
    for row in reminders:
        local = row['next_run_at'].astimezone(zone)
        day, step = local.date(), {'daily': timedelta(days=1), 'weekly': WEEK}.get(row['recurrence'])
        while day <= last:
            # A daily reminder is listed but never lights the day, or every day would look full.
            add('reminder', day, row['title'], 'reminders', local.time(), row['recurrence'] == 'daily', row, row['recurrence'])
            if not step:
                break
            day += step
    for row in due_bills:
        due = row['due_date']
        while due and due <= last:
            add('bill', due, row['title'], 'bills', row=row, every=row['repeats'])
            due = bills.next_due(due, row['due_day'], row['repeats'])
    for row in birthdays:
        add('birthday', people.next_birthday(row['birthday'], first), row['name'], 'people', row=row)
    for row in house:
        due = row['next_on']
        while due and due <= last:
            add('home', due, row['title'], 'home', row=row)
            due = household.later(due, row['every_months'], row['next_day'] or due.day) if row['every_months'] else due + timedelta(days=row['every_days']) if row['every_days'] else None
    for row in ending:
        add('supply', row['day'], row['title'], 'supplies', row=row)
    for row in away:
        add('trip', row['leaves_on'], row['title'], 'trips', row['leaves_at'], row=row)
    for row in asked:
        add('chance' if row['stage'] == 'called' else 'closing', row['day'], row['title'], 'applications', row['at'], row=row)
    for row in exams:
        add('exam', row['exam_date'], row['title'], 'exams', row=row)
    # A timetable repeats every week, so like a daily reminder it is listed without lighting the day.
    off = {(row['class_id'], row['day'], row['starts']) for row in called_off}
    for row in lessons:
        day = max(first, today) + timedelta(days=(row['weekday'] - max(first, today).weekday()) % 7)
        while day <= last:
            if (row['id'], day, row['starts']) not in off and day not in shut:
                add('class', day, row['name'], 'classes', row['starts'], True)
            day += WEEK
    return sorted(found, key=lambda item: (item['day'], item['time'] or '', item['title'].lower()))


NAMED = {
    'off': {'en': 'Day off {title}', 'gu': 'રજા {title}', 'hi': 'छुट्टी {title}'},
    'bill': {'en': 'Pay: {title}', 'gu': 'ભરવાનું: {title}', 'hi': 'भरना है: {title}'},
    'birthday': {'en': '{title}: birthday', 'gu': '{title}: જન્મદિવસ', 'hi': '{title}: जन्मदिन'},
    'supply': {'en': '{title}: runs out', 'gu': '{title}: ખૂટશે', 'hi': '{title}: ख़त्म'},
    'chance': {'en': '{title} meets you', 'gu': '{title} સાથે મુલાકાત', 'hi': '{title} से मुलाक़ात'},
    'closing': {'en': 'Last day to apply: {title}', 'gu': 'અરજીનો છેલ્લો દિવસ: {title}', 'hi': 'आवेदन का आख़िरी दिन: {title}'},
    'trip': {'en': 'Leave for {title}', 'gu': 'નીકળવાનું: {title}', 'hi': 'निकलना है: {title}'},
    'exam': {'en': 'Exam: {title}', 'gu': 'પરીક્ષા: {title}', 'hi': 'परीक्षा: {title}'},
}
HALF_YEAR = timedelta(days=183)


def fold(line):
    """Calendar files allow 75 bytes in a line. A letter is never cut in two."""
    parts, size = [''], 0
    for letter in line:
        wide = len(letter.encode())
        if size + wide > 74:
            parts.append(' ')
            size = 1
        parts[-1] += letter
        size += wide
    return '\r\n'.join(parts)


def phone_calendar(items, language, zone, now):
    """The next half year in the form every phone calendar reads. Times are the person's own clock, and no amounts are written."""
    plain = lambda text: re.sub(r'([\\;,])', r'\\\1', ' '.join(text.split()))
    lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Swasthi//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Swasthi', f'X-WR-TIMEZONE:{zone.key}']
    seen = set()
    for item in items:
        # Something daily or weekly is written once, with its rhythm. A timetable would ring all day, so it stays in Swasthi.
        rhythm = item['every'] if item['every'] in ('daily', 'weekly') else None
        name = f"{item['kind']}-{item['id']}" + ('' if rhythm else f"-{item['day']}")
        if item['kind'] == 'class' or name in seen:
            continue
        seen.add(name)
        day, title = item['day'].replace('-', ''), NAMED.get(item['kind'], {}).get(language) or NAMED.get(item['kind'], {}).get('en') or '{title}'
        if item['time']:
            when = [f"DTSTART:{day}T{item['time'].replace(':', '')}00", f"DURATION:PT{item['minutes'] or 15}M"]
            early = f"-PT{item['early'] or 0}M"
        else:
            when = [f'DTSTART;VALUE=DATE:{day}', 'TRANSP:TRANSPARENT']
            early = 'PT9H'
        lines += ['BEGIN:VEVENT', f'UID:{name}@swasthi', f'DTSTAMP:{now:%Y%m%dT%H%M%SZ}', *when, *([f'RRULE:FREQ={rhythm.upper()}'] if rhythm else []),
                  'SUMMARY:' + plain(title.replace('{title}', item['title']).strip()), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Swasthi', f'TRIGGER:{early}', 'END:VALARM', 'END:VEVENT']
    return '\r\n'.join(fold(line) for line in [*lines, 'END:VCALENDAR']) + '\r\n'


def register(app, b):
    @app.get('/api/calendar.ics')
    def calendar_file():
        """Made only when the person asks. Nothing is shared and no address is left open behind it."""
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                zone, now = alerts.zone_of(cur, uid), datetime.now(timezone.utc)
                cur.execute('SELECT language FROM users WHERE id=%s', (uid,))
                language, today = cur.fetchone()['language'], now.astimezone(zone).date()
                text = phone_calendar(gather(cur, uid, today, today + HALF_YEAR, zone, today, marked=True), language, zone, now)
        finally:
            conn.close()
        return Response(text, mimetype='text/calendar', headers={'Content-Disposition': 'attachment; filename="swasthi.ics"', 'Cache-Control': 'private, no-store'})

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
