"""What a home cooks, and how long each dish has waited. Plain memory: no calories, no diet, no advice about health."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from uuid import UUID, uuid5

from flask import jsonify, request
from psycopg2.extras import Json

MEALS = ('any', 'morning', 'noon', 'evening')
LIMIT, NEEDS, KEPT = 80, 12, 20
KITCHEN = UUID('6f1b4a52-8a0e-4d0b-9a75-1c1f3b6f0d11')
SHELF = "SELECT inputs FROM food_plans WHERE user_id=%s AND client_id=%s"


def words(value, most, missing=None):
    value = ' '.join(value.split()) if isinstance(value, str) else ''
    if not value and missing:
        raise ValueError(missing)
    if len(value) > most:
        raise ValueError(f'Keep it under {most} characters.')
    return value


def clean(data):
    if not isinstance(data, dict):
        raise ValueError('Write the name of the dish.')
    needs = data.get('needs') or []
    if not isinstance(needs, list) or len(needs) > NEEDS:
        raise ValueError('Keep up to 12 things it needs.')
    meal = data.get('meal') or 'any'
    if meal not in MEALS:
        raise ValueError('Choose when it is eaten.')
    seen = dict.fromkeys(filter(None, (words(item, 40) for item in needs)))
    return {'name': words(data.get('name'), 60, 'Write the name of the dish.'), 'meal': meal, 'needs': list(seen)}


def dishes(cur, uid):
    cur.execute(SHELF, (uid, str(uuid5(KITCHEN, str(uid)))))
    row = cur.fetchone()
    return row['inputs']['dishes'] if row else []


def register(app, b):
    @contextmanager
    def kitchen(uid):
        """The one shelf of this home, held while it changes, so two phones cannot lose each other's dish."""
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                key = str(uuid5(KITCHEN, str(uid)))
                cur.execute('SELECT id FROM users WHERE id=%s FOR UPDATE', (uid,))
                cur.execute(SHELF, (uid, key))
                row = cur.fetchone()
                shelf = row['inputs'] if row else {'dishes': [], 'next': 1}
                yield shelf
                cur.execute('''INSERT INTO food_plans(user_id,client_id,inputs,preview) VALUES(%s,%s,%s,'{}')
                    ON CONFLICT(user_id,client_id) DO UPDATE SET inputs=EXCLUDED.inputs''', (uid, key, Json(shelf)))
            conn.commit()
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
                return jsonify(error='Please log in first.'), 401
            try:
                return fn(uid, *args, **kwargs)
            except ValueError as error:
                return jsonify(error=str(error)), 400
            except LookupError:
                return jsonify(error='This dish is not here any more.'), 404
        return wrapped

    def find(shelf, dish_id):
        for dish in shelf['dishes']:
            if dish['id'] == dish_id:
                return dish
        raise LookupError

    def unique(shelf, name, dish_id=None):
        return all(dish['id'] == dish_id or dish['name'].casefold() != name.casefold() for dish in shelf['dishes'])

    def eaten(data):
        try:
            day = date.fromisoformat(data.get('on') if isinstance(data, dict) else '')
        except (TypeError, ValueError):
            raise ValueError('Choose a valid date.') from None
        # Somewhere on earth it is already tomorrow, or still yesterday.
        if abs(day - datetime.now(timezone.utc).date()) > timedelta(days=1):
            raise ValueError('Choose a valid date.')
        if data.get('meal') not in MEALS[1:]:
            raise ValueError('Choose when it is eaten.')
        return {'on': day.isoformat(), 'meal': data['meal']}

    @app.get('/api/food')
    @private
    def food(uid):
        conn = b['get_db']()
        try:
            with conn.cursor() as cur:
                found = dishes(cur, uid)
        finally:
            conn.close()
        return jsonify(dishes=found)

    @app.post('/api/food')
    @private
    def add_food(uid):
        data = request.get_json(silent=True)
        wanted = data.get('dishes') if isinstance(data, dict) else None
        if not isinstance(wanted, list) or not 1 <= len(wanted) <= 40:
            raise ValueError('Write the name of the dish.')
        wanted = [clean(one) for one in wanted]
        with kitchen(uid) as shelf:
            # A dish that is already here stays as it is, so a second press changes nothing.
            for dish in wanted:
                if not unique(shelf, dish['name']):
                    continue
                if len(shelf['dishes']) >= LIMIT:
                    raise ValueError('Keep up to 80 dishes. Take one off first.')
                shelf['dishes'].append({'id': shelf['next'], **dish, 'since': datetime.now(timezone.utc).date().isoformat(), 'eaten': []})
                shelf['next'] += 1
        return jsonify(dishes=shelf['dishes']), 201

    @app.put('/api/food/<int:dish_id>')
    @private
    def change_food(uid, dish_id):
        new = clean(request.get_json(silent=True))
        with kitchen(uid) as shelf:
            dish = find(shelf, dish_id)
            if not unique(shelf, new['name'], dish_id):
                raise ValueError('This dish is already here.')
            dish.update(new)
        return jsonify(dishes=shelf['dishes'])

    @app.delete('/api/food/<int:dish_id>')
    @private
    def remove_food(uid, dish_id):
        with kitchen(uid) as shelf:
            shelf['dishes'].remove(find(shelf, dish_id))
        return jsonify(dishes=shelf['dishes'])

    @app.route('/api/food/<int:dish_id>/eaten', methods=['POST', 'DELETE'])
    @private
    def eat_food(uid, dish_id):
        meal = eaten(request.get_json(silent=True))
        with kitchen(uid) as shelf:
            dish = find(shelf, dish_id)
            kept = [one for one in dish['eaten'] if one != meal]
            if request.method == 'POST':
                kept.append(meal)
            dish['eaten'] = sorted(kept, key=lambda one: (one['on'], MEALS.index(one['meal'])))[-KEPT:]
        return jsonify(dishes=shelf['dishes'])
