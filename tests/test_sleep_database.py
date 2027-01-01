"""Sleep: one night at a time, honest times, no overlap, ownership, Today, export, and a retry that cannot count twice."""
import os
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from sleep import clean
from test_database_flows import db_app
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
NOW = datetime(2027, 1, 5, 3, 0, tzinfo=timezone.utc)


def test_times_are_real_and_in_order():
    slept, woke = clean({'slept_at': '2027-01-04T23:10:00+05:30', 'woke_at': '2027-01-05T06:30:00+05:30'}, NOW)
    assert woke - slept == timedelta(hours=7, minutes=20)
    assert clean({'slept_at': '2027-01-05T03:03:00Z'}, NOW) == (NOW, None)
    for wrong in ({}, {'slept_at': '2027-01-04'}, {'slept_at': '2027-01-04T20:00:00'}, {'slept_at': '2027-01-05T09:00:00Z'}, {'slept_at': 5}, {'slept_at': '2027-01-04T20:00:00Z', 'woke_at': '2027-01-04T19:00:00Z'},
                  {'slept_at': '2027-01-03T02:00:00Z', 'woke_at': '2027-01-04T20:00:00Z'}, {'slept_at': '2027-01-04T20:00:00Z', 'woke_at': ''}):
        with pytest.raises(ValueError):
            clean(wrong, NOW)


@database
def test_a_night_from_good_night_to_morning(db_app):
    _, client, _ = db_app
    now = datetime.now(timezone.utc)
    ago = lambda hours: (now - timedelta(hours=hours)).isoformat()
    press = {'client_id': str(uuid.uuid4()), 'slept_at': ago(7)}
    first = client.post('/api/sleep', json=press)
    assert first.status_code == 201, first.json
    assert client.post('/api/sleep', json=press).json['night']['id'] == first.json['night']['id']
    # Nobody can lie down twice.
    again = client.post('/api/sleep', json={'client_id': str(uuid.uuid4()), 'slept_at': ago(1)})
    assert (again.status_code, again.json['error']) == (400, 'Another night is already written for these hours.')
    assert client.get('/api/workspace/today').json['asleep']['id'] == first.json['night']['id']
    path = f"/api/sleep/{first.json['night']['id']}"
    switch(client, 2)
    assert client.get('/api/sleep').json['nights'] == [] and client.get('/api/workspace/today').json['asleep'] is None
    assert client.put(path, json={'slept_at': ago(7), 'woke_at': ago(1)}).status_code == 404 and client.delete(path).status_code == 404
    switch(client, 1)
    up = client.put(path, json={'slept_at': ago(7), 'woke_at': ago(0.5)})
    assert up.status_code == 200 and up.json['night']['woke_at']
    assert client.get('/api/workspace/today').json['asleep'] is None
    overlap = {'client_id': str(uuid.uuid4()), 'slept_at': ago(9), 'woke_at': ago(6)}
    assert client.post('/api/sleep', json=overlap).status_code == 400
    assert client.post('/api/sleep', json={**overlap, 'woke_at': ago(7)}).status_code == 201
    assert [night['id'] for night in client.get('/api/sleep').json['nights']][0] == first.json['night']['id']
    assert len(client.get('/api/export-data').json['sleeps']) == 2
    assert client.delete(path).json == {'ok': True} and len(client.get('/api/sleep').json['nights']) == 1
