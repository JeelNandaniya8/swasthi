import os
from datetime import date, timedelta
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')


def test_an_hour_with_books_is_written_found_changed_and_taken_back(db_app):
    _, c, db = db_app
    empty = c.get('/api/nights').json
    today = date.fromisoformat(empty['today'])
    assert empty['days'] == {} and empty['entries'] == [] and empty['subjects'] == []
    add = lambda key=None, **more: c.post('/api/nights', json={'client_id': key or str(uuid4()), **more})
    key = str(uuid4())
    first = add(key, subject='Physics', minutes=120)
    assert first.status_code == 201 and add(key, subject='Physics', minutes=120).json['entry']['id'] == first.json['entry']['id']
    add(subject='physics', minutes='30', day=(today - timedelta(days=1)).isoformat())
    last = add(subject='', minutes=45).json['entry']
    # The focus timer lights the same windows. What still runs does not.
    with db() as conn, conn.cursor() as cur:
        for spent, state in ((1500, 'completed'), (30, 'cancelled'), (900, 'running')):
            cur.execute("""INSERT INTO focus_sessions(user_id,client_id,duration_seconds,elapsed_seconds,status,last_started_at,created_at)
                SELECT id,gen_random_uuid(),1500,%s,%s,NOW(),NOW() FROM users ORDER BY id LIMIT 1""", (spent, state))
    got = c.get('/api/nights').json
    assert got['days'][today.isoformat()] == 190 and [(one['name'].lower(), one['minutes']) for one in got['subjects']] == [('physics', 150)]
    assert sorted(one['minutes'] for one in got['entries'] if one['timed']) == [25]
    for bad in ({'minutes': 0}, {'minutes': 1441}, {'minutes': True}, {'minutes': '1.5'}, {'minutes': 20, 'day': (today + timedelta(days=1)).isoformat()}, {'minutes': 20, 'subject': 'x' * 61}, {'minutes': 20, 'subject': 5}):
        assert add(**bad).status_code == 400, bad
    ask = lambda **more: c.get('/api/answer', query_string={'from': (today - timedelta(days=6)).isoformat(), 'to': today.isoformat(), **more}).json
    assert ask(about='learnt')['minutes'] == 220 and ask(about='learnt', words='physics')['minutes'] == 150 and ask(about='last', words='physics')['items'][0]['days'] == 0
    assert any(star['kind'] == 'learnt' for star in c.get('/api/week').json['stars'])
    assert any(item['kind'] == 'learnt' for item in c.get('/api/workspace/search', query_string={'q': 'physics'}).json['items'])
    url = f"/api/nights/{last['id']}"
    assert c.put(url, json={'subject': 'Maths', 'minutes': 60}).json['entry']['subject'] == 'Maths'
    assert c.delete(url).status_code == 200 and c.delete(url).status_code == 404
