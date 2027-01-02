"""How the last four weeks leaned. Days are counted once for each part, in the person's own time zone."""
import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))


def test_each_part_counts_its_own_days_once(db_app):
    _, c, db = db_app
    got = c.get('/api/balance')
    assert got.status_code == 200 and [one['part'] for one in got.json['parts']] == ['work', 'home', 'body', 'people', 'joy', 'quiet']
    assert all(one['days'] == 0 and one['last'] is None and one['kinds'] == [] for one in got.json['parts'])
    today = datetime.now(ZONE).date()
    day = lambda back: (today - timedelta(days=back)).isoformat()
    for back in (0, 0, 27, 28, 55):
        assert c.post('/api/nights', json={'client_id': str(uuid4()), 'subject': 'Physics', 'minutes': 30, 'day': day(back)}).status_code == 201
    with db() as conn, conn.cursor() as cur:
        cur.execute("INSERT INTO moments(user_id,client_id,words,day) VALUES(1,gen_random_uuid(),'Rain',%s),(2,gen_random_uuid(),'Not mine',%s)", (day(3), day(4)))
        cur.execute("INSERT INTO check_ins(user_id,mood,energy,created_at) VALUES(1,3,3,%s)", (datetime.now(timezone.utc),))
    parts = {one['part']: one for one in c.get('/api/balance').json['parts']}
    assert (parts['work']['days'], parts['work']['before'], parts['work']['week'], parts['work']['last']) == (2, 2, 1, day(0))
    assert parts['work']['kinds'] == [{'kind': 'learnt', 'days': 2}] and parts['joy']['days'] == 1 and parts['quiet']['days'] == 1
    items = c.get('/api/answer?about=balance').json['items']
    assert items[0] == {'title': 'work', 'days': 2} and len(items) == 6


def test_balance_needs_a_person(db_app):
    _, c, _ = db_app
    with c.session_transaction() as session:
        session.clear()
    assert c.get('/api/balance').status_code == 401
