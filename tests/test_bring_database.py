"""The list for the market: one line for each thing, shown only to those it was shared with, and every mark can be taken back."""
import os
from uuid import uuid4

import pytest
from test_database_flows import db_app
from test_family_database import answer, ask, email, switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def need(c, *items, key=None):
    return c.post('/api/bring', json={'client_id': key or str(uuid4()), 'items': [{'name': name, 'amount': amount} for name, amount in items]})


names = lambda rows: [(row['name'], row['amount']) for row in rows]


def test_a_thing_stands_once_and_what_was_said_can_be_taken_back(db_app):
    _, c, db = db_app
    key = str(uuid4())
    assert need(c, ('Milk', ''), ('Rice', '5 kg'), key=key).status_code == 201
    need(c, ('Milk', ''), ('Rice', '5 kg'), key=key)
    later = str(uuid4())
    need(c, ('milk', '2 packets'), ('Soap', ''), key=later)
    assert names(c.get('/api/bring').json['items']) == [('Milk', '2 packets'), ('Rice', '5 kg'), ('Soap', '')]
    assert c.delete(f'/api/bring/said/{later}').json['ok']
    assert names(c.get('/api/bring').json['items']) == [('Milk', '2 packets'), ('Rice', '5 kg')]
    milk, rice = (row['id'] for row in c.get('/api/bring').json['items'])
    assert c.put(f'/api/bring/{rice}', json={'name': 'Milk', 'amount': ''}).status_code == 400
    assert c.put(f'/api/bring/{rice}', json={'name': 'Brown rice', 'amount': '1 kg'}).status_code == 200
    for _ in range(2):
        assert c.post(f'/api/bring/{milk}/brought', json={'brought': True}).status_code == 200
    got = c.get('/api/bring').json
    assert names(got['brought']) == [('Milk', '2 packets')] and got['usual'] == []
    need(c, ('Milk', ''))
    assert c.post(f'/api/bring/{milk}/brought', json={'brought': False}).status_code == 200
    assert [row['name'] for row in c.get('/api/bring').json['items']] == ['Brown rice', 'Milk'], 'The new line stands for both'
    for bad in ({'items': []}, {'items': [{'name': ' '}]}, {'items': [{'name': 'x' * 81}]}, {'items': 'milk'}, {'items': [3]}):
        assert c.post('/api/bring', json={'client_id': str(uuid4()), **bad}).status_code == 400, bad
    assert c.post(f'/api/bring/{rice}/brought', json={'brought': 1}).status_code == 400
    assert len(c.get('/api/export-data').json['bring_items']) == 3
    assert c.get('/api/answer', query_string={'about': 'bring'}).json['items'][0]['title'] == 'Brown rice'
    assert c.get('/api/workspace/search', query_string={'q': 'brown'}).json['items'][0]['kind'] == 'bring'


def test_a_jar_and_the_list_know_each_other(db_app):
    _, c, db = db_app
    jar = c.post('/api/supplies', json={'client_id': str(uuid4()), 'name': 'Milk powder', 'unit': '', 'amount': '2', 'used': '1', 'every_days': 1, 'remind_days': None}).json['supply']
    assert [row['name'] for row in c.get('/api/bring').json['low']] == ['Milk powder']
    need(c, ('milk powder', ''), ('Bread', ''))
    assert c.get('/api/bring').json['low'] == []
    found = lambda words: c.get('/api/answer', query_string={'about': 'done', 'kind': 'more', 'words': words}).json['items']
    assert found('bread')[0]['of'] == 'bring' and 'of' not in found('milk powder')[0]
    need(c, ('Milk', ''))
    assert [row['title'] for row in found('milk')] == ['Milk'], 'The very name on the list comes first'
    c.delete(f"/api/bring/{found('milk')[0]['id']}")
    got = c.post(f"/api/supplies/{jar['id']}/more", json={'amount': '3', 'ends_on': jar['ends_on']}).json
    assert got['brought'] and [row['name'] for row in c.get('/api/bring').json['items']] == ['Bread']
    assert c.put(f"/api/supplies/{jar['id']}", json={'name': 'Milk powder', 'unit': '', 'amount': '2', 'used': '1', 'every_days': 1, 'remind_days': None, 'brought': got['brought']}).status_code == 200
    assert [row['name'] for row in c.get('/api/bring').json['items']] == ['milk powder', 'Bread']


def test_only_someone_it_is_shared_with_sees_and_marks_it(db_app):
    main, owner, db = db_app
    need(owner, ('Milk', ''), ('Bread', ''))
    milk, bread = (row['id'] for row in owner.get('/api/bring').json['items'])
    link = ask(owner, email(db, 2)).json['id']
    near = main.app.test_client()
    near.environ_base['HTTP_X_CSRF_TOKEN'] = 'local-csrf'
    with owner.session_transaction() as mine, near.session_transaction() as theirs:
        theirs.update(mine)
    switch(near, 2)
    answer(near, link)
    assert near.get('/api/bring').json['shared'] == []
    assert near.post(f'/api/bring/{milk}/brought', json={'brought': True}).status_code == 404
    share = {'light': False, 'bills': False, 'home': False, 'supplies': False, 'bring': True, 'health': False}
    assert owner.put(f'/api/family/{link}', json={'share': share}).status_code == 200
    assert [row['name'] for row in near.get('/api/bring').json['shared'][0]['items']] == ['Milk', 'Bread']
    assert [row['name'] for row in near.get(f'/api/family/{link}/shared').json['bring']] == ['Milk', 'Bread']
    assert near.post(f'/api/bring/{milk}/brought', json={'brought': True}).status_code == 200
    assert owner.get('/api/bring').json['brought'][0]['by'] == 'other'
    assert near.put(f'/api/bring/{bread}', json={'name': 'Cake', 'amount': ''}).status_code == 404 and near.delete(f'/api/bring/{bread}').status_code == 404
    assert near.post(f'/api/bring/{milk}/brought', json={'brought': False}).status_code == 200
    owner.post(f'/api/bring/{milk}/brought', json={'brought': True})
    assert near.post(f'/api/bring/{milk}/brought', json={'brought': False}).status_code == 404, 'Only their own mark'
    # A page that was open before this choice existed leaves it off.
    share.pop('bring')
    owner.put(f'/api/family/{link}', json={'share': share})
    assert near.get('/api/bring').json['shared'] == []
