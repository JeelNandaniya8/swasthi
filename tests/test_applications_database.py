import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))


def day(count):
    return (datetime.now(ZONE).date() + timedelta(days=count)).isoformat()


def add(c, place='TCS', stage='sent', **more):
    return c.post('/api/applications', json={'place': place, 'stage': stage, 'client_id': str(uuid4()), **more})


def alerts_of(module, number):
    conn = module.get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT next_run_at FROM reminders WHERE kind='chance' AND source_id=%s", (number,))
            return [row['next_run_at'].astimezone(ZONE).strftime('%Y-%m-%d %H') for row in cur.fetchall()]
    finally:
        conn.close()


def test_a_kite_is_sent_called_and_answered(db_app):
    module, c, _ = db_app
    one = add(c, ' TCS ', 'ready', role='Internship', day=day(3)).json['application']
    assert (one['place'], one['stage'], one['day'], one['sent_on']) == ('TCS', 'ready', day(3), None)
    assert alerts_of(module, one['id']) == [day(2) + ' 19'], 'The evening before the last day'
    assert c.get('/api/workspace/today').json['chance'] == {'id': one['id'], 'place': 'TCS', 'stage': 'ready', 'days': 3, 'at': None}
    assert [item['kind'] for item in c.get('/api/calendar', query_string={'month': day(3)[:7]}).json['items'] if item['title'] == 'TCS'] == ['closing']

    got = add(c, 'tcs', news=True).json
    assert (got['application']['id'], got['application']['stage'], got['application']['sent_on'], got['before']['stage']) == (one['id'], 'sent', day(0), 'ready'), 'News moves the same kite'
    assert got['application']['role'] == 'Internship' and alerts_of(module, one['id']) == []
    called = c.put(f"/api/applications/{one['id']}", json={**got['application'], 'stage': 'called', 'day': day(2), 'at': '11:00'}).json['application']
    assert (called['at'], called['sent_on']) == ('11:00', day(0)) and alerts_of(module, one['id']) == [day(1) + ' 19']
    answer = c.get('/api/answer', query_string={'about': 'chance', 'words': ''}).json['items'][0]
    assert (answer['title'], answer['stage'], answer['day']) == ('TCS', 'called', day(2))
    assert c.get('/api/workspace/search', query_string={'q': 'Internship'}).json['items'][0]['kind'] == 'chance'
    done = add(c, 'TCS', 'no', news=True).json['application']
    assert (done['id'], done['day']) == (one['id'], None) and alerts_of(module, one['id']) == []
    assert c.get('/api/workspace/today').json['chance'] is None and c.get('/api/answer', query_string={'about': 'chance', 'words': ''}).json['items'] == []
    assert add(c, 'TCS', news=True).json['application']['id'] != one['id'], 'After a no, a new one is a new kite'


def test_details_are_checked_and_private(db_app):
    module, c, _ = db_app
    for bad in ({'place': ' '}, {'stage': 'won'}, {'day': 'soon', 'stage': 'ready'}, {'sent_on': day(2)}, {'place': 'x' * 81}, {'remind': 'yes'}):
        assert add(c, **{'place': 'A', **bad}).status_code == 400, bad
    key = str(uuid4())
    first = c.post('/api/applications', json={'place': 'A', 'client_id': key}).json['application']
    assert c.post('/api/applications', json={'place': 'A', 'client_id': key}).json['application']['id'] == first['id']
    with c.session_transaction() as session:
        session['user_id'] = 2
    assert c.get('/api/applications').json['applications'] == []
    assert c.put(f"/api/applications/{first['id']}", json={'place': 'B'}).status_code == 404 and c.delete(f"/api/applications/{first['id']}").status_code == 404
    with c.session_transaction() as session:
        session['user_id'] = 1
    assert c.delete(f"/api/applications/{first['id']}").json['ok']
