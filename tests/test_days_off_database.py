"""Days off: kept once, no class on them, seen on Today and in the month, and taken back."""
import os
from datetime import date, timedelta
from uuid import uuid4

import pytest
from test_database_flows import db_app

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def test_no_class_meets_on_a_day_off(db_app):
    _, c, db = db_app
    today = date.fromisoformat(c.get('/api/classes').json['today'])
    day = lambda by: (today + timedelta(days=by)).isoformat()
    assert c.post('/api/classes', json={'client_id': str(uuid4()), 'name': 'Physics', 'place': '', 'need': 75, 'held': 0, 'there': 0, 'times': [{'weekday': n, 'starts': '23:58'} for n in range(7)]}).status_code == 201
    seen = lambda kind: [item['day'] for item in c.get('/api/ahead').json['items'] if item['kind'] == kind]
    assert len(seen('class')) == 7 and len(c.get('/api/classes').json['day']) == 1
    add = lambda first, last, key=None, **more: c.post('/api/days-off', json={'client_id': key or str(uuid4()), 'from': first, 'until': last, **more})
    key = str(uuid4())
    off = add(day(0), day(2), key, words='Diwali').json['off']
    assert add(day(0), day(2), key).json['off'] == off and add(day(1), day(1)).json['known'] is True
    assert seen('class') == [day(n) for n in (3, 4, 5, 6)] and seen('off') == [day(0), day(1), day(2)]
    classes = c.get('/api/classes').json
    assert classes['day'] == [] and classes['closed'] is True
    now = c.get('/api/workspace/today').json
    assert now['rest'] == {**off, 'days': 0, 'left': 2} and not [item for item in now['day'] if item['kind'] == 'class']
    ask = lambda **more: c.get('/api/answer', query_string={'about': 'rest', **more}).json['items']
    assert ask() == [off] and ask(**{'from': day(1)}) == [off] and ask(**{'from': day(3)}) == []
    for first, last in ((day(3), day(2)), (day(0), day(121)), ('soon', day(1)), (day(-60), day(-50))):
        assert add(first, last).status_code == 400
    assert len(c.get('/api/export-data').json['days_off']) == 1
    with c.session_transaction() as session:
        session['user_id'] = 2
    assert c.delete(f"/api/days-off/{off['id']}").status_code == 404
    with c.session_transaction() as session:
        session['user_id'] = 1
    assert c.delete(f"/api/days-off/{off['id']}").status_code == 200 and len(seen('class')) == 7


def test_one_thing_to_do_now(db_app):
    _, c, db = db_app
    ask = lambda: c.get('/api/answer', query_string={'about': 'now_do'}).json
    assert ask()['next'] is None and ask()['task'] is None and ask()['wish'] is None
    c.post('/api/tasks', json={'client_id': str(uuid4()), 'title': 'One day', 'details': '', 'due_at': None, 'priority': 'high'})
    c.post('/api/tasks', json={'client_id': str(uuid4()), 'title': 'Long due', 'details': '', 'due_at': '2026-01-01T04:30:00Z', 'priority': 'low'})
    c.post('/api/someday', json={'client_id': str(uuid4()), 'kind': 'watch', 'title': 'Dangal', 'told_by': ''})
    got = ask()
    assert got['task']['title'] == 'Long due' and got['task']['today'] is True and got['wish']['title'] == 'Dangal'
