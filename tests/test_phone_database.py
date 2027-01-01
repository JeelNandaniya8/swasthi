"""The key the home screen holds opens one short summary, for one person, until they log out everywhere."""
import os
import re
from datetime import datetime, timedelta, timezone

import pytest
from test_database_flows import db_app
from test_hub_database import insert, switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def ask(app, key):
    return app.test_client().get('/api/phone/day', headers={'Authorization': 'Bearer ' + key} if key is not None else {})


def test_the_home_screen_key_opens_today_and_nothing_else(db_app):
    module, client, db = db_app
    app = module.app
    soon = datetime.now(timezone.utc) + timedelta(seconds=5)
    client.post('/api/tasks', json={'title': 'Call the bank', 'due_at': soon.isoformat()})
    client.post('/api/bills', json={'title': 'Light bill', 'amount': '900', 'due_date': soon.date().isoformat(), 'repeats': 'once'})
    answer = client.post('/api/phone/key', json={})
    assert answer.status_code == 200 and answer.headers['Cache-Control'] == 'no-store'
    key = answer.json['key']
    assert re.fullmatch(r'[\w.-]+', key)
    got = ask(app, key)
    assert got.status_code == 200 and got.headers['Cache-Control'] == 'no-store' and 'Set-Cookie' not in got.headers
    day = got.json
    assert set(day) == {'language', 'zone', 'items', 'bill', 'person'}
    assert all(set(item) == {'kind', 'title', 'at'} for item in day['items'])
    assert '900' not in got.text
    # It is a key to one room. Everything else still asks for a login.
    for path in ('/api/tasks', '/api/workspace/today', '/api/journal'):
        assert app.test_client().get(path, headers={'Authorization': 'Bearer ' + key}).status_code == 401
    for wrong in (None, '', 'x', key[:-2] + 'aa'):
        assert ask(app, wrong).status_code == 401
    switch(client, 2)
    other = ask(app, client.post('/api/phone/key', json={}).json['key']).json
    assert other['items'] == [] and other['bill'] is None
    switch(client, 1)
    assert client.post('/api/logout-all', json={}).status_code == 200
    assert ask(app, key).status_code == 401


def test_the_app_opens_the_page_and_proves_it_is_ours(db_app):
    module, _, _ = db_app
    visitor = module.app.test_client()
    assert visitor.post('/api/phone/key', json={}).status_code == 401
    assert visitor.get('/open').headers['Location'] == '/dashboard?in=app'
    link = visitor.get('/.well-known/assetlinks.json').json[0]['target']
    assert link['package_name'] in open('phone.js').read() and link['package_name'] in open('android/app/build.gradle').read()
    assert all(re.fullmatch(r'(?:[0-9A-F]{2}:){31}[0-9A-F]{2}', one) for one in link['sha256_cert_fingerprints'])
