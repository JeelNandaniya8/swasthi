import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))


def day(count):
    return (datetime.now(ZONE).date() + timedelta(days=count)).isoformat()


def add(c, place='Goa', first=5, last=8, **more):
    return c.post('/api/trips', json={'place': place, 'leaves_on': day(first), 'back_on': day(last), 'client_id': str(uuid4()), **more})


def alerts_of(module, trip_id):
    conn = module.get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT title,next_run_at FROM reminders WHERE kind='trip' AND source_id=%s", (trip_id,))
            return cur.fetchall()
    finally:
        conn.close()


def test_a_journey_is_packed_and_watched_over(db_app):
    module, c, _ = db_app
    trip = add(c, ' Goa ', leaves_at='06:10', things=['Ticket', 'ticket', ' ', 'Charger']).json['trip']
    assert (trip['place'], trip['leaves_at'], [one['name'] for one in trip['things']]) == ('Goa', '06:10', ['Ticket', 'Charger'])
    alert = alerts_of(module, trip['id'])[0]
    assert alert['next_run_at'].astimezone(ZONE).strftime('%Y-%m-%d %H') == day(4) + ' 19', 'The evening before'
    assert c.post('/api/bills', json={'title': 'Light bill', 'amount': '900', 'due_date': day(6), 'repeats': 'once', 'remind_days': 1, 'client_id': str(uuid4())}).status_code == 201
    assert c.post('/api/bills', json={'title': 'Rent', 'amount': '900', 'due_date': day(12), 'repeats': 'once', 'remind_days': 1, 'client_id': str(uuid4())}).status_code == 201
    seen = c.get('/api/trips').json
    assert [(one['title'], one['day']) for one in seen['trips'][0]['meanwhile']] == [('Light bill', day(6))], 'Only what falls on those days'
    thing = trip['things'][0]['id']
    assert c.put(f'/api/trips/things/{thing}', json={'done': True}).json['ok'] and c.put(f'/api/trips/things/{thing}', json={'done': 'yes'}).status_code == 400
    assert c.get('/api/workspace/today').json['trip'] == {'id': trip['id'], 'place': 'Goa', 'days': 5, 'back': 8, 'left': 1}
    answer = c.get('/api/answer', query_string={'about': 'trip', 'words': 'goa'}).json['items'][0]
    assert (answer['days'], answer['left'], answer['things']) == (5, ['Charger'], 2)
    assert [one['title'] for one in c.get('/api/calendar', query_string={'month': day(5)[:7]}).json['items'] if one['kind'] == 'trip'] == ['Goa']
    assert [one['title'] for one in c.get('/api/workspace/search', query_string={'q': 'goa'}).json['items'] if one['kind'] == 'trip'] == ['Goa']
    more = c.post(f"/api/trips/{trip['id']}/things", json={'names': ['Umbrella']})
    assert more.status_code == 201 and len(more.json['trip']['things']) == 3
    assert c.post(f"/api/trips/{trip['id']}/things", json={'names': ['x' + str(n) for n in range(38)]}).status_code == 400
    assert c.delete(f"/api/trips/things/{more.json['trip']['things'][2]['id']}").status_code == 200
    moved = c.put(f"/api/trips/{trip['id']}", json={'place': 'Goa', 'leaves_on': day(9), 'back_on': day(9), 'remind': False}).json['trip']
    assert moved['leaves_on'] == moved['back_on'] == day(9) and len(moved['things']) == 2 and not alerts_of(module, trip['id'])
    assert c.delete(f"/api/trips/{trip['id']}").status_code == 200 and c.get('/api/trips').json['trips'] == []


def test_wrong_days_and_other_people(db_app):
    module, c, _ = db_app
    for wrong in ({'place': ' '}, {'place': 'x' * 81}, {'leaves_on': 'soon'}, {'back_on': day(2)}, {'leaves_on': day(-9), 'back_on': day(-3)}, {'back_on': day(900)}, {'leaves_at': '25:00'}, {'remind': 'no'}, {'client_id': 'no'}, {'things': 'Ticket'}):
        assert add(c, **wrong).status_code == 400, wrong
    same = {'place': 'Surat', 'leaves_on': day(0), 'back_on': day(0), 'client_id': str(uuid4())}
    assert c.post('/api/trips', json=same).json['trip']['id'] == c.post('/api/trips', json=same).json['trip']['id'], 'Sent twice, kept once'
    trip = add(c, things=['Ticket']).json['trip']
    with c.session_transaction() as session:
        session.clear()
    assert c.get('/api/trips').status_code == 401 and c.put(f"/api/trips/things/{trip['things'][0]['id']}", json={'done': True}).status_code == 401


def test_nobody_sees_or_changes_another_persons_journey(db_app):
    module, c, _ = db_app

    def login(uid):
        with c.session_transaction() as session:
            session['user_id'] = uid

    mine = add(c, things=['Ticket']).json['trip']
    thing = f"/api/trips/things/{mine['things'][0]['id']}"
    login(2)
    assert c.get('/api/trips').json['trips'] == [] and c.delete(f"/api/trips/{mine['id']}").status_code == 404
    assert c.put(thing, json={'done': True}).status_code == 404 and c.delete(thing).status_code == 404
    assert c.post(f"/api/trips/{mine['id']}/things", json={'names': ['x']}).status_code == 404
    assert c.put(f"/api/trips/{mine['id']}", json={'place': 'x', 'leaves_on': day(1), 'back_on': day(1)}).status_code == 404
    login(1)
    assert c.get('/api/trips').json['trips'][0]['things'] == [{'id': mine['things'][0]['id'], 'name': 'Ticket', 'done': False}]
