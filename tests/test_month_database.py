"""The calendar only gathers what already exists, on the right local day."""
import os
import uuid
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
from month import bounds, phone_calendar
from test_database_flows import db_app
from test_hub_database import insert, switch

database = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def test_bounds():
    assert bounds('2028-02', None) == (date(2028, 2, 1), date(2028, 2, 29))
    assert bounds(None, date(2027, 12, 9)) == (date(2027, 12, 1), date(2027, 12, 31))
    for wrong in ('2027-13', '2027-1', '1999-01', '2027-01-01', 'x'):
        with pytest.raises(ValueError):
            bounds(wrong, date(2027, 1, 1))


@database
def test_a_month_gathers_everything_with_a_day(db_app):
    _, client, db = db_app
    new = lambda: str(uuid.uuid4())
    seed = lambda table, names, *values: insert(db, f"INSERT INTO {table}({names}) VALUES({','.join(['%s'] * len(values))})", values)
    # 23:00 on 31 January in UTC is already 1 February in India.
    for title, due, done in (('Late', '2030-01-31T23:00Z', False), ('Noon', '2030-02-10T06:30Z', False), ('Done', '2030-02-10T06:30Z', True), ('March', '2030-02-28T18:30Z', False)):
        seed('tasks', 'user_id,title,due_at,completed,created_at,updated_at', 1, title, due, done, '2027-01-01Z', '2027-01-01Z')
    seed('meetings', 'user_id,client_id,title,starts_at,minutes,repeats', 1, new(), 'Class', '2030-01-07T04:30Z', 60, 'weekly')
    seed('bills', 'user_id,client_id,title,due_date,due_day,repeats,amount', 1, new(), 'Rent', '2029-12-31', 31, 'monthly', 9000)
    seed('people', 'user_id,client_id,name,every_days,since,birthday', 1, new(), 'Ba', 7, '2027-01-01', '02-29')
    seed('home_things', 'user_id,client_id,title,next_on,next_day,every_months', 1, new(), 'Filter', '2029-08-15', 15, 6)
    seed('home_things', 'user_id,client_id,title,next_on,next_day,every_days', 1, new(), 'Tank', '2030-01-30', 30, 15)
    for title, recurrence, kind in (('Plants', 'daily', 'general'), ('Water', 'weekly', 'general'), ('Pill', 'daily', 'medication')):
        seed('reminders', 'user_id,title,next_run_at,recurrence,kind,created_at', 1, title, '2030-02-25T03:30Z', recurrence, kind, '2027-01-01Z')
    seed('exam_plans', 'user_id,client_id,title,exam_date,timezone,daily_minutes,topics', 1, new(), 'Physics', '2030-02-20', 'Asia/Kolkata', 60, '[]')
    found = client.get('/api/calendar?month=2030-02')
    items = found.json['items']
    days = lambda title: [(item['day'][8:], item['time']) for item in items if item['title'] == title]
    assert days('Late') == [('01', '04:30')] and days('Noon') == [('10', '12:00')] and days('Done') == days('March') == days('Pill') == []
    assert days('Class') == [('04', '10:00'), ('11', '10:00'), ('18', '10:00'), ('25', '10:00')]
    assert days('Rent') == days('Ba') == [('28', None)] and days('Filter') == [('15', None)] and days('Tank') == [('14', None)] and days('Physics') == [('20', None)]
    assert [day for day, _ in days('Plants')] == ['25', '26', '27', '28'] and days('Water') == [('25', '09:00')]
    assert {item['title'] for item in items if item['quiet']} == {'Plants'}
    assert '9000' not in found.text and items == sorted(items, key=lambda item: item['day'])
    assert client.get('/api/calendar?month=2030-99').status_code == 400
    term = insert(db, "INSERT INTO classes(user_id,client_id,name) VALUES(1,%s,'Chemistry') RETURNING id", (new(),))['id']
    seed('class_times', 'class_id,weekday,starts', term, 4, '11:30')
    seed('class_marks', 'class_id,day,starts,state', term, '2030-02-08', '11:30', 'off')
    lessons = [item for item in client.get('/api/calendar?month=2030-02').json['items'] if item['kind'] == 'class']
    assert [(item['day'][8:], item['time'], item['quiet']) for item in lessons] == [(day, '11:30', True) for day in ('01', '15', '22')]
    switch(client, 2)
    assert client.get('/api/calendar?month=2030-02').json['items'] == client.get('/api/ahead').json['items'] == []


@database
def test_the_week_ahead_is_seven_days_from_today_and_holds_no_amounts(db_app):
    _, client, db = db_app
    today = date.fromisoformat(client.get('/api/ahead').json['today'])
    for title, days in (('Yesterday', -1), ('Now', 0), ('Sixth', 6), ('Seventh', 7)):
        insert(db, 'INSERT INTO bills(user_id,client_id,title,due_date,due_day,repeats,amount) VALUES(1,%s,%s,%s,1,%s,777)', (str(uuid.uuid4()), title, today + timedelta(days=days), 'once'))
    found = client.get('/api/ahead')
    assert [item['title'] for item in found.json['items']] == ['Now', 'Sixth'] and '777' not in found.text


def test_a_calendar_file_keeps_its_letters_whole_and_its_lines_short():
    now, zone = datetime(2027, 1, 5, 4, tzinfo=timezone.utc), ZoneInfo('Asia/Kolkata')
    item = lambda kind, title, **more: {'kind': kind, 'id': 1, 'title': title, 'day': '2027-01-06', 'time': None, 'every': None, 'minutes': None, 'early': None, **more}
    text = phone_calendar([item('bill', 'લાઇટ બિલ, ઘર; નવું\r\nBEGIN:VEVENT ' + 'લાંબું ' * 20), item('reminder', 'Plants', time='09:00', every='daily'), item('reminder', 'Plants', day='2027-01-07', time='09:00', every='daily'),
                           item('meeting', 'Viva', time='10:30', minutes=45, early=60), item('class', 'Chemistry', time='11:00')], 'gu', zone, now)
    assert all(len(line.encode()) <= 75 for line in text.split('\r\n')) and '\n' not in text.replace('\r\n', '')
    whole = text.replace('\r\n ', '')
    assert whole.count('\r\nBEGIN:VEVENT') == whole.count('\r\nEND:VEVENT') == 3 and 'SUMMARY:ભરવાનું: લાઇટ બિલ\\, ઘર\\; નવું BEGIN' in whole
    assert 'DTSTART;VALUE=DATE:20270106' in whole and 'DTSTART:20270106T090000\r\nDURATION:PT15M\r\nRRULE:FREQ=DAILY' in whole
    assert 'DTSTART:20270106T103000\r\nDURATION:PT45M' in whole and 'TRIGGER:-PT60M' in whole and 'Chemistry' not in whole


@database
def test_the_calendar_file_holds_only_the_askers_own_days_and_no_amounts(db_app):
    module, client, db = db_app
    today = date.fromisoformat(client.get('/api/ahead').json['today'])
    for who, title in ((1, 'Rent'), (2, 'Theirs')):
        insert(db, "INSERT INTO bills(user_id,client_id,title,due_date,due_day,repeats,amount) VALUES(%s,%s,%s,%s,%s,'monthly',7777)", (who, str(uuid.uuid4()), title, today, today.day))
    insert(db, "INSERT INTO meetings(user_id,client_id,title,starts_at,minutes,repeats) VALUES(1,%s,'Class',%s,60,'weekly')", (str(uuid.uuid4()), datetime.now(timezone.utc) + timedelta(hours=30)))
    found = client.get('/api/calendar.ics')
    assert found.mimetype == 'text/calendar' and 'swasthi.ics' in found.headers['Content-Disposition'] and 'no-store' in found.headers['Cache-Control']
    assert found.text.count('Pay: Rent') in (6, 7) and found.text.count('SUMMARY:Class') == 1 and 'RRULE:FREQ=WEEKLY' in found.text
    assert '7777' not in found.text and 'Theirs' not in found.text
    assert module.app.test_client().get('/api/calendar.ics').status_code == 401
