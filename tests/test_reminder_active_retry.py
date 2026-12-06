"""Execute the actual ordinary reminder handler, with a synthetic SQL adapter.

This covers route decisions, not PostgreSQL locking or trigger execution.
The separate database test exercises those against the existing local fixture.
"""
import ast
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest


class Store:
    def __init__(self):
        at = datetime(2027, 1, 1, 18, 30, tzinfo=timezone.utc)
        self.row = dict(id=1, user_id=1, kind='general', title='Water plants', note='',
                        active=True, active_revision=0, next_run_at=at, recurrence='daily',
                        email_enabled=False, created_at=at)
        self.writes = 0
        self.result = None

    def cursor(self): return self
    def close(self): pass
    def commit(self): pass
    def fetchone(self): return self.result

    def execute(self, query, args):
        query = ' '.join(query.split())
        if query.startswith('SELECT * FROM reminders WHERE id'):
            self.result = dict(self.row) if args == (self.row['id'], self.row['user_id']) else None
        elif query in (
            'UPDATE reminders SET active = %s WHERE id = %s AND user_id = %s RETURNING *',
            'UPDATE reminders SET active = NOT active WHERE id = %s AND user_id = %s RETURNING *',
        ):
            assert args[-2:] == (1, 1)
            self.row['active'] = not self.row['active'] if 'NOT active' in query else args[0]
            # Model the new ordinary-only trigger. Actual SQL is tested separately.
            self.row['active_revision'] += 1
            self.writes += 1
            self.result = dict(self.row)
        else:
            raise AssertionError(f'Unexpected SQL: {query}')


@pytest.fixture
def route():
    store = Store()
    tree = ast.parse((Path(__file__).resolve().parents[1] / 'app.py').read_text())
    funcs = [n for n in tree.body if isinstance(n, ast.FunctionDef)
             and n.name in ('reminder_detail', 'reminder_to_dict')]
    assert len(funcs) == 2
    for fn in funcs: fn.decorator_list = []
    request = SimpleNamespace(method='PATCH', body=None)
    request.get_json = lambda **kw: request.body
    user = SimpleNamespace(id=1)
    env = dict(request=request, require_user_id=lambda: user.id, get_db=lambda: store,
               jsonify=lambda value=None, **kw: value if value is not None else kw)
    exec(compile(ast.Module(body=funcs, type_ignores=[]), 'actual_reminder_handler', 'exec'), env)

    def call(body, uid=1):
        request.body, user.id = body, uid
        result = env['reminder_detail'](1)
        return result if isinstance(result, tuple) else (result, 200)
    return store, call


def intent(active, revision):
    return dict(action='set_active', active=active, active_revision=revision)


def test_repeat_and_stale_interleaving(route):
    s, call = route
    pause = intent(False, 0)
    first, code = call(pause)
    assert code == 200 and first['reminder']['active'] is False
    replay, code = call(pause)
    assert code == 200 and replay == first and s.writes == 1
    resume = intent(True, 1)
    assert call(resume)[1] == 200
    assert call(resume)[1] == 200 and s.writes == 2
    response, code = call(pause)
    assert code == 409 and response['code'] == 'REMINDER_STATE_CONFLICT'
    assert s.row['active'] is True and s.row['active_revision'] == 2 and s.writes == 2


def test_newer_same_state_intent_and_legacy_toggle(route):
    s, call = route
    # A new explicit state assertion, even if already active, invalidates an older Pause.
    assert call(intent(True, 0))[1] == 200
    assert call(intent(False, 0))[1] == 409 and s.writes == 1
    # Existing cached clients keep their original toggle semantics.
    old, code = call({'action': 'toggle'})
    assert code == 200 and old['reminder']['active'] is False
    assert old['reminder']['active_revision'] == 2
    assert call(intent(True, 1))[1] == 409 and s.writes == 2
    old, code = call({'action': 'toggle'})
    assert code == 200 and old['reminder']['active'] is True and s.writes == 3


@pytest.mark.parametrize('body', [intent('false', 0), intent(False, True), intent(False, -1),
                                 intent(False, None), {'action': 'set_active', 'active': False}])
def test_bad_intent_does_not_write(route, body):
    s, call = route
    assert call(body)[1] == 400 and s.writes == 0


def test_ownership_and_authentication_unchanged(route):
    s, call = route
    assert call(intent(False, 0), uid=2)[1] == 404
    assert call(intent(False, 0), uid=None)[1] == 401
    assert s.writes == 0 and s.row['active'] is True
