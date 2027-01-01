"""One small thing noticed from what the person wrote, by plain rules."""
import os
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest

import notice
from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
IST = ZoneInfo('Asia/Kolkata')
NOW = datetime(2027, 1, 5, 18, 0, tzinfo=IST).astimezone(timezone.utc)


@pytest.fixture
def life(db_app):
    """Write rows for the signed-in person and ask what is noticed."""
    module, client, db = db_app
    conn = module.get_db()
    cur = conn.cursor()
    with client.session_transaction() as signed_in:
        uid = signed_in['user_id']

    class Life:
        def write(self, sql, *values):
            cur.execute(sql, (uid, *values))

        def task(self, title='Work', due=None, done=None, made=NOW):
            self.write('INSERT INTO tasks(user_id,title,due_at,completed,completed_at,created_at,updated_at) VALUES(%s,%s,%s,%s,%s,%s,%s)', title, due, done is not None, done, made, made)
            if done:  # A trigger writes the present moment first.
                cur.execute('UPDATE tasks SET completed_at=%s WHERE id=(SELECT MAX(id) FROM tasks WHERE user_id=%s)', (done, uid))

        def seen(self, now=NOW):
            return notice.small_things(cur, uid, now, IST)
    yield Life()
    conn.rollback()
    cur.close()
    conn.close()


def at(day, hour=12, minute=0):
    return datetime(2027, 1, day, hour, minute, tzinfo=IST)


def test_an_ordinary_life_is_left_alone(life):
    assert life.seen() == []
    life.task(due=at(6))
    life.write("INSERT INTO check_ins(user_id,mood,energy,created_at) VALUES(%s,1,1,%s)", at(5, 9))
    assert life.seen() == []


def test_before_and_after_the_days_that_matter(life):
    def meeting(title, start, repeats='once'):
        life.write('INSERT INTO meetings(user_id,client_id,title,starts_at,minutes,repeats) VALUES(%s,gen_random_uuid(),%s,%s,30,%s)', title, start, repeats)
    meeting('Tea with Ravi', at(6))
    meeting('Yoga', at(5, 7), 'weekly')
    assert life.seen() == []
    meeting('Dr Mehta', at(6, 10))
    (ready,) = life.seen()
    assert (ready['kind'], ready['about'], ready['count'], ready['title']) == ('ready', 'doctor', 1, 'Dr Mehta')
    life.write("INSERT INTO meeting_asks(meeting_id,user_id,words) SELECT id,%s,'Is the cough normal?' FROM meetings WHERE title='Dr Mehta'")
    assert life.seen() == []
    meeting('Lunch', at(5, 13))
    meeting('Physics exam', at(5, 10))
    assert [(item['kind'], item['title']) for item in life.seen()] == [('went', 'Physics exam')]
    life.write("INSERT INTO meeting_notes(meeting_id,user_id,held_at) SELECT id,%s,starts_at FROM meetings WHERE title='Physics exam'")
    assert [item['title'] for item in life.seen()] == ['Lunch']
    assert [item['kind'] for item in life.seen(NOW + timedelta(days=3)) if item['kind'] == 'went'] == []


def test_heavy_days_need_three_low_answers_in_a_row_and_end_with_a_better_one(life):
    for day in (3, 4, 5):
        life.write("INSERT INTO check_ins(user_id,mood,energy,created_at) VALUES(%s,2,2,%s)", at(day, 9))
    assert life.seen() == [{'kind': 'heavy'}]
    assert life.seen(NOW + timedelta(days=9)) == []
    life.write("INSERT INTO check_ins(user_id,mood,energy,created_at) VALUES(%s,4,3,%s)", at(5, 17))
    assert life.seen() == []


def test_late_nights_are_counted_by_the_persons_own_clock(life):
    for day in (2, 3, 4):
        life.task(done=at(day, 1, 30))
    life.task(done=at(4, 2))
    assert life.seen() == [{'kind': 'late', 'count': 3}]


def test_three_short_nights_in_a_row_are_noticed_and_a_nap_counts(life):
    def slept(start, hours):
        life.write('INSERT INTO sleeps(user_id,client_id,slept_at,woke_at) VALUES(%s,gen_random_uuid(),%s,%s)', start, start + timedelta(hours=hours))
    slept(at(3, 1), 4)
    slept(at(3, 23, 30), 4.5)
    assert life.seen(at(5, 9)) == []
    slept(at(5, 2), 4)
    for hour in (9, 20):
        assert life.seen(at(5, hour)) == [{'kind': 'short', 'count': 3}]
    slept(at(4, 14), 2)
    assert life.seen(at(5, 9)) == []


def test_a_full_tomorrow_is_mentioned_only_in_the_evening(life):
    for hour in range(9, 13):
        life.task(due=at(6, hour))
    weekly = "INSERT INTO meetings(user_id,client_id,title,starts_at,minutes,repeats) VALUES(%s,gen_random_uuid(),'Class',%s,30,'weekly')"
    life.write(weekly, datetime(2026, 12, 23, 10, tzinfo=IST))
    life.write(weekly, datetime(2026, 12, 24, 10, tzinfo=IST))
    assert life.seen() == [{'kind': 'full', 'count': 5}]
    assert life.seen(at(5, 11).astimezone(timezone.utc)) == []


def test_a_broken_rhythm_is_noticed_and_an_old_one_is_respected(life):
    for day in range(4):
        life.write("INSERT INTO body_readings(user_id,client_id,kind,value,second,taken_at) VALUES(%s,gen_random_uuid(),'pressure',120,80,%s)", NOW - timedelta(days=12 + day * 3))
    assert life.seen() == [{'kind': 'measure', 'what': 'pressure', 'count': 12}]
    assert life.seen(NOW - timedelta(days=7)) == []
    assert life.seen(NOW + timedelta(days=60)) == []


def test_a_task_that_waited_a_month_and_a_page_from_last_year(life):
    life.task('Learn the guitar', made=NOW - timedelta(days=45))
    life.task('Renew passport', due=at(20), made=NOW - timedelta(days=60))
    life.write("INSERT INTO journal_entries(user_id,title,content,entry_date,created_at,updated_at) VALUES(%s,'A day','Words','2025-01-05',NOW(),NOW())")
    year, waiting = life.seen()
    assert (year.pop('id') > 0, year) == (True, {'kind': 'year', 'count': 2})
    assert (waiting['title'], waiting['count']) == ('Learn the guitar', 45)


def test_a_new_year_looks_back_only_when_the_last_one_left_something(life):
    for n in range(19):
        life.task(done=at(1) - timedelta(days=20 + n * 15), made=at(1) - timedelta(days=330))
    assert life.seen() == []
    life.write("INSERT INTO moments(user_id,client_id,words,day) VALUES(%s,gen_random_uuid(),'Rain','2026-07-01')")
    assert life.seen() == [{'kind': 'turned'}]
    assert life.seen(at(11)) == []
