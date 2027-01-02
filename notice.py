"""The small things a person who cares would notice. At most one is said in a day, and it can be waved away.

Every line comes from what the person wrote down themselves, by plain rules. Nothing is sent to the AI, nothing is
stored, and no line judges, scores or names a condition."""
from datetime import datetime, time, timedelta

from meetings import kind_of
from daily import UNSETTLED
from personal_context import EXAM_WORDS
from supplies import ENDS
from together import read_all

LATE = 3
FULL = 5
HEAP = 6
WAITED = timedelta(days=30)
SHORT = timedelta(hours=5)
A_YEAR_OF = 20
RUNS_LOW = 3
STILL_HURTS = 3
PREPARE = (4, 30)


def missed_measure(rows, now):
    """Someone who measures in a rhythm and has clearly fallen out of it. After two months it is a choice, not a slip."""
    found = []
    for row in rows:
        usual = (row['last'] - row['first']).total_seconds() / 86400 / (row['n'] - 1)
        since = (now - row['last']).days
        if since <= 60 and since >= max(usual * 2, usual + 3):
            found.append({'kind': 'measure', 'what': row['kind'], 'count': since, 'over': since / max(usual, .5)})
    found.sort(key=lambda item: -item.pop('over'))
    return found[:1]


def small_things(cur, uid, now, zone):
    """Most human first. The page shows only the first one that was not waved away."""
    local = now.astimezone(zone)
    today = local.date()
    start = datetime.combine(today + timedelta(days=1), time(), zone)
    # A night belongs to the evening it began in, from six to six.
    last_evening = datetime.combine((local - timedelta(hours=6)).date(), time(18), zone)
    gone_month = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
    moods, nights, tomorrow, measures, waiting, before, held, ahead, kept, keys, short, ending, theirs, hurting, lived, unsettled, heap, papers = read_all(cur, [
        ('SELECT mood FROM check_ins WHERE user_id=%s AND created_at>=%s ORDER BY created_at DESC,id DESC LIMIT 3', (uid, now - timedelta(days=8))),
        ('''SELECT COUNT(DISTINCT (completed_at AT TIME ZONE %s)::date) AS n FROM tasks WHERE user_id=%s AND completed AND completed_at>=%s
            AND (completed_at AT TIME ZONE %s)::time<TIME '04:00' ''', (zone.key, uid, now - timedelta(days=7), zone.key)),
        ('''SELECT (SELECT COUNT(*) FROM tasks WHERE user_id=%s AND NOT completed AND due_at>=%s AND due_at<%s)
            +(SELECT COUNT(*) FROM meetings WHERE user_id=%s AND (starts_at>=%s AND starts_at<%s OR repeats='weekly' AND starts_at<%s
                AND EXTRACT(DOW FROM starts_at AT TIME ZONE %s)=%s)) AS n''',
         (uid, start, start + timedelta(days=1), uid, start, start + timedelta(days=1), start, zone.key, start.isoweekday() % 7)),
        ('''SELECT kind,COUNT(*) AS n,MIN(taken_at) AS first,MAX(taken_at) AS last FROM body_readings
            WHERE user_id=%s AND taken_at>=%s GROUP BY kind HAVING COUNT(*)>=4 ORDER BY kind''', (uid, now - timedelta(days=120))),
        ('''SELECT id,title,created_at FROM tasks WHERE user_id=%s AND NOT completed AND created_at<%s AND (due_at IS NULL OR due_at<%s)
            ORDER BY created_at,id LIMIT 1''', (uid, now - WAITED, now - WAITED / 2)),
        ('''SELECT id,entry_date FROM journal_entries WHERE user_id=%s AND to_char(entry_date,'MM-DD')=%s AND entry_date<%s ORDER BY entry_date DESC LIMIT 1''',
         (uid, today.strftime('%m-%d'), today)),
        # A single occasion that ended since yesterday and has no note yet. Weekly ones would ask too often.
        ('''SELECT m.id,m.title FROM meetings m WHERE m.user_id=%s AND m.repeats='once' AND m.starts_at+m.minutes*INTERVAL '1 minute' BETWEEN %s AND %s
            AND NOT EXISTS(SELECT 1 FROM meeting_notes n WHERE n.meeting_id=m.id) ORDER BY m.starts_at DESC,m.id LIMIT 5''', (uid, now - timedelta(hours=30), now)),
        ('''SELECT m.id,m.title,m.starts_at FROM meetings m WHERE m.user_id=%s AND m.repeats='once' AND m.starts_at>%s AND m.starts_at<%s
            AND NOT EXISTS(SELECT 1 FROM meeting_asks a WHERE a.meeting_id=m.id) ORDER BY m.starts_at,m.id LIMIT 20''', (uid, now, start + timedelta(days=1))),
        ('SELECT EXISTS(SELECT 1 FROM moments WHERE user_id=%s) AS any', (uid,)),
        ('SELECT kind FROM home_keys WHERE user_id=%s AND checked_at<%s ORDER BY checked_at,kind LIMIT 1', (uid, now - timedelta(days=365))),
        # The last three nights, each by everything slept since that evening, so a nap the next day is counted too.
        ('''SELECT COUNT(*) AS n FROM (SELECT 1 FROM sleeps WHERE user_id=%s AND woke_at IS NOT NULL AND slept_at>=%s AND slept_at<%s
            GROUP BY (slept_at AT TIME ZONE %s-INTERVAL '18 hours')::date HAVING SUM(woke_at-slept_at)<%s) nights''',
         (uid, last_evening - timedelta(days=3), last_evening, zone.key, SHORT)),
        (f'SELECT id,name,{ENDS} AS day FROM supplies WHERE user_id=%s AND {ENDS}<=%s ORDER BY 3,1 LIMIT 1', (uid, today + timedelta(days=RUNS_LOW))),
        # Something running out for someone close, only when they have chosen to show it.
        (f'''SELECT s.id,s.name,u.name AS who,t.id AS contact,{ENDS} AS day FROM family_shares f JOIN trusted_contacts t ON t.id=f.contact_id AND t.status='accepted'
            JOIN supplies s ON s.user_id=f.user_id JOIN users u ON u.id=f.user_id
            WHERE f.supplies AND f.user_id<>%s AND %s IN (t.owner_user_id,t.contact_user_id) AND f.user_id IN (t.owner_user_id,t.contact_user_id)
            AND {ENDS} BETWEEN %s AND %s ORDER BY 5,1 LIMIT 1''', (uid, uid, today - timedelta(days=7), today + timedelta(days=RUNS_LOW))),
        # The newest thing that has hurt for some days. What is a year old is known to the person, and not asked about.
        ('SELECT id,words,began_on FROM body_aches WHERE user_id=%s AND ended_on IS NULL AND began_on BETWEEN %s AND %s ORDER BY began_on DESC,id DESC LIMIT 1',
         (uid, today - timedelta(days=60), today - timedelta(days=STILL_HURTS - 1))),
        # In the first days of January, whether the past year left enough to look back at.
        ('''SELECT (SELECT COUNT(*) FROM tasks WHERE user_id=%s AND completed AND completed_at>=%s)+(SELECT COUNT(*) FROM person_talks WHERE user_id=%s AND talked_on>=%s)
            +(SELECT COUNT(*) FROM moments WHERE user_id=%s AND day>=%s) AS n''', (uid, now - timedelta(days=365), uid, today - timedelta(days=365), uid, today - timedelta(days=365)))
        if today.month == 1 and today.day <= 10 else ('SELECT 0 AS n', ()),
        # A month of milk or help that is over and not yet settled, said in the first ten days.
        (UNSETTLED, (uid, today.replace(day=1), gone_month, gone_month)) if today.day <= 10 else ('SELECT 0 AS id,NULL::text AS name WHERE FALSE', ()),
        ('SELECT COUNT(*) AS n FROM tasks WHERE user_id=%s AND NOT completed AND (due_at IS NULL OR due_at<%s)', (uid, start - timedelta(days=1))),
        # An exam written down as work or as a meeting, far enough to prepare for, with no plan for that day yet.
        ('''SELECT title,day FROM (SELECT title,(due_at AT TIME ZONE %s)::date AS day FROM tasks t WHERE user_id=%s AND NOT completed AND due_at IS NOT NULL
                    AND NOT EXISTS(SELECT 1 FROM exam_plan_tasks e WHERE e.task_id=t.id)
                UNION ALL SELECT title,(starts_at AT TIME ZONE %s)::date FROM meetings WHERE user_id=%s AND repeats='once') ahead
            WHERE day BETWEEN %s AND %s AND title ~* %s AND NOT EXISTS(SELECT 1 FROM exam_plans p WHERE p.user_id=%s AND p.exam_date=ahead.day)
            ORDER BY day,title LIMIT 1''', (zone.key, uid, zone.key, uid, today + timedelta(days=PREPARE[0]), today + timedelta(days=PREPARE[1]), EXAM_WORDS, uid))])
    found = []
    if len(moods) == 3 and all(row['mood'] <= 2 for row in moods):
        found.append({'kind': 'heavy', 'light': True} if kept[0]['any'] else {'kind': 'heavy'})
    # What mattered most is asked about first: an exam or a doctor before tea with a friend.
    for row in sorted(held, key=lambda row: kind_of(row['title']) is None)[:1]:
        found.append({'kind': 'went', 'id': row['id'], 'title': row['title']})
    for row in [row for row in ahead if kind_of(row['title'])][:1]:
        found.append({'kind': 'ready', 'id': row['id'], 'title': row['title'], 'about': kind_of(row['title']),
                      'count': (row['starts_at'].astimezone(zone).date() - today).days})
    if papers:
        found.append({'kind': 'exam', 'id': papers[0]['day'].isoformat(), 'title': papers[0]['title'], 'count': (papers[0]['day'] - today).days})
    if hurting:
        found.append({'kind': 'ache', 'id': hurting[0]['id'], 'title': hurting[0]['words'], 'count': (today - hurting[0]['began_on']).days + 1})
    if ending:
        found.append({'kind': 'ends', 'id': ending[0]['id'], 'title': ending[0]['name'], 'count': (ending[0]['day'] - today).days})
    if unsettled:
        found.append({'kind': 'settle', 'id': unsettled[0]['id'], 'title': unsettled[0]['name'], 'month': gone_month.isoformat()[:7]})
    if theirs:
        found.append({'kind': 'theirs', 'id': theirs[0]['id'], 'title': theirs[0]['name'], 'name': theirs[0]['who'], 'contact': theirs[0]['contact'], 'count': (theirs[0]['day'] - today).days})
    if before:
        found.append({'kind': 'year', 'id': before[0]['id'], 'count': today.year - before[0]['entry_date'].year})
    if lived[0]['n'] >= A_YEAR_OF:
        found.append({'kind': 'turned'})
    if local.hour >= 17 and tomorrow[0]['n'] >= FULL:
        found.append({'kind': 'full', 'count': tomorrow[0]['n']})
    if short[0]['n'] == 3:
        found.append({'kind': 'short', 'count': 3})
    elif nights[0]['n'] >= LATE:
        found.append({'kind': 'late', 'count': nights[0]['n']})
    found += missed_measure(measures, now)
    if heap[0]['n'] >= HEAP:
        found.append({'kind': 'heap', 'count': heap[0]['n']})
    if keys:
        found.append({'kind': 'keys', 'key': keys[0]['kind']})
    if waiting:
        found.append({'kind': 'waiting', 'id': waiting[0]['id'], 'title': waiting[0]['title'], 'count': (now - waiting[0]['created_at']).days})
    return found
