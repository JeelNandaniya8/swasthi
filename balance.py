"""Where the last four weeks went: on how many days each part of a life was touched. It is a picture, not a mark.
Nothing here goes to the AI or to Family, and a day that was lived but not written is never called empty."""
from datetime import datetime, time, timedelta, timezone

from flask import jsonify

import alerts
import week

DAYS = 28
# Three parts are for doing and three for being. The mobile hangs them on two arms.
PARTS = {'work': ('task', 'meeting', 'practice', 'focus', 'learnt'), 'home': ('home', 'bill', 'brought'), 'body': ('move', 'sleep', 'reading'),
         'people': ('talk', 'story'), 'joy': ('good', 'lived'), 'quiet': ('journal', 'checkin')}
# A finished habit is somebody's own, and nobody can say from outside which part it belongs to. It is left out.
TOUCHED = f'''SELECT kind,ARRAY_AGG(DISTINCT COALESCE(day,(at AT TIME ZONE %(zone)s)::date)) AS days FROM ({week.THINGS}
    UNION ALL SELECT 'sleep','',woke_at,NULL FROM sleeps WHERE user_id=%(uid)s AND woke_at>=%(since)s AND woke_at<%(until)s
    UNION ALL SELECT 'reading','',taken_at,NULL FROM body_readings WHERE user_id=%(uid)s AND taken_at>=%(since)s AND taken_at<%(until)s
    UNION ALL SELECT 'checkin','',created_at,NULL FROM check_ins WHERE user_id=%(uid)s AND created_at>=%(since)s AND created_at<%(until)s
    UNION ALL SELECT 'brought','',brought_at,NULL FROM bring_items WHERE user_id=%(uid)s AND brought_at>=%(since)s AND brought_at<%(until)s
    UNION ALL SELECT 'lived','',updated_at,lived_on FROM someday WHERE user_id=%(uid)s AND lived_on BETWEEN %(start)s AND %(end)s) touched GROUP BY kind'''


def load(cur, uid, zone):
    today = datetime.now(timezone.utc).astimezone(zone).date()
    start = today - timedelta(days=2 * DAYS - 1)
    since, until = (datetime.combine(day, time.min, zone).astimezone(timezone.utc) for day in (start, today + timedelta(days=1)))
    cur.execute(TOUCHED, {'uid': uid, 'start': start, 'end': today, 'since': since, 'until': until, 'zone': zone.key})
    found = {row['kind']: set(row['days']) for row in cur.fetchall()}
    first, last_week = today - timedelta(days=DAYS - 1), today - timedelta(days=6)
    parts = []
    for name, kinds in PARTS.items():
        days = set().union(*(found.get(kind, ()) for kind in kinds))
        now = {kind: len([day for day in found.get(kind, ()) if day >= first]) for kind in kinds}
        parts.append({'part': name, 'days': len([day for day in days if day >= first]), 'before': len([day for day in days if day < first]),
                      'week': len([day for day in days if day >= last_week]), 'last': max(days).isoformat() if days else None,
                      'kinds': [{'kind': kind, 'days': many} for kind, many in sorted(now.items(), key=lambda item: -item[1]) if many]})
    return {'today': today.isoformat(), 'span': DAYS, 'parts': parts}


def register(app, b):
    @app.get('/api/balance')
    def balance_view():
        uid = b['require_user_id']()
        if not uid:
            return jsonify(error='Please log in first.', login_required=True), 401
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                return jsonify(load(cur, uid, alerts.zone_of(cur, uid)))
        finally:
            conn.close()
