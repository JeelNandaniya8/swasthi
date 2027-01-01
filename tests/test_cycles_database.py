"""The menstrual cycle: told once, corrected, ended, taken back, and never anywhere but in its own place."""
import json
import os
from datetime import date, timedelta
from uuid import uuid4

import pytest
from cycles import shape
from test_database_flows import db_app

needs_db = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def rows(today, *ago, lasted=5):
    return [{'id': n, 'began_on': today - timedelta(days=gone), 'ended_on': today - timedelta(days=gone - lasted + 1) if gone >= lasted else None, 'note': ''} for n, gone in enumerate(ago)]


def test_the_next_one_is_a_span_of_days_from_her_own_days():
    today = date(2027, 1, 20)
    assert shape([], today) is None
    one = shape(rows(today, 9), today)
    assert (one['day'], one['from'], one['usual'], one['signs']) == (10, None, None, [])
    two = shape(rows(today, 9, 38), today)
    assert (two['usual'], two['from'], two['to'], two['late']) == (29, '2027-02-06', '2027-02-12', 0)
    many = shape(rows(today, 9, 38, 64, 95), today)
    assert (many['from'], many['to'], many['counted'], many['bleeds']) == ('2027-02-06', '2027-02-11', 3, 5)
    assert shape(rows(today, 40, 68, 96), today)['late'] == 11


def test_a_month_that_was_not_written_does_not_bend_the_guess():
    today = date(2027, 1, 20)
    found = shape(rows(today, 5, 33, 180, 208), today)
    assert found['counted'] == 2 and found['usual'] == 28 and found['signs'] == []


def test_signs_are_only_the_ones_doctors_name():
    today = date(2027, 1, 20)
    assert shape(rows(today, 89), today)['signs'] == [] and shape(rows(today, 90), today)['signs'] == ['gone']
    assert shape(rows(today, 20, lasted=7), today)['signs'] == [] and shape(rows(today, 20, lasted=8), today)['signs'] == ['long']
    assert shape(rows(today, 2, 20, 38), today)['signs'] == ['short'] and shape(rows(today, 2, 20, 48), today)['signs'] == []
    assert shape(rows(today, 2, 52, 102), today)['signs'] == ['far']
    still = [{'id': 1, 'began_on': today - timedelta(days=8), 'ended_on': None, 'note': ''}]
    assert shape(still, today)['signs'] == ['long'] and shape(still, today)['open'] is True


@needs_db
def test_it_is_told_corrected_ended_and_taken_back(db_app):
    _, c, db = db_app
    today = date.fromisoformat(c.get('/api/cycles').json['today'])
    ago = lambda days: (today - timedelta(days=days)).isoformat()
    began = lambda day, key=None, **more: c.post('/api/cycles', json={'client_id': key or str(uuid4()), 'began_on': day, **more})
    key = str(uuid4())
    first = began(ago(2), key).json['cycle']
    assert began(ago(2), key).json['cycle'] == first and began(ago(0)).json['known'] is True
    moved = began(ago(4)).json
    assert moved['cycle']['id'] == first['id'] and moved['cycle']['began_on'] == ago(4) and moved['before']['began_on'] == ago(2)
    ended = c.post('/api/cycles/ended', json={'day': ago(0)}).json
    assert ended['cycle']['ended_on'] == ago(0) and ended['before']['ended_on'] is None
    assert c.put(f"/api/cycles/{first['id']}", json=ended['before']).json['cycle']['ended_on'] is None
    old = began(ago(33), ended_on=ago(29), note='Hot water helped').json['cycle']
    asked = c.get('/api/answer', query_string={'about': 'cycle', 'kind': 'next'}).json
    assert asked['now']['usual'] == 29 and asked['items'][0]['began_on'] == ago(4)
    for bad in ({'began_on': ago(-1)}, {'began_on': ''}, {'began_on': ago(60), 'ended_on': ago(61)}, {'began_on': '1990-01-01'}, {'began_on': ago(60), 'note': 'x' * 201}):
        assert c.post('/api/cycles', json={'client_id': str(uuid4()), **bad}).status_code == 400, bad
    assert c.put(f"/api/cycles/{old['id']}", json={'began_on': ago(4)}).status_code == 400
    assert c.post('/api/cycles/ended', json={'day': ago(200)}).status_code == 400
    assert len(c.get('/api/export-data').json['cycles']) == 2
    # It is never part of the day, of a search, or of what anyone else can open.
    for path in ('/api/workspace/today', '/api/workspace/search?q=water', '/api/workspace/search?q=cycle', '/api/family'):
        said = json.dumps(c.get(path).json)
        assert 'Hot water' not in said and 'cycle' not in said.replace('recycle', ''), path
    with c.session_transaction() as session:
        session['user_id'] = 2
    assert c.get('/api/cycles').json['cycles'] == []
    assert c.delete(f"/api/cycles/{old['id']}").status_code == 404 and c.put(f"/api/cycles/{old['id']}", json={'began_on': ago(33)}).status_code == 404
