"""Home: where things are kept, dates that come back, alerts without names, Today and export."""
import os
import uuid
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from household import later
from test_database_flows import db_app, one
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
IST = ZoneInfo('Asia/Kolkata')
TODAY = datetime.now(IST).date()
day = lambda n: (TODAY + timedelta(days=n)).isoformat()


@pytest.mark.parametrize('start,months,keep,expected', [
    (date(2027, 1, 31), 1, 31, date(2027, 2, 28)), (date(2027, 11, 30), 3, 30, date(2028, 2, 29)), (date(2027, 12, 5), 12, 5, date(2028, 12, 5)), (date(2027, 6, 1), 6, 1, date(2027, 12, 1)),
])
def test_later(start, months, keep, expected):
    assert later(start, months, keep) == expected


def add(client, **changes):
    return client.post('/api/home', json={'client_id': str(uuid.uuid4()), 'title': 'Gas', 'place': '', 'next_on': day(10), 'every_months': 2, 'remind_days': 1, **changes})


def alert(db):
    return one(db, "SELECT next_run_at FROM reminders WHERE kind='home'")


@database
def test_a_thing_comes_back_after_it_is_done_and_can_be_undone(db_app):
    _, client, db = db_app
    gas = add(client).json['thing']
    assert alert(db)['next_run_at'].astimezone(IST).isoformat()[:16] == day(9) + 'T09:00'
    done = client.post(f"/api/home/{gas['id']}/done", json={'next_on': gas['next_on']})
    assert done.json['thing']['next_on'] == later(TODAY, 2, TODAY.day).isoformat() and done.json['thing']['done_on'] == day(0)
    assert client.post(f"/api/home/{gas['id']}/done", json={'next_on': gas['next_on']}).status_code == 409
    client.patch(f"/api/home/{gas['id']}", json={'next_on': gas['next_on'], 'done_on': None})
    assert client.get('/api/home').json['things'] == [gas]
    assert alert(db)['next_run_at'].astimezone(IST).isoformat()[:10] == day(9)
    client.delete(f"/api/home/{gas['id']}")
    assert alert(db) is None


@database
def test_one_time_dates_rest_and_places_need_no_date(db_app):
    _, client, db = db_app
    keys = add(client, title='Keys', place='Under the lamp', next_on=None, every_months=3, remind_days=7).json['thing']
    assert (keys['every_months'], keys['remind_days']) == (None, None) and alert(db) is None
    assert client.get('/api/workspace/today').json['home'] is None
    warranty = add(client, title='Fridge', next_on=day(-1), every_months=None).json['thing']
    assert client.get('/api/workspace/today').json['home'] == {'title': 'Fridge', 'days': -1}
    assert [t['title'] for t in client.get('/api/home').json['things']] == ['Fridge', 'Keys']
    assert client.post(f"/api/home/{warranty['id']}/done", json={'next_on': day(-1)}).json['thing']['next_on'] is None
    assert len(client.get('/api/export-data').json['home_things']) == 2


@database
def test_home_validates_and_stays_private(db_app):
    _, client, _ = db_app
    same = str(uuid.uuid4())
    first = add(client, client_id=same).json['thing']
    assert add(client, client_id=same).json['thing']['id'] == first['id']
    for wrong in ({'title': ' '}, {'title': 'x' * 121}, {'place': 'x' * 121}, {'next_on': 'soon'}, {'next_on': '1999-01-01'}, {'every_months': 5}, {'every_months': True}, {'remind_days': 3}, {'client_id': 'x'}):
        assert add(client, **wrong).status_code == 400, wrong
    assert client.patch(f"/api/home/{first['id']}", json={'done_on': 'x'}).status_code == 400
    switch(client, 2)
    assert client.get('/api/home').json['things'] == []
    assert client.patch(f"/api/home/{first['id']}", json={'title': 'Mine'}).status_code == 404
    assert client.delete(f"/api/home/{first['id']}").status_code == 404
    assert client.post(f"/api/home/{first['id']}/done", json={'next_on': first['next_on']}).status_code == 404
