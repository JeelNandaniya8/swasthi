"""Good moments: kept once, read back by chance, never another person's, and offered on a heavy day."""
import os
import uuid
from datetime import date, timedelta

import pytest
from test_database_flows import db_app
from test_hub_database import switch
from test_notice_database import life  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def keep(client, words='Ba laughed', **changes):
    return client.post('/api/moments', json={'client_id': str(uuid.uuid4()), 'words': words, **changes})


def test_one_line_is_kept_once_and_can_be_said_better_or_let_go(db_app):
    _, client, _ = db_app
    once = str(uuid.uuid4())
    first = keep(client, '  Ba   laughed\n on the phone ', client_id=once)
    assert first.status_code == 201 and first.json['moment']['words'] == 'Ba laughed on the phone'
    assert keep(client, 'Ba laughed on the phone', client_id=once).json['moment']['id'] == first.json['moment']['id']
    far = (date.today() + timedelta(days=3)).isoformat()
    for bad in ({'words': '  '}, {'words': 'x' * 281}, {'words': 5}, {'client_id': 'x'}, {'day': far}, {'day': 'soon'}, {'day': '1800-01-01'}):
        assert keep(client, **{'words': 'Good', **bad}).status_code == 400
    url = f"/api/moments/{first.json['moment']['id']}"
    assert client.put(url, json={'words': ''}).status_code == client.put(url, json=[]).status_code == 400
    assert client.put(url, json={'words': 'Ba sang'}).json['moment']['words'] == 'Ba sang'
    assert [item['words'] for item in client.get('/api/export-data').json['moments']] == ['Ba sang']
    assert client.get('/api/workspace/search?q=sang').json['items'][0]['kind'] == 'moment'
    assert [star['title'] for star in client.get('/api/week').json['stars'] if star['kind'] == 'good'] == ['Ba sang']
    switch(client, 2)
    assert client.get('/api/moments').json == {'moments': [], 'more': False} and client.get('/api/moments/any').json == {'moment': None}
    assert client.put(url, json={'words': 'Mine'}).status_code == client.delete(url).status_code == 404
    assert client.get('/api/workspace/search?q=sang').json['items'] == []
    switch(client, 1)
    assert client.delete(url).status_code == 200 and client.get('/api/moments').json['moments'] == []


def test_older_ones_follow_without_a_gap_and_chance_does_not_repeat_itself(db_app):
    _, client, _ = db_app
    today = date.today() - timedelta(days=1)
    for n in range(63):
        assert keep(client, f'Good {n}', day=(today - timedelta(days=n // 2)).isoformat()).status_code == 201
    page = client.get('/api/moments').json
    rest = client.get(f"/api/moments?after={page['moments'][-1]['id']}").json
    seen = [item['id'] for item in page['moments'] + rest['moments']]
    assert page['more'] and not rest['more'] and len(page['moments']) == 60 and len(set(seen)) == len(seen) == 63
    for item in rest['moments'][:-1]:
        client.delete(f"/api/moments/{item['id']}")
    for item in page['moments'][1:]:
        client.delete(f"/api/moments/{item['id']}")
    one, two = (item['id'] for item in client.get('/api/moments').json['moments'])
    assert all(client.get(f'/api/moments/any?but={one}').json['moment']['id'] == two for _ in range(8))
    client.delete(f'/api/moments/{two}')
    assert client.get(f'/api/moments/any?but={one}').json['moment']['id'] == one


def test_a_heavy_day_is_offered_one_only_when_there_is_one(life):  # noqa: F811
    from test_notice_database import NOW
    for hours in (1, 30, 60):
        life.write('INSERT INTO check_ins(user_id,mood,energy,created_at) VALUES(%s,1,2,%s)', NOW - timedelta(hours=hours))
    assert life.seen()[0] == {'kind': 'heavy'}
    life.write('INSERT INTO moments(user_id,client_id,words,day) VALUES(%s,%s,%s,%s)', str(uuid.uuid4()), 'Ba laughed', NOW.date())
    assert life.seen()[0] == {'kind': 'heavy', 'light': True}


def test_it_asks_for_a_sign_in(db_app):
    module, _, _ = db_app
    stranger = module.app.test_client()
    assert stranger.get('/api/moments').status_code == stranger.get('/api/moments/any').status_code == 401
