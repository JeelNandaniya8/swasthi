"""Seven days as they were: what was finished, when, and with whom. It counts nothing against anyone."""
from collections import Counter
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from flask import jsonify, request

import alerts
import moves

EARLIER = 52
SHOWN = 200
NOON = 720

# Each row is (kind, the words that name it, the moment, or the day when only a day is known).
THINGS = f'''SELECT 'task' AS kind,title,completed_at AS at,NULL::date AS day FROM tasks WHERE user_id=%(uid)s AND completed AND completed_at>=%(since)s AND completed_at<%(until)s
    UNION ALL SELECT 'bill',b.title,p.paid_at,NULL FROM bill_payments p JOIN bills b ON b.id=p.bill_id WHERE p.user_id=%(uid)s AND p.paid_at>=%(since)s AND p.paid_at<%(until)s
    UNION ALL SELECT 'talk',p.name,t.created_at,t.talked_on FROM person_talks t JOIN people p ON p.id=t.person_id WHERE t.user_id=%(uid)s AND t.talked_on BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'habit',h.name,e.created_at,e.entry_date FROM habit_entries e JOIN habits h ON h.id=e.habit_id WHERE e.user_id=%(uid)s AND e.entry_date BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'meeting',m.title,n.held_at,NULL FROM meeting_notes n JOIN meetings m ON m.id=n.meeting_id WHERE n.user_id=%(uid)s AND n.held_at>=%(since)s AND n.held_at<%(until)s
    UNION ALL SELECT 'home',title,updated_at,done_on FROM home_things WHERE user_id=%(uid)s AND done_on BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'practice',q.topic,a.created_at,NULL FROM mock_test_attempts a JOIN mock_tests q ON q.id=a.test_id WHERE a.user_id=%(uid)s AND a.created_at>=%(since)s AND a.created_at<%(until)s
    UNION ALL SELECT 'focus',COALESCE(t.title,''),f.created_at,NULL FROM focus_sessions f LEFT JOIN tasks t ON t.id=f.task_id WHERE f.user_id=%(uid)s AND f.status='completed' AND f.created_at>=%(since)s AND f.created_at<%(until)s
    UNION ALL SELECT 'learnt',subject,created_at,day FROM study_times WHERE user_id=%(uid)s AND day BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'move',{moves.NAMED},created_at,day FROM moves WHERE user_id=%(uid)s AND day BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'journal','',created_at,entry_date FROM journal_entries WHERE user_id=%(uid)s AND entry_date BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'good',words,created_at,day FROM moments WHERE user_id=%(uid)s AND day BETWEEN %(start)s AND %(end)s
    UNION ALL SELECT 'story',COALESCE(p.name,s.who),s.created_at,s.day FROM stories s LEFT JOIN people p ON p.id=s.person_id WHERE s.user_id=%(uid)s AND s.day BETWEEN %(start)s AND %(end)s'''
FINISHED = f'SELECT * FROM ({THINGS}) finished ORDER BY at LIMIT %(shown)s'
# A year is asked for day by day, so a full one is still a small answer. Only people and good moments keep their words.
YEAR = f'''SELECT kind,COALESCE(day,(at AT TIME ZONE %(zone)s)::date) AS day,COUNT(*)::int AS many,
    CASE WHEN kind IN ('talk','good') THEN ARRAY_AGG(title ORDER BY at) END AS words FROM ({THINGS}) finished GROUP BY 1,2 ORDER BY 2,1'''
YEARS = 9
# From the pole star outwards: people, joy, habits, home, work.
RINGS = {'talk': 0, 'story': 0, 'good': 1, 'journal': 1, 'habit': 2, 'learnt': 2, 'move': 2, 'home': 3, 'bill': 3}


def week_window(now, zone):
    today = now.astimezone(ZoneInfo(zone)).date()
    start = today - timedelta(days=6)
    return start, today, datetime.combine(start, time.min, ZoneInfo(zone)).astimezone(timezone.utc)


def year_window(today, back):
    """Twelve whole months, the last of them the month it is now, or the same twelve some years before."""
    after = date(today.year - back + today.month // 12, today.month % 12 + 1, 1)
    return after.replace(year=after.year - 1), after


def year_of(rows, start, after):
    months, marks, talked = {}, {}, Counter()
    for row in rows:
        month = months.setdefault(row['day'].isoformat()[:7], {'count': 0, 'talks': 0, 'good': ''})
        month['count'] += row['many']
        spot = ((row['day'] - start).days, RINGS.get(row['kind'], 4))
        marks[spot] = marks.get(spot, 0) + row['many']
        if row['kind'] == 'talk':
            month['talks'] += row['many']
            talked.update(row['words'])
        if row['kind'] == 'good':
            month['good'] = row['words'][-1][:160]
    often = talked.most_common(2)
    # Two people met equally often are not put in order.
    name = often[0][0] if often and often[0][1] > 2 and (len(often) == 1 or often[0][1] > often[1][1]) else ''
    return {'start': start.isoformat(), 'days': (after - start).days, 'name': name, 'months': months,
            'marks': [[day, ring, many] for (day, ring), many in marks.items()]}


def star(row, zone):
    """A thing written down later, for an earlier day, keeps its day and claims no hour."""
    local = row['at'].astimezone(zone)
    day = row['day'] or local.date()
    minute = local.hour * 60 + local.minute if day == local.date() else None
    return {'kind': row['kind'], 'title': row['title'], 'day': day.isoformat(), 'minute': minute}


def register(app, b):
    @app.get('/api/week/year')
    def year_view():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        back = request.args.get('back', '0')
        if not back.isdecimal() or int(back) > YEARS:
            return jsonify(error='Choose a valid date.'), 400
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                zone = alerts.zone_of(cur, uid)
                start, after = year_window(datetime.now(timezone.utc).astimezone(zone).date(), int(back))
                since, until = (datetime.combine(day, time.min, zone).astimezone(timezone.utc) for day in (start, after))
                cur.execute(YEAR, {'uid': uid, 'start': start, 'end': after - timedelta(days=1), 'since': since, 'until': until, 'zone': zone.key})
                return jsonify(back=int(back), earlier=int(back) < YEARS, **year_of(cur.fetchall(), start, after))
        finally:
            conn.close()

    @app.get('/api/week')
    def week_view():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        back = request.args.get('back', '0')
        if not back.isdecimal() or int(back) > EARLIER:
            return jsonify(error='Choose a valid date.'), 400
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                zone = alerts.zone_of(cur, uid)
                start, end, _ = week_window(datetime.now(timezone.utc), zone.key)
                start, end = (day - timedelta(weeks=int(back)) for day in (start, end))
                since, until = (datetime.combine(day, time.min, zone).astimezone(timezone.utc) for day in (start, end + timedelta(days=1)))
                cur.execute(FINISHED, {'uid': uid, 'start': start, 'end': end, 'since': since, 'until': until, 'shown': SHOWN})
                stars = sorted((star(row, zone) for row in cur.fetchall()), key=lambda item: (item['day'], NOON if item['minute'] is None else item['minute']))
                return jsonify(start=start.isoformat(), end=end.isoformat(), back=int(back), earlier=int(back) < EARLIER, stars=stars)
        finally:
            conn.close()
