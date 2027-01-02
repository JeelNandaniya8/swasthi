import os
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest

import arrange
from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = ZoneInfo('Asia/Kolkata')
# A Monday morning.
NOW = datetime(2027, 1, 4, 8, 0, tzinfo=ZONE)


def item(kind, clock=None, minutes=None):
    return {'kind': kind, 'time': clock, 'minutes': minutes}


def test_a_day_holds_less_when_it_is_already_full_or_something_big_is_near():
    monday = date(2027, 1, 4)
    assert arrange.room(monday, [], False, False, NOW) == (3, None)
    assert arrange.room(monday, [item('class')] * 3, False, False, NOW) == (2, None)
    assert arrange.room(monday, [item('meeting', '10:00', 120)] * 3, False, False, NOW) == (1, 'full')
    assert arrange.room(monday, [item('class')] * 8, False, False, NOW) == (0, 'full')
    assert arrange.room(monday, [], False, True, NOW) == (0, 'eve')
    assert arrange.room(monday, [item('exam')], False, False, NOW) == (0, 'exam')
    assert arrange.room(monday, [], True, False, NOW) == (0, 'trip')
    assert arrange.room(monday + timedelta(days=6), [], False, False, NOW) == (1, 'rest')
    assert arrange.room(monday, [item('off')], False, False, NOW) == (1, 'rest')
    assert arrange.room(monday, [], False, False, NOW.replace(hour=21)) == (0, 'late')


def test_an_hour_is_free_and_still_to_come():
    monday = date(2027, 1, 4)
    assert arrange.hours(monday, [item('meeting', '17:00', 60)], NOW) == ['19:00', '20:30', '16:00']
    assert arrange.hours(monday, [], NOW.replace(hour=12)) == ['17:00', '18:30']
    assert arrange.hours(monday, [], NOW.replace(hour=19)) == ['21:00']


def test_what_matters_comes_first_and_a_week_is_never_filled():
    days = [{'day': str(number), 'room': 3, 'hours': ['10:00', '11:30', '17:00']} for number in range(7)]
    tasks = [{'id': number, 'priority': 'high' if number < 2 else 'medium'} for number in range(30)]
    placed = arrange.lay(days, tasks)
    assert placed[0] == ('0', '10:00') and placed[1] == ('0', '11:30') and placed[2][0] == '1'
    assert len(placed) == arrange.IN_ALL
    assert arrange.lay([{'day': '0', 'room': 0, 'hours': ['10:00']}], tasks) == {}


def test_a_week_is_laid_out_kept_and_put_back(db_app):
    b, c, db = db_app
    with db() as conn, conn.cursor() as cur:
        uid = c.get('/api/me').json['user']['id']
        now = datetime.now(timezone.utc)
        cur.execute("INSERT INTO users(name,username,email,password_hash,created_at) VALUES('Other','otherweek','otherweek@example.com','x',%s) RETURNING id", (now,))
        other = cur.fetchone()['id']
        ids = []
        for who, title, due in ((uid, 'Old one', now - timedelta(days=9)), (uid, 'No day', None), (uid, 'Set', now + timedelta(days=2)), (other, 'Theirs', None)):
            cur.execute('INSERT INTO tasks(user_id,title,due_at,created_at,updated_at) VALUES(%s,%s,%s,%s,%s) RETURNING id', (who, title, due, now, now))
            ids.append(cur.fetchone()['id'])
        conn.commit()
    got = c.get('/api/week/lay').json
    assert len(got['days']) == 7 and [task['title'] for task in got['tasks']] == ['Old one', 'No day']
    assert all(task['day'] and task['time'] for task in got['tasks'])
    # Somebody else's task in the list is simply not touched.
    when = (now + timedelta(days=1)).isoformat()
    kept = c.post('/api/week/lay', json={'moves': [{'id': number, 'due_at': when} for number in (ids[0], ids[1], ids[3])]})
    assert kept.status_code == 200 and [row['id'] for row in kept.json['before']] == ids[:2] and kept.json['before'][1]['due_at'] is None
    assert c.get('/api/week/lay').json['tasks'] == []
    assert c.post('/api/week/lay', json={'moves': kept.json['before']}).status_code == 200
    assert len(c.get('/api/week/lay').json['tasks']) == 2
    for bad in (None, {}, {'moves': []}, {'moves': [{'id': 1}]}, {'moves': [{'id': True, 'due_at': None}]}, {'moves': [{'id': 1, 'due_at': '2027-01-04T10:00'}]}, {'moves': [{'id': 1, 'due_at': 'soon'}]}):
        assert c.post('/api/week/lay', json=bad).status_code == 400, bad
