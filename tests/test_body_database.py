"""Health card: facts and measured numbers are kept as written, stay private, and are never sent to the AI."""
import os
import uuid
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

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
    assert client.get('/api/body').json == {'facts': {}, 'readings': [], 'aches': []}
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
    assert client.get('/api/body').json == {'facts': {}, 'readings': [], 'aches': []}
    client.delete(f'/api/body/readings/{entry}')
    switch(client, 1)
    assert len(client.get('/api/body').json['readings']) == 1


def test_what_hurts_since_when_and_until_when(db_app):
    b, client, _ = db_app
    today = datetime.now(ZoneInfo('Asia/Kolkata')).date()

    def hurts(words, ago=0, **changes):
        return client.post('/api/body/aches', json={'client_id': str(uuid.uuid4()), 'words': words, 'began_on': (today - timedelta(days=ago)).isoformat(), **changes})
    key = str(uuid.uuid4())
    head = hurts(' Mathu  dukhe che ', 1, client_id=key).json['ache']
    assert (head['words'], head['days'], head['ended_on']) == ('Mathu dukhe che', 2, None)
    assert hurts('Mathu dukhe che', 1, client_id=key).json['ache']['id'] == head['id'], 'A retry keeps one'
    again = hurts('mathu dukhe che', 4).json['ache']
    assert (again['id'], again['days']) == (head['id'], 5), 'Said again it is the same one, and may have begun earlier'
    assert hurts('mathu dukhe che').json['ache']['days'] == 5
    for bad in (hurts(''), hurts('x' * 121), hurts('Knee', -1), hurts('Knee', began_on='soon'), hurts('Knee', client_id='1')):
        assert bad.status_code == 400
    hurts('My knee hurts')

    def asked(words=''):
        return client.get('/api/answer?about=done&kind=eased&words=' + words).json['items']
    assert [one['title'] for one in asked()] == ['My knee hurts', 'Mathu dukhe che']
    for words in ('headache', 'mathu', 'માથું', 'सिर'):
        assert [one['id'] for one in asked(words)] == [head['id']], words
    assert asked('tooth') == []
    noticed = [one for one in client.get('/api/workspace/today').json['noticed'] if one['kind'] == 'ache']
    assert [(one['title'], one['count']) for one in noticed] == [('Mathu dukhe che', 5)]
    change = lambda ended: client.put(f"/api/body/aches/{head['id']}", json={'ended': ended})
    assert change('yes').status_code == 400
    done = change(True).json['ache']
    assert done['ended_on'] == today.isoformat() and done['days'] == 5
    assert change(True).json['ache']['ended_on'] == today.isoformat()
    assert change(False).json['ache']['ended_on'] is None
    change(True)
    second = hurts('Mathu dukhe che').json['ache']
    assert second['id'] != head['id'], 'It came back, and that is a new one'
    assert change(False).status_code == 409
    assert [(one['words'], bool(one['ended_on'])) for one in client.get('/api/body').json['aches']] == [('Mathu dukhe che', False), ('My knee hurts', False), ('Mathu dukhe che', True)]
    assert len(client.get('/api/export-data').json['body_aches']) == 3
    told = client.get('/api/answer?about=hurt&words=headache').json['items']
    assert [(one['title'], one['days'], bool(one['ended_on'])) for one in told] == [('Mathu dukhe che', 1, False), ('Mathu dukhe che', 5, True)]
    assert client.get('/api/answer?about=hurt&words=tooth').json['items'] == [] and len(client.get('/api/answer?about=hurt').json['items']) == 3
    switch(client, 2)
    assert client.get('/api/body').json['aches'] == [] and asked() == [] and change(True).status_code == 409
    client.delete(f"/api/body/aches/{head['id']}")
    switch(client, 1)
    assert len(client.get('/api/body').json['aches']) == 3
    client.delete(f"/api/body/aches/{head['id']}")
    assert len(client.get('/api/body').json['aches']) == 2
