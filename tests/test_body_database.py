"""Health card: facts and measured numbers are kept as written, stay private, and are never sent to the AI."""
import os
import uuid

import pytest
from test_database_flows import db_app
from test_hub_database import switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def measure(client, **changes):
    return client.post('/api/body/readings', json={'client_id': str(uuid.uuid4()), 'kind': 'pressure', 'value': '130', 'second': '85', **changes})


def fact(client, kind, value):
    return client.put(f'/api/body/facts/{kind}', json={'value': value})


def test_facts_and_numbers_are_kept_as_written(db_app):
    b, client, _ = db_app
    assert client.get('/api/body').json == {'facts': {}, 'readings': []}
    assert fact(client, 'blood', 'B+').status_code == 200 and fact(client, 'allergies', '  Penicillin,   peanuts ').status_code == 200
    fact(client, 'blood', 'O-')
    same = str(uuid.uuid4())
    first = measure(client, client_id=same).json['id']
    assert measure(client, client_id=same).json['id'] == first
    measure(client, kind='sugar', value='142.50', second=None, meal='after')
    measure(client, kind='temperature', value='38.2', second=None)
    data = client.get('/api/body').json
    assert data['facts'] == {'blood': 'O-', 'allergies': 'Penicillin, peanuts'}
    assert [(r['kind'], r['value'], r['second'], r['meal']) for r in data['readings']] == [('temperature', '38.2', None, ''), ('sugar', '142.5', None, 'after'), ('pressure', '130', '85', '')]
    assert not any('Penicillin' in part or '142' in part for part in map(str, b.load_active_memory_bundle(1, None, 'healer')))
    fact(client, 'allergies', '')
    client.delete(f'/api/body/readings/{first}')
    data = client.get('/api/body').json
    assert data['facts'] == {'blood': 'O-'} and len(data['readings']) == 2
    export = client.get('/api/export-data').json
    assert len(export['body_facts']) == 1 and len(export['body_readings']) == 2


def test_only_the_latest_of_each_kind_are_sent(db_app):
    _, client, _ = db_app
    for n in range(14):
        measure(client, kind='weight', value=str(60 + n), second=None)
    measure(client)
    readings = client.get('/api/body').json['readings']
    assert [r['value'] for r in readings if r['kind'] == 'weight'] == [str(73 - n) for n in range(12)] and len(readings) == 13


def test_health_validates_and_stays_private(db_app):
    _, client, _ = db_app
    for wrong in ({'value': '85', 'second': '130'}, {'second': None}, {'value': '999'}, {'value': 'NaN'}, {'value': True}, {'kind': 'mood'}, {'meal': 'after'}, {'client_id': 'x'},
                  {'kind': 'temperature', 'value': '60', 'second': None}, {'kind': 'sugar', 'value': '100', 'meal': 'soon'}):
        assert measure(client, **wrong).status_code == 400, wrong
    for kind, value in (('blood', 'C+'), ('height', '170'), ('conditions', 'x' * 401), ('medicines', None)):
        assert fact(client, kind, value).status_code == 400, kind
    fact(client, 'conditions', 'Asthma')
    entry = measure(client).json['id']
    switch(client, 2)
    assert client.get('/api/body').json == {'facts': {}, 'readings': []}
    client.delete(f'/api/body/readings/{entry}')
    switch(client, 1)
    assert len(client.get('/api/body').json['readings']) == 1
