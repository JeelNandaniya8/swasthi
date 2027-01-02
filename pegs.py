"""Who has what. A book with a friend, a mixer at the repair shop, a ladder from next door: the peg remembers it until it is home.

Nobody else is told anything. A message to the other person goes only when this person sends it."""
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts

MOST, HOME_AGAIN = 2000, 20


def peg_dict(row):
    return {'id': row['id'], 'way': row['way'], 'why': row['why'], 'name': row['name'], 'who': row['who'], 'since': row['since'].isoformat(),
            'due_on': row['due_on'] and row['due_on'].isoformat(), 'back_on': row['back_on'] and row['back_on'].isoformat()}


def away(cur, uid):
    """Everything not yet in its place. What has a day comes first."""
    cur.execute('SELECT * FROM pegs WHERE user_id=%s AND back_on IS NULL ORDER BY due_on NULLS LAST,id DESC', (uid,))
    return [peg_dict(row) for row in cur.fetchall()]


def soonest(cur, uid, today):
    """For Today: what goes back or comes back today or tomorrow, or was to have done so within the last two weeks."""
    cur.execute('SELECT id,way,name,who,due_on FROM pegs WHERE user_id=%s AND back_on IS NULL AND due_on BETWEEN %s AND %s ORDER BY due_on DESC,id LIMIT 1', (uid, today - timedelta(days=14), today + timedelta(days=1)))
    row = cur.fetchone()
    return row and {'id': row['id'], 'way': row['way'], 'name': row['name'], 'who': row['who'], 'days': (row['due_on'] - today).days}


def told(data, today):
    def words(key, longest):
        value = data.get(key) or ''
        if not isinstance(value, str) or len(value := ' '.join(value.split())) > longest:
            raise ValueError('Check the details.')
        return value

    def day(key, empty):
        try:
            return date.fromisoformat(data[key]) if data.get(key) else empty
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
    way, why, name, who = data.get('way'), data.get('why') or 'use', words('name', 80), words('who', 60)
    if way not in ('out', 'in') or why not in ('use', 'fix', 'wash'):
        raise ValueError('Check the details.')
    if not name:
        raise ValueError('Write what it is.')
    if why == 'use' and not who:
        raise ValueError('Write their name.')
    since, due = day('since', today), day('due_on', None)
    if not date(1950, 1, 1) <= since <= today:
        raise ValueError('Choose a day up to today.')
    if due and not since <= due <= today + timedelta(days=3660):
        raise ValueError('Choose a valid date.')
    # Only one's own things go for repair or washing.
    return 'out' if why != 'use' else way, why, name, who, since, due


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

    def ring(cur, uid, row):
        """One word the evening before, while there is still time to keep it by the door."""
        due = row['due_on'] and not row['back_on']
        alerts.put(cur, uid, 'peg', row['id'], row['name'], alerts.moment(row['due_on'] - timedelta(days=1), 19, alerts.zone_of(cur, uid)) if due else None)

    @app.get('/api/pegs')
    @private
    def pegs_all(cur, uid):
        cur.execute('SELECT * FROM pegs WHERE user_id=%s AND back_on IS NOT NULL ORDER BY back_on DESC,id DESC LIMIT %s', (uid, HOME_AGAIN))
        home = [peg_dict(row) for row in cur.fetchall()]
        return jsonify(today=today_of(cur, uid).isoformat(), away=away(cur, uid), home=home)

    @app.post('/api/pegs')
    @private
    def peg_add(cur, uid):
        data = details()
        try:
            client_id = str(UUID(str(data.get('client_id'))))
        except ValueError:
            raise ValueError('Check the details.') from None
        told_now = told(data, today_of(cur, uid))
        cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))
        cur.execute('SELECT COUNT(*) AS n FROM pegs WHERE user_id=%s', (uid,))
        if cur.fetchone()['n'] >= MOST:
            raise ValueError('You have reached the limit for saved entries.')
        cur.execute('INSERT INTO pegs(user_id,client_id,way,why,name,who,since,due_on) VALUES(%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT (user_id,client_id) DO NOTHING', (uid, client_id, *told_now))
        cur.execute('SELECT * FROM pegs WHERE user_id=%s AND client_id=%s', (uid, client_id))
        row = cur.fetchone()
        ring(cur, uid, row)
        return jsonify(peg=peg_dict(row)), 201

    @app.route('/api/pegs/<int:peg_id>', methods=['PUT', 'DELETE'])
    @private
    def peg_one(cur, uid, peg_id):
        if request.method == 'DELETE':
            cur.execute('DELETE FROM pegs WHERE id=%s AND user_id=%s RETURNING *', (peg_id, uid))
        else:
            cur.execute('UPDATE pegs SET way=%s,why=%s,name=%s,who=%s,since=%s,due_on=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *', (*told(details(), today_of(cur, uid)), peg_id, uid))
        row = cur.fetchone()
        if not row:
            return jsonify(error='This is no longer here.'), 404
        if request.method == 'DELETE':
            alerts.put(cur, uid, 'peg', peg_id, '', None)
        else:
            ring(cur, uid, row)
        return jsonify(peg=peg_dict(row))

    @app.post('/api/pegs/<int:peg_id>/back')
    @private
    def peg_back(cur, uid, peg_id):
        back = details().get('back')
        if not isinstance(back, bool):
            raise ValueError('Check the details.')
        cur.execute('UPDATE pegs SET back_on=CASE WHEN %s THEN COALESCE(back_on,%s) END,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *', (back, today_of(cur, uid), peg_id, uid))
        row = cur.fetchone()
        if not row:
            return jsonify(error='This is no longer here.'), 404
        ring(cur, uid, row)
        return jsonify(peg=peg_dict(row))
