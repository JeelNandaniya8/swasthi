import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))
TABLETS = {'name': ' BP  tablets ', 'unit': 'tablets', 'amount': '30', 'used': '2', 'every_days': 1, 'remind_days': 3}


def today():
    return datetime.now(ZONE).date()


def day(n):
    return (today() + timedelta(days=n)).isoformat()


def add(c, **more):
    r = c.post('/api/supplies', json={**TABLETS, 'client_id': str(uuid4()), **more})
    assert r.status_code == 201, r.json
    return r.json['supply']


def back(db, item, days):
    """As if it had been counted so many days ago."""
    conn = db.get_db()
    try:
        with conn.cursor() as cur:
            cur.execute('UPDATE supplies SET counted_on=counted_on-%s WHERE id=%s', (days, item['id']))
        conn.commit()
    finally:
        conn.close()


def rows(db, sql, *values):
    conn = db.get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, values)
            return cur.fetchall()
    finally:
        conn.close()


def test_supply_counts_down_and_is_filled_again(db_app):
    module, c, _ = db_app
    key = str(uuid4())
    first = add(c, client_id=key)
    assert add(c, client_id=key)['id'] == first['id'], 'A retry keeps one'
    assert (first['name'], first['left'], first['days'], first['ends_on']) == ('BP tablets', '30', 15, day(14))
    alert = rows(module, "SELECT title,next_run_at FROM reminders WHERE kind='supply' AND source_id=%s", first['id'])
    assert [(one['title'], one['next_run_at'].astimezone(ZONE).isoformat()[:16]) for one in alert] == [('BP tablets', day(11) + 'T09:00')]

    back(module, first, 14)
    low = c.get('/api/supplies').json['supplies'][0]
    assert (low['left'], low['days'], low['filled']) == ('2', 1, '30')
    path = f"/api/supplies/{first['id']}/more"
    assert c.post(path, json={'amount': '30', 'ends_on': low['ends_on']}).json['supply']['left'] == '32'
    assert c.post(path, json={'amount': '30', 'ends_on': low['ends_on']}).status_code == 409, 'A second press adds nothing'
    full = c.get('/api/supplies').json['supplies'][0]
    assert (full['left'], full['filled'], full['days'], full['bought']) == ('32', '32', 16, '30'), 'What is usually bought is not what stands on the shelf'
    undone = c.put(f"/api/supplies/{first['id']}", json={**TABLETS, 'amount': '2', 'filled': '30', 'bought': '30'}).json['supply']
    assert (undone['left'], undone['filled'], undone['bought']) == ('2', '30', '30'), 'A purchase can be taken back whole'
    assert c.put(f"/api/supplies/{first['id']}", json={**TABLETS, 'amount': '2', 'filled': '0'}).status_code == 400
    assert c.post(path, json={'amount': '30', 'ends_on': undone['ends_on']}).json['supply']['left'] == '32'

    back(module, first, 90)
    gone = c.get('/api/supplies').json['supplies'][0]
    assert gone['left'] == '0' and gone['days'] == -74, 'It never falls below nothing'
    counted = c.put(f"/api/supplies/{first['id']}", json={**TABLETS, 'amount': '5', 'remind_days': None}).json['supply']
    assert (counted['left'], counted['days'], counted['filled'], counted['remind_days']) == ('5', 2, '32', None)
    assert rows(module, "SELECT 1 FROM reminders WHERE kind='supply'") == []
    assert c.put(f"/api/supplies/{first['id']}", json={**TABLETS, 'amount': '12'}).json['supply']['filled'] == '12', 'A slip corrected the same day leaves no trace'

    gas = add(c, name='Gas', unit='cylinder', amount='1', used='1', every_days=30)
    assert gas['days'] == 30
    soap = add(c, name='Soap', unit='', amount='3', used='1', every_days=7)
    assert soap['days'] == 21
    back(module, soap, 8)
    assert [one['left'] for one in c.get('/api/supplies').json['supplies'] if one['name'] == 'Soap'] == ['1.86']
    assert [one['name'] for one in c.get('/api/supplies').json['supplies']] == ['BP tablets', 'Soap', 'Gas'], 'The soonest stands first'
    assert c.delete(f"/api/supplies/{first['id']}").json == {'ok': True} and c.delete(f"/api/supplies/{first['id']}").status_code == 404


def test_supply_is_seen_everywhere_it_matters(db_app):
    module, c, _ = db_app
    item = add(c, amount='5')
    assert (item['days'], item['ends_on']) == (2, day(1))
    alert = rows(module, "SELECT next_run_at FROM reminders WHERE kind='supply' AND source_id=%s", item['id'])[0]['next_run_at']
    assert datetime.now(timezone.utc) < alert <= datetime.now(timezone.utc) + timedelta(days=2), 'The chosen day has passed, so the next morning rings'
    assert {'kind': 'ends', 'id': item['id'], 'title': 'BP tablets', 'count': 1} in c.get('/api/workspace/today').json['noticed']
    for asked in ('bp tablets', 'tablets'):
        assert [(one['title'], one['at']) for one in c.get('/api/workspace/search', query_string={'q': asked}).json['items'] if one['kind'] == 'supply'] == [('BP tablets', day(1))]
    got = c.get('/api/answer?about=coming&kind=supply&words=bp').json['items']
    assert [(one['title'], one['day'], one['days']) for one in got] == [('BP tablets', day(1), 1)]
    found = [one for one in c.get('/api/calendar', query_string={'month': day(1)[:7]}).json['items'] if one['kind'] == 'supply']
    assert [(one['day'], one['title'], one['view']) for one in found] == [(day(1), 'BP tablets', 'supplies')]
    assert 'BP tablets' in c.get('/api/calendar.ics').text
    kept = c.get('/api/export-data').json['supplies']
    assert len(kept) == 1 and kept[0]['name'] == 'BP tablets'


def test_supply_limits_ownership_and_csrf(db_app):
    module, c, _ = db_app
    for wrong in ({'name': ''}, {'name': 'x' * 81}, {'unit': 'x' * 21}, {'amount': '0'}, {'amount': '-1'}, {'amount': 'NaN'}, {'amount': '1.234'}, {'amount': '100000'}, {'amount': True}, {'used': '0'}, {'used': None}, {'every_days': 2}, {'every_days': '1'}, {'every_days': True}, {'remind_days': 2}, {'client_id': 'x'}):
        assert c.post('/api/supplies', json={**TABLETS, 'client_id': str(uuid4()), **wrong}).status_code == 400, wrong
    assert c.post('/api/supplies', json=[]).status_code == 400
    far = add(c, amount='99999', used='0.01', every_days=30)
    assert far['days'] == 3650, 'A date never leaves the calendar'
    mine = add(c)
    assert c.post('/api/supplies', json=TABLETS, headers={'X-CSRF-Token': ''}).status_code == 403
    with c.session_transaction() as held:
        held['user_id'] = 2
    assert c.get('/api/supplies').json == {'supplies': []}
    for path, call in ((f"/api/supplies/{mine['id']}", c.delete), (f"/api/supplies/{mine['id']}", lambda p: c.put(p, json=TABLETS)), (f"/api/supplies/{mine['id']}/more", lambda p: c.post(p, json={'amount': '1'}))):
        assert call(path).status_code == 404
    with c.session_transaction() as held:
        held.clear()
    assert c.get('/api/supplies').status_code == 401


def test_what_runs_out_next_is_answered(db_app):
    _, c, _ = db_app
    assert c.get('/api/answer?about=runs').json['items'] == []
    add(c)
    rice = add(c, name='Rice', unit='kg', amount='1', used='1')
    items = c.get('/api/answer?about=runs').json['items']
    assert items[0] == {'title': 'Rice', 'days': 0} and rice['ends_on'] == day(0) and len(items) == 2
