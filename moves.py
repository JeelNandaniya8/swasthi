"""Walks, runs, games and exercise, as the person wrote them. There is no goal, no count of days missed and no word about
what is enough: for some hearts and knees less is right, and only a doctor knows. Nothing here goes to the AI or to Family."""
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
import body

KINDS = ('walk', 'run', 'ride', 'gym', 'yoga', 'swim', 'dance', 'game', 'other')
SHOWN, MOST, WEEKS = 120, 20000, 8
# An ordinary step is about three quarters of a metre, so a count of steps is shown as "about" so many kilometres.
STEPS = 1350
FAR = f"COALESCE(km,CASE WHEN kind IN ('walk','run') THEN ROUND(steps/{STEPS}.0,2) END)"

NAMED = "CASE WHEN what<>'' THEN what ELSE CASE kind WHEN 'walk' THEN 'Walk' WHEN 'run' THEN 'Run' WHEN 'ride' THEN 'Cycling' WHEN 'gym' THEN 'Exercise' WHEN 'yoga' THEN 'Yoga' WHEN 'swim' THEN 'Swimming' WHEN 'dance' THEN 'Dance' WHEN 'game' THEN 'A game' ELSE 'Something else' END END"


def entry_dict(row):
    return {'id': row['id'], 'kind': row['kind'], 'what': row['what'], 'km': body.plain(row['km']), 'minutes': row['minutes'], 'steps': row['steps'], 'day': row['day'].isoformat()}


def total(cur, uid, first, last, kind='all'):
    """Everything of a stretch of days. nearly: some of the road was counted in steps."""
    cur.execute(f"""SELECT COUNT(*) AS n,COUNT(DISTINCT day) AS days,COALESCE(SUM({FAR}),0) AS km,COALESCE(SUM(minutes),0) AS minutes,COALESCE(SUM(steps),0) AS steps,
        COALESCE(BOOL_OR(km IS NULL AND steps IS NOT NULL),FALSE) AS nearly FROM moves WHERE user_id=%s AND day BETWEEN %s AND %s AND (%s='all' OR kind=%s)""", (uid, first, last, kind, kind))
    row = cur.fetchone()
    return {**row, 'km': body.plain(round(row['km'], 1)), 'minutes': int(row['minutes']), 'steps': int(row['steps'])}


def whole(value, most):
    if value in (None, ''):
        return None
    if isinstance(value, bool) or not str(value).isdigit() or not 1 <= int(value) <= most:
        raise ValueError('Check the number and try again.')
    return int(value)


def told(data, today):
    kind, what = data.get('kind'), data.get('what') or ''
    if kind not in KINDS or not isinstance(what, str) or len(what := ' '.join(what.split())) > 60:
        raise ValueError('Check the details.')
    km = None if data.get('km') in (None, '') else body.number(data['km'], ((.01, 1000),))
    minutes, steps = whole(data.get('minutes'), 1440), whole(data.get('steps'), 200000)
    if not (km or minutes or steps):
        raise ValueError('Say how far or how long.')
    try:
        day = date.fromisoformat(data.get('day') or today.isoformat())
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not date(2000, 1, 1) <= day <= today:
        raise ValueError('Choose a day that has already come.')
    return kind, what if kind in ('game', 'other') else '', km, minutes, steps, day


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

    today_of = lambda cur, uid: datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    @app.get('/api/moves')
    @private
    def moves_all(cur, uid):
        today = today_of(cur, uid)
        cur.execute('SELECT * FROM moves WHERE user_id=%s ORDER BY day DESC,id DESC LIMIT %s', (uid, SHOWN))
        entries = [entry_dict(row) for row in cur.fetchall()]
        monday = today - timedelta(days=today.weekday())
        cur.execute(f"""SELECT (day-EXTRACT(ISODOW FROM day)::int+1) AS week,COALESCE(SUM({FAR}),0) AS km,COALESCE(SUM(minutes) FILTER (WHERE {FAR} IS NULL),0) AS minutes,COUNT(*) AS n
            FROM moves WHERE user_id=%s AND day>=%s GROUP BY 1 ORDER BY 1 DESC""", (uid, monday - timedelta(weeks=WEEKS - 1)))
        weeks = [{'week': row['week'].isoformat(), 'km': body.plain(round(row['km'], 1)), 'minutes': int(row['minutes']), 'n': row['n']} for row in cur.fetchall()]
        return jsonify(today=today.isoformat(), entries=entries, weeks=weeks, year=total(cur, uid, today.replace(month=1, day=1), today))

    @app.post('/api/moves')
    @private
    def move_add(cur, uid):
        data = details()
        try:
            client_id = str(UUID(str(data.get('client_id'))))
        except ValueError:
            raise ValueError('Check the details.') from None
        kind, what, km, minutes, steps, day = told(data, today_of(cur, uid))
        cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
        cur.execute('SELECT COUNT(*) AS n FROM moves WHERE user_id=%s', (uid,))
        if cur.fetchone()['n'] >= MOST:
            raise ValueError('You have reached the limit for saved entries.')
        cur.execute('INSERT INTO moves(user_id,client_id,kind,what,km,minutes,steps,day) VALUES(%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT (user_id,client_id) DO NOTHING', (uid, client_id, kind, what, km, minutes, steps, day))
        cur.execute('SELECT * FROM moves WHERE user_id=%s AND client_id=%s', (uid, client_id))
        return jsonify(entry=entry_dict(cur.fetchone())), 201

    @app.route('/api/moves/<int:entry_id>', methods=['PUT', 'DELETE'])
    @private
    def move_one(cur, uid, entry_id):
        if request.method == 'DELETE':
            cur.execute('DELETE FROM moves WHERE id=%s AND user_id=%s RETURNING *', (entry_id, uid))
        else:
            kind, what, km, minutes, steps, day = told(details(), today_of(cur, uid))
            cur.execute('UPDATE moves SET kind=%s,what=%s,km=%s,minutes=%s,steps=%s,day=%s WHERE id=%s AND user_id=%s RETURNING *', (kind, what, km, minutes, steps, day, entry_id, uid))
        row = cur.fetchone()
        return jsonify(entry=entry_dict(row)) if row else (jsonify(error='This is no longer here.'), 404)
