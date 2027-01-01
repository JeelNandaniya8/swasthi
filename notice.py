"""The small things a person who cares would notice. At most one is said in a day, and it can be waved away.

Every line comes from what the person wrote down themselves, by plain rules. Nothing is sent to the AI, nothing is
stored, and no line judges, scores or names a condition."""
from datetime import datetime, time, timedelta

from together import read_all

LATE = 3
FULL = 5
WAITED = timedelta(days=30)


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
    moods, nights, tomorrow, measures, waiting, before = read_all(cur, [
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
        ('''SELECT entry_date FROM journal_entries WHERE user_id=%s AND to_char(entry_date,'MM-DD')=%s AND entry_date<%s ORDER BY entry_date DESC LIMIT 1''',
         (uid, today.strftime('%m-%d'), today))])
    found = []
    if len(moods) == 3 and all(row['mood'] <= 2 for row in moods):
        found.append({'kind': 'heavy'})
    if before:
        found.append({'kind': 'year', 'count': today.year - before[0]['entry_date'].year})
    if local.hour >= 17 and tomorrow[0]['n'] >= FULL:
        found.append({'kind': 'full', 'count': tomorrow[0]['n']})
    if nights[0]['n'] >= LATE:
        found.append({'kind': 'late', 'count': nights[0]['n']})
    found += missed_measure(measures, now)
    if waiting:
        found.append({'kind': 'waiting', 'id': waiting[0]['id'], 'title': waiting[0]['title'], 'count': (now - waiting[0]['created_at']).days})
    return found
