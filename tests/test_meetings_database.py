"""Meetings: weekly times, notes that become tasks, alerts and ownership."""
import os
import uuid
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
import push_notifications as push
from meetings import around
from test_database_flows import db_app, one
from test_hub_database import switch

IST = ZoneInfo('Asia/Kolkata')
database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def soon(**delta):
    return (datetime.now(timezone.utc) + timedelta(**delta)).replace(second=0, microsecond=0)


def add(client, start, **changes):
    return client.post('/api/meetings', json={'client_id':str(uuid.uuid4()),'title':'Teacher','place':'Room 4','starts_at':start.isoformat(),
        'minutes':30,'repeats':'once','remind_minutes':60,**changes})


def test_weekly_meetings_keep_their_local_time_across_clock_changes():
    zone = ZoneInfo('Europe/London')
    row = {'starts_at':datetime(2027,3,23,9,0,tzinfo=zone).astimezone(timezone.utc),'minutes':60,'repeats':'weekly'}
    last, following = around(row, datetime(2027,3,24,tzinfo=timezone.utc), zone)
    assert last == row['starts_at'] and following.astimezone(zone).isoformat() == '2027-03-30T09:00:00+01:00'
    # A meeting in progress is still the current one.
    assert around(row, following + timedelta(minutes=59), zone)[1] == following
    assert around(row, following + timedelta(minutes=60), zone)[0] == following
    assert around(row, row['starts_at'] - timedelta(days=30), zone) == (None, row['starts_at'])


@database
def test_note_and_next_step_are_saved_once(db_app):
    _, client, db = db_app
    start = soon(hours=-2)
    meeting = add(client,start).json['meeting']
    assert meeting['over'] and client.get('/api/meetings').json['meetings'] == []
    past = client.get('/api/meetings').json['past']
    assert [(p['title'],p['open']) for p in past] == [('Teacher',True)]
    url, note = f"/api/meetings/{meeting['id']}/note", {'held_at':past[0]['held_at'],'note':'Project topic is water.','next_step':'Send the outline'}
    assert client.put(url,json=note).json['task_added'] is True
    assert client.put(url,json=note).json['task_added'] is False
    assert one(db,"SELECT COUNT(*) AS n FROM tasks WHERE title='Send the outline'")['n'] == 1
    saved = client.get('/api/meetings').json['past']
    assert len(saved) == 1 and saved[0]['note'] == 'Project topic is water.' and saved[0]['open'] is False
    assert client.put(url,json={**note,'held_at':(start+timedelta(days=1)).isoformat()}).status_code == 409


@database
def test_meeting_alerts_move_on_and_never_arrive_after_the_start(db_app, monkeypatch):
    b, client, db = db_app
    weekly = add(client,soon(hours=5),repeats='weekly',title='Insulin class').json['meeting']
    single = add(client,soon(hours=5)).json['meeting']
    late = add(client,soon(minutes=20)).json['meeting']
    alert = lambda m: one(db,"SELECT * FROM reminders WHERE kind='meeting' AND source_id=%s",(m['id'],))
    assert alert(late) is None
    assert alert(single)['next_run_at'] == datetime.fromisoformat(single['starts_at']) - timedelta(hours=1)
    monkeypatch.setattr(push,'configuration',lambda:{'enabled':True,'public_key':'p','private_key':'x','subject':'https://example.com'})
    # Both meetings have already begun by the time the scheduler wakes.
    past = datetime.now(timezone.utc) - timedelta(hours=3)
    with db() as conn, conn.cursor() as cur:
        cur.execute("UPDATE reminders SET next_run_at=%s WHERE kind='meeting'",(past,))
        cur.execute("UPDATE meetings SET starts_at=%s WHERE id=ANY(%s)",(past+timedelta(hours=1),[weekly['id'],single['id']]))
    assert push.deliver_due(vars(b),general_only=True)['sent'] == 0
    assert alert(single)['active'] is False
    assert alert(weekly)['next_run_at'] == past + timedelta(days=7)
    client.delete(f"/api/meetings/{weekly['id']}")
    assert alert(weekly) is None


@database
def test_meetings_validate_stay_private_and_reach_today(db_app):
    _, client, db = db_app
    now = datetime.now(IST)
    meeting = add(client,soon(minutes=1),place='https://meet.example.com/abc',minutes=60).json['meeting']
    today = client.get('/api/workspace/today').json
    assert today['meeting']['title'] == 'Teacher'
    if (now + timedelta(minutes=1)).date() == now.date():
        assert [d['kind'] for d in today['day']] == ['meeting'] and today['meeting']['days'] == 0
        assert today['day'][0]['minutes'] == 60
    for bad in ({'title':' '},{'minutes':0},{'repeats':'daily'},{'remind_minutes':5},{'starts_at':'2027-01-01T10:00'},{'place':'x'*501}):
        assert client.patch(f"/api/meetings/{meeting['id']}",json=bad).status_code == 400
    assert client.patch(f"/api/meetings/{meeting['id']}",json={'title':'Doctor'}).json['meeting']['place'] == 'https://meet.example.com/abc'
    export = client.get('/api/export-data').json
    assert len(export['meetings']) == 1 and export['meeting_notes'] == []
    switch(client,2)
    assert client.get('/api/meetings').json == {'meetings':[],'past':[]}
    assert client.delete(f"/api/meetings/{meeting['id']}").status_code == 404


@database
def test_what_to_ask_is_kept_ticked_and_cleared_only_when_it_was_asked(db_app):
    _, client, db = db_app
    doctor = add(client, soon(days=1), title='Dr Mehta').json['meeting']
    url = f"/api/meetings/{doctor['id']}/asks"
    first = client.post(url, json={'words':'  Is the   cough normal? '}).json['ask']
    assert client.post(url, json={'words':'Is the cough normal?'}).json['ask'] == first == {'id':first['id'],'words':'Is the cough normal?','done':False}
    assert client.put(f"{url}/{first['id']}", json={'done':True}).json['ask']['done'] is True
    (seen,) = client.get('/api/meetings').json['meetings']
    assert seen['kind'] == 'doctor' and [ask['done'] for ask in seen['asks']] == [True]
    for bad in ('', ' ', 'x' * 201, 4, None):
        assert client.post(url, json={'words':bad}).status_code == 400
    assert client.put(f"{url}/{first['id']}", json={'done':'yes'}).status_code == 400
    for n in range(19):
        assert client.post(url, json={'words':f'Question {n}'}).status_code == 201
    assert client.post(url, json={'words':'One too many'}).status_code == 400
    assert client.post(url, json={'words':'Question 3'}).status_code == 201
    assert client.delete(f"{url}/{first['id']}").status_code == 200 and client.delete(f"{url}/{first['id']}").status_code == 404
    assert len(client.get('/api/export-data').json['meeting_asks']) == 19

    # Every week: what was asked is finished, what was not waits for next time.
    weekly = add(client, soon(hours=-2), title='Guide', repeats='weekly').json['meeting']
    url = f"/api/meetings/{weekly['id']}"
    asked, unasked = [client.post(url + '/asks', json={'words':words}).json['ask'] for words in ('Topic', 'Deadline')]
    client.put(f"{url}/asks/{asked['id']}", json={'done':True})
    held = next(item for item in client.get('/api/meetings').json['past'] if item['meeting_id'] == weekly['id'])
    assert [ask['words'] for ask in held['asks']] == ['Topic', 'Deadline']
    assert client.put(url + '/note', json={'held_at':held['held_at'],'note':'','next_step':''}).status_code == 200
    assert [ask['words'] for item in client.get('/api/meetings').json['meetings'] if item['id'] == weekly['id'] for ask in item['asks']] == ['Deadline']

    switch(client, 2)
    assert client.post(url + '/asks', json={'words':'Mine now'}).status_code == 404
    assert client.put(f"{url}/asks/{unasked['id']}", json={'done':True}).status_code == 404
    assert client.delete(f"{url}/asks/{unasked['id']}").status_code == 404
