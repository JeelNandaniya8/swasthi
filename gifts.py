"""The notebook of gifts between homes. It says what was given and what came, and never that anyone owes anything."""
from contextlib import contextmanager
from datetime import date, datetime, timezone
from functools import wraps

from flask import jsonify, request

import alerts
from money import amount_of, client_id_of
from together import read_all

KEPT, AT_ONCE, HOMES = 6000, 300, 800


def words(value):
    value = ' '.join(value.split()) if isinstance(value, str) else ''
    if len(value) > 80:
        raise ValueError('Keep it under 80 characters.')
    return value


def clean(data, today):
    if not isinstance(data, dict):
        raise ValueError('Check the details.')
    name, thing, occasion, way = words(data.get('name')), words(data.get('thing')), words(data.get('occasion')), data.get('way')
    if not name:
        raise ValueError('Write their name.')
    if way not in ('gave', 'got'):
        raise ValueError('Check the details.')
    amount = amount_of(data['amount']) if data.get('amount') not in (None, '') else None
    if amount is None and not thing:
        raise ValueError('Write how much, or what it was.')
    try:
        day = date.fromisoformat(data.get('day'))
    except (TypeError, ValueError):
        raise ValueError('Choose a valid date.') from None
    if not 1930 <= day.year or day > today:
        raise ValueError('Choose a day up to today.')
    return name, way, amount, thing, occasion, day


def shown(row):
    return {'id': row['id'], 'name': row['name'], 'way': row['way'], 'amount': row['amount'] and str(row['amount']), 'thing': row['thing'], 'occasion': row['occasion'], 'day': row['day'].isoformat()}


def homes(cur, uid, limit=HOMES):
    """One line for every home, the one heard from last first, with the newest gift each way."""
    last = lambda way: f"(ARRAY_AGG(JSONB_BUILD_OBJECT('amount',amount::text,'thing',thing,'occasion',occasion,'day',day) ORDER BY day DESC,id DESC) FILTER (WHERE way='{way}'))[1] AS {way}"
    cur.execute(f'''SELECT (ARRAY_AGG(name ORDER BY id DESC))[1] AS name,COUNT(*) AS times,{last('gave')},{last('got')} FROM gifts WHERE user_id=%s
        GROUP BY LOWER(name) ORDER BY MAX(day) DESC,MAX(id) DESC LIMIT %s''', (uid, limit))
    return [{'name': row['name'], 'times': row['times'], 'gave': row['gave'], 'got': row['got']} for row in cur.fetchall()]


def register(app, b):
    @contextmanager
    def db():
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                yield conn, cur
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def private(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            uid = b['require_user_id']()
            if not uid:
                return jsonify(error='Please log in first.', login_required=True), 401
            try:
                return fn(uid, *args, **kwargs)
            except ValueError as error:
                return jsonify(error=str(error)), 400
        return wrapped

    def local_today(cur, uid):
        return datetime.now(timezone.utc).astimezone(alerts.zone_of(cur, uid)).date()

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    @app.route('/api/gifts', methods=['GET', 'POST'])
    @private
    def gifts_list(uid):
        with db() as (conn, cur):
            today = local_today(cur, uid)
            if request.method == 'GET':
                found = homes(cur, uid)
                days, = read_all(cur, [('''SELECT MIN(occasion) AS occasion,day,COUNT(*) AS homes,SUM(amount) AS total FROM gifts WHERE user_id=%s AND way='got' AND occasion<>''
                    GROUP BY LOWER(occasion),day HAVING COUNT(*)>1 ORDER BY day DESC LIMIT 12''', (uid,))])
                return jsonify(today=today.isoformat(), homes=found, days=[{'occasion': row['occasion'], 'day': row['day'].isoformat(), 'homes': row['homes'], 'total': str(row['total'] or 0)} for row in days])
            data = request.get_json(silent=True)
            if not isinstance(data, dict):
                raise ValueError('Check the details.')
            client_id, items = client_id_of(data), data.get('items', [data])
            if not isinstance(items, list) or not 1 <= len(items) <= AT_ONCE:
                raise ValueError('Write up to 300 homes at a time.')
            items = [clean(item, today) for item in items]
            cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
            cur.execute('SELECT * FROM gifts WHERE user_id=%s AND client_id=%s ORDER BY line', (uid, client_id))
            rows = cur.fetchall()
            if not rows:
                cur.execute('SELECT COUNT(*) AS n FROM gifts WHERE user_id=%s', (uid,))
                if cur.fetchone()['n'] + len(items) > KEPT:
                    raise ValueError('That is the most Swasthi can keep here. Remove an old one first.')
                columns = list(zip(*items))
                cur.execute('''INSERT INTO gifts(user_id,client_id,line,name,way,amount,thing,occasion,day)
                    SELECT %s,%s,n,name,way,amount,thing,occasion,day FROM UNNEST(%s::text[],%s::text[],%s::numeric[],%s::text[],%s::text[],%s::date[]) WITH ORDINALITY AS new(name,way,amount,thing,occasion,day,n) RETURNING *''',
                            (uid, client_id, *map(list, columns)))
                rows = sorted(cur.fetchall(), key=lambda row: row['line'])
            conn.commit()
            return jsonify(gift=shown(rows[0]), count=len(rows)), 201

    @app.get('/api/gifts/home')
    @private
    def gifts_home(uid):
        """Everything between this home and one other, newest first."""
        with db() as (_, cur):
            cur.execute('SELECT * FROM gifts WHERE user_id=%s AND LOWER(name)=LOWER(%s) ORDER BY day DESC,id DESC LIMIT 200', (uid, words(request.args.get('name'))))
            return jsonify(gifts=[shown(row) for row in cur.fetchall()])

    @app.route('/api/gifts/<int:number>', methods=['PUT', 'DELETE'])
    @private
    def gifts_one(uid, number):
        with db() as (conn, cur):
            if request.method == 'DELETE':
                cur.execute('DELETE FROM gifts WHERE id=%s AND user_id=%s RETURNING id', (number, uid))
            else:
                cur.execute('UPDATE gifts SET name=%s,way=%s,amount=%s,thing=%s,occasion=%s,day=%s,updated_at=NOW() WHERE id=%s AND user_id=%s RETURNING *', (*clean(request.get_json(silent=True), local_today(cur, uid)), number, uid))
            row = cur.fetchone()
            if not row:
                return missing()
            conn.commit()
            return jsonify(ok=True) if request.method == 'DELETE' else jsonify(gift=shown(row))
