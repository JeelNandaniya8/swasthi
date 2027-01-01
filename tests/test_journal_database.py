"""The journal: a page needs no name, a second press writes nothing twice, and each page stays with the one who wrote it."""
import os

import pytest
from test_database_flows import db_app  # noqa: F401
from test_hub_database import switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')


def write(client, **changes):
    return client.post('/api/journal', json={'title': '', 'content': 'We sat with tea.\nIt was enough.', 'entry_date': '2027-01-01', **changes})


def test_a_page_without_a_name_is_called_by_its_first_words(db_app):
    _, client, _ = db_app
    assert write(client).json['entry']['title'] == 'We sat with tea.'
    assert write(client, content='One  long   line that goes on and on until nobody could call it a name any more').json['entry']['title'] == 'One long line that goes on and on until nobody could call it…'
    entry = write(client, title=' Rain  again ', content='Roof.').json['entry']
    assert entry['title'] == 'Rain again'
    assert client.patch(f"/api/journal/{entry['id']}", json={'title': '', 'content': 'The same roof.'}).json['entry']['title'] == 'The same roof.'
    for bad in ({'content': ' \n '}, {'title': 'x' * 121}, {'content': 'x' * 20001}, {'entry_date': 'soon'}):
        assert write(client, **bad).status_code == 400, bad


def test_pressing_save_again_does_not_write_the_page_twice(db_app):
    _, client, _ = db_app
    first = write(client)
    again = write(client)
    assert (first.status_code, again.status_code, again.json['entry']['id']) == (201, 200, first.json['entry']['id'])
    assert write(client, entry_date='2026-12-31').status_code == 201
    assert len(client.get('/api/journal').json['entries']) == 2
    switch(client, 2)
    assert client.get('/api/journal').json['entries'] == []
    assert write(client).status_code == 201
    assert client.delete(f"/api/journal/{first.json['entry']['id']}").status_code == 404
