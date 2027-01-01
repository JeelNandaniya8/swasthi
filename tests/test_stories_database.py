"""Stories: kept as they were told, under the name they were told by, and never another person's."""
import os
import uuid
from datetime import date, timedelta

import pytest
from test_database_flows import db_app
from test_hub_database import switch

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL test service')
TODAY = date.today()


def tell(client, **changes):
    return client.post('/api/stories', json={'client_id': str(uuid.uuid4()), 'who': 'Ba', 'question': 'How did you get your name?', 'words': 'After the midwife.', 'day': TODAY.isoformat(), **changes})


def add_person(client, name='Ba', **changes):
    data = {'client_id': str(uuid.uuid4()), 'name': name, 'phone': '', 'every_days': 7, 'since': (TODAY - timedelta(days=9)).isoformat(), 'birthday': None, **changes}
    return client.post('/api/people', json=data).json['person']['id']


def test_a_story_keeps_its_lines_and_is_written_once(db_app):
    _, client, _ = db_app
    once = str(uuid.uuid4())
    first = tell(client, who='  Ba  ', words='  We played until dark.\r\n\r\nNobody called us in. ', client_id=once)
    assert first.status_code == 201
    story = first.json['story']
    assert (story['who'], story['words'], story['person_id']) == ('Ba', 'We played until dark.\n\nNobody called us in.', None)
    assert tell(client, client_id=once).json['story'] == story
    far = (TODAY + timedelta(days=3)).isoformat()
    for bad in ({'who': ' '}, {'who': 'x' * 81}, {'words': ' \n '}, {'words': 'x' * 6001}, {'words': 5}, {'question': 'x' * 201}, {'client_id': 'x'}, {'day': far}, {'day': 'soon'}):
        assert tell(client, **bad).status_code == 400, bad
    url = f"/api/stories/{story['id']}"
    better = {'who': 'Dada', 'question': '', 'words': 'He walked to Dwarka.', 'day': '2026-11-01'}
    assert client.put(url, json=[]).status_code == client.put(url, json={**better, 'words': ''}).status_code == 400
    assert client.put(url, json=better).json['story'] == {'id': story['id'], 'person_id': None, **better} == client.get(url).json['story']
    assert [item['words'] for item in client.get('/api/export-data').json['stories']] == ['He walked to Dwarka.']
    for word in ('dwarka', 'dada'):
        found = client.get('/api/workspace/search?q=' + word).json['items'][0]
        assert (found['kind'], found['title'], found['excerpt']) == ('story', 'Dada', 'He walked to Dwarka.')
    switch(client, 2)
    assert client.get('/api/stories').json == {'stories': [], 'more': False, 'people': []}
    assert client.get(url).status_code == client.put(url, json=better).status_code == client.delete(url).status_code == 404
    assert client.get('/api/workspace/search?q=dwarka').json['items'] == []
    switch(client, 1)
    assert client.delete(url).status_code == 200 and client.get('/api/stories').json['stories'] == []


def test_it_follows_the_person_and_outlives_their_entry(db_app):
    _, client, _ = db_app
    ba, kaka = add_person(client), add_person(client, 'Kaka', since=(TODAY - timedelta(days=30)).isoformat())
    quiet = add_person(client, 'Quiet')
    client.patch(f'/api/people/{quiet}', json={'paused': True})
    story = tell(client, who='ba').json['story']
    assert story['person_id'] == ba and story['who'] == 'Ba'
    tell(client, question='', words='No question was asked.')
    # Twice, because the second answer is read through the combined trip to the database.
    for _ in range(2):
        people = client.get('/api/stories').json['people']
        assert [(person['id'], person['asked']) for person in people] == [(kaka, []), (ba, ['How did you get your name?'])]
    assert next(person for person in client.get('/api/people').json['people'] if person['id'] == ba)['asked'] == ['How did you get your name?']
    client.patch(f'/api/people/{ba}', json={'name': 'Motiba'})
    assert client.get(f"/api/stories/{story['id']}").json['story']['who'] == 'Motiba'
    assert {star['title'] for star in client.get('/api/week').json['stars'] if star['kind'] == 'story'} == {'Motiba'}
    assert client.delete(f'/api/people/{ba}').status_code == 200
    assert client.get(f"/api/stories/{story['id']}").json['story'] == {**story, 'person_id': None, 'who': 'Motiba'}


def test_older_ones_follow_without_a_gap(db_app):
    _, client, _ = db_app
    for n in range(63):
        assert tell(client, words=f'Story {n}', day=(TODAY - timedelta(days=n // 2)).isoformat()).status_code == 201
    page = client.get('/api/stories').json
    rest = client.get(f"/api/stories?after={page['stories'][-1]['id']}").json
    seen = [item['id'] for item in page['stories'] + rest['stories']]
    assert page['more'] and not rest['more'] and len(page['stories']) == 60 and len(set(seen)) == len(seen) == 63


def test_it_asks_for_a_sign_in(db_app):
    module, _, _ = db_app
    assert module.app.test_client().get('/api/stories').status_code == 401
