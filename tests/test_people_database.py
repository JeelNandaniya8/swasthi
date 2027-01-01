"""People to stay close to, bill alerts, and the shared delivery path."""
import os
import uuid
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
import people
import push_notifications as push
from test_database_flows import db_app, one
from test_hub_database import insert, switch
from test_bills_database import add as add_bill, pay

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
IST = ZoneInfo('Asia/Kolkata')


def day(offset=0):
    return (datetime.now(IST).date() + timedelta(days=offset)).isoformat()


def add(client, **changes):
    return client.post('/api/people', json={'client_id':str(uuid.uuid4()),'name':'Ba','phone':'+91 98765-43210','every_days':7,'since':day(-12),**changes})


def answer(client, person, value):
    return client.post(f"/api/people/{person['id']}/talk", json={'answer':value})


def alert(db, kind):
    return one(db, 'SELECT * FROM reminders WHERE kind=%s ORDER BY id DESC LIMIT 1', (kind,))


def test_talking_resets_the_wait_can_be_undone_and_becomes_a_star(db_app):
    _, client, db = db_app
    ba = add(client).json['person']
    assert (ba['days'],ba['due'],ba['phone'],ba['talked_today']) == (12,True,'+919876543210',False)
    assert client.get('/api/workspace/today').json['people'] == [{'id':ba['id'],'name':'Ba','days':12,'due':True,'birthday':False,'phone':'+919876543210'}]
    for _ in range(2):
        talked = answer(client,ba,'talked').json['person']
    assert (talked['days'],talked['due'],talked['talked_today'],talked['due_on']) == (0,False,True,day(7))
    assert [s['kind'] for s in client.get('/api/workspace/today').json['stars']] == ['talk']
    assert alert(db,'person')['next_run_at'].astimezone(IST).isoformat()[:16] == day(7)+'T18:00'
    assert answer(client,ba,'undo').json['person']['days'] == 12
    later = answer(client,ba,'later').json['person']
    assert not later['due'] and later['due_on'] == day(2)


def test_one_person_a_day_pause_and_delete_stop_alerts(db_app):
    _, client, db = db_app
    people = [add(client,name=name).json['person'] for name in ('Ba','Kaka','Riya')]
    with db() as conn, conn.cursor() as cur:
        cur.execute("SELECT next_run_at FROM reminders WHERE kind='person'")
        days = [row['next_run_at'].astimezone(IST).date() for row in cur.fetchall()]
    assert len(set(days)) == 3
    assert client.patch(f"/api/people/{people[0]['id']}",json={'paused':True}).json['person']['due'] is False
    client.delete(f"/api/people/{people[1]['id']}")
    assert one(db,"SELECT COUNT(*) AS n FROM reminders WHERE kind='person'")['n'] == 1


def test_people_validate_dedupe_and_stay_private(db_app):
    _, client, db = db_app
    same = str(uuid.uuid4())
    ba = add(client,client_id=same).json['person']
    assert add(client,client_id=same).json['person']['id'] == ba['id']
    # Said in passing, a name already here is that person. Written on the page itself, two people may share one.
    assert add(client,name='bA',same=True,every_days=30).json['person'] == ba
    for wrong in ({'name':''},{'phone':'javascript:1'},{'phone':'12'},{'every_days':0},{'every_days':'7'},{'since':day(1)},{'since':None},{'client_id':'x'}):
        assert add(client,**wrong).status_code == 400, wrong
    assert client.get('/api/reminders').json['reminders'] == []
    row = alert(db,'person')
    assert client.patch(f"/api/reminders/{row['id']}",json={'action':'toggle'}).status_code == 409
    export = client.get('/api/export-data').json
    assert len(export['people']) == 1 and export['person_talks'] == []
    switch(client,2)
    assert client.get('/api/people').json['people'] == []
    assert answer(client,ba,'talked').status_code == 404
    assert client.delete(f"/api/people/{ba['id']}").status_code == 404


def test_bill_alert_follows_the_next_date(db_app):
    _, client, db = db_app
    assert add_bill(client,remind_days=2).status_code == 400
    bill = add_bill(client,due_date=day(5),remind_days=3).json['bill']
    assert alert(db,'bill')['next_run_at'].astimezone(IST).isoformat()[:16] == day(2)+'T09:00'
    pay(client,bill,day(5))
    upcoming = date.fromisoformat(client.get('/api/bills').json['bills'][0]['due_date'])
    assert alert(db,'bill')['next_run_at'].astimezone(IST).date() == upcoming-timedelta(days=3)
    client.patch(f"/api/bills/{bill['id']}",json={'remind_days':None})
    assert alert(db,'bill') is None


def test_delivery_sends_fixed_words_and_waits_a_week(db_app, monkeypatch):
    b, client, db = db_app
    add(client); add_bill(client,title='Private bill',due_date=day(5),remind_days=0)
    user = one(db,'SELECT session_version FROM users WHERE id=1')
    insert(db,"INSERT INTO push_subscriptions(user_id,endpoint_hash,subscription_json,session_version) VALUES(1,'h','{}',%s)",(user['session_version'],))
    insert(db,"UPDATE reminders SET next_run_at=NOW()-INTERVAL '5 minutes'")
    sent = []
    monkeypatch.setattr(push,'configuration',lambda:{'enabled':True})
    monkeypatch.setattr(push,'validate_subscription',lambda value:value)
    monkeypatch.setattr(push,'send_push',lambda subscription,payload,config:sent.append(payload) or 201)
    assert push.deliver_due(vars(b),general_only=True)['sent'] == 2
    assert sorted(p['kind'] for p in sent) == ['bill','person'] and 'Ba' not in str(sent) and 'Private' not in str(sent)
    assert push.deliver_due(vars(b),general_only=True)['sent'] == 0
    insert(db,"UPDATE reminders SET next_run_at=NOW()-INTERVAL '2 days'")
    assert push.deliver_due(vars(b),general_only=True)['sent'] == 0
    assert alert(db,'person')['next_run_at'] > datetime.now(timezone.utc)+timedelta(days=4)


def test_birthdays_ring_once_a_year_at_nine(db_app, monkeypatch):
    b, client, db = db_app
    ba = add(client,since=day(-1),birthday=day()[5:]).json['person']
    assert (ba['birthday'],ba['birthday_in'],ba['due']) == (day()[5:],0,True)
    assert client.get('/api/workspace/today').json['people'][0]['birthday'] is True
    at = alert(db,'birthday')['next_run_at']
    assert at > datetime.now(timezone.utc) and at.astimezone(IST).hour == 9
    assert answer(client,ba,'later').json['person']['due'] is False
    assert answer(client,ba,'talked').json['person']['due'] is False
    riya = add(client,name='Riya',since=day(),birthday=day(3)[5:]).json['person']
    assert (riya['birthday_in'],riya['due']) == (3,False)
    assert alert(db,'birthday')['next_run_at'].astimezone(IST).isoformat()[:16] == day(3)+'T09:00'
    for wrong in ('02-30','13-01','5-1',5,'2000-01-01'):
        assert add(client,birthday=wrong).status_code == 400, wrong
    # The alert is sent on its day, never names anyone, and then waits for next year.
    user = one(db,'SELECT session_version FROM users WHERE id=1')
    insert(db,"INSERT INTO push_subscriptions(user_id,endpoint_hash,subscription_json,session_version) VALUES(1,'h','{}',%s)",(user['session_version'],))
    insert(db,"DELETE FROM reminders WHERE kind='person'")
    insert(db,"UPDATE reminders SET next_run_at=NOW()-INTERVAL '5 minutes' WHERE source_id=%s",(riya['id'],))
    sent = []
    monkeypatch.setattr(push,'configuration',lambda:{'enabled':True})
    monkeypatch.setattr(push,'validate_subscription',lambda value:value)
    monkeypatch.setattr(push,'send_push',lambda subscription,payload,config:sent.append(payload) or 201)
    assert push.deliver_due(vars(b),general_only=True)['sent'] == 1
    assert sent[0]['kind'] == 'birthday' and 'Riya' not in str(sent)
    insert(db,"UPDATE reminders SET next_run_at=NOW()-INTERVAL '2 days' WHERE source_id=%s",(riya['id'],))
    push.deliver_due(vars(b),general_only=True)
    assert alert(db,'birthday')['next_run_at'].astimezone(IST).isoformat()[:16] == day(3)+'T09:00'
    client.patch(f"/api/people/{riya['id']}",json={'paused':True})
    assert one(db,"SELECT COUNT(*) AS n FROM reminders WHERE kind='birthday'")['n'] == 1
    client.patch(f"/api/people/{ba['id']}",json={'birthday':None})
    assert alert(db,'birthday') is None


def test_leap_day_birthdays():
    assert people.next_birthday('02-29',date(2027,1,1)) == date(2027,2,28)
    assert people.next_birthday('02-29',date(2028,1,1)) == date(2028,2,29)
    assert people.next_birthday('02-29',date(2027,3,1)) == date(2028,2,29)
    assert people.next_birthday('01-01',date(2026,12,31)) == date(2027,1,1)
