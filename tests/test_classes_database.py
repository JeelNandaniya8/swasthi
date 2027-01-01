"""Classes: the timetable, one mark for each class, and how many can still be missed."""
import os
import uuid
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from classes import room
from test_database_flows import db_app, one
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
IST = ZoneInfo('Asia/Kolkata')


@pytest.mark.parametrize('need,held,there,expected', [
    (75, 0, 0, (None, None)), (0, 10, 2, (None, None)), (75, 20, 15, (0, None)), (75, 20, 18, (4, None)), (75, 20, 14, (None, 4)),
    (75, 4, 2, (None, 4)), (100, 5, 5, (0, None)), (100, 5, 4, (None, None)), (80, 10, 9, (1, None)),
])
def test_room(need, held, there, expected):
    assert room(need, held, there) == expected
    spare, climb = expected
    if spare is not None:
        assert 100 * there >= need * (held + spare) and 100 * there < need * (held + spare + 1)
    if climb:
        assert 100 * (there + climb) >= need * (held + climb) and 100 * (there + climb - 1) < need * (held + climb - 1)


def add(client, **changes):
    today = datetime.now(IST)
    return client.post('/api/classes', json={'client_id': str(uuid.uuid4()), 'name': 'Physics', 'place': 'Room 4', 'need': 75, 'held': 20, 'there': 16,
                                             'times': [{'weekday': today.weekday(), 'starts': '00:00'}], **changes})


def mark(client, item, state, **changes):
    return client.put(f"/api/classes/{item['class_id']}/mark", json={'day': item['day'], 'starts': item['starts'], 'state': state, **changes})


@database
def test_one_class_is_marked_changed_and_taken_back(db_app):
    _, client, db = db_app
    assert add(client).status_code == 201
    state = client.get('/api/classes').json
    physics, slot = state['classes'][0], state['day'][0]
    assert (physics['there'], physics['held'], physics['spare'], physics['climb']) == (16, 20, 1, None)
    assert slot['begun'] is True and slot['state'] is None and state['left'] == []
    for said, there, held in (('missed', 16, 21), ('there', 17, 21), ('off', 16, 20), (None, 16, 20)):
        assert mark(client, slot, said).status_code == 200
        now = client.get('/api/classes').json
        assert (now['classes'][0]['there'], now['classes'][0]['held'], now['day'][0]['state']) == (there, held, said)
    assert mark(client, slot, 'late').status_code == 400
    assert mark(client, slot, 'there', starts='09:15').status_code == 409
    assert mark(client, slot, 'there', day='2020-01-01').status_code == 400


@database
def test_a_correction_sets_the_total_and_keeps_the_marks(db_app):
    _, client, db = db_app
    add(client)
    slot = client.get('/api/classes').json['day'][0]
    mark(client, slot, 'there')
    body = {'name': 'Physics', 'place': '', 'need': 80, 'held': 10, 'there': 9, 'times': []}
    assert client.put(f"/api/classes/{slot['class_id']}", json=body).status_code == 200
    physics = client.get('/api/classes').json['classes'][0]
    assert (physics['there'], physics['held'], physics['need'], physics['times']) == (9, 10, 80, [])
    assert one(db, 'SELECT COUNT(*) AS n FROM class_marks')['n'] == 1
    for wrong in ({'there': 11}, {'held': -1, 'there': -1}, {'need': 101}, {'name': ' '}, {'times': [{'weekday': 7, 'starts': '09:00'}]}, {'times': [{'weekday': 1, 'starts': '25:00'}]}, {'times': 'x'}, {'held': True}):
        assert client.put(f"/api/classes/{slot['class_id']}", json={**body, **wrong}).status_code == 400, wrong


@database
def test_earlier_days_wait_only_after_the_class_was_added(db_app):
    _, client, db = db_app
    now = datetime.now(IST)
    earlier = now - timedelta(days=2)
    add(client, times=[{'weekday': earlier.weekday(), 'starts': '10:00'}])
    assert client.get('/api/classes').json['left'] == []
    with db() as conn, conn.cursor() as cur:
        cur.execute("UPDATE classes SET created_at=NOW()-INTERVAL '5 days'")
        conn.commit()
    left = client.get('/api/classes').json['left']
    assert [(item['day'], item['starts']) for item in left] == [(earlier.date().isoformat(), '10:00')]
    mark(client, left[0], 'missed')
    assert client.get('/api/classes').json['left'] == []


@database
def test_today_shows_classes_and_skips_one_that_did_not_happen(db_app):
    _, client, db = db_app
    add(client, times=[{'weekday': datetime.now(IST).weekday(), 'starts': '09:30'}])
    day = client.get('/api/workspace/today').json['day']
    assert [(item['kind'], item['title'], item['at'][11:16]) for item in day] == [('class', 'Physics, Room 4', '09:30')]
    mark(client, client.get('/api/classes').json['day'][0], 'off')
    assert client.get('/api/workspace/today').json['day'] == []


@database
def test_classes_belong_to_one_person_are_exported_and_repeat_safely(db_app):
    _, client, db = db_app
    same = str(uuid.uuid4())
    first = add(client, client_id=same).json['id']
    assert add(client, client_id=same).json['id'] == first
    slot = client.get('/api/classes').json['day'][0]
    mark(client, slot, 'there')
    sent = client.get('/api/export-data').json
    assert len(sent['classes']) == len(sent['class_times']) == len(sent['class_marks']) == 1
    switch(client, 2)
    assert client.get('/api/classes').json['classes'] == []
    assert client.put(f'/api/classes/{first}', json={}).status_code == 404 and client.delete(f'/api/classes/{first}').status_code == 404
    assert mark(client, slot, 'missed').status_code == 404
