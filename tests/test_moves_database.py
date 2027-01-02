import os
from datetime import date, timedelta
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')


def test_a_walk_is_written_found_changed_and_taken_back(db_app):
    _, c, db = db_app
    empty = c.get('/api/moves').json
    today = date.fromisoformat(empty['today'])
    assert empty['entries'] == [] and empty['year']['n'] == 0
    add = lambda key=None, **more: c.post('/api/moves', json={'client_id': key or str(uuid4()), **more})
    key = str(uuid4())
    walk = add(key, kind='walk', km='3')
    assert walk.status_code == 201 and add(key, kind='walk', km='3').json['entry']['id'] == walk.json['entry']['id']
    add(kind='walk', steps='2700')
    add(kind='gym', minutes='45', what='left out')
    game = add(kind='game', what='cricket', minutes=60).json['entry']
    year = c.get('/api/moves').json['year']
    # 2,700 steps are about two kilometres, and the page says "about".
    assert (year['km'], year['minutes'], year['steps'], year['nearly'], year['n'], year['days']) == ('5', 105, 2700, True, 4, 1)
    week = c.get('/api/moves').json['weeks'][0]
    assert week['week'] == (today - timedelta(days=today.weekday())).isoformat() and week['km'] == '5' and week['minutes'] == 105
    for bad in ({'kind': 'walk'}, {'kind': 'fly', 'km': 1}, {'kind': 'run', 'km': '-1'}, {'kind': 'run', 'km': '1.234'}, {'kind': 'gym', 'minutes': 1500}, {'kind': 'gym', 'minutes': True}, {'kind': 'walk', 'km': 2, 'day': (today + timedelta(days=1)).isoformat()}, {'kind': 'walk', 'km': 2, 'day': 'soon'}):
        assert add(**bad).status_code == 400, bad
    ask = lambda **more: c.get('/api/answer', query_string=more).json
    span = {'from': (today - timedelta(days=6)).isoformat(), 'to': today.isoformat()}
    assert ask(about='moved', kind='walk', **span)['km'] == '5' and ask(about='moved', kind='gym', **span)['minutes'] == 45 and ask(about='moved', kind='swim', **span)['n'] == 0
    assert ask(about='last', words='gym')['items'][0]['days'] == 0 and ask(about='times', words='cricket', **span)['items'][0]['many'] == 1
    assert {star['title'] for star in c.get('/api/week').json['stars'] if star['kind'] == 'move'} == {'Walk', 'Exercise', 'cricket'}
    found = c.get('/api/workspace/search', query_string={'q': 'cricket'}).json
    assert any(item['kind'] == 'move' for item in found['items']), found
    url = f"/api/moves/{game['id']}"
    assert c.put(url, json={'kind': 'game', 'what': 'garba', 'minutes': 90}).json['entry']['what'] == 'garba'
    assert c.delete(url).status_code == 200 and c.delete(url).status_code == 404
    with db() as conn, conn.cursor() as cur:
        cur.execute('SELECT COUNT(*) AS n FROM moves')
        assert cur.fetchone()['n'] == 3
