import os
from datetime import date, timedelta
from uuid import uuid4

import pytest

from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')


def test_a_thing_leaves_is_found_and_comes_home(db_app):
    _, c, db = db_app
    today = date.fromisoformat(c.get('/api/pegs').json['today'])
    add = lambda key=None, **more: c.post('/api/pegs', json={'client_id': key or str(uuid4()), **more})
    key = str(uuid4())
    book = add(key, way='out', name='Blue book', who='Ravi', due_on=(today + timedelta(days=3)).isoformat())
    assert book.status_code == 201 and add(key, way='out', name='Blue book', who='Ravi').json['peg']['id'] == book.json['peg']['id']
    book = book.json['peg']
    ladder = add(way='in', name='Ladder', who='Meena', since=(today - timedelta(days=4)).isoformat(), due_on=today.isoformat()).json['peg']
    # Only one's own things go for repair, whatever was sent.
    assert add(way='in', why='fix', name='Mixer').json['peg']['way'] == 'out'
    for bad in ({'way': 'out', 'name': 'Book'}, {'way': 'up', 'name': 'Book', 'who': 'Ravi'}, {'way': 'out', 'name': '', 'who': 'Ravi'}, {'way': 'out', 'name': 'Book', 'who': 'Ravi', 'since': (today + timedelta(days=1)).isoformat()}, {'way': 'out', 'name': 'Book', 'who': 'Ravi', 'due_on': (today - timedelta(days=1)).isoformat()}, {'way': 'out', 'name': ['Book'], 'who': 'Ravi'}):
        assert add(**bad).status_code == 400, bad
    assert [one['name'] for one in c.get('/api/pegs').json['away']] == ['Ladder', 'Blue book', 'Mixer']

    def alert(number):
        with db() as conn, conn.cursor() as cur:
            cur.execute("SELECT active FROM reminders WHERE kind='peg' AND source_id=%s", (number,))
            return cur.fetchone()
    assert alert(book['id']) and not alert(ladder['id'])
    ask = lambda **more: c.get('/api/answer', query_string=more).json
    assert [one['who'] for one in ask(about='pegs', words='book')['items']] == ['Ravi'] and ask(about='pegs', words='ravi')['items'][0]['name'] == 'Blue book'
    assert [one['name'] for one in ask(about='pegs', way='in')['items']] == ['Ladder'] and ask(about='where', words='mixer')['away'][0]['why'] == 'fix'
    found = c.get('/api/workspace/search', query_string={'q': 'blue book'}).json['items']
    assert any(item['kind'] == 'peg' for item in found)
    summary = c.get('/api/workspace/today').json
    assert summary['peg']['name'] == 'Ladder' and summary['peg']['days'] == 0
    url = f"/api/pegs/{book['id']}"
    assert c.post(url + '/back', json={'back': True}).json['peg']['back_on'] == today.isoformat() and not alert(book['id'])
    assert c.get('/api/pegs').json['home'][0]['id'] == book['id']
    assert c.post(url + '/back', json={'back': False}).json['peg']['back_on'] is None and alert(book['id'])
    assert c.put(url, json={'way': 'out', 'name': 'Blue book', 'who': 'Priya'}).json['peg']['who'] == 'Priya' and not alert(book['id'])
    assert c.delete(url).status_code == 200 and c.delete(url).status_code == 404 and c.post(url + '/back', json={'back': True}).status_code == 404
