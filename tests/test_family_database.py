"""Family: consent both ways, only what was chosen, no trace of a refusal, and one kind thought a day."""
import os
import uuid
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
from family import kind_hour
from test_database_flows import db_app, one
from test_hub_database import switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
IST = ZoneInfo('Asia/Kolkata')
NOTHING = {'light': False, 'bills': False, 'home': False, 'supplies': False, 'bring': False, 'health': False}


@pytest.mark.parametrize('hour,expected', [(7, '05T08:00'), (12, '05T12:01'), (20, '05T20:01'), (21, '06T08:00'), (23, '06T08:00'), (0, '05T08:00')])
def test_a_thought_never_wakes_anyone(hour, expected):
    assert kind_hour(IST, datetime(2027, 1, 5, hour, tzinfo=IST).astimezone(timezone.utc)).astimezone(IST).isoformat()[8:16] == expected


def run(db, query, params=()):
    with db() as conn, conn.cursor() as cur:
        cur.execute(query, params)


def email(db, uid):
    return one(db, 'SELECT email FROM users WHERE id=%s', (uid,))['email']


def circle(client):
    return client.get('/api/family').json['people']


def ask(client, address, **share):
    return client.post('/api/family', json={'email': address, 'share': {**NOTHING, **share}})


def answer(client, contact_id, **share):
    return client.put(f'/api/family/{contact_id}', json={'share': {**NOTHING, **share}})


@database
def test_nothing_is_seen_before_both_say_yes(db_app):
    _, client, db = db_app
    second = email(db, 2)
    invited = ask(client, second.upper(), light=True, home=True)
    assert invited.status_code == 201
    client.put('/api/family/light', json={'words': '  Exam   went fine '})
    client.post('/api/home', json={'client_id': str(uuid.uuid4()), 'title': 'Passport', 'place': 'Blue cupboard', 'next_on': None, 'every_months': None, 'remind_days': None})
    mine = circle(client)[0]
    # Asking never tells whether the address has an account, or the name on it.
    assert (mine['state'], mine['name'], mine['email']) == ('invited', '', second)
    switch(client, 2)
    asked = circle(client)[0]
    assert asked['state'] == 'asked' and asked['light'] is None and asked['theirs'] == NOTHING
    assert client.get(f"/api/family/{asked['id']}/shared").status_code == 404
    assert client.post(f"/api/family/{asked['id']}/thought").status_code == 404
    assert client.get('/api/workspace/today').json['family']['asked'] == 1
    assert answer(client, asked['id'], bills=True).status_code == 200
    seen = circle(client)[0]
    assert seen['state'] == 'close' and seen['theirs'] == {**NOTHING, 'light': True, 'home': True}
    assert (seen['light']['words'], seen['light']['days']) == ('Exam went fine', 0)
    assert client.get(f"/api/family/{seen['id']}/shared").json == {'home': [{'title': 'Passport', 'place': 'Blue cupboard', 'day': None, 'days': None}]}
    assert client.get('/api/workspace/today').json['family'] == {'people': 1, 'asked': 0, 'thoughts': 0, 'lit': 1, 'mine': False}
    # A change of mind takes effect at once.
    switch(client, 1)
    assert answer(client, seen['id']).status_code == 200
    switch(client, 2)
    assert circle(client)[0]['light'] is None and client.get(f"/api/family/{seen['id']}/shared").json == {}


@database
def test_shared_bills_have_no_amounts_and_health_is_only_the_latest(db_app):
    _, client, db = db_app
    soon, far = [(datetime.now(IST).date() + timedelta(days=n)).isoformat() for n in (3, 90)]
    for title, due in (('Electricity', soon), ('Insurance', far)):
        assert client.post('/api/bills', json={'client_id': str(uuid.uuid4()), 'title': title, 'amount': '1240.50', 'due_date': due, 'repeats': 'once', 'remind_days': 1}).status_code == 201
    client.put('/api/body/facts/blood', json={'value': 'B+'})
    for value in ('120', '130'):
        assert client.post('/api/body/readings', json={'kind': 'pressure', 'value': value, 'second': '85', 'meal': '', 'client_id': str(uuid.uuid4())}).status_code == 201
    contact = ask(client, email(db, 2), bills=True, health=True).json['id']
    switch(client, 2)
    answer(client, contact)
    found = client.get(f'/api/family/{contact}/shared')
    assert found.json['bills'] == [{'title': 'Electricity', 'day': soon, 'days': 3}]
    assert '1240' not in found.text and 'home' not in found.json
    assert found.json['health']['facts'] == {'blood': 'B+'} and [r['value'] for r in found.json['health']['readings']] == ['130']


@database
def test_one_thought_a_day_without_a_name(db_app):
    _, client, db = db_app
    contact = ask(client, email(db, 2)).json['id']
    switch(client, 2)
    answer(client, contact)
    switch(client, 1)
    for _ in range(2):
        assert client.post(f'/api/family/{contact}/thought').status_code == 200
    assert circle(client)[0]['sent_today'] is True
    ring = one(db, "SELECT user_id,title,COUNT(*) OVER () AS n FROM reminders WHERE kind='family'")
    assert (ring['user_id'], ring['title'], ring['n']) == (2, 'Thinking of you', 1)
    assert client.get('/api/reminders').json['reminders'] == []
    client.post(f'/api/family/{contact}/seen')
    assert one(db, 'SELECT seen_at FROM family_thoughts')['seen_at'] is None, 'Only the one it was meant for can open it'
    switch(client, 2)
    assert circle(client)[0]['thought'] is True and client.get('/api/workspace/today').json['family']['thoughts'] == 1
    assert client.get('/api/reminders').json['reminders'] == []
    client.post(f'/api/family/{contact}/seen')
    assert circle(client)[0]['thought'] is False and one(db, "SELECT 1 AS x FROM reminders WHERE kind='family'") is None
    client.post(f'/api/family/{contact}/thought')
    assert client.delete(f'/api/family/{contact}').status_code == 200
    assert one(db, "SELECT 1 AS x FROM reminders WHERE kind='family'") is None and circle(client) == []


@database
def test_a_refusal_is_never_told_and_brings_a_month_of_peace(db_app):
    _, client, db = db_app
    second = email(db, 2)
    contact = ask(client, second).json['id']
    switch(client, 2)
    assert client.delete(f'/api/family/{contact}').status_code == 200 and circle(client) == []
    assert answer(client, contact, light=True).status_code == 404
    switch(client, 1)
    assert [p['state'] for p in circle(client)] == ['invited']
    assert client.get('/api/export-data').json['trusted_contacts'][0]['status'] == 'pending'
    assert ask(client, second, light=True).status_code == 201
    switch(client, 2)
    assert circle(client) == []
    run(db, "UPDATE trusted_contacts SET updated_at=NOW()-INTERVAL '31 days'")
    switch(client, 1)
    ask(client, second)
    switch(client, 2)
    assert [p['state'] for p in circle(client)] == ['asked']


@database
def test_asking_each_other_makes_one_connection(db_app):
    _, client, db = db_app
    first, second = email(db, 1), email(db, 2)
    contact = ask(client, second).json['id']
    switch(client, 2)
    assert ask(client, first).json == {'id': contact, 'waiting': True}
    answer(client, contact, light=True)
    assert ask(client, first).json == {'id': contact, 'waiting': False}
    switch(client, 1)
    ask(client, second)
    assert [(p['id'], p['state']) for p in circle(client)] == [(contact, 'close')]


@database
def test_family_validates_and_keeps_strangers_out(db_app):
    _, client, db = db_app
    contact = ask(client, 'someone@example.com').json['id']
    for wrong in ({'email': 'x'}, {'email': email(db, 1)}, {'share': {}}, {'share': {**NOTHING, 'light': 1}}, {'share': {**NOTHING, 'journal': True}}):
        assert client.post('/api/family', json={'email': 'a@example.com', 'share': NOTHING, **wrong}).status_code == 400, wrong
    assert client.put('/api/family/light', json={'words': 'x' * 121}).status_code == 400
    assert client.put('/api/family/light', json={'words': ''}).status_code == 200
    assert client.get('/api/family').json['light']['days'] == 0
    assert client.delete('/api/family/light').status_code == 200 and client.get('/api/family').json['light'] is None
    switch(client, 2)
    assert circle(client) == []
    for call in (lambda: answer(client, contact), lambda: client.delete(f'/api/family/{contact}'), lambda: client.get(f'/api/family/{contact}/shared'), lambda: client.post(f'/api/family/{contact}/thought')):
        assert call().status_code == 404


@database
def test_what_is_running_out_is_seen_only_when_it_was_chosen(db_app):
    _, client, db = db_app
    stock = lambda name, amount: client.post('/api/supplies', json={'client_id': str(uuid.uuid4()), 'name': name, 'unit': '', 'amount': amount, 'used': '1', 'every_days': 1, 'remind_days': 3})
    close_by = lambda: [item for item in client.get('/api/workspace/today').json['noticed'] if item['kind'] == 'theirs']
    first, second = email(db, 1), email(db, 2)
    assert ask(client, second).status_code == 201
    assert stock('BP tablets', '2').status_code == 201 and stock('Rice', '60').status_code == 201
    switch(client, 2)
    link = circle(client)[0]['id']
    assert answer(client, link).status_code == 200
    assert 'supplies' not in client.get(f'/api/family/{link}/shared').json and close_by() == []

    # An older page does not know this choice, and then it stays off.
    switch(client, 1)
    assert client.put(f'/api/family/{link}', json={'share': {'light': True, 'bills': False, 'home': False, 'health': False}}).status_code == 200
    assert circle(client)[0]['mine']['supplies'] is False
    assert answer(client, link, supplies=True).status_code == 200
    assert close_by() == [], 'My own shelf is not news about someone else'

    switch(client, 2)
    seen = client.get(f'/api/family/{link}/shared').json['supplies']
    assert [(one['title'], one['days']) for one in seen] == [('BP tablets', 1), ('Rice', 59)]
    assert set(seen[0]) == {'id', 'title', 'day', 'days'}, 'How much is used is never shown'
    told, = close_by()
    assert (told['title'], told['contact'], told['count']) == ('BP tablets', link, 1) and told['name']
    switch(client, 1)
    assert answer(client, link).status_code == 200
    switch(client, 2)
    assert close_by() == [] and 'supplies' not in client.get(f'/api/family/{link}/shared').json
