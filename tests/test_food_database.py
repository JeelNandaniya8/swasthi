import os
from datetime import datetime, timedelta, timezone

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')


def test_kitchen_remembers_dishes_and_when_they_were_eaten(db_app):
    _, c, db = db_app
    assert c.get('/api/food').json == {'dishes': []}
    r = c.post('/api/food', json={'dishes': [{'name': ' Khichdi ', 'meal': 'evening', 'needs': ['rice', 'moong  dal', 'rice', '']}, {'name': 'Poha'}]})
    assert r.status_code == 201, r.json
    first, second = r.json['dishes']
    assert (first['name'], first['meal'], first['needs'], first['eaten']) == ('Khichdi', 'evening', ['rice', 'moong dal'], [])
    assert second['meal'] == 'any' and first['id'] != second['id']
    again = c.post('/api/food', json={'dishes': [{'name': 'khichdi', 'needs': ['something']}]}).json['dishes']
    assert len(again) == 2 and again[0]['needs'] == ['rice', 'moong dal'], 'A second press changes nothing'

    today = datetime.now(timezone.utc).date().isoformat()
    meal = {'on': today, 'meal': 'evening'}
    path = f"/api/food/{first['id']}/eaten"
    assert c.post(path, json=meal).json['dishes'][0]['eaten'] == [meal]
    assert c.post(path, json=meal).json['dishes'][0]['eaten'] == [meal]
    assert c.delete(path, json=meal).json['dishes'][0]['eaten'] == []
    for asked in ('khichdi', 'when did we eat khichdi', 'khichdi kyare khadhi hati?', 'ખીચડી'):
        c.post(path, json=meal)
        found = [one for one in c.get('/api/workspace/search', query_string={'q': asked}).json['items'] if one['kind'] == 'dish']
        assert (not found) if asked == 'ખીચડી' else [(one['title'], one['at'], one['id']) for one in found] == [('Khichdi', today, first['id'])], asked
    far = (datetime.now(timezone.utc).date() - timedelta(days=9)).isoformat()
    for wrong in ({'on': far, 'meal': 'noon'}, {'on': today, 'meal': 'any'}, {'on': 'soon', 'meal': 'noon'}, [], None):
        assert c.post(path, json=wrong).status_code == 400

    assert c.put(f"/api/food/{second['id']}", json={'name': 'KHICHDI'}).status_code == 400
    changed = c.put(f"/api/food/{second['id']}", json={'name': 'Batata poha', 'meal': 'morning', 'needs': []}).json['dishes'][1]
    assert changed['name'] == 'Batata poha' and changed['id'] == second['id'] and changed['meal'] == 'morning'
    kept = c.get('/api/export-data').json['food_plans']
    assert len(kept) == 1 and [dish['name'] for dish in kept[0]['inputs']['dishes']] == ['Khichdi', 'Batata poha']
    assert [dish['name'] for dish in c.delete(f"/api/food/{first['id']}").json['dishes']] == ['Batata poha']
    assert c.delete(f"/api/food/{first['id']}").status_code == 404
    new = c.post('/api/food', json={'dishes': [{'name': 'Idli'}]}).json['dishes'][-1]
    assert new['id'] > second['id'], 'A number is never used twice'


def test_kitchen_limits_ownership_and_csrf(db_app):
    _, c, db = db_app
    for wrong in ({}, {'dishes': []}, {'dishes': ['Dal']}, {'dishes': [{'name': ''}]}, {'dishes': [{'name': 'x' * 61}]}, {'dishes': [{'name': 'Dal', 'meal': 'midnight'}]}, {'dishes': [{'name': 'Dal', 'needs': ['x'] * 13}]}, {'dishes': [{'name': 'Dal', 'needs': 'rice'}]}):
        assert c.post('/api/food', json=wrong).status_code == 400, wrong
    assert c.post('/api/food', json={'dishes': [{'name': 'Dal'}]}, headers={'X-CSRF-Token': ''}).status_code == 403
    for start in (0, 40):
        assert c.post('/api/food', json={'dishes': [{'name': f'Dish {n}'} for n in range(start, start + 40)]}).status_code == 201
    assert c.post('/api/food', json={'dishes': [{'name': 'One more'}]}).status_code == 400
    assert len(c.get('/api/food').json['dishes']) == 80
    with c.session_transaction() as session:
        session['user_id'] = 2
    other = c.get('/api/food')
    assert other.status_code in (200, 401) and not (other.json.get('dishes') or [])
