"""What to bring from the market. One line for each thing, and whoever is at the shop can mark it, when the list was shared with them."""
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import wraps
from uuid import UUID

from flask import jsonify, request

import alerts
import supplies

OPEN = 200
ONCE = 60
USUAL = 12
SOON = 7

# The lists of those who chose to show theirs to this person. Both must still be close.
SHARED = '''FROM trusted_contacts t JOIN family_shares s ON s.contact_id=t.id AND s.user_id<>%(uid)s AND s.bring JOIN users u ON u.id=s.user_id
    WHERE t.status='accepted' AND %(uid)s IN (t.owner_user_id,t.contact_user_id) AND s.user_id IN (t.owner_user_id,t.contact_user_id)'''


def words(data, name, longest):
    value = data.get(name, '')
    value = ' '.join(value.split()) if isinstance(value, str) else None
    if value is None or len(value) > longest:
        raise ValueError('Keep the name shorter.')
    return value


def clean(item):
    if not isinstance(item, dict):
        raise ValueError('Check the details.')
    name, amount = words(item, 'name', 80), words(item, 'amount', 40)
    if not name:
        raise ValueError('Say what it is.')
    return name, amount


def said_by(data):
    try:
        return str(UUID(str(data.get('client_id'))))
    except ValueError:
        raise ValueError('Check the details.') from None


def waiting(cur, uid):
    cur.execute('SELECT id,name,amount FROM bring_items WHERE user_id=%s AND brought_at IS NULL ORDER BY id', (uid,))
    return [dict(row) for row in cur.fetchall()]


def load(cur, uid):
    zone = alerts.zone_of(cur, uid)
    now = datetime.now(timezone.utc).astimezone(zone)
    midnight = now.replace(hour=0, minute=0, second=0, microsecond=0)
    items = waiting(cur, uid)
    cur.execute('''SELECT b.id,b.name,b.amount,CASE WHEN b.brought_by<>b.user_id THEN u.name END AS by FROM bring_items b LEFT JOIN users u ON u.id=b.brought_by
        WHERE b.user_id=%s AND b.brought_at>=%s ORDER BY b.brought_at DESC,b.id DESC LIMIT 100''', (uid, midnight))
    brought = [dict(row) for row in cur.fetchall()]
    jars = supplies.load(cur, uid, now.date())
    known = {jar['name'].lower(): jar for jar in jars}
    for item in brought:
        jar = known.get(item['name'].lower())
        # What was counted today was perhaps already filled, so it is not offered again.
        item['jar'] = {key: jar[key] for key in ('id', 'bought', 'unit', 'ends_on')} if jar and jar['counted_on'] < now.date().isoformat() else None
    here = {item['name'].lower() for item in items + brought}
    cur.execute('''SELECT (ARRAY_AGG(name ORDER BY brought_at DESC))[1] AS name,LOWER(name) AS low FROM bring_items WHERE user_id=%s AND brought_at IS NOT NULL
        GROUP BY LOWER(name) ORDER BY COUNT(*) DESC,MAX(brought_at) DESC LIMIT %s''', (uid, USUAL * 3))
    usual = [row['name'] for row in cur.fetchall() if row['low'] not in here][:USUAL]
    return {'items': items, 'brought': brought, 'usual': usual,
            'low': [{'name': jar['name'], 'days': jar['days']} for jar in jars if jar['days'] <= SOON and jar['name'].lower() not in here][:6]}


def shared(cur, uid):
    """What others near to this person still need, only from those who switched it on."""
    cur.execute('SELECT DISTINCT s.user_id,u.name ' + SHARED + ' ORDER BY s.user_id LIMIT 12', {'uid': uid})
    people = cur.fetchall()
    if not people:
        return []
    cur.execute('SELECT id,user_id,name,amount FROM bring_items WHERE user_id=ANY(%s) AND brought_at IS NULL ORDER BY id LIMIT 600', ([row['user_id'] for row in people],))
    rows = cur.fetchall()
    lists = [{'name': one['name'], 'items': [{key: row[key] for key in ('id', 'name', 'amount')} for row in rows if row['user_id'] == one['user_id']]} for one in people]
    return [one for one in lists if one['items']]


def reopen(cur, uid, item_id):
    """Back on the list. When the same thing was asked for again meanwhile, that line stands for both."""
    cur.execute('''UPDATE bring_items b SET brought_at=NULL,brought_by=NULL WHERE id=%s AND user_id=%s AND brought_at IS NOT NULL
        AND NOT EXISTS(SELECT 1 FROM bring_items o WHERE o.user_id=b.user_id AND o.brought_at IS NULL AND LOWER(o.name)=LOWER(b.name))''', (item_id, uid))


def brought_by_name(cur, uid, name):
    """Something was bought in another place of Swasthi, so it need not stand on the list any more."""
    cur.execute('UPDATE bring_items SET brought_at=NOW(),brought_by=%s WHERE user_id=%s AND brought_at IS NULL AND LOWER(name)=LOWER(%s) RETURNING id', (uid, uid, name))
    row = cur.fetchone()
    return row and row['id']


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

    def details():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError('Check the details.')
        return data

    missing = lambda: (jsonify(error='This is no longer on your list.'), 404)

    def turn(cur, uid):
        """Two phones of one home may write at the same moment. They take turns."""
        cur.execute('SELECT id FROM users WHERE id=%s FOR NO KEY UPDATE', (uid,))

    @app.route('/api/bring', methods=['GET', 'POST'])
    @private
    def bring_list(uid):
        with db() as (conn, cur):
            if request.method == 'GET':
                return jsonify(**load(cur, uid), shared=shared(cur, uid))
            data = details()
            client_id, items = said_by(data), data.get('items')
            if not isinstance(items, list) or not 1 <= len(items) <= ONCE:
                raise ValueError('Check the details.')
            items = [clean(item) for item in items]
            turn(cur, uid)
            cur.execute('SELECT 1 FROM bring_items WHERE user_id=%s AND client_id=%s LIMIT 1', (uid, client_id))
            if not cur.fetchone():
                cur.execute('SELECT COUNT(*) AS n FROM bring_items WHERE user_id=%s AND brought_at IS NULL', (uid,))
                if cur.fetchone()['n'] + len(items) > OPEN:
                    raise ValueError('You have reached the limit for saved entries.')
                for line, (name, amount) in enumerate(items):
                    cur.execute('''INSERT INTO bring_items(user_id,client_id,line,name,amount) VALUES(%s,%s,%s,%s,%s)
                        ON CONFLICT(user_id,LOWER(name)) WHERE brought_at IS NULL DO UPDATE SET amount=COALESCE(NULLIF(EXCLUDED.amount,''),bring_items.amount)''', (uid, client_id, line, name, amount))
            found = waiting(cur, uid)
            conn.commit()
        return jsonify(items=found), 201

    @app.delete('/api/bring/said/<uuid:client_id>')
    @private
    def bring_unsaid(uid, client_id):
        """Takes back what was added in one breath. What was on the list before stays."""
        with db() as (conn, cur):
            cur.execute('DELETE FROM bring_items WHERE user_id=%s AND client_id=%s AND brought_at IS NULL', (uid, str(client_id)))
            conn.commit()
        return jsonify(ok=True)

    @app.route('/api/bring/<int:item_id>', methods=['PUT', 'DELETE'])
    @private
    def bring_one(uid, item_id):
        with db() as (conn, cur):
            turn(cur, uid)
            if request.method == 'DELETE':
                cur.execute('DELETE FROM bring_items WHERE id=%s AND user_id=%s RETURNING id', (item_id, uid))
            else:
                name, amount = clean(details())
                cur.execute('SELECT 1 FROM bring_items WHERE user_id=%s AND brought_at IS NULL AND LOWER(name)=LOWER(%s) AND id<>%s', (uid, name, item_id))
                if cur.fetchone():
                    raise ValueError('This is already on the list.')
                cur.execute('UPDATE bring_items SET name=%s,amount=%s WHERE id=%s AND user_id=%s AND brought_at IS NULL RETURNING id', (name, amount, item_id, uid))
            if not cur.fetchone():
                return missing()
            conn.commit()
        return jsonify(ok=True)

    @app.post('/api/bring/<int:item_id>/brought')
    @private
    def bring_brought(uid, item_id):
        """Marked at the shop, by the one whose list it is or by someone it is shown to. Each can take back only their own mark."""
        on = details().get('brought')
        if type(on) is not bool:
            raise ValueError('Check the details.')
        with db() as (conn, cur):
            cur.execute('SELECT user_id,brought_at,brought_by FROM bring_items WHERE id=%(id)s AND (user_id=%(uid)s OR user_id IN (SELECT s.user_id ' + SHARED + ')) FOR UPDATE', {'id': item_id, 'uid': uid})
            row = cur.fetchone()
            if not row or not on and uid not in (row['user_id'], row['brought_by']):
                return missing()
            if on and not row['brought_at']:
                cur.execute('UPDATE bring_items SET brought_at=NOW(),brought_by=%s WHERE id=%s', (uid, item_id))
            elif not on and row['brought_at']:
                turn(cur, row['user_id'])
                reopen(cur, row['user_id'], item_id)
            conn.commit()
        return jsonify(ok=True)
