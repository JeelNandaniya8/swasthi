"""Dreams: what was put aside, the pace asked for, undo, ownership, and the effect on the money for today."""
import os
import uuid
from datetime import date, timedelta
from decimal import Decimal

import pytest
from dreams import a_month
from test_database_flows import db_app
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def plant(client, **changes):
    return client.post('/api/dreams', json={'client_id': str(uuid.uuid4()), 'name': 'Laptop', 'amount': '45000', 'hoped_by': None, **changes})


def move(client, dream, amount, way='in', client_id=None):
    return client.post(f"/api/dreams/{dream['id']}/moves", json={'client_id': client_id or str(uuid.uuid4()), 'amount': amount, 'way': way})


def test_the_pace_is_rounded_up_and_never_asked_of_a_day_that_passed():
    today = date(2027, 1, 20)
    assert a_month(Decimal(1000), date(2027, 4, 1), today) == 334
    assert a_month(Decimal(1000), date(2027, 1, 31), today) == 1000
    assert a_month(Decimal(1000), date(2028, 1, 1), today) == 84
    assert a_month(Decimal(1000), date(2027, 1, 19), today) is a_month(Decimal(0), date(2028, 1, 1), today) is a_month(Decimal(5), None, today) is None


@database
def test_a_dream_grows_shrinks_and_comes_true(db_app):
    _, client, _ = db_app
    once = str(uuid.uuid4())
    dream = plant(client, client_id=once, name='  New   laptop ').json['dream']
    assert plant(client, client_id=once).json['dream']['id'] == dream['id'] and (dream['name'], dream['saved']) == ('New laptop', '0')
    press = str(uuid.uuid4())
    first = move(client, dream, '500.50', client_id=press).json
    assert move(client, dream, '500.50', client_id=press).json['dream']['saved'] == first['dream']['saved'] == '500.50'
    assert move(client, dream, '600', 'out').status_code == 400
    taken = move(client, dream, '100.50', 'out').json
    assert taken['dream']['saved'] == '400.00'
    url = f"/api/dreams/{dream['id']}"
    assert client.delete(f"{url}/moves/{first['move']}").status_code == 409
    assert client.delete(f"{url}/moves/{taken['move']}").json['dream']['saved'] == '500.50'
    for bad in ({'amount': '0'}, {'amount': '-5'}, {'amount': 'x'}, {'way': 'up'}, {'client_id': 'x'}):
        assert client.post(url + '/moves', json={'client_id': str(uuid.uuid4()), 'amount': '5', 'way': 'in', **bad}).status_code == 400
    for bad in ({'name': ' '}, {'name': 'x' * 81}, {'amount': '0'}, {'hoped_by': 'soon'}, {'hoped_by': '9999-01-01'}):
        assert plant(client, **bad).status_code == 400
    assert client.put(url, json={'came_true': 'yes'}).status_code == 400
    assert client.put(url, json={'came_true': True}).json['dream']['came_true']
    assert client.put(url, json={'came_true': False}).json['dream']['came_true'] is None
    edited = client.put(url, json={'name': 'Laptop', 'amount': '1000.50', 'hoped_by': (date.today() + timedelta(days=400)).isoformat()}).json['dream']
    assert edited['saved'] == '500.50' and int(edited['monthly']) in (36, 39)
    export = client.get('/api/export-data').json
    assert len(export['dreams']) == 1 and len(export['dream_moves']) == 1
    switch(client, 2)
    assert client.get('/api/dreams').json['dreams'] == []
    assert move(client, dream, '5').status_code == client.put(url, json={'came_true': True}).status_code == client.delete(url).status_code == 404
    switch(client, 1)
    assert client.delete(url).status_code == 200 and client.get('/api/dreams').json['dreams'] == []


@database
def test_money_put_aside_leaves_the_days_ahead_and_comes_back(db_app):
    _, client, _ = db_app
    dream = plant(client).json['dream']
    move(client, dream, '700')  # Before the money was counted, so it changes nothing.
    client.post('/api/money/period', json={'client_id': str(uuid.uuid4()), 'amount': '3000', 'ends_on': (date.today() + timedelta(days=9)).isoformat()})
    left = lambda: (client.get('/api/money').json['period']['left'], client.get('/api/money').json['period']['aside'])
    assert left() == ('3000.00', '0')
    move(client, dream, '1000')
    assert left() == ('2000.00', '1000.00')
    move(client, dream, '400', 'out')
    assert left() == ('2400.00', '600.00')
