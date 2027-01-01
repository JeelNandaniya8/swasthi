import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

import results
from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
ZONE = timezone(timedelta(hours=5, minutes=30))
D = results.Decimal


def today():
    return datetime.now(ZONE).date()


def add(c, subject='Maths', got='24', out_of='30', **more):
    return c.post('/api/results', json={'subject': subject, 'got': got, 'out_of': out_of, 'client_id': str(uuid4()), **more})


def test_what_is_still_needed():
    assert results.standing(D(100), D(40), D(24), D(30)) == {'left': '70', 'need': '16', 'best': '94'}
    assert results.standing(D(100), D(40), D(45), D(60))['need'] == '0', 'What is already won needs nothing more'
    assert results.standing(D(100), D(90), D(10), D(50)) == {'left': '50', 'need': '80', 'best': '60'}, 'Out of reach is said with what is still possible'
    assert results.standing(D(75), D(35), D(20), D(50))['need'] == '6.5', 'A need is rounded up to half a mark, never down'
    assert results.standing(D(100), D(40), D(50), D(120))['left'] == '0', 'More papers than were planned leave nothing, not less than nothing'


def test_results_gather_under_one_subject(db_app):
    module, c, _ = db_app
    first = add(c, ' Maths ', title='Internal')
    assert first.status_code == 201 and first.json['subject']['name'] == 'Maths' and first.json['subject']['percent'] == '80' and first.json['subject']['need'] is None
    second = add(c, 'maths', '8', '10')
    assert second.json['subject']['id'] == first.json['subject']['id'] and second.json['subject']['got'] == '32' and second.json['subject']['out_of'] == '40'
    sid = second.json['subject']['id']
    aim = c.put(f'/api/results/subjects/{sid}', json={'name': 'Maths', 'total': '100', 'aim': '40'}).json['subject']
    assert (aim['left'], aim['need'], aim['best']) == ('60', '8', '92')
    same = {'subject': 'Maths', 'got': '5', 'out_of': '5', 'client_id': str(uuid4())}
    assert c.post('/api/results', json=same).json['id'] == c.post('/api/results', json=same).json['id'], 'The same words sent twice are kept once'
    for wrong in ({'got': '31'}, {'got': '-1'}, {'out_of': '0'}, {'got': 'x'}, {'got': True}, {'subject': ' '}, {'day': (today() + timedelta(days=2)).isoformat()}, {'client_id': 'no'}, {'title': 'x' * 81}):
        assert add(c, **wrong).status_code == 400, wrong
    for wrong in ({'total': '100'}, {'total': '0', 'aim': '40'}, {'total': '100', 'aim': '101'}, {'name': ''}):
        assert c.put(f'/api/results/subjects/{sid}', json={'name': 'Maths', **wrong}).status_code == 400, wrong
    other = add(c, 'Physics').json
    assert c.put(f"/api/results/subjects/{other['subject']['id']}", json={'name': 'MATHS'}).status_code == 400
    assert c.delete(f"/api/results/{other['id']}").json['ok'] and [one['name'] for one in c.get('/api/results').json['subjects']] == ['Maths'], 'Undo of a new subject leaves nothing behind'
    for test in c.get('/api/results').json['subjects'][0]['tests']:
        assert c.delete(f"/api/results/{test['id']}").status_code == 200
    left = c.get('/api/results').json['subjects'][0]
    assert left['tests'] == [] and left['percent'] is None and left['need'] == '40', 'A subject with an aim stays'


def test_answers_export_and_search_know_results(db_app):
    module, c, _ = db_app
    add(c, 'ગણિત', '38', '50')
    add(c, 'CGPA', '8.2', '10')
    found = c.get('/api/answer?about=marks&words=maths ગણિત').json['items']
    assert found == []
    assert c.get('/api/answer?about=marks&words=ganit').json['items'][0]['got'] == '38', 'A name is found across scripts'
    assert [one['title'] for one in c.get('/api/answer?about=marks').json['items']] == ['CGPA', 'ગણિત']
    assert any(item['kind'] == 'result' for item in c.get('/api/workspace/search?q=CGPA').json['items'])


def test_nobody_sees_or_changes_another_persons_results(db_app):
    module, c, _ = db_app

    def login(uid):
        with c.session_transaction() as session:
            session['user_id'] = uid

    mine = add(c).json
    login(2)
    assert c.get('/api/results').json['subjects'] == [] and c.delete(f"/api/results/{mine['id']}").status_code == 404
    assert c.put(f"/api/results/subjects/{mine['subject']['id']}", json={'name': 'x'}).status_code == 404 and c.delete(f"/api/results/subjects/{mine['subject']['id']}").status_code == 404
    login(1)
    assert len(c.get('/api/results').json['subjects'][0]['tests']) == 1
