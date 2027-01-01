"""Lent and borrowed: parts that come back, letting go, undo, and nobody else's eyes."""
import os
import uuid
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from test_database_flows import db_app
from test_hub_database import switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
TODAY = datetime.now(ZoneInfo('Asia/Kolkata')).date()


def add(client, **changes):
    return client.post('/api/debts', json={'client_id': str(uuid.uuid4()), 'way': 'lent', 'name': 'Ravi', 'amount': '500', 'note': 'cinema', 'since': TODAY.isoformat(), **changes})


def back(client, debt, total, **changes):
    return client.put(f"/api/debts/{debt['id']}/returned", json={'total': total, 'seen': debt['returned'], 'closed': debt['closed'], **changes})


def test_a_part_then_the_rest_then_undo(db_app):
    _, client, _ = db_app
    debt = add(client).json['debt']
    part = back(client, debt, '200').json['debt']
    assert (part['returned'], part['closed']) == ('200.00', None)
    assert back(client, debt, '200').status_code == 409
    assert back(client, part, '500.01').status_code == 400 and back(client, part, '-1').status_code == 400 and back(client, part, 'NaN').status_code == 400
    even = back(client, part, '500').json['debt']
    assert (even['closed'], even['closed_on']) == ('even', TODAY.isoformat())
    again = back(client, even, '200').json['debt']
    assert (again['returned'], again['closed'], again['closed_on']) == ('200.00', None, None)
    gift = back(client, again, '200', gift=True).json['debt']
    assert (gift['returned'], gift['closed']) == ('200.00', 'gift')


def test_details_are_checked(db_app):
    _, client, _ = db_app
    for wrong in ({'name': ' '}, {'way': 'gave'}, {'amount': '0'}, {'amount': '1.234'}, {'since': (TODAY + timedelta(days=1)).isoformat()}, {'since': 'x'}, {'note': 'a' * 81}, {'client_id': 'x'}):
        assert add(client, **wrong).status_code == 400, wrong
    debt = back(client, add(client).json['debt'], '300').json['debt']
    body = {'way': 'took', 'name': 'Meera', 'amount': '200', 'note': '', 'since': TODAY.isoformat()}
    assert client.put(f"/api/debts/{debt['id']}", json=body).status_code == 400
    assert client.put(f"/api/debts/{debt['id']}", json={**body, 'amount': '350'}).json['debt']['name'] == 'Meera'


def test_it_belongs_to_one_person_repeats_safely_and_is_exported(db_app):
    _, client, _ = db_app
    same = str(uuid.uuid4())
    debt = add(client, client_id=same).json['debt']
    assert add(client, client_id=same).json['debt']['id'] == debt['id']
    assert len(client.get('/api/debts').json['debts']) == len(client.get('/api/export-data').json['debts']) == 1
    switch(client, 2)
    assert client.get('/api/debts').json['debts'] == []
    assert back(client, debt, '1').status_code == 404 and client.delete(f"/api/debts/{debt['id']}").status_code == 404
    switch(client, 1)
    assert client.delete(f"/api/debts/{debt['id']}").status_code == 200 and client.get('/api/debts').json['debts'] == []
