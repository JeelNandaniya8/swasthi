"""One alert row per bill, person, meeting, birthday, thing at home, kind thought or supply that runs low, delivered by the existing reminder scheduler."""
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from flask import g, has_request_context, request

KINDS = ('bill', 'person', 'meeting', 'birthday', 'home', 'family', 'supply', 'trip', 'chance', 'kin', 'peg')


def zone_of(cur, uid):
    # Signing in has just read it. A page that only reads need not ask the far database again.
    if has_request_context() and request.method == 'GET' and g.get('authenticated_user_id') == uid:
        return ZoneInfo(g.authenticated_user_profile['workspace_timezone'])
    cur.execute('SELECT timezone FROM workspace_preferences WHERE user_id=%s', (uid,))
    row = cur.fetchone()
    return ZoneInfo(row['timezone'] if row else 'Asia/Kolkata')


def moment(day, hour, zone):
    return datetime.combine(day, time(hour), zone).astimezone(timezone.utc)


def put(cur, uid, kind, source_id, title, at):
    """Set the next alert, or remove it when there is none or its time has already passed."""
    if at is None or at <= datetime.now(timezone.utc):
        cur.execute('DELETE FROM reminders WHERE kind=%s AND source_id=%s AND user_id=%s', (kind, source_id, uid))
        return
    cur.execute('''INSERT INTO reminders(user_id,title,note,next_run_at,recurrence,active,email_enabled,created_at,kind,source_id)
        VALUES(%s,%s,'',%s,'once',TRUE,FALSE,NOW(),%s,%s)
        ON CONFLICT(kind,source_id) WHERE source_id IS NOT NULL
        DO UPDATE SET title=EXCLUDED.title,next_run_at=EXCLUDED.next_run_at,active=TRUE''', (uid, title, at, kind, source_id))


def free_day(cur, uid, person_id, first, hour, zone):
    """People are suggested one a day, so a full week of calls never lands together."""
    cur.execute("SELECT next_run_at FROM reminders WHERE user_id=%s AND kind='person' AND active AND source_id<>%s", (uid, person_id))
    taken = {row['next_run_at'].astimezone(zone).date() for row in cur.fetchall()}
    while first in taken or moment(first, hour, zone) <= datetime.now(timezone.utc):
        first += timedelta(days=1)
    return first
