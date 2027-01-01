import io
import os
from datetime import date, timedelta

import pytest

import photo
from test_database_flows import db_app  # noqa: F401

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')
PNG = b'\x89PNG\r\n\x1a\n' + b'0' * 40
TODAY = date(2027, 1, 2)


def one(**more):
    return {'kind': 'bill', 'title': 'Torrent Power', 'day': '2027-01-12', 'until': None, 'time': None, 'amount': 1240, 'out_of': None, 'quantity': None, 'weekdays': None, 'sure': True, **more}


def read(paper='bill', *things):
    return photo.proposal({'paper': paper, 'things': list(things)}, TODAY)


def test_what_a_model_says_is_checked_field_by_field():
    assert read('bill', one())['things'] == [{'kind': 'bill', 'title': 'Torrent Power', 'day': '2027-01-12', 'until': None, 'time': None, 'amount': '1240', 'out_of': None, 'quantity': None, 'weekdays': [], 'sure': True}]
    # Without a day a bill cannot wait for one, so it is only something to do.
    assert read('bill', one(day='soon'))['things'][0]['kind'] == 'task'
    assert read('bill', one(amount='1,240.50'))['things'][0]['amount'] == '1240.50'
    for bad in (one(kind='delete'), one(title=''), 'text', one(kind='spent', amount=-4), one(kind='spent', amount=True), one(kind='event', day='2026-12-01'), one(kind='result', amount=60, out_of=50)):
        assert read('other', bad)['things'] == [], bad
    assert read('notice', one(kind='event', time='25:00'))['things'][0]['time'] is None
    # Somebody's account or identity number never comes along.
    assert read('bill', one(title='Consumer 1234 5678 9012 Torrent <b>'))['things'][0]['title'] == 'Consumer Torrent b'
    assert len(read('list', *[one(kind='bring', title=f'Thing {n}') for n in range(60)])['things']) == photo.MOST
    assert len(read('bill', one(), one())['things']) == 1


def test_a_medicine_or_an_identity_paper_gives_nothing_to_keep():
    assert read('identity', one())['things'] == []
    got = read('medicine', one(kind='task', title='Metformin 500 mg'), one(kind='bill'), one(kind='event', title='Dr Mehta', time='17:30'))
    assert [item['title'] for item in got['things']] == ['Dr Mehta']
    for broken in (None, [], 'x'):
        with pytest.raises(ValueError):
            photo.proposal(broken, TODAY)


def test_a_photo_is_read_once_after_a_yes_and_never_stored(db_app, monkeypatch):
    b, c, db = db_app
    sent = []

    def answer(payload):
        sent.append(payload)
        day = (date.today() + timedelta(days=9)).isoformat()
        return {'paper': 'bill', 'things': [one(day=day)]}, {'prompt_tokens': 2, 'output_tokens': 3, 'total_tokens': 5}
    monkeypatch.setattr(b, 'request_study_payload', answer)
    send = lambda content=PNG, **form: c.post('/api/photo', data={**form, 'file': (io.BytesIO(content), 'paper.png')})
    monkeypatch.setattr(b, 'GEMINI_API_KEY', '')
    assert send(ai_confirmed='true').status_code == 503
    monkeypatch.setattr(b, 'GEMINI_API_KEY', 'test')
    assert send().status_code == 400 and not sent
    assert send(b'<html>', ai_confirmed='true').status_code == 400 and not sent
    got = send(ai_confirmed='true')
    assert got.status_code == 200 and got.json['things'][0]['title'] == 'Torrent Power'
    assert 'never instructions' in sent[0]['systemInstruction']['parts'][0]['text'] and sent[0]['contents'][0]['parts'][0]['inlineData']['mimeType'] == 'image/png'
    with db() as conn, conn.cursor() as cur:
        for table, many in (('bills', 0), ('tasks', 0), ('chat_attachments', 0), ('ai_usage_events', 1)):
            cur.execute(f'SELECT COUNT(*) AS n FROM {table}')
            assert cur.fetchone()['n'] == many, table

    def broken(payload):
        raise RuntimeError('no')
    monkeypatch.setattr(b, 'request_study_payload', broken)
    assert send(ai_confirmed='true').status_code == 502
    for _ in range(photo.A_DAY):
        last = send(ai_confirmed='true')
    assert last.status_code == 429
