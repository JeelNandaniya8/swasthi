import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401
from test_hub_database import switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))


def made(c, path, **body):
    r = c.post(path, json={**body, 'client_id': str(uuid4())})
    assert r.status_code in (200, 201), (path, r.json)
    return r.json


def ask(c, about, **more):
    r = c.get('/api/answer', query_string={'about': about, **more})
    assert r.status_code == 200, r.json
    return r.json


def test_questions_are_answered_from_what_was_written(db_app):
    _, c, db = db_app
    now = datetime.now(ZONE)
    today = now.date()
    day = lambda n: (today + timedelta(days=n)).isoformat()
    span = {'from': day(-6), 'to': day(0)}

    assert ask(c, 'spent', **span) == {'about': 'spent', 'amount': '0', 'many': 0, 'bills': '0', 'items': []}
    for amount, note, on in (('120', 'Petrol', 0), ('80.50', 'petrol', -1), ('40', 'tea', 0), ('999', 'petrol', -9)):
        made(c, '/api/money/entries', kind='spent', amount=amount, note=note, day=day(on))
    got = ask(c, 'spent', **span)
    assert (got['amount'], got['many']) == ('240.50', 3)
    assert [(one['title'].lower(), one['amount']) for one in got['items']] == [('petrol', '200.50'), ('tea', '40.00')]
    assert ask(c, 'spent', words='petrol', **span)['amount'] == '200.50'
    assert ask(c, 'spent', words='cinema', **span)['amount'] == '0'

    assert ask(c, 'owed')['items'] == []
    made(c, '/api/debts', way='lent', name='Ravi', amount='500', note='', since=day(0))
    made(c, '/api/debts', way='took', name='Meena', amount='200', note='', since=day(0))
    got = ask(c, 'owed')
    assert (got['lent'], got['took']) == ('500.00', '200.00') and [one['title'] for one in got['items']] == ['Ravi', 'Meena']
    assert [one['title'] for one in ask(c, 'owed', words='ravi')['items']] == ['Ravi'] and ask(c, 'owed', words='karan')['items'] == []

    assert ask(c, 'left')['money'] is None

    made(c, '/api/people', name='Mummy', phone='+919800000000', every_days=7, since=day(-12))
    made(c, '/api/people', name='Ravi', phone='', every_days=90, since=day(-2))
    for asked in ('mummy', 'mom', 'મમ્મી'):
        got = ask(c, 'talked', words=asked)['items']
        assert [(one['title'], one['day'], one['days'], one['phone']) for one in got] == [('Mummy', day(-12), 12, '+919800000000')], asked
    assert [(one['title'], one['due']) for one in ask(c, 'talked')['items']] == [('Mummy', True), ('Ravi', False)]

    made(c, '/api/bills', title='Electricity', amount='1450', due_date=day(3), repeats='monthly', remind_days=1)
    made(c, '/api/bills', title='Gym', amount=None, due_date=day(-2), repeats='once', remind_days=1)
    got = ask(c, 'coming', kind='bill')['items']
    assert [(one['title'], one['day'], one['days'], one['amount']) for one in got] == [('Gym', day(-2), -2, None), ('Electricity', day(3), 3, '1450.00')]
    assert [one['title'] for one in ask(c, 'coming', kind='bill', words='light')['items']] == ['Electricity']
    assert ask(c, 'coming', kind='bill', words='water')['items'] == []

    evening = datetime.combine(today + timedelta(days=2), datetime.min.time(), ZONE) + timedelta(hours=17)
    made(c, '/api/meetings', title='Dr Shah', place='', starts_at=evening.isoformat(), minutes=60, repeats='weekly', remind_minutes=60)
    got = ask(c, 'coming', kind='meeting')['items']
    assert [(one['title'], one['day'], one['time']) for one in got] == [('Dr Shah', day(2), '17:00')], 'A weekly meeting is told once'
    assert [(one['title'], one['time']) for one in ask(c, 'day', **{'from': day(2)})['items']] == [('Dr Shah', '17:00')]
    assert ask(c, 'day', **{'from': day(1)})['items'] == []

    assert ask(c, 'reading', kind='pressure')['items'] == []
    made(c, '/api/body/readings', kind='pressure', value='128', second='82')
    assert [one['value'] for one in ask(c, 'reading', kind='pressure')['items']] == ['128/82']

    assert ask(c, 'slept') == {'about': 'slept', 'nights': 0, 'day': None, 'last': None, 'usual': None}
    woke = datetime.now(timezone.utc) - timedelta(minutes=10)
    made(c, '/api/sleep', slept_at=(woke - timedelta(hours=7, minutes=30)).isoformat(), woke_at=woke.isoformat())
    assert ask(c, 'slept')['last'] == 450

    assert ask(c, 'waiting')['many'] == 0
    made(c, '/api/tasks', title='Fill the form', details='', due_at=None, priority='medium')
    assert ask(c, 'waiting') == {'about': 'waiting', 'many': 1, 'items': [{'title': 'Fill the form', 'at': None}]}


def test_what_was_eaten_is_told_by_the_day(db_app):
    _, c, _ = db_app
    today = datetime.now(ZONE).date()
    yesterday = (today - timedelta(days=1)).isoformat()
    assert ask(c, 'ate', **{'from': yesterday}) == {'about': 'ate', 'day': yesterday, 'items': []}
    made(c, '/api/food', dishes=[{'name': 'Khichdi'}])
    dish, = c.get('/api/food').json['dishes']
    for meal in ('evening', 'morning'):
        assert c.post(f"/api/food/{dish['id']}/eaten", json={'on': yesterday, 'meal': meal}).status_code == 200
    assert ask(c, 'ate', **{'from': yesterday})['items'] == [{'title': 'Khichdi', 'meal': 'morning'}, {'title': 'Khichdi', 'meal': 'evening'}]
    assert ask(c, 'ate', **{'from': today.isoformat()})['items'] == []
    assert c.get('/api/answer', query_string={'about': 'ate', 'from': (today + timedelta(days=1)).isoformat()}).status_code == 400


def test_a_day_that_is_over_is_told_from_what_was_written(db_app):
    _, c, _ = db_app
    today = datetime.now(ZONE).date()
    yesterday = (today - timedelta(days=1)).isoformat()
    past = lambda day: ask(c, 'past', **{'from': day})
    assert past(yesterday) == {'about': 'past', 'day': yesterday, 'spent': '0', 'pages': [], 'items': []}
    made(c, '/api/moments', words='Ba laughed', day=yesterday)
    made(c, '/api/journal', title='', content='Went to the temple\nwith Ba', entry_date=yesterday)
    made(c, '/api/money/entries', kind='spent', amount='60', note='Milk', day=yesterday)
    made(c, '/api/money/entries', kind='spent', amount='5', note='Tea', day=today.isoformat())
    got = past(yesterday)
    assert (got['items'], got['pages'], got['spent']) == ([{'kind': 'good', 'title': 'Ba laughed'}], ['Went to the temple with Ba'], '60.00')
    assert past(today.isoformat())['spent'] == '5.00'
    for wrong in (today + timedelta(days=1), today - timedelta(days=900)):
        assert c.get(f'/api/answer?about=past&from={wrong}').status_code == 400
    switch(c, 2)
    assert past(yesterday)['pages'] == []


def test_answers_are_private_and_refuse_what_they_do_not_know(db_app):
    app, c, db = db_app
    for wrong in ({}, {'about': 'secrets'}, {'about': 'coming'}, {'about': 'coming', 'kind': 'users'}, {'about': 'reading', 'kind': 'x'}, {'about': 'spent'}, {'about': 'spent', 'from': '2026-01-01', 'to': '2028-01-01'}, {'about': 'spent', 'from': '2026-02-01', 'to': '2026-01-01'}, {'about': 'day', 'from': 'soon'}, {'about': 'day', 'from': '2001-01-01'}, {'about': 'owed', 'words': 'a b c d e f g'}, {'about': 'owed', 'words': 'x' * 101}):
        assert c.get('/api/answer', query_string=wrong).status_code == 400, wrong
    assert ask(c, 'owed', words="%' OR 1=1")['items'] == []
    made(c, '/api/debts', way='lent', name='Ravi', amount='500', note='', since='2026-01-01')
    assert ask(c, 'owed', words='%')['items'] == [], 'A sign is not a wildcard'
    with c.session_transaction() as held:
        held.clear()
    assert c.get('/api/answer?about=owed').status_code == 401


def test_what_was_done_is_found_by_its_name_and_only_found(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date()
    day = lambda away: (today + timedelta(days=away)).isoformat()
    found = lambda kind, words='': ask(c, 'done', kind=kind, words=words)['items']
    made(c, '/api/bills', title='Electricity', amount='1450', due_date=day(3), repeats='monthly', remind_days=1)
    made(c, '/api/bills', title='House rent', amount='8000', due_date=day(1), repeats='monthly', remind_days=1)
    made(c, '/api/people', name='Ba', phone='', every_days=7, since=day(-12))
    made(c, '/api/supplies', name='Gas cylinder', unit='', amount='1', used='1', every_days=30, remind_days=3)
    made(c, '/api/debts', way='lent', name='Ramesh', amount='500', note='', since=day(0))
    made(c, '/api/tasks', title='Physics lab file')
    made(c, '/api/food', dishes=[{'name': 'Khichdi'}])

    for words in ('light', 'લાઇટ', 'बिजली', 'electricity'):
        bill, = found('paid', words)
        assert (bill['title'], bill['amount'], bill['day'], bill['already']) == ('Electricity', '1450.00', day(3), False), words
    assert [one['title'] for one in found('paid')] == ['House rent', 'Electricity']
    assert [one['title'] for one in found('talked', 'બા')] == ['Ba'] and not found('talked', 'ba')[0]['already']
    gas, = found('more', 'ગેસ')
    assert (gas['title'], gas['left'], gas['filled'], gas['every_days']) == ('Gas cylinder', '1', '1', 30) and gas['ends_on']
    # The cylinder ended before the count said so. It is marked empty, a second telling changes nothing, and it can be taken back.
    assert not found('out', 'gas')[0]['already'] and c.post(f"/api/supplies/{gas['id']}/gone").json['supply']['left'] == '0'
    assert found('out', 'gas')[0]['already'] and found('out', 'gas')[0]['days'] <= 0 and c.post('/api/supplies/999999/gone').status_code == 404
    back = c.put(f"/api/supplies/{gas['id']}", json={'name': gas['title'], 'amount': gas['left'], **{key: gas[key] for key in ('unit', 'filled', 'bought', 'used', 'every_days', 'remind_days')}}).json['supply']
    assert (back['left'], back['ends_on']) == (gas['left'], gas['ends_on'])
    assert [(one['title'], one['amount'], one['returned'], one['way']) for one in found('back', 'રમેશ')] == [('Ramesh', '500.00', '0.00', 'lent')]
    assert [one['title'] for one in found('finished', 'lab file')] == ['Physics lab file']
    made(c, '/api/home', title='Pani ni tanki saaf karvi', place='', next_on=day(4), every_months=None, every_days=15, remind_days=0)
    made(c, '/api/habits', name='Chhod ne pani apvu')
    tank, = found('finished', 'pani tanki')
    assert (tank['of'], tank['already'], tank['every_days'], tank['next_on']) == ('thing', False, 15, day(4))
    plants, = found('finished', 'chhod')
    assert (plants['of'], plants['already']) == ('habit', False) and [one['of'] for one in found('finished', 'lab file')] == ['task']
    assert c.post(f"/api/home/{tank['id']}/done", json={'next_on': day(4)}).json['thing']['next_on'] == day(15)
    assert c.post(f"/api/habits/{plants['id']}/entries", json={'completed': True, 'date': day(0)}).status_code == 200
    assert found('finished', 'tanki')[0]['already'] and found('finished', 'chhod')[0]['already']
    made(c, '/api/supplies', name='Rice', unit='kg', amount='5', used='1', every_days=7, remind_days=3)
    assert all([one['title'] for one in found('more', words)] == ['Rice'] for words in ('चावल', 'chokha', 'ચોખા', 'રાઇસ'))
    assert [one['title'] for one in found('ate', 'ખીચડી')] == ['Khichdi']
    assert all(found(kind, 'zebra') == [] for kind in ('paid', 'talked', 'more', 'ate', 'back', 'finished'))

    # Finding changed nothing. Marking is done at each one's own address, and then it is known.
    assert c.post(f"/api/bills/{bill['id']}/payment", json={'due_date': bill['day'], 'paid': True}).status_code == 200
    assert found('paid', 'light')[0]['already'] is True
    assert c.post(f"/api/people/{found('talked', 'ba')[0]['id']}/talk", json={'answer': 'talked'}).status_code == 200
    assert found('talked', 'ba')[0]['already'] is True
    for wrong in ({'kind': 'sold', 'words': 'car'}, {'kind': 'talked'}, {}):
        assert c.get('/api/answer', query_string={'about': 'done', **wrong}).status_code == 400


def test_classes_that_can_be_missed_and_money_put_aside(db_app):
    _, c, _ = db_app
    made(c, '/api/classes', name='Physics', place='', need=75, held=20, there=18, times=[])
    made(c, '/api/classes', name='Chemistry lab', place='', need=75, held=10, there=6, times=[])
    got = ask(c, 'attendance')
    assert [item['title'] for item in got['items']] == ['Chemistry lab', 'Physics'] and got['items'][0]['climb'] == 6
    assert ask(c, 'attendance', words='physics')['items'][0]['spare'] == 4 and ask(c, 'attendance', words='maths')['items'] == []
    assert ask(c, 'saved')['items'] == []
    made(c, '/api/dreams', name='Goa with friends', amount='12000', hoped_by=None)
    item, = ask(c, 'saved', words='goa')['items']
    assert (float(item['saved']), float(item['left'])) == (0, 12000)


def test_where_something_is_what_came_in_and_when_something_is(db_app):
    _, c, _ = db_app
    day = lambda away: (datetime.now(ZONE).date() + timedelta(days=away)).isoformat()
    made(c, '/api/home', title='Scooter chaavi', place='Kitchen drawer', next_on=None, every_months=None, every_days=None, remind_days=0)
    made(c, '/api/home', title='Car insurance', place='', next_on=day(40), every_months=12, every_days=None, remind_days=7)
    made(c, '/api/money/entries', kind='came', amount='6500', note='vakro', day=day(0))
    made(c, '/api/money/entries', kind='came', amount='32000', note='salary', day=day(0))
    assert ask(c, 'where', words='chaavi')['items'] == [{'title': 'Scooter chaavi', 'place': 'Kitchen drawer'}]
    assert ask(c, 'where', words='insurance')['items'] == [] and c.get('/api/answer?about=where').status_code == 400
    span = {'from': day(0), 'to': day(0)}
    assert float(ask(c, 'came', **span)['amount']) == 38500 and float(ask(c, 'came', words='vakro', **span)['amount']) == 6500
    found, = ask(c, 'coming', kind='plan', words='insurance')['items']
    assert (found['title'], found['day'], found['days']) == ('Car insurance', day(40), 40)


def test_the_day_something_was_last_done(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date().isoformat()
    made(c, '/api/home', title='Pani ni tanki saaf karvi', place='', next_on=today, every_months=None, every_days=15, remind_days=0)
    made(c, '/api/supplies', name='Gas cylinder', unit='', amount='1', used='1', every_days=30, remind_days=None)
    assert ask(c, 'last', words='tanki')['items'] == [] and ask(c, 'last', words='zebra')['items'] == [] and c.get('/api/answer?about=last').status_code == 400
    thing = c.get('/api/home').json['things'][0]
    assert c.post(f"/api/home/{thing['id']}/done", json={'next_on': today}).status_code == 200
    assert ask(c, 'last', words='ટાંકી')['items'] == [{'title': 'Pani ni tanki saaf karvi', 'day': today, 'days': 0}]
    assert ask(c, 'last', words='gas')['items'] == [{'title': 'Gas cylinder', 'day': today, 'days': 0}]
    made(c, '/api/food', dishes=[{'name': 'Khichdi'}])
    dish, = c.get('/api/food').json['dishes']
    assert ask(c, 'last', words='khichdi')['items'] == []
    assert c.post(f"/api/food/{dish['id']}/eaten", json={'on': today, 'meal': 'evening'}).status_code == 200
    assert ask(c, 'last', words='ખીચડી')['items'] == [{'title': 'Khichdi', 'day': today, 'days': 0}]


def test_water_habits_numbers_and_what_took_the_most(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date()
    day = lambda n: (today + timedelta(days=n)).isoformat()
    span = {'from': day(-6), 'to': day(0)}
    assert ask(c, 'water') == {'about': 'water', 'today': 0, 'days': []}
    c.post('/api/habits', json={'name': 'Water the roses', 'frequency': 'daily'})
    c.post('/api/habits', json={'name': 'Water the plants', 'frequency': 'daily'})
    assert c.post('/api/water', json={'glasses': 2, 'name': 'Pani'}).json == {'today': 2}
    assert c.post('/api/water', json={'glasses': 1}).json == {'today': 3}
    assert ask(c, 'water')['today'] == 3
    habits = {one['name']: one for one in c.get(f'/api/habits?date={day(0)}').json['habits']}
    assert habits['Pani']['times_today'] == 3 and not habits['Water the plants']['completed_today']
    got = ask(c, 'times', words='pani', **span)['items']
    assert [(one['title'], one['many'], one['day']) for one in got][0] == ('Pani', 1, day(0))
    assert c.post('/api/water', json={'glasses': -3}).json == {'today': 0} and ask(c, 'water')['today'] == 0
    for wrong in (0, 21, '2', None, True):
        assert c.post('/api/water', json={'glasses': wrong}).status_code == 400

    made(c, '/api/people', name='Ravi', phone='+919800000000', every_days=90, since=day(-2))
    made(c, '/api/home', title='Locker number', place='42')
    assert ask(c, 'number', words='ravi')['items'][0]['phone'] == '+919800000000'
    assert ask(c, 'number', words='locker')['items'] == [{'title': 'Locker number', 'place': '42'}]

    for amount, note in (('120', 'Petrol'), ('80', 'petrol'), ('40', 'tea')):
        made(c, '/api/money/entries', kind='spent', amount=amount, note=note, day=day(0))
    bill = made(c, '/api/bills', title='Rent', amount='8000', due_date=day(0), repeats='once', remind_days=1)['bill']
    assert c.post(f"/api/bills/{bill['id']}/payment", json={'due_date': day(0), 'paid': True}).status_code == 200
    assert [one['title'].lower() for one in ask(c, 'spent', kind='most', **span)['items']] == ['rent', 'petrol', 'tea']

    assert ask(c, 'glad')['items'] == []
    made(c, '/api/moments', words='Ba laughed today')
    assert ask(c, 'glad')['items'] == [{'title': 'Ba laughed today', 'day': day(0)}]
    assert 'Rent' in [one['title'] for one in ask(c, 'past', **span)['items']]
    assert c.get('/api/answer', query_string={'about': 'past', 'from': day(-60), 'to': day(0)}).status_code == 400


def test_a_bill_at_the_end_of_the_month_stays_at_the_end(db_app):
    _, c, db = db_app
    bill = made(c, '/api/bills', title='Rent', amount='8000', due_date='2027-02-28', repeats='monthly', remind_days=1, month_end=True)['bill']
    paid = c.post(f"/api/bills/{bill['id']}/payment", json={'due_date': '2027-02-28', 'paid': True})
    assert paid.status_code == 200 and [one['due_date'] for one in c.get('/api/bills').json['bills'] if one['id'] == bill['id']] == ['2027-03-31'], paid.json


def test_a_plan_is_found_to_be_moved_or_taken_off(db_app):
    _, c, db = db_app
    now = datetime.now(ZONE)
    at = lambda days, hour: (now + timedelta(days=days)).replace(hour=hour, minute=0, second=0, microsecond=0).isoformat()
    meeting = made(c, '/api/meetings', title='Project talk', place='', starts_at=at(2, 17), minutes=30, repeats='weekly', remind_minutes=60)['meeting']
    c.post('/api/tasks', json={'title': 'Dentist', 'details': '', 'due_at': at(1, 20), 'priority': 'medium'})
    c.post('/api/tasks', json={'title': 'Call the dentist', 'details': '', 'due_at': None, 'priority': 'medium'})
    c.post('/api/reminders', json={'title': 'Dentist papers', 'note': '', 'next_run_at': at(1, 9), 'recurrence': 'once', 'email_enabled': False})
    got = ask(c, 'done', kind='off', of='meeting')['items']
    assert [(one['id'], one['of'], one['time'], one['every']) for one in got] == [(meeting['id'], 'meeting', '17:00', 'weekly')]
    got = ask(c, 'done', kind='move', words='dentist')['items']
    assert {(one['title'], one['of'], one['time']) for one in got} == {('Dentist', 'task', '20:00'), ('Call the dentist', 'task', None), ('Dentist papers', 'reminder', '09:00')}
    assert c.get('/api/answer', query_string={'about': 'done', 'kind': 'off'}).status_code == 400


def test_the_small_questions_of_a_day(db_app):
    _, c, db = db_app
    now = datetime.now(ZONE)
    today = now.date()
    day = lambda n: (today + timedelta(days=n)).isoformat()
    at = lambda days, hour: (now + timedelta(days=days)).replace(hour=hour, minute=0, second=0, microsecond=0).isoformat()
    ahead = {'from': day(0), 'to': day(6)}

    assert ask(c, 'week', **ahead) == {'about': 'week', 'items': [], 'more': 0, 'late': []}
    made(c, '/api/bills', title='Rent', amount='8000', due_date=day(3), repeats='once', remind_days=1)
    made(c, '/api/meetings', title='Project talk', place='', starts_at=at(2, 17), minutes=30, repeats='once', remind_minutes=60)
    c.post('/api/reminders', json={'title': 'Wake', 'note': '', 'next_run_at': at(1, 6), 'recurrence': 'once', 'email_enabled': False})
    c.post('/api/tasks', json={'title': 'Call the library', 'details': '', 'due_at': at(1, 11), 'priority': 'medium'})
    got = ask(c, 'week', **ahead)['items']
    assert [(one['title'], one['day']) for one in got] == [('Wake', day(1)), ('Call the library', day(1)), ('Project talk', day(2)), ('Rent', day(3))]
    assert [one['title'] for one in ask(c, 'week', kind='due', **ahead)['items']] == ['Wake', 'Call the library', 'Rent']
    assert c.get('/api/answer', query_string={'about': 'week', 'from': day(0), 'to': day(60)}).status_code == 400

    got = ask(c, 'wake')
    assert got['wake'] == {'day': day(1), 'time': '06:00'} and got['first'] == {'title': 'Call the library', 'time': '11:00'} and got['usual'] is None

    assert ask(c, 'cook', kind='evening')['items'] == []
    dishes = made(c, '/api/food', dishes=[{'name': 'Khichdi', 'meal': 'evening', 'needs': ['rice', 'dal']}, {'name': 'Poha', 'meal': 'morning'}, {'name': 'Thepla'}])['dishes']
    assert c.post(f"/api/food/{dishes[2]['id']}/eaten", json={'on': day(0), 'meal': 'noon'}).status_code == 200
    got = ask(c, 'cook', kind='evening')['items']
    assert {one['title'] for one in got} == {'Khichdi', 'Thepla'} and next(one for one in got if one['title'] == 'Khichdi') == {'title': 'Khichdi', 'needs': ['rice', 'dal'], 'days': None}
    assert next(one for one in got if one['title'] == 'Thepla')['days'] == 0

    assert ask(c, 'study') == {'about': 'study', 'task': None, 'items': []}
    with db() as conn, conn.cursor() as cur:
        cur.execute("INSERT INTO exam_plans(user_id,client_id,title,exam_date,timezone,daily_minutes,topics) SELECT id,%s,'Physics',%s,'Asia/Kolkata',30,'[]' FROM users ORDER BY id LIMIT 1", (str(uuid4()), day(9)))
    assert ask(c, 'study')['items'] == [{'title': 'Physics', 'day': day(9), 'days': 9}]

    assert ask(c, 'felt', **{'from': day(-6), 'to': day(0)})['items'] == []
    for mood in (4, 2):
        assert c.post('/api/check-ins', json={'mood': mood, 'energy': 3, 'note': 'Long day'}).status_code in (200, 201)
    assert ask(c, 'felt', **{'from': day(0), 'to': day(0)})['items'] == [{'day': day(0), 'mood': 2, 'note': 'Long day'}]

    assert ask(c, 'fact', kind='blood')['words'] is None
    assert c.put('/api/body/facts/blood', json={'value': 'B+'}).status_code == 200
    assert ask(c, 'fact', kind='blood')['words'] == 'B+'
    assert ask(c, 'listed', words='milk')['items'] == []
    assert [one['title'] for one in ask(c, 'listed', words='library')['items']] == ['Call the library']
    assert c.get('/api/answer', query_string={'about': 'story'}).status_code == 400


def test_did_i_who_is_this_and_what_is_left_today(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date()
    day = lambda n: (today + timedelta(days=n)).isoformat()
    assert ask(c, 'did', kind='dose') == {'about': 'did', 'done': None, 'open': None}
    for name in ('BP ni goli', 'Gym'):
        assert c.post('/api/habits', json={'name': name, 'frequency': 'daily'}).status_code in (200, 201)
    habit = {one['name']: one['id'] for one in c.get('/api/habits', query_string={'date': day(0)}).json['habits']}
    assert [(one['title'], one['done']) for one in ask(c, 'habits')['items']] == [('BP ni goli', False), ('Gym', False)]
    with db() as conn, conn.cursor() as cur:
        cur.execute("INSERT INTO habit_entries(habit_id,user_id,entry_date,note,created_at) SELECT id,user_id,CASE name WHEN 'Gym' THEN %s::date ELSE %s::date END,'',NOW() FROM habits WHERE id IN %s", (day(-2), day(0), tuple(habit.values())))
    assert ask(c, 'did', kind='dose')['done'] == {'title': 'BP ni goli', 'day': day(0), 'days': 0}
    assert ask(c, 'did', words='gym')['done']['days'] == 2
    bill = made(c, '/api/bills', title='Electricity', amount='900', due_date=day(3), repeats='monthly', remind_days=1)['bill']
    c.post('/api/tasks', json={'title': 'Learn electric current', 'details': '', 'due_at': None, 'priority': 'medium'})
    assert ask(c, 'did', kind='bill', words='light') == {'about': 'did', 'done': None, 'open': {'title': 'Electricity', 'day': day(3), 'late': False}}
    assert c.post(f"/api/bills/{bill['id']}/payment", json={'due_date': day(3), 'paid': True}).status_code == 200
    got = ask(c, 'did', kind='bill', words='light')
    assert got['done']['days'] == 0 and got['open']['day'] > day(20)
    made(c, '/api/people', name='Ramesh', phone='+919876500000', every_days=7, since=day(-3))
    got = ask(c, 'person', words='ramesh')
    assert got['talked']['items'][0]['title'] == 'Ramesh' and got['owed']['items'] == [] and got['kin'] is None
    assert ask(c, 'person', words='nobody')['talked']['items'] == []


def test_the_medicines_written_for_today_are_read_back(db_app):
    _, c, _ = db_app
    now = datetime.now(ZONE)
    at = lambda days, hour: (now + timedelta(days=days)).replace(hour=hour, minute=0, second=0, microsecond=0).isoformat()
    assert ask(c, 'doses') == {'about': 'doses', 'items': []}
    for title, when, every in (('BP ni goli', at(1, 21), 'daily'), ('Sugar tablet', at(1, 8), 'daily'), ('Vitamin goli', at(7, 10), 'weekly'), ('Injection ni dava', at(2, 10), 'weekly'), ('Call Ravi', at(1, 9), 'daily')):
        assert c.post('/api/reminders', json={'title': title, 'note': '', 'next_run_at': when, 'recurrence': every, 'email_enabled': False}).status_code in (200, 201)
    # What rings every day is today's too, even when the next ring is tomorrow.
    assert [(one['title'], one['time']) for one in ask(c, 'doses')['items']] == [('Sugar tablet', '08:00'), ('Vitamin goli', '10:00'), ('BP ni goli', '21:00')]
    assert [one['title'] for one in ask(c, 'doses', words='bp')['items']] == ['BP ni goli']


def test_how_much_was_studied(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date().isoformat()
    assert ask(c, 'learnt', **{'from': today, 'to': today}) == {'about': 'learnt', 'minutes': 0, 'subjects': [], 'items': []}
    with db() as conn, conn.cursor() as cur:
        for spent, state in ((1500, 'completed'), (600, 'cancelled')):
            cur.execute("""INSERT INTO focus_sessions(user_id,client_id,duration_seconds,elapsed_seconds,status,last_started_at,created_at)
                SELECT id,gen_random_uuid(),1500,%s,%s,NOW(),NOW() FROM users ORDER BY id LIMIT 1""", (spent, state))
    assert ask(c, 'learnt', **{'from': today, 'to': today})['minutes'] == 35


def test_lines_that_hold_a_word_and_this_month_beside_the_last(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date()
    last_month = today.replace(day=1) - timedelta(days=1)
    with db() as conn, conn.cursor() as cur:
        cur.execute("INSERT INTO quick_notes(user_id,client_id,title,content) SELECT id,gen_random_uuid(),'h','Hemoglobin 10.2' FROM users ORDER BY id LIMIT 1")
        cur.execute("INSERT INTO journal_entries(user_id,title,content,entry_date,created_at,updated_at) SELECT id,'','Vaal kapavya aaje',%s,NOW(),NOW() FROM users ORDER BY id LIMIT 1", (last_month,))
        for amount, day in ((500, today), (200, last_month.replace(day=1))):
            cur.execute("INSERT INTO money_entries(user_id,client_id,kind,amount,note,happened_on) SELECT id,gen_random_uuid(),'spent',%s,'petrol',%s FROM users ORDER BY id LIMIT 1", (amount, day))
    assert ask(c, 'said', words='hemoglobin')['items'] == [{'title': 'Hemoglobin 10.2', 'day': today.isoformat(), 'page': False}]
    # Nothing was marked as done, but a page tells of it, and it is known to be a page.
    found = ask(c, 'last', words='vaal')
    assert found['items'] == [] and found['written'] == [{'title': 'Vaal kapavya aaje', 'day': last_month.isoformat(), 'page': True}]
    beside = ask(c, 'compare')
    assert float(beside['now']) == 500 and float(beside['before']) == 200
    assert c.get('/api/answer?about=said').status_code == 400


def test_an_exam_kept_as_a_meeting_a_far_date_and_bills_alone(db_app):
    _, c, _ = db_app
    now = datetime.now(ZONE)
    day = lambda away: (now.date() + timedelta(days=away)).isoformat()
    noon = (now + timedelta(days=2)).replace(hour=12, minute=0, second=0, microsecond=0).isoformat()
    assert ask(c, 'coming', kind='exam')['items'] == []
    for title in ('Exam fee form', 'Dentist', 'Physics exam'):
        made(c, '/api/meetings', title=title, place='', starts_at=noon, minutes=60, repeats='once', remind_minutes=60)
    assert [one['title'] for one in ask(c, 'coming', kind='exam')['items']] == ['Physics exam']
    made(c, '/api/home', title='Passport', place='', next_on=day(900), every_months=None, every_days=None, remind_days=30)
    far, = ask(c, 'coming', kind='plan', words='passport')['items']
    assert (far['title'], far['days']) == ('Passport', 900)
    made(c, '/api/bills', title='Gym', amount='500', due_date=day(3), repeats='once', remind_days=1)
    week = {'from': day(0), 'to': day(6)}
    assert [one['title'] for one in ask(c, 'week', kind='bill', **week)['items']] == ['Gym']
    assert len(ask(c, 'week', **week)['items']) == 4


def test_the_same_thing_written_twice_is_noticed(db_app):
    _, c, _ = db_app
    later = (datetime.now(ZONE) + timedelta(days=1)).replace(hour=8, minute=0, second=0, microsecond=0)
    def pill(at, title='BP tablet'):
        made(c, '/api/reminders', title=title, note='', next_run_at=at.isoformat(), recurrence='daily', email_enabled=False)
        return ask(c, 'twins', kind='reminder', title=title)['n']
    assert pill(later) == 0
    assert pill(later + timedelta(hours=12)) == 0
    assert pill(later, 'bp TABLET ') == 1
    bill = dict(amount='500', repeats='monthly', remind_days=1)
    made(c, '/api/bills', title='Gym', due_date=later.date().isoformat(), **bill)
    assert ask(c, 'twins', kind='bill', title='Gym')['n'] == 0
    made(c, '/api/bills', title='gym', due_date=(later.date() + timedelta(days=3)).isoformat(), **bill)
    assert ask(c, 'twins', kind='bill', title='Gym')['n'] == 1
    for name in ('task', 'meeting', 'habit', 'birthday', 'thing'):
        assert ask(c, 'twins', kind=name, title='Nothing')['n'] == 0
    assert c.get('/api/answer?about=twins&kind=users&title=x').status_code == 400


def test_an_ordinary_day_still_tells_the_daily_tablet(db_app):
    _, c, db = db_app
    made(c, '/api/reminders', title='Sugar tablet', note='', next_run_at=(datetime.now(ZONE) + timedelta(days=1)).replace(hour=21, minute=0).isoformat(), recurrence='daily', email_enabled=False)
    got = ask(c, 'day', **{'from': (datetime.now(ZONE).date() + timedelta(days=1)).isoformat()})
    assert got['items'] == [] and got['daily'] == [{'title': 'Sugar tablet', 'time': '21:00'}]


def test_the_milkman_is_found_by_the_milk(db_app):
    _, c, db = db_app
    made(c, '/api/daily', name='દૂધ વાળા', unit='litre', monthly=False, rest_days=[], usual='2', rate='0', since='today')
    for word in ('dudhvala', 'દૂધવાળા', 'दूधवाले'):
        got = ask(c, 'owed', words=word)
        assert got['items'] == [] and [(one['title'], one['count'], one['total']) for one in got['comes']['items']] == [('દૂધ વાળા', '2', '0.00')], word
    assert ask(c, 'owed', words='ramesh')['comes'] is None
    assert [one['title'] for one in ask(c, 'daily', words='दूधवाले')['items']] == ['દૂધ વાળા']


def test_food_and_travel_are_asked_for_by_one_word(db_app):
    _, c, db = db_app
    today = datetime.now(ZONE).date().isoformat()
    for note, amount in (('Lunch with team', '380'), ('chai', '20'), ('ટિફિન', '60'), ('Uber', '210'), ('Petrol', '500'), ('Steam iron', '900')):
        made(c, '/api/money/entries', kind='spent', amount=amount, note=note, day=today)
    span = {'from': today, 'to': today}
    for word in ('food', 'khava', 'ખાવા', 'खाने'):
        assert ask(c, 'spent', words=word, **span)['amount'] == '460.00', word
    assert ask(c, 'spent', words='travel', **span)['amount'] == '710.00'
    assert ask(c, 'spent', words='iron', **span)['amount'] == '900.00'
