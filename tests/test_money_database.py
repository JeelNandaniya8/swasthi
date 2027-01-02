"""Money: one honest number for today, bills kept aside, repeat-safe entries, Today and export."""
import os
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

import pytest
from money import bill_dates, plan
from test_database_flows import db_app, one
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


@pytest.mark.parametrize('left,spent,kept,days,expected', [
    ('3000', '0', '0', 30, ('100', '100', '100', '0')),
    ('2960', '40', '0', 30, ('100', '60', '100', '0')),      # what is unspent today does not change tomorrow
    ('2700', '300', '0', 30, ('100', '-200', '93', '0')),    # too much today is shared by the days after it
    ('3000', '0', '1200', 30, ('60', '60', '60', '0')),      # bills are kept aside first
    ('1000', '0', '1200', 30, ('0', '0', '0', '200')),       # bills need more than there is
    ('100', '0', '0', 1, ('100', '100', None, '0')),         # the last day has no tomorrow
    ('100', '0', '0', 3, ('33', '33', '33', '0')),           # rounded down, never up
    ('-50', '150', '0', 1, ('100', '-50', None, '50')),
])
def test_todays_share(left, spent, kept, days, expected):
    got = plan(Decimal(left), Decimal(spent), Decimal(kept), days)
    assert tuple(None if got[k] is None else str(got[k]) for k in ('share', 'today_left', 'later', 'short')) == expected


def test_every_coming_date_of_a_bill_is_counted():
    monthly = {'due_date': date(2027, 1, 31), 'due_day': 31, 'repeats': 'monthly'}
    assert bill_dates(monthly, date(2027, 3, 31)) == [date(2027, 1, 31), date(2027, 2, 28), date(2027, 3, 31)]
    assert bill_dates({**monthly, 'repeats': 'once'}, date(2028, 1, 1)) == [date(2027, 1, 31)]


TODAY = datetime.now(ZoneInfo('Asia/Kolkata')).date()
day = lambda n: (TODAY + timedelta(days=n)).isoformat()


def begin(client, **changes):
    return client.post('/api/money/period', json={'client_id': str(uuid.uuid4()), 'amount': '3000', 'ends_on': day(29), **changes})


def enter(client, **changes):
    return client.post('/api/money/entries', json={'client_id': str(uuid.uuid4()), 'kind': 'spent', 'amount': '40', 'note': 'Chai', 'day': day(0), **changes})


@database
def test_a_count_can_be_taken_back(db_app):
    _, client, _ = db_app
    first = begin(client).json['period']
    enter(client, amount='100')
    second = begin(client, amount='5000', ends_on=day(9)).json['period']
    enter(client, amount='200')
    # Only the newest count can be taken back.
    assert client.delete(f"/api/money/period/{first['id']}").status_code == 200
    assert client.get('/api/money').json['period']['id'] == second['id']
    assert client.delete(f"/api/money/period/{second['id']}").status_code == 200
    now = client.get('/api/money').json['period']
    assert (now['id'], now['left']) == (first['id'], '2700.00')
    assert client.delete(f"/api/money/period/{first['id']}").status_code == 200
    assert client.get('/api/money').json['period'] is None


@database
def test_a_line_is_put_right_in_its_place(db_app):
    _, client, _ = db_app
    begin(client)
    entry = enter(client, amount='300').json['id']
    path = f'/api/money/entries/{entry}'
    assert client.put(path, json={'amount': '30', 'note': ' Chai  ane nasto ', 'day': day(0)}).status_code == 200
    now = client.get('/api/money').json
    assert now['period']['left'] == '2970.00' and (now['entries'][0]['amount'], now['entries'][0]['note']) == ('30.00', 'Chai ane nasto')
    # Yesterday is before the count began, so it no longer takes from it. Coming back to today, it does again.
    client.put(path, json={'amount': '30', 'note': 'Chai', 'day': day(-1)})
    assert client.get('/api/money').json['period']['left'] == '3000.00'
    client.put(path, json={'amount': '30', 'note': 'Chai', 'day': day(0)})
    assert client.get('/api/money').json['period']['left'] == '2970.00'
    for wrong in ({'amount': '0', 'note': '', 'day': day(0)}, {'amount': '5', 'note': '', 'day': day(1)}, {'amount': '5', 'note': 'x' * 81, 'day': day(0)}):
        assert client.put(path, json=wrong).status_code == 400
    assert client.put('/api/money/entries/999999', json={'amount': '5', 'note': '', 'day': day(0)}).status_code == 404


@database
def test_a_day_with_money(db_app):
    _, client, db = db_app
    assert client.get('/api/money').json['period'] is None
    enter(client, amount='500')  # noted before counting, so it is not taken from the new count
    now = begin(client).json['period']
    assert (now['days'], now['share'], now['today_left']) == (30, '100', '100')
    same = str(uuid.uuid4())
    first = enter(client, client_id=same)
    assert first.status_code == 201 and enter(client, client_id=same).json['id'] == first.json['id']
    data = client.get('/api/money').json
    assert data['period']['today_left'] == '60.00' and data['days'] == {day(0): '40.00'} and len(data['entries']) == 2
    enter(client, day=day(-1))  # yesterday's money was already gone when the person counted
    assert client.get('/api/money').json['period']['left'] == '2960.00'
    enter(client, kind='came', amount='600', note='')
    assert client.get('/api/money').json['period']['share'] == '120'
    client.delete(f"/api/money/entries/{first.json['id']}")
    assert client.get('/api/money').json['period']['left'] == '3600.00'


@database
def test_bills_are_kept_aside_until_they_are_paid(db_app):
    _, client, _ = db_app
    bill = lambda **c: client.post('/api/bills', json={'client_id': str(uuid.uuid4()), 'title': 'Rent', 'amount': '1200', 'due_date': day(3), 'repeats': 'once', **c}).json['bill']
    rent = bill()
    bill(title='Later', due_date=day(60))
    bill(title='Water', amount=None)
    now = begin(client).json['period']
    assert (now['kept'], now['share'], now['unknown']) == ('1200.00', '60', 1) and [b['title'] for b in now['bills']] == ['Rent']
    client.post(f"/api/bills/{rent['id']}/payment", json={'due_date': rent['due_date'], 'paid': True})
    now = client.get('/api/money').json['period']
    assert (now['left'], now['kept'], now['share']) == ('1800.00', '0', '60')
    client.post(f"/api/bills/{rent['id']}/payment", json={'due_date': rent['due_date'], 'paid': False})
    assert client.get('/api/money').json['period']['left'] == '3000.00'


@database
def test_a_finished_period_rests_and_today_and_export_know(db_app):
    _, client, db = db_app
    assert client.get('/api/workspace/today').json['money'] is None
    begin(client)
    enter(client)
    assert client.get('/api/workspace/today').json['money'] == {'today_left': '60.00', 'over': False, 'short': '0'}
    export = client.get('/api/export-data').json
    assert len(export['money_periods']) == 1 and len(export['money_entries']) == 1
    conn = db()
    with conn, conn.cursor() as cur:
        cur.execute("UPDATE money_periods SET starts_on=starts_on-40,ends_on=ends_on-40")
    conn.close()
    now = client.get('/api/money').json['period']
    assert now['over'] and now['left'] == '2960.00' and 'share' not in now
    assert client.get('/api/workspace/today').json['money']['over'] is True


@database
def test_money_validates_and_stays_private(db_app):
    _, client, _ = db_app
    same = str(uuid.uuid4())
    assert begin(client, client_id=same).json['period']['id'] == begin(client, client_id=same).json['period']['id']
    for wrong in ({'amount': '0'}, {'amount': '-5'}, {'amount': 'NaN'}, {'amount': '1.234'}, {'amount': None}, {'amount': True}, {'ends_on': day(-1)}, {'ends_on': day(400)}, {'ends_on': 'soon'}, {'client_id': 'x'}):
        assert begin(client, **wrong).status_code == 400, wrong
    for wrong in ({'amount': '1e30'}, {'kind': 'lost'}, {'day': day(1)}, {'day': day(-40)}, {'day': None}, {'note': 'x' * 81}, {'client_id': None}):
        assert enter(client, **wrong).status_code == 400, wrong
    entry = enter(client).json['id']
    switch(client, 2)
    assert client.get('/api/money').json['entries'] == [] and client.get('/api/money').json['period'] is None
    client.delete(f'/api/money/entries/{entry}')
    switch(client, 1)
    assert [e['id'] for e in client.get('/api/money').json['entries']] == [entry]
