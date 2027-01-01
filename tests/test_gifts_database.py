import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))


def day(count):
    return (datetime.now(ZONE).date() + timedelta(days=count)).isoformat()


def add(c, name='Ramesh kaka', way='got', amount='1100', **more):
    return c.post('/api/gifts', json={'name': name, 'way': way, 'amount': amount, 'occasion': 'Wedding', 'day': day(-400), 'client_id': str(uuid4()), **more})


def test_a_wedding_is_written_and_remembered(db_app):
    _, c, _ = db_app
    key, same = str(uuid4()), {'way': 'got', 'occasion': 'Wedding', 'day': day(-400)}
    whole = {'client_id': key, 'items': [{'name': 'Ramesh kaka', 'amount': '1100', **same}, {'name': 'Meera', 'amount': '501', **same}, {'name': 'Sharma family', 'thing': 'Clock', **same}]}
    assert c.post('/api/gifts', json=whole).json['count'] == 3 and c.post('/api/gifts', json=whole).json['count'] == 3, 'A retry does not write it twice'
    assert add(c, 'ramesh KAKA', 'gave', '2100', day=day(-2)).status_code == 201
    seen = c.get('/api/gifts').json
    assert [home['name'] for home in seen['homes']] == ['ramesh KAKA', 'Sharma family', 'Meera'], 'One home however it is written'
    assert (seen['homes'][0]['times'], seen['homes'][0]['got']['amount'], seen['homes'][0]['gave']['amount'], seen['homes'][1]['gave']) == (2, '1100.00', '2100.00', None)
    assert seen['days'] == [{'occasion': 'Wedding', 'day': day(-400), 'homes': 3, 'total': '1601.00'}]
    past = c.get('/api/gifts/home', query_string={'name': 'Ramesh kaka'}).json['gifts']
    assert [one['way'] for one in past] == ['gave', 'got']
    answer = c.get('/api/answer', query_string={'about': 'gift', 'words': 'ramesh'}).json['items']
    assert len(answer) == 1 and answer[0]['got']['amount'] == '1100.00'
    found = [one for one in c.get('/api/workspace/search', query_string={'q': 'ramesh'}).json['items'] if one['kind'] == 'gift']
    assert len(found) == 1
    assert c.put(f"/api/gifts/{past[1]['id']}", json={**past[1], 'amount': '1151'}).json['gift']['amount'] == '1151.00'
    assert c.delete(f"/api/gifts/{past[0]['id']}").json['ok'] and c.delete(f"/api/gifts/{past[0]['id']}").status_code == 404


def test_gifts_are_checked_and_private(db_app):
    _, c, _ = db_app
    for bad in ({'name': ''}, {'way': 'owes'}, {'amount': None}, {'amount': '-1'}, {'day': day(1)}, {'occasion': 'x' * 81}, {'items': []}, {'items': [1]}):
        assert add(c, **bad).status_code == 400, bad
    one = add(c).json['gift']
    with c.session_transaction() as session:
        session['user_id'] = 2
    assert c.get('/api/gifts').json['homes'] == [] and c.get('/api/gifts/home', query_string={'name': 'Ramesh kaka'}).json['gifts'] == []
    assert c.put(f"/api/gifts/{one['id']}", json=one).status_code == 404 and c.delete(f"/api/gifts/{one['id']}").status_code == 404
