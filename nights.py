"""Time with books: what a person wrote, together with what the focus timer kept. There is no goal, no count of empty days
and no comparing with anybody. Nothing here goes to the AI or to Family."""
from datetime import date, datetime, time, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

WEEKS, SHOWN, MOST = 8, 200, 20000
# Both kinds of time in one list. A timer that ran less than a minute, or still runs, is not counted.
ALL = """(SELECT id,subject,minutes,day,FALSE AS timed,created_at FROM study_times WHERE user_id=%(uid)s AND day BETWEEN %(first)s AND %(last)s
    UNION ALL SELECT f.id,COALESCE(t.title,''),f.elapsed_seconds/60,(f.created_at AT TIME ZONE %(zone)s)::date,TRUE,f.created_at FROM focus_sessions f LEFT JOIN tasks t ON t.id=f.task_id
    WHERE f.user_id=%(uid)s AND f.status IN ('completed','cancelled') AND f.elapsed_seconds>=60 AND f.created_at>=%(start)s AND f.created_at<%(end)s)"""


def span(uid, first, last, zone):
    return {'uid': uid, 'first': first, 'last': last, 'zone': str(zone), 'start': datetime.combine(first, time(), zone), 'end': datetime.combine(last + timedelta(days=1), time(), zone)}


def by_subject(cur, where, limit=8):
    cur.execute(f"SELECT MAX(subject) AS name,SUM(minutes)::int AS minutes FROM {ALL} s WHERE subject<>'' GROUP BY LOWER(subject) ORDER BY 2 DESC,1 LIMIT %(limit)s", {**where, 'limit': limit})
    return [dict(row) for row in cur.fetchall()]


def entry_dict(row):
    return {'id': row['id'], 'subject': row['subject'], 'minutes': row['minutes'], 'day': row['day'].isoformat(), 'timed': row['timed']}


def told(data, today):
    subject, minutes = data.get('subject') or '', data.get('minutes')
    if not isinstance(subject, str) or len(subject := ' '.join(subject.split())) > 60:
        raise ValueError('Check the details.')
    if isinstance(minutes, bool) or not str(minutes).isdigit() or not 1 <= int(minutes) <= 1440:
        raise ValueError('Say how long it was, in minutes.')
    try:
        day = date.fromisoformat(data.get('day') or today.isoformat())
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not date(2000, 1, 1) <= day <= today:
        raise ValueError('Choose a day that has already come.')
    return subject, int(minutes), day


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

    def details():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the details.')
        return data

    def today_of(cur, uid):
        zone = alerts.zone_of(cur, uid)
        return datetime.now(timezone.utc).astimezone(zone).date(), zone

    @app.get('/api/nights')
    @private
    def nights_all(cur, uid):
        today, zone = today_of(cur, uid)
        monday = today - timedelta(days=today.weekday())
        where = span(uid, monday - timedelta(weeks=WEEKS - 1), today, zone)
        cur.execute(f'SELECT day,SUM(minutes)::int AS minutes FROM {ALL} s GROUP BY day', where)
        days = {row['day'].isoformat(): row['minutes'] for row in cur.fetchall()}
        cur.execute(f'SELECT * FROM {ALL} s ORDER BY day DESC,created_at DESC LIMIT %(limit)s', {**where, 'limit': SHOWN})
        entries = [entry_dict(row) for row in cur.fetchall()]
        return jsonify(today=today.isoformat(), weeks=WEEKS, days=days, entries=entries, subjects=by_subject(cur, span(uid, today - timedelta(days=27), today, zone)))

    @app.post('/api/nights')
    @private
    def night_add(cur, uid):
        data = details()
        try:
            client_id = str(UUID(str(data.get('client_id'))))
        except ValueError:
            raise ValueError('Check the details.') from None
        subject, minutes, day = told(data, today_of(cur, uid)[0])
        cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
        cur.execute('SELECT COUNT(*) AS n FROM study_times WHERE user_id=%s', (uid,))
        if cur.fetchone()['n'] >= MOST:
            raise ValueError('You have reached the limit for saved entries.')
        cur.execute('INSERT INTO study_times(user_id,client_id,subject,minutes,day) VALUES(%s,%s,%s,%s,%s) ON CONFLICT (user_id,client_id) DO NOTHING', (uid, client_id, subject, minutes, day))
        cur.execute('SELECT *,FALSE AS timed FROM study_times WHERE user_id=%s AND client_id=%s', (uid, client_id))
        return jsonify(entry=entry_dict(cur.fetchone())), 201

    @app.route('/api/nights/<int:entry_id>', methods=['PUT', 'DELETE'])
    @private
    def night_one(cur, uid, entry_id):
        if request.method == 'DELETE':
            cur.execute('DELETE FROM study_times WHERE id=%s AND user_id=%s RETURNING *,FALSE AS timed', (entry_id, uid))
        else:
            subject, minutes, day = told(details(), today_of(cur, uid)[0])
            cur.execute('UPDATE study_times SET subject=%s,minutes=%s,day=%s WHERE id=%s AND user_id=%s RETURNING *,FALSE AS timed', (subject, minutes, day, entry_id, uid))
        row = cur.fetchone()
        return jsonify(entry=entry_dict(row)) if row else (jsonify(error='This is no longer here.'), 404)
