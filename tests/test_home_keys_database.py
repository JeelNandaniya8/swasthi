"""Keys for home: one entry for each key, no secrets on any of them, and never another person's."""
import os

import pytest
import home_keys
from test_database_flows import db_app  # noqa: F401
from test_hub_database import switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def hang(client, kind='papers', words='Blue file, second shelf.', **more):
    return client.put('/api/keys/' + kind, json={'words': words, **more})


def test_a_key_is_written_read_changed_and_taken_down(db_app):
    _, client, _ = db_app
    assert client.get('/api/keys').json == {'keys': []}
    first = hang(client, words='  Blue file.\r\n\r\nDeed is in the locker. ').json['keys'][0]
    assert (first['kind'], first['words'], first['old']) == ('papers', 'Blue file.\n\nDeed is in the locker.', False)
    hang(client, 'call', 'Bhavesh, 98765 43210')
    assert [item['kind'] for item in client.get('/api/keys').json['keys']] == ['call', 'papers']
    assert hang(client, words='Green file.').json['keys'][1]['words'] == 'Green file.'
    assert [item['words'] for item in client.get('/api/export-data').json['home_keys']] == ['Bhavesh, 98765 43210', 'Green file.']
    for bad in ('', ' \n ', 5, None, 'x' * 4001):
        assert hang(client, words=bad).status_code == 400, bad
    assert client.put('/api/keys/papers', json=[]).status_code == 400
    assert hang(client, 'garage').status_code == client.delete('/api/keys/garage').status_code == 404
    assert [item['kind'] for item in client.delete('/api/keys/papers').json['keys']] == ['call']


def test_a_year_old_key_asks_once_and_a_look_is_enough(db_app):
    module, client, _ = db_app
    assert client.put('/api/keys/bank', json={'still': True}).status_code == 404
    hang(client, 'bank', 'SBI, Paldi.')
    conn = module.get_db()
    with conn.cursor() as cur:
        cur.execute("UPDATE home_keys SET checked_at=NOW()-INTERVAL '366 days'")
    conn.commit()
    conn.close()
    assert client.get('/api/keys').json['keys'][0]['old'] is True
    assert {'kind': 'keys', 'key': 'bank'} in client.get('/api/workspace/today').json['noticed']
    looked = client.put('/api/keys/bank', json={'still': True}).json['keys'][0]
    assert (looked['words'], looked['old']) == ('SBI, Paldi.', False)
    assert all(item['kind'] != 'keys' for item in client.get('/api/workspace/today').json['noticed'])


def test_another_account_sees_and_changes_nothing(db_app):
    _, client, _ = db_app
    hang(client)
    switch(client, 2)
    assert client.get('/api/keys').json == {'keys': []}
    client.delete('/api/keys/papers')
    hang(client, words='Mine.')
    switch(client, 1)
    assert client.get('/api/keys').json['keys'][0]['words'] == 'Blue file, second shelf.'


@pytest.mark.parametrize('words', [
    'PIN 4821', 'ATM pin: 4821', 'password: Rahul@123', 'My password is Rahul@12', 'OTP no 884213', 'ATM પિન ૧૨૩૪', 'पासवर्ड है ram123',
    'Aadhaar 1234 5678 9012', 'Aadhaar १२३४ ५६७८ ९०१२', 'Card 4111-1111-1111-1111', 'account 123456789', 'a/c no. 0012-3456-789'])
def test_a_secret_is_refused_and_not_stored(db_app, words):
    _, client, _ = db_app
    answer = hang(client, words=words)
    assert (answer.status_code, answer.json['error']) == (400, home_keys.SECRET)
    assert client.get('/api/keys').json == {'keys': []}


@pytest.mark.parametrize('words', [
    'The locker PIN is with Ba.', 'Passwords are with Meena since 2024', 'PIN code 380007', 'પિન કોડ 380007', 'SBI ending 4521, nominee Meena',
    'Call 98765 43210 and 98250 12345', '+91 98765 43210', 'Loan until 2031, paid on the 5th', 'Shop opens 10-5'])
def test_help_that_only_looks_like_a_secret_is_kept(db_app, words):
    _, client, _ = db_app
    assert hang(client, words=words).status_code == 200
