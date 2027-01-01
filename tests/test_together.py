"""Several reads in one trip must answer exactly as the plain queries do."""
import os
from datetime import datetime, timedelta, timezone

import psycopg2
import pytest
from psycopg2.extras import RealDictCursor

import together as t
from test_database_flows import db_app  # noqa: F401

DSN = os.environ.get('TEST_DATABASE_URL', '')
pytestmark = pytest.mark.skipif(not DSN.split('?')[0].endswith('_test'), reason='needs a disposable database')

KINDS = '''SELECT * FROM (VALUES
    (1, 2.50::numeric, TRUE, NULL::text, DATE '2027-01-01', TIMESTAMPTZ '2027-01-01 05:30+05:30', '{"a":[1]}'::jsonb, ARRAY[1,2], 1.5::float8, ''),
    (2, 0.00::numeric, FALSE, 'જય "quoted" \\ %%', NULL, NULL, 'null'::jsonb, NULL, NULL, 'x')) v(id,amount,done,words,day,at,data,list,ratio,note)
    WHERE id<=%s ORDER BY id DESC'''


@pytest.fixture
def cur():
    conn = psycopg2.connect(DSN, cursor_factory=RealDictCursor)
    t._shapes.clear()
    with conn.cursor() as cursor:
        yield cursor
    conn.close()


class Counted(RealDictCursor):
    trips = 0

    def execute(self, *args):
        self.trips += 1
        return super().execute(*args)


def Counting(cur):
    return cur.connection.cursor(cursor_factory=Counted)


def test_one_trip_gives_the_same_values_types_and_order(cur):
    queries = [(KINDS, (2,)), (KINDS, (1,)), (KINDS, (0,)), ('SELECT COUNT(*) AS n FROM generate_series(1,%s)', (3,))]
    plain = []
    for query in queries:
        cur.execute(*query)
        plain.append([dict(row) for row in cur.fetchall()])
    first, counting = t.read_all(cur, queries), Counting(cur)
    assert first == plain
    second = t.read_all(counting, queries)
    assert second == plain and counting.trips == 1
    assert [[type(value) for value in row.values()] for row in second[0]] == [[type(value) for value in row.values()] for row in plain[0]]


def test_jobs_share_trips_and_keep_their_own_answers(cur):
    def chain(start):
        def job(c):
            c.execute('SELECT %s::int+1 AS n', (start,))
            value = c.fetchone()['n']
            c.execute('SELECT %s::int*2 AS n', (value,))
            assert c.fetchone() and c.fetchone() is None
            return value
        return job
    jobs = [chain(n) for n in range(6)] + [lambda c: [rows[0]['n'] for rows in t.read_all(c, [('SELECT %s::int+1 AS n', (9,)), ('SELECT %s::int*2 AS n', (9,))])], lambda c: 'asked nothing']
    t.together(cur, *jobs)
    counting = Counting(cur)
    assert t.together(counting, *jobs) == [1, 2, 3, 4, 5, 6, [10, 18], 'asked nothing']
    assert counting.trips == 2


def test_a_failure_reaches_the_caller_and_nothing_hangs(cur):
    def wrong(_):
        raise KeyError('mine')
    with pytest.raises(KeyError):
        t.together(cur, wrong, lambda c: c.execute('SELECT 1 AS n'))
    with pytest.raises(ValueError):
        t.read_all(cur, [('DELETE FROM users', ())])
    with pytest.raises(psycopg2.Error):
        t.together(cur, lambda c: c.execute('SELECT 1 AS n'), lambda c: c.execute('SELECT nothing_here'))


def test_values_cannot_become_sql(cur):
    sly = "x') q; DROP TABLE users; --"
    queries = [('SELECT %s::text AS words', (sly,)), ('SELECT %s::text AS words', ('\\',))]
    t.read_all(cur, queries)
    assert t.read_all(cur, queries) == [[{'words': sly}], [{'words': '\\'}]]


def test_pages_that_skip_transactions_only_read(db_app):
    """Without BEGIN a write would be kept at once, so every listed address may send SELECT and nothing else."""
    module, client, _ = db_app
    seen, real = [], RealDictCursor.execute

    def watch(self, sql, args=None):
        seen.append(sql)
        return real(self, sql, args)
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(RealDictCursor, 'execute', watch)
        talk = client.post('/api/conversations', json={}).json['conversation']['id']
        key = {'Authorization': 'Bearer ' + client.post('/api/phone/key', json={}).json['key']}
        span = 'from=2026-12-01&to=2026-12-31&words=tea'
        questions = ['spent&' + span, 'owed&words=ravi', 'left', 'talked', 'coming&kind=bill&words=light', 'day&from=' + (datetime.now(timezone.utc).date() + timedelta(days=1)).isoformat(), 'reading&kind=sugar', 'slept', 'hurt&words=knee', 'past&from=2026-12-31', 'waiting', *(f'done&kind={kind}&words=milk' for kind in ('paid', 'talked', 'more', 'ate', 'back', 'finished', 'eased'))]
        for path in [*sorted(module.READ_ONLY_PATHS - {'/api/answer'}), *('/api/answer?about=' + one for one in questions), f'/api/conversations/{talk}/messages']:
            seen.clear()
            answer = client.get(path + ('?q=abc' if path.endswith('search') else ''), headers=key if path == '/api/phone/day' else None)
            assert answer.status_code == 200, (path, answer.json)
            assert seen and all(sql.lstrip().upper().startswith('SELECT') for sql in seen), (path, seen)
        # Today is the first thing anyone sees: signing in, then at most three trips for the page.
        client.get('/api/workspace/today')
        seen.clear()
        client.get('/api/workspace/today')
        assert len(seen) <= 4, seen
