"""Your week: finished things on the day and hour they belong to, and nothing about what was not done."""
import os
import uuid
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
from week import star
from test_database_flows import db_app
from test_hub_database import insert, switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
IST = ZoneInfo('Asia/Kolkata')


def test_a_star_keeps_its_own_day():
    at = datetime(2027, 1, 4, 19, 0, tzinfo=timezone.utc)
    assert star({'kind': 'task', 'title': 'x', 'at': at, 'day': None}, IST) == {'kind': 'task', 'title': 'x', 'day': '2027-01-05', 'minute': 30}
    # Written down on the 5th for the 3rd: it belongs to the 3rd, at no particular hour.
    assert star({'kind': 'habit', 'title': 'x', 'at': at, 'day': date(2027, 1, 3)}, IST) == {'kind': 'habit', 'title': 'x', 'day': '2027-01-03', 'minute': None}


@database
def test_a_week_holds_every_finished_kind_and_only_that_week(db_app):
    _, client, db = db_app
    today = datetime.now(IST).date()
    noon = lambda back: datetime(today.year, today.month, today.day, 12, tzinfo=IST) - timedelta(days=back)
    seed = lambda table, names, *values: insert(db, f"INSERT INTO {table}({names}) VALUES({','.join(['%s'] * len(values))}) RETURNING id", values)['id']
    new, now = lambda: str(uuid.uuid4()), datetime.now(timezone.utc)
    for title, back in (('Lab file', 2), ('Older', 8)):
        task = seed('tasks', 'user_id,title,completed,created_at,updated_at', 1, title, True, now, now)
        insert(db, 'UPDATE tasks SET completed_at=%s WHERE id=%s', (noon(back), task))
    seed('tasks', 'user_id,title,completed,created_at,updated_at', 1, 'Still open', False, now, now)
    bill = seed('bills', 'user_id,client_id,title,due_date,due_day,repeats,amount', 1, new(), 'Rent', today, 5, 'monthly', 9000)
    seed('bill_payments', 'user_id,bill_id,due_date,amount,paid_at', 1, bill, today, 9000, noon(1))
    person = seed('people', 'user_id,client_id,name,every_days,since', 1, new(), 'Ba', 7, today)
    seed('person_talks', 'user_id,person_id,talked_on', 1, person, today - timedelta(days=3))
    habit = seed('habits', 'user_id,name,created_at,updated_at', 1, 'Read', now, now)
    seed('habit_entries', 'user_id,habit_id,entry_date,created_at', 1, habit, today - timedelta(days=4), now)
    meeting = seed('meetings', 'user_id,client_id,title,starts_at,minutes,repeats', 1, new(), 'Class', noon(5), 60, 'once')
    seed('meeting_notes', 'user_id,meeting_id,held_at,note', 1, meeting, noon(5), 'Private decision')
    seed('home_things', 'user_id,client_id,title,done_on', 1, new(), 'Gas', today - timedelta(days=6))
    seed('focus_sessions', 'user_id,client_id,duration_seconds,status,created_at', 1, new(), 1500, 'completed', noon(1) + timedelta(hours=2))
    seed('focus_sessions', 'user_id,client_id,duration_seconds,status,created_at', 1, new(), 1500, 'cancelled', noon(1))
    seed('journal_entries', 'user_id,title,content,entry_date,created_at,updated_at', 1, 'Secret title', 'Secret words', today - timedelta(days=1), noon(1) + timedelta(hours=9), now)
    found = client.get('/api/week')
    assert [(item['kind'], item['title']) for item in found.json['stars']] == [('home', 'Gas'), ('meeting', 'Class'), ('habit', 'Read'), ('talk', 'Ba'), ('task', 'Lab file'), ('bill', 'Rent'), ('focus', ''), ('journal', '')]
    assert (found.json['start'], found.json['end']) == ((today - timedelta(days=6)).isoformat(), today.isoformat())
    for private in ('Secret', '9000', 'Private', 'Still open', 'Older'):
        assert private not in found.text
    assert [item['title'] for item in client.get('/api/week?back=1').json['stars']] == ['Older']
    assert client.get('/api/week?back=52').json['earlier'] is False
    for wrong in ('53', '-1', 'x', '1.5'):
        assert client.get('/api/week?back=' + wrong).status_code == 400
    switch(client, 2)
    assert client.get('/api/week').json['stars'] == []
