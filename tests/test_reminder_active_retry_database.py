"""Regression on the existing isolated PostgreSQL fixture; no external delivery."""
import os

import pytest
from test_database_flows import db_app, one

pytestmark = pytest.mark.skipif(not os.environ.get('TEST_DATABASE_URL'), reason='Requires isolated PostgreSQL')


def test_general_active_intent_replay_stale_revision_and_legacy(db_app):
    _, c, db = db_app
    payload = dict(title='Water plants', recurrence='daily', next_run_at='2027-01-01T18:30:00Z',
                   email_enabled=False, client_id='e13c94f0-c4f5-4a7a-9419-f69a957aab01')
    response = c.post('/api/reminders', json=payload)
    assert response.status_code == 201, response.json
    initial = response.json['reminder']
    path = '/api/reminders/' + str(initial['id'])
    rev = initial['active_revision']
    assert rev == 0 and initial['active'] is True
    replay_create = c.post('/api/reminders', json=payload)
    assert replay_create.status_code == 201 and replay_create.json['reminder'] == initial
    pause = dict(action='set_active', active=False, active_revision=rev)
    paused = c.patch(path, json=pause)
    assert paused.status_code == 200 and paused.json['reminder']['active'] is False
    assert paused.json['reminder']['active_revision'] == rev + 1
    # Simulated missing response: replay the exact intent, not a new toggle.
    again = c.patch(path, json=pause)
    assert again.status_code == 200 and again.json == paused.json
    resume = dict(action='set_active', active=True, active_revision=rev + 1)
    resumed = c.patch(path, json=resume)
    assert resumed.status_code == 200 and resumed.json['reminder']['active_revision'] == rev + 2
    assert c.patch(path, json=pause).status_code == 409
    assert c.get(path).json['reminder'] == resumed.json['reminder']
    # An old cached client still toggles; its write invalidates stale modern intents.
    old = c.patch(path, json={'action': 'toggle'})
    assert old.status_code == 200 and old.json['reminder']['active'] is False
    assert old.json['reminder']['active_revision'] == rev + 3
    assert c.patch(path, json=resume).status_code == 409
    assert c.get(path).json['reminder'] == old.json['reminder']
    row = one(db, 'SELECT * FROM reminders WHERE id=%s', (initial['id'],))
    assert row['active'] is False and row['active_revision'] == rev + 3
    for key in ('title', 'note', 'recurrence', 'next_run_at', 'email_enabled', 'created_at'):
        assert old.json['reminder'][key] == initial[key]
    exported = c.get('/api/export-data')
    assert exported.status_code == 200
    assert 'active_revision' not in exported.json['reminders'][0]
    with c.session_transaction() as session: session['user_id'] = 2
    assert c.patch(path, json=resume).status_code == 404
    with c.session_transaction() as session: session.clear()
    assert c.patch(path, json=resume).status_code == 401
