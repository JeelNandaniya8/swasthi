"""Owned bills: month arithmetic, repeat-safe payments, undo, Today and export."""
import os
import uuid
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from bills import next_due
from test_database_flows import db_app, one
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


@pytest.mark.parametrize('due,day,repeats,expected', [
    (date(2027,1,31),31,'monthly',date(2027,2,28)), (date(2027,2,28),31,'monthly',date(2027,3,31)),
    (date(2027,12,5),5,'monthly',date(2028,1,5)), (date(2028,2,29),29,'yearly',date(2029,2,28)),
    (date(2027,1,5),5,'once',None),
])
def test_next_due_keeps_the_day_people_chose(due, day, repeats, expected):
    assert next_due(due, day, repeats) == expected


def add(client, **changes):
    return client.post('/api/bills', json={'client_id':str(uuid.uuid4()),'title':'Electricity','amount':'1240.50','due_date':'2027-01-31','repeats':'monthly',**changes})


def pay(client, bill, due, paid=True):
    return client.post(f"/api/bills/{bill['id']}/payment", json={'due_date':due,'paid':paid})


@database
def test_payment_is_repeat_safe_moves_the_date_and_can_be_undone(db_app):
    _, client, db = db_app
    bill = add(client).json['bill']
    assert bill == {'id':bill['id'],'title':'Electricity','amount':'1240.50','due_date':'2027-01-31','repeats':'monthly','remind_days':None}
    assert pay(client,bill,'2027-01-31').status_code == 200
    assert pay(client,bill,'2027-01-31').status_code == 200
    data = client.get('/api/bills').json
    assert [b['due_date'] for b in data['bills']] == ['2027-02-28'] and len(data['paid']) == 1 and data['paid'][0]['amount'] == '1240.50'
    assert pay(client,bill,'2027-03-31').status_code == 409
    pay(client,bill,'2027-02-28')
    assert client.get('/api/bills').json['bills'][0]['due_date'] == '2027-03-31'
    assert pay(client,bill,'2027-01-31',False).status_code == 409
    assert client.patch(f"/api/bills/{bill['id']}", json={'due_date':'2027-02-10'}).status_code == 400
    assert pay(client,bill,'2027-02-28',False).status_code == 200
    data = client.get('/api/bills').json
    assert data['bills'][0]['due_date'] == '2027-02-28' and len(data['paid']) == 1


@database
def test_one_time_bill_leaves_the_list_and_returns_on_undo(db_app):
    _, client, _ = db_app
    bill = add(client, repeats='once', amount=None).json['bill']
    pay(client,bill,'2027-01-31')
    assert client.get('/api/bills').json['bills'] == []
    pay(client,bill,'2027-01-31',False)
    assert client.get('/api/bills').json['bills'] == [bill]


@database
def test_bills_validate_dedupe_and_stay_private(db_app):
    _, client, _ = db_app
    same = str(uuid.uuid4())
    first = add(client, client_id=same).json['bill']
    assert add(client, client_id=same).json['bill']['id'] == first['id']
    for wrong in ({'title':' '},{'amount':'-1'},{'amount':'1.234'},{'amount':'NaN'},{'amount':'1e30'},{'due_date':'soon'},{'due_date':None},{'repeats':'daily'},{'client_id':'x'}):
        assert add(client, **wrong).status_code == 400, wrong
    switch(client,2)
    assert client.get('/api/bills').json['bills'] == []
    assert client.patch(f"/api/bills/{first['id']}", json={'title':'Mine'}).status_code == 404
    assert client.delete(f"/api/bills/{first['id']}").status_code == 404
    assert pay(client,first,'2027-01-31').status_code == 404


@database
def test_today_and_export_include_bills(db_app):
    _, client, _ = db_app
    today = datetime.now(ZoneInfo('Asia/Kolkata')).date()
    late = add(client, title='Rent', due_date=(today-timedelta(days=2)).isoformat()).json['bill']
    add(client, title='Phone', due_date=today.isoformat())
    data = client.get('/api/workspace/today').json
    assert [(b['title'],b['days']) for b in data['bills']] == [('Rent',-2),('Phone',0)] and data['stars'] == []
    pay(client,late,late['due_date'])
    stars = client.get('/api/workspace/today').json['stars']
    assert [(s['kind'],s['today']) for s in stars] == [('bill',True)]
    export = client.get('/api/export-data').json
    assert len(export['bills']) == 2 and len(export['bill_payments']) == 1
    client.delete(f"/api/bills/{late['id']}")
    assert client.get('/api/bills').json['paid'] == []
