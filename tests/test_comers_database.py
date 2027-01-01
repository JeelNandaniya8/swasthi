import os
from datetime import date, datetime, timedelta, timezone
from uuid import uuid4

import pytest

import daily
from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))
MILK = {'name': ' Cow  milk ', 'unit': 'litre', 'monthly': False, 'rest_days': [], 'usual': '2', 'rate': '60', 'since': 'month'}
HELP = {'name': 'Savita', 'unit': '', 'monthly': True, 'rest_days': [0], 'usual': '1', 'rate': '3000', 'since': 'month'}


def today():
    return datetime.now(ZONE).date()


def add(c, kind=MILK, **more):
    r = c.post('/api/daily', json={**kind, 'client_id': str(uuid4()), **more})
    assert r.status_code == 201, r.json
    return r.json['comer']


def rows(db, sql, *values):
    conn = db.get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, values)
            found = cur.fetchall() if cur.description else None
        conn.commit()
        return found
    finally:
        conn.close()


def earlier(db, item, day):
    """As if it had come since that day."""
    rows(db, 'UPDATE daily_comers SET began_on=%s WHERE id=%s', day, item['id'])
    rows(db, 'UPDATE daily_terms SET from_day=%s WHERE comer_id=%s', day, item['id'])


def one(c, item, month=None):
    return next((found for found in c.get('/api/daily' + (f'?month={month}' if month else '')).json['comers'] if found['id'] == item['id']), None)


def test_a_month_adds_itself_up():
    terms = [{'from_day': date(2026, 11, 1), 'usual': daily.Decimal(2), 'rate': daily.Decimal(60)}, {'from_day': date(2026, 11, 16), 'usual': daily.Decimal(1), 'rate': daily.Decimal(64)}]
    comer = {'began_on': date(2026, 11, 1), 'ended_on': None, 'rest_days': [0], 'monthly': False}
    marks = {date(2026, 11, 2): daily.Decimal(0), date(2026, 11, 3): daily.Decimal('3.5'), date(2026, 11, 8): daily.Decimal(1)}
    got = daily.account(comer, terms, marks, date(2026, 11, 1), date(2026, 12, 5))
    # Sundays 1, 8, 15, 22, 29 are free, the 8th came anyway; the price and the amount change on the 16th.
    first, second = 2 * 12 - 2 + 1.5 + 1, 13
    assert (float(got['count']), float(got['total'])) == (first + second, first * 60 + second * 64) and got['away'] == 1 and len(got['days']) == 30
    assert daily.account({**comer, 'monthly': True}, terms, marks, date(2026, 11, 1), date(2026, 12, 5))['total'] == '64.00', 'A monthly pay is never cut by Swasthi'


def test_only_the_days_that_were_different_are_written(db_app):
    module, c, _ = db_app
    now, first = today(), today().replace(day=1)
    milk = add(c)
    assert milk['name'] == 'Cow milk' and milk['began_on'] == first.isoformat() and milk['count'] == str(2 * now.day) and milk['total'] == f'{120 * now.day}.00' and milk['due'] is None
    mark = lambda day, amount: c.post(f"/api/daily/{milk['id']}/mark", json={'day': day.isoformat(), 'amount': amount})
    away = mark(now, '0')
    assert away.json['was'] is None and away.json['comer']['away'] == 1 and away.json['comer']['total'] == f'{120 * (now.day - 1)}.00'
    assert mark(now, '3.5').json['was'] == '0' and one(c, milk)['count'] in (f'{2 * now.day + 1.5:g}', str(2 * now.day + 1.5))
    assert mark(now, None).json['was'] == '3.5' and one(c, milk)['count'] == str(2 * now.day)
    assert mark(first - timedelta(days=1), '0').status_code == 400 and mark(now + timedelta(days=90), '0').status_code == 400 and mark(now, '-1').status_code == 400
    dearer = c.put(f"/api/daily/{milk['id']}", json={**MILK, 'rate': '70', 'since': 'today'}).json['comer']
    assert dearer['total'] == f'{120 * (now.day - 1) + 140}.00' and dearer['rate'] == '70.00'
    assert c.put(f"/api/daily/{milk['id']}", json={**MILK, 'rate': '70', 'since': 'month'}).json['comer']['total'] == f'{140 * now.day}.00'


def test_settling_a_month_is_money_that_went_out(db_app):
    module, c, _ = db_app
    first = today().replace(day=1)
    gone = daily.before(first, 1)
    helper = add(c, HELP)
    earlier(module, helper, gone)
    due = one(c, helper)['due']
    assert due['month'] == gone.isoformat()[:7] and due['total'] == '3000.00'
    path = f"/api/daily/{helper['id']}/paid"
    for _ in range(2):
        assert c.post(path, json={'month': due['month'], 'amount': '3200'}).status_code == 201
    spent = rows(module, 'SELECT amount,note FROM money_entries')
    assert [(str(row['amount']), row['note']) for row in spent] == [('3200.00', 'Savita')] and one(c, helper)['due'] is None
    assert one(c, helper, due['month'])['paid']['amount'] == '3200.00'
    assert c.post(f"/api/daily/{helper['id']}/mark", json={'day': gone.isoformat(), 'amount': '0'}).json['error'] == 'This month is already settled.'
    assert c.delete(path, json={'month': due['month']}).json['comer']['due']['total'] == '3000.00' and not rows(module, 'SELECT 1 FROM money_entries')
    noticed = [item for item in c.get('/api/workspace/today').json['noticed'] if item['kind'] == 'settle']
    assert bool(noticed) == (today().day <= 10) and all(item['title'] == 'Savita' and item['month'] == due['month'] for item in noticed)
    c.post(path, json={'month': due['month'], 'amount': '3000'})
    assert not [item for item in c.get('/api/workspace/today').json['noticed'] if item['kind'] == 'settle']


def test_someone_who_stops_is_settled_first(db_app):
    _, c, _ = db_app
    milk = add(c)
    assert c.post(f"/api/daily/{milk['id']}/stop").json == {'ok': True}
    left = one(c, milk)
    assert left['ended_on'] == today().isoformat() and left['due']['total'] == f'{120 * today().day}.00'
    assert c.delete(f"/api/daily/{milk['id']}/stop").json == {'ok': True} and one(c, milk)['due'] is None
    c.post(f"/api/daily/{milk['id']}/stop")
    c.post(f"/api/daily/{milk['id']}/paid", json={'month': left['due']['month'], 'amount': left['due']['total']})
    assert one(c, milk) is None


def test_it_is_found_by_what_people_say(db_app):
    _, c, _ = db_app
    milk, helper = add(c, name='દૂધ'), add(c, HELP)
    ask = lambda **more: c.get('/api/answer', query_string=more).json['items']
    assert [(item['id'], item['of']) for item in ask(about='done', kind='away', words='dudh')] == [(milk['id'], 'daily')]
    assert ask(about='done', kind='away', words='savita')[0]['monthly'] is True and ask(about='done', kind='away', words='driver') == []
    assert ask(about='done', kind='more', words='dudh', amount='3')[0]['of'] == 'daily' and ask(about='done', kind='more', words='dudh') == []
    assert ask(about='daily', words='dudh')[0]['total'] == f'{120 * today().day}.00' and len(ask(about='daily')) == 2
    assert any(item['kind'] == 'comer' for item in c.get('/api/workspace/search?q=Savita').json['items'])
    kept = c.get('/api/export-data').json
    assert len(kept['daily_comers']) == 2 and len(kept['daily_terms']) == 2 and kept['daily_marks'] == [] and kept['daily_paid'] == []
    assert c.delete(f"/api/daily/{helper['id']}").json == {'ok': True} and c.delete(f"/api/daily/{helper['id']}").status_code == 404


def test_what_is_wrong_is_refused_and_others_see_nothing(db_app):
    module, c, _ = db_app
    for wrong in ({'name': ''}, {'name': 'x' * 61}, {'monthly': 1}, {'rest_days': [7]}, {'rest_days': [0, 1, 2, 3, 4, 5, 6]}, {'rest_days': None}, {'usual': '0'}, {'usual': 'NaN'}, {'rate': '-1'}, {'rate': '1.001'}, {'since': 'ever'}, {'client_id': 'x'}):
        assert c.post('/api/daily', json={**MILK, 'client_id': str(uuid4()), **wrong}).status_code == 400, wrong
    assert c.post('/api/daily', json=MILK, headers={'X-CSRF-Token': ''}).status_code == 403
    for month in ('2026-13', 'x', '1999-01', '9999-12'):
        assert c.get('/api/daily?month=' + month).status_code == 400
    milk = add(c)
    same = {**MILK, 'client_id': str(uuid4())}
    assert c.post('/api/daily', json=same).json['comer']['id'] == c.post('/api/daily', json=same).json['comer']['id']
    rows(module, "INSERT INTO users(name,username,email,password_hash,created_at) VALUES('Other','other','other@example.com','x',NOW()) ON CONFLICT DO NOTHING")
    other = rows(module, "SELECT id FROM users WHERE email='other@example.com'")[0]['id']
    rows(module, 'UPDATE daily_comers SET user_id=%s', other)
    path = f"/api/daily/{milk['id']}"
    assert c.get('/api/daily').json['comers'] == [] and c.put(path, json=MILK).status_code == 404 and c.delete(path).status_code == 404
    assert c.post(path + '/mark', json={'day': today().isoformat(), 'amount': '0'}).status_code == 404 and c.post(path + '/stop').status_code == 404 and c.post(path + '/paid', json={'month': today().isoformat()[:7], 'amount': '1'}).status_code == 404
