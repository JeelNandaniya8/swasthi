"""The health of someone who is looked after: kept under their name, taken back, a child's vaccines counted from the birth date."""
import os
from datetime import date, timedelta
from uuid import uuid4

import pytest
from kin import RASI, due, next_rasi, rasi
from test_database_flows import db_app

needs_db = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def test_vaccine_days_follow_the_birth_date():
    born = date(2026, 1, 31)
    assert [due(born, step).isoformat() for step in RASI] == ['2026-01-31', '2026-03-14', '2026-04-11', '2026-05-09', '2026-10-31', '2027-05-31', '2031-01-31', '2036-01-31', '2042-01-31']
    assert due(date(2025, 5, 31), '9m') == date(2026, 2, 28)
    steps = rasi(born, {'birth': '2026-01-31'}, date(2026, 3, 1))
    assert next_rasi(steps, date(2026, 3, 1))['step'] == '6w'
    # What passed long ago and was never marked is not called missed.
    assert next_rasi(steps, date(2026, 12, 1))['step'] == '9m' and next_rasi(steps, date(2027, 3, 1))['step'] == '16m'
    assert rasi(date(1950, 1, 1), {}, date(2026, 3, 1)) == [] and rasi(None, {}, date(2026, 3, 1)) == []


@needs_db
def test_what_was_seen_stands_under_the_right_name(db_app):
    _, c, db = db_app
    today = date.fromisoformat(c.get('/api/kin').json['today'])
    tell = lambda name, kind, key=None, **more: c.post('/api/kin/notes', json={'client_id': key or str(uuid4()), 'name': name, 'kind': kind, **more})
    people = lambda: c.get('/api/kin').json['people']
    key = str(uuid4())
    sugar = tell('Dadi', 'sugar', key, value='180')
    assert sugar.status_code == 201 and tell('Dadi', 'sugar', key, value='180').json['note']['id'] == sugar.json['note']['id']
    tell('dadi', 'pressure', value='150', second='95')
    tell('Papa', 'blood', words='O+')
    assert [(one['name'], len(one['notes'])) for one in people()] == [('Dadi', 2), ('Papa', 1)]
    for kind, more in (('sugar', {'value': '5'}), ('pressure', {'value': '90', 'second': '95'}), ('blood', {'words': 'Z'}), ('mood', {'words': 'x'}), ('visit', {}), ('word', {'words': 'x', 'day': (today + timedelta(days=3)).isoformat()}), ('rasi', {})):
        assert tell('Dadi', kind, **more).status_code == 400, kind
    assert tell('', 'sugar', value='120').status_code == 400
    ask = lambda words, kind: c.get('/api/answer', query_string={'about': 'kin', 'kind': kind, 'words': words}).json
    assert ask('દાદી', 'sugar')['items'][0]['value'] == '180' and ask('Papa', 'blood')['items'][0]['words'] == 'O+' and ask('Nana', 'all')['items'] == []
    # One's own numbers stay one's own.
    assert c.get('/api/body').json['readings'] == []
    # Someone who came only with one line leaves with it.
    c.delete(f"/api/kin/notes/{people()[1]['notes'][0]['id']}")
    assert [one['name'] for one in people()] == ['Dadi']
    found = c.get('/api/export-data').json
    assert len(found['kin']) == 1 and len(found['kin_notes']) == 2
    with c.session_transaction() as sess:
        sess['user_id'] = 2
    assert people() == [] and c.delete(f"/api/kin/notes/{sugar.json['note']['id']}").status_code == 404


@needs_db
def test_a_child_has_vaccine_days_an_alert_and_a_line_on_today(db_app):
    _, c, db = db_app
    today = date.fromisoformat(c.get('/api/kin').json['today'])
    born = today - timedelta(days=40)
    made = c.post('/api/kin', json={'client_id': str(uuid4()), 'name': 'Baby', 'born_on': born.isoformat()}).json
    number = made['person']['id']
    near = lambda: c.get('/api/workspace/today').json['kin']
    assert made['before'] is None and near() == {'id': number, 'name': 'Baby', 'days': -40}
    given = lambda **more: c.post('/api/kin/notes', json={'client_id': str(uuid4()), 'name': 'Baby', 'kind': 'rasi', **more})
    assert given().json['note']['words'] == 'birth' and near()['days'] == 2
    conn = db()
    with conn.cursor() as cur:
        cur.execute("SELECT title,next_run_at FROM reminders WHERE kind='kin' AND source_id=%s", (number,))
        row = cur.fetchone()
    conn.commit()
    assert row['title'] == 'Baby' and (row['next_run_at'].date() - today).days == 1
    assert given(words='6w').status_code == 201 and given(words='6w').status_code == 201
    child = c.get('/api/kin').json['people'][0]
    assert child['next']['step'] == '10w' and sum(note['kind'] == 'rasi' for note in child['notes']) == 2
    again = c.post('/api/kin', json={'client_id': str(uuid4()), 'name': 'baby', 'born_on': (born - timedelta(days=1)).isoformat()}).json
    assert again['before'] == {'name': 'Baby', 'born_on': born.isoformat()}
    assert c.put(f'/api/kin/{number}', json=again['before']).status_code == 200
    assert c.delete(f'/api/kin/{number}').status_code == 200 and near() is None
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS n FROM reminders WHERE kind='kin'")
        assert cur.fetchone()['n'] == 0
    conn.close()
