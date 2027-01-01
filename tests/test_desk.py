"""The computer app is let in by the browser the person already uses, for three minutes, and only with its own secret."""
import hashlib
import os
import re

import pytest
from test_database_flows import db_app

import desk

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
PROOF = 'ab' * 32
SEAL = hashlib.sha256(PROOF.encode()).hexdigest()


def enter(app, code, proof=PROOF):
    computer = app.test_client()
    return computer, computer.post('/api/desk/enter', json={'code': code, 'proof': proof})


def test_the_browser_lets_the_computer_in(db_app, monkeypatch):
    module, client, _ = db_app
    app = module.app
    assert app.test_client().post('/api/desk/code', json={'seal': SEAL}).status_code == 401
    for wrong in (None, [], {}, {'seal': 7}, {'seal': 'x'}, {'seal': SEAL + '\n'}, {'seal': SEAL.upper()}):
        assert client.post('/api/desk/code', json=wrong).status_code == 400
    given = client.post('/api/desk/code', json={'seal': SEAL})
    assert given.status_code == 200 and given.headers['Cache-Control'] == 'no-store'
    code = given.json['code']
    # The app and the page both refuse a code with any other sign in it.
    assert re.fullmatch(r'[\w.-]{20,599}', code)

    computer, answer = enter(app, code)
    assert answer.status_code == 200 and computer.get('/api/me').json['user']['email'] == 'owner@example.com'

    # Someone who only saw the code has nothing.
    for proof in ('cd' * 32, SEAL, '', None, 5):
        stranger, answer = enter(app, code, proof)
        assert answer.status_code == 401 and not (stranger.get('/api/me').json or {}).get('user')
    for broken in (None, '', 'x', code[:-2] + 'aa', 'a' * 601, {'a': 1}):
        assert enter(app, broken)[1].status_code == 401
    assert app.test_client().post('/api/desk/enter', json=[]).status_code == 401

    monkeypatch.setattr(desk, 'KEPT_FOR', -1)
    assert enter(app, code)[1].status_code == 401


def test_logging_out_everywhere_ends_a_waiting_code(db_app):
    module, client, _ = db_app
    code = client.post('/api/desk/code', json={'seal': SEAL}).json['code']
    assert client.post('/api/logout-all', json={}).status_code == 200
    assert enter(module.app, code)[1].status_code == 401


def test_the_page_that_asks(db_app):
    module, _, _ = db_app
    page = module.app.test_client().get('/computer')
    assert page.status_code == 200 and 'noindex' in page.text and 'no-referrer' in page.text
    assert module.app.test_client().get('/computer.js').status_code == 200
