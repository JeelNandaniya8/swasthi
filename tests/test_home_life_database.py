"""The life of a thing at home: serviced, broken, working again, how far it has run, and every line can be taken back."""
import os
from datetime import datetime, timedelta
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from test_database_flows import db_app, one

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
TODAY = datetime.now(ZoneInfo('Asia/Kolkata')).date()
day = lambda n: (TODAY + timedelta(days=n)).isoformat()


def tell(c, title, kind, **more):
    return c.post('/api/home/events', json={'client_id': str(uuid4()), 'title': title, 'kind': kind, **more})


def things(c):
    return {one['title']: one for one in c.get('/api/home').json['things']}


def test_a_service_moves_the_next_one_and_can_be_taken_back(db_app):
    _, c, db = db_app
    c.post('/api/home', json={'client_id': str(uuid4()), 'title': 'AC service', 'place': '', 'next_on': day(5), 'every_months': 6, 'remind_days': 7})
    task = c.post('/api/tasks', json={'client_id': str(uuid4()), 'title': 'AC service', 'details': '', 'due_at': None, 'priority': 'medium'}).json['task']
    before = things(c)
    key = {'client_id': str(uuid4()), 'title': 'AC', 'kind': 'done', 'words': 'Service', 'cost': '800'}
    got = c.post('/api/home/events', json=key).json
    assert c.post('/api/home/events', json=key).json['id'] == got['id'], 'A retry does not write it twice'
    now = things(c)
    assert now['AC']['times'] == 1 and now['AC']['cost'] == '800.00' and now['AC']['last_words'] == 'Service'
    assert now['AC service']['done_on'] == day(0) and now['AC service']['next_on'] > day(150)
    assert one(db, 'SELECT completed FROM tasks WHERE id=%s', (task['id'],))['completed'] is True
    assert one(db, "SELECT amount,note FROM money_entries")['note'] == 'AC Service'
    asked = c.get('/api/answer', query_string={'about': 'last', 'words': 'ac service'}).json['items']
    assert asked and asked[0]['day'] == day(0)
    assert len(c.get('/api/export-data').json['home_events']) == 1
    assert c.delete(f"/api/home/events/{got['id']}").json['ok'] and things(c) == before
    assert one(db, 'SELECT completed FROM tasks WHERE id=%s', (task['id'],))['completed'] is False
    assert one(db, 'SELECT COUNT(*) AS n FROM money_entries')['n'] == 0


def test_what_broke_says_if_a_warranty_is_still_running(db_app):
    _, c, _ = db_app
    c.post('/api/home', json={'client_id': str(uuid4()), 'title': 'Fridge warranty', 'place': '', 'next_on': day(90), 'remind_days': 30})
    broke = tell(c, 'Fridge', 'broke', day=day(-2)).json
    assert broke['warranty'] == day(90) and things(c)['Fridge']['broke_on'] == day(-2)
    assert [one['title'] for one in c.get('/api/answer', query_string={'about': 'care', 'kind': 'broken'}).json['items']] == ['Fridge']
    fixed = tell(c, 'fridge', 'fixed', cost='1500').json
    life = things(c)
    assert life['Fridge']['broke_on'] is None and set(life) == {'Fridge', 'Fridge warranty'}
    assert [one['kind'] for one in c.get(f"/api/home/{life['Fridge']['id']}/events").json['events']] == ['fixed', 'broke']
    c.delete(f"/api/home/events/{fixed['id']}")
    assert things(c)['Fridge']['broke_on'] == day(-2)


def test_the_road_says_when_the_next_service_comes(db_app):
    _, c, _ = db_app
    tell(c, 'Bike', 'km', km=10000, day=day(-100))
    tell(c, 'Bike', 'km', km=12000)
    plan = tell(c, 'Bike', 'plan', km=1000).json
    bike = things(c)['Bike']
    assert (bike['km'], bike['km_next'], bike['km_near']) == (12000, 13000, day(50))
    asked = c.get('/api/answer', query_string={'about': 'care', 'kind': 'km', 'words': 'bike'}).json['items']
    assert asked[0]['km_next'] == 13000
    done = tell(c, 'Bike', 'done', words='Service', km=12900).json
    assert things(c)['Bike']['km_next'] is None
    c.delete(f"/api/home/events/{done['id']}")
    assert things(c)['Bike']['km_next'] == 13000
    c.delete(f"/api/home/events/{plan['id']}")
    assert things(c)['Bike']['km_next'] is None


def test_the_button_on_the_page_keeps_the_day(db_app):
    _, c, _ = db_app
    once = c.post('/api/home', json={'client_id': str(uuid4()), 'title': 'Passport', 'place': 'Cupboard', 'next_on': day(-1), 'remind_days': 30}).json['thing']
    press = lambda: c.post('/api/home/events', json={'client_id': str(uuid4()), 'thing_id': once['id'], 'kind': 'done', 'next_on': once['next_on']})
    done = press()
    assert done.status_code == 201 and things(c)['Passport']['next_on'] is None and press().status_code == 409
    c.delete(f"/api/home/events/{done.json['id']}")
    back = things(c)['Passport']
    assert (back['next_on'], back['done_on'], back['times']) == (day(-1), None, 0)


def test_it_is_checked_and_private(db_app):
    _, c, _ = db_app
    for title, kind, more in (('', 'done', {}), ('Car', 'sold', {}), ('Car', 'km', {}), ('Car', 'km', {'km': 0}), ('Car', 'done', {'cost': '-5'}), ('Car', 'done', {'day': day(1)}), ('Car', 'done', {'words': 'x' * 81})):
        assert tell(c, title, kind, **more).status_code == 400, (title, kind, more)
    made = tell(c, 'Car', 'done').json
    number = things(c)['Car']['id']
    with c.session_transaction() as session:
        session['user_id'] = 2
    assert c.delete(f"/api/home/events/{made['id']}").status_code == 404 and c.get(f'/api/home/{number}/events').json['events'] == []
    assert c.post('/api/home/events', json={'client_id': str(uuid4()), 'thing_id': number, 'kind': 'done'}).status_code == 404
    with c.session_transaction() as session:
        session['user_id'] = 1
    assert c.delete(f"/api/home/events/{made['id']}").json['ok'] and things(c) == {}, 'What a line brought goes away with it'
