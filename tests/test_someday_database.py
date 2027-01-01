"""What someone would like to do one day: kept once, lived, taken back, and seen by nobody else."""
import os
from uuid import uuid4

import pytest
from test_database_flows import db_app

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def wish(c, kind, title, told='', key=None):
    return c.post('/api/someday', json={'client_id': key or str(uuid4()), 'kind': kind, 'title': title, 'told_by': told})


def test_a_wish_is_kept_once_lived_and_taken_back(db_app):
    _, c, db = db_app
    key = str(uuid4())
    film = wish(c, 'watch', 'Dangal', 'Ravi', key).json['wish']
    assert wish(c, 'watch', 'Dangal', 'Ravi', key).json['wish'] == film
    assert wish(c, 'watch', 'dangal').json['known'] is True
    wish(c, 'go', 'Ladakh')
    assert [one['title'] for one in c.get('/api/someday').json['wishes']] == ['Ladakh', 'Dangal']
    ask = lambda **more: c.get('/api/answer', query_string={'about': 'someday', **more}).json['items']
    assert len(ask()) == 2 and [one['told_by'] for one in ask(kind='watch')] == ['Ravi'] and ask(kind='read') == []
    found = lambda: c.get('/api/answer', query_string={'about': 'done', 'kind': 'lived', 'words': 'dangal'}).json['items']
    assert found() == [{'id': film['id'], 'title': 'Dangal', 'of': 'wish', 'already': False}]
    assert c.post(f"/api/someday/{film['id']}/lived", json={'lived': True}).json['wish']['lived_on']
    assert found()[0]['already'] is True and ask(kind='watch') == []
    assert c.post(f"/api/someday/{film['id']}/lived", json={'lived': False}).json['wish']['lived_on'] is None
    assert c.put(f"/api/someday/{film['id']}", json={'kind': 'read', 'title': 'Dangal, the book', 'told_by': ''}).json['wish']['kind'] == 'read'
    for bad in ({'kind': 'fly'}, {'title': ' '}, {'title': 'x' * 121}, {'told_by': 3}):
        assert c.post('/api/someday', json={'client_id': str(uuid4()), 'kind': 'watch', 'title': 'A', 'told_by': '', **bad}).status_code == 400, bad
    assert c.post(f"/api/someday/{film['id']}/lived", json={}).status_code == 400
    assert c.get('/api/workspace/search', query_string={'q': 'ladakh'}).json['items'][0]['kind'] == 'wish'
    assert len(c.get('/api/export-data').json['someday']) == 2
    with c.session_transaction() as session:
        session['user_id'] = 2
    assert c.get('/api/someday').json['wishes'] == []
    assert c.delete(f"/api/someday/{film['id']}").status_code == 404 and c.post(f"/api/someday/{film['id']}/lived", json={'lived': True}).status_code == 404


def test_something_from_the_planner_can_be_lived_too(db_app):
    _, c, db = db_app
    c.post('/api/tasks', json={'client_id': str(uuid4()), 'title': 'Goa trip', 'details': '', 'due_at': None, 'priority': 'medium'})
    assert c.get('/api/answer', query_string={'about': 'done', 'kind': 'lived', 'words': 'goa'}).json['items'][0]['of'] == 'task'
