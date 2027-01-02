"""Performance changes must preserve privacy, session checks and response bodies."""
import gzip
import importlib
import re
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent

@pytest.fixture
def backend(monkeypatch):
    monkeypatch.delenv('DATABASE_URL', raising=False)
    module = importlib.import_module('app')
    module.app.config.update(TESTING=True, SESSION_COOKIE_SECURE=False)
    return module

@pytest.mark.parametrize('asset', ['experience.css', 'study-desk.css'])
def test_public_asset_compression_and_revalidation(backend, asset):
    client, version = backend.app.test_client(), next(iter(backend.asset_addresses()[f'/{asset}']))
    plain = client.get(f'/{asset}?v={version}', headers={'Accept-Encoding': 'gzip;q=0'})
    packed = client.get(f'/{asset}?v={version}', headers={'Accept-Encoding': 'gzip'})
    assert plain.status_code == packed.status_code == 200
    assert plain.mimetype == 'text/css'
    assert packed.headers['Content-Encoding'] == 'gzip'
    assert gzip.decompress(packed.data) == plain.data
    assert len(packed.data) < len(plain.data) / 2
    assert 'Accept-Encoding' in packed.headers['Vary']
    assert packed.headers['Cache-Control'] == 'public, max-age=2592000, immutable'
    # A page of the next release that reaches this server must not keep this file under the new address.
    assert client.get(f'/{asset}?v=next').headers['Cache-Control'] == 'no-cache'
    assert 'app;dur=' in packed.headers['Server-Timing']
    assert 'Content-Encoding' not in plain.headers
    cached = client.get(f'/{asset}?v={version}', headers={'Accept-Encoding': 'gzip', 'If-None-Match': packed.headers['ETag']})
    assert cached.status_code == 304

def test_word_rules_are_sent_with_their_letters_written_out(backend):
    client = backend.app.test_client()
    packed = client.get('/capture.js', headers={'Accept-Encoding': 'gzip'})
    sent = gzip.decompress(packed.data).decode()
    assert '\\p{L}' in (ROOT / 'capture.js').read_text(encoding='utf-8') and '\\p{L}' not in sent
    assert len(packed.data) < 200_000


def test_letters_mean_the_same_when_written_out():
    import unicodedata
    import quick_words
    kinds = {name: re.compile('[' + quick_words.quick('[\\p{' + name + '}]')[1:-1] + ']') for name in 'LMN'}
    both = re.compile(quick_words.quick(r'[\p{L}\p{M}]'))
    for code in [*range(0x41, 0x250), *range(0x900, 0x980), *range(0xa80, 0xb00)]:
        letter, kind = chr(code), unicodedata.category(chr(code))
        if kind in ('Cn', 'No') or code in (0xaa, 0xb5, 0xba):
            continue
        for name in 'LMN':
            assert bool(kinds[name].match(letter)) == (kind[0] == name), (hex(code), kind, name)
        assert bool(both.match(letter)) == (kind[0] in 'LM'), (hex(code), kind)
    # A bracket that belongs to the script is not a list of letters.
    assert quick_words.quick(r"[/^(?:run|ran \p{L}*)$/u]").count('[') == 2


def test_every_script_and_style_has_the_address_of_its_content():
    # Browsers keep a versioned file for a month, so a changed file must have a new address. Run scripts/version_assets.py.
    found = subprocess.run([sys.executable, str(ROOT / 'scripts/version_assets.py'), '--check'], capture_output=True, text=True)
    assert found.returncode == 0, found.stdout


def test_only_a_changed_file_gets_a_new_address(tmp_path):
    import importlib.util
    spec = importlib.util.spec_from_file_location('version_assets', ROOT / 'scripts/version_assets.py')
    tool = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tool)
    tool.ROOT = tmp_path
    for name, text in {'a.js': "load('/b.js?v=0')", 'b.js': 'one', 'c.css': 'x', 'page.html': '/a.js?v=0 /c.css?v=0', 'service-worker.js': 'saathi-shell-0 /c.css?v=0'}.items():
        (tmp_path / name).write_text(text)
    def settle():
        tool.fresh.cache_clear()
        for path, after in list(tool.expected()):
            path.write_text(after)
        tool.fresh.cache_clear()
        assert list(tool.expected()) == []
        return [re.search(name + r'\?v=(\w+)', (tmp_path / 'page.html').read_text())[1] for name in ('a.js', 'c.css')]
    first = settle()
    (tmp_path / 'b.js').write_text('two')
    second = settle()
    # What loads the changed file changes with it. What has nothing to do with it stays on the phone.
    assert first[0] != second[0] and first[1] == second[1]


def test_private_data_and_service_worker_are_not_compressed_or_cached(backend):
    client = backend.app.test_client()
    for path in ['/api/me', '/account', '/service-worker.js']:
        response = client.get(path, headers={'Accept-Encoding': 'gzip'})
        assert 'Content-Encoding' not in response.headers
        assert 'immutable' not in response.headers.get('Cache-Control', '')


def test_keyboard_viewport_asset_is_available_without_reading_account_data(backend, monkeypatch):
    def no_database():
        raise AssertionError('A public layout controller must not read account data')
    monkeypatch.setattr(backend, 'get_db', no_database)
    version = next(iter(backend.asset_addresses()['/chat-viewport.js']))
    response = backend.app.test_client().get(f'/chat-viewport.js?v={version}')
    assert response.status_code == 200 and response.mimetype == 'text/javascript'
    assert backend.app.test_client().get('/vendor/anek-latin.woff2').headers['Cache-Control'] == 'public, max-age=2592000'
    assert 'immutable' in response.headers['Cache-Control']

def test_user_context_is_reused_only_in_same_authenticated_request(backend, monkeypatch):
    class Cursor:
        def __init__(self): self.calls = []
        def execute(self, sql, args): self.calls.append((sql, args))
        def fetchone(self): return {'session_version': 3, 'plan': 'free', 'plan_status': None, 'subscription_end_at': None, 'language': 'gu', 'workspace_timezone':'Asia/Kolkata'}
        def close(self): pass
    cur = Cursor()
    class Conn:
        def cursor(self): return cur
        def close(self): pass
    monkeypatch.setattr(backend, 'get_db', lambda: Conn())
    with backend.app.test_request_context('/api/me'):
        backend.session.update(user_id=7, session_version=3)
        assert backend.require_user_id() == 7
        assert backend.active_plan_entitlement(cur, 7)[0] == 'free'
        assert backend.load_user_language(7, cur) == 'gu'
        import chat_actions
        assert chat_actions.account_timezone(cur,7)=='Asia/Kolkata'
        assert len(cur.calls) == 1
    with backend.app.test_request_context('/api/me'):
        backend.session.update(user_id=7, session_version=2)
        assert backend.require_user_id() is None
        assert len(cur.calls) == 2


def test_pool_pressure_waits_for_returned_lease_and_times_out_without_secret_details():
    from concurrent.futures import ThreadPoolExecutor
    import threading
    import db_pool
    from psycopg2.pool import PoolError
    busy=threading.Event()
    class Pool:
        def __init__(self):self.available=False
        def getconn(self):
            if not self.available:busy.set();raise PoolError('sensitive pool information')
            self.available=False;return 'connection'
        def putconn(self,conn,close=False):self.available=True
    pool=Pool()
    class Connection:
        closed=False
        def rollback(self):pass
    lease=db_pool.Lease(pool,Connection())
    with ThreadPoolExecutor(max_workers=1) as executor:
        future=executor.submit(db_pool.checkout,pool)
        assert busy.wait(1);lease.close();assert future.result(timeout=2)=='connection'
    try:db_pool.checkout(pool,timeout=0)
    except db_pool.DatabaseBusy as error:assert 'sensitive' not in str(error)
    else:raise AssertionError('Exhausted pool should have bounded waiting')


def test_database_busy_is_a_recoverable_http_status(backend,monkeypatch):
    import db_pool
    client=backend.app.test_client()
    def fail():raise db_pool.DatabaseBusy('sensitive')
    monkeypatch.setattr(backend,'get_db',fail)
    with client.session_transaction() as session:session.update(user_id=1,session_version=1)
    response=client.get('/api/me')
    assert response.status_code==503 and response.headers['Retry-After']=='3'
    assert 'sensitive' not in str(response.json)


def test_returned_lease_refreshes_transport_check_but_still_expires_after_idle(monkeypatch):
    import db_pool
    from collections import OrderedDict
    clock = [100]
    monkeypatch.setattr(db_pool, '_checked', OrderedDict())
    monkeypatch.setattr(db_pool.time, 'monotonic', lambda: clock[0])
    class Connection:
        closed = False
        def rollback(self): pass
    class Pool:
        def putconn(self, conn, close=False): assert not close
    conn = Connection()
    db_pool.Lease(Pool(), conn).close()
    assert db_pool.recently_checked(conn)
    clock[0] += 6
    assert not db_pool.recently_checked(conn)



@pytest.mark.parametrize('fail_ping', [False, True])
def test_idle_pool_probe_avoids_rollback_and_restores_write_transactions(monkeypatch, fail_ping):
    import os
    from collections import OrderedDict
    import db_pool
    import psycopg2

    clock = [100]
    monkeypatch.setattr(db_pool.time, 'monotonic', lambda: clock[0])
    monkeypatch.setattr(db_pool, '_checked', OrderedDict())

    class Connection:
        closed = False
        autocommit = False
        def __init__(self, fail=False):
            self.fail = fail
            self.pings = self.rollbacks = 0
        def cursor(self): return Cursor(self)
        def rollback(self):
            assert not self.autocommit
            self.rollbacks += 1

    class Cursor:
        def __init__(self, conn): self.conn = conn
        def __enter__(self): return self
        def __exit__(self, *args): pass
        def execute(self, sql):
            assert sql == 'SELECT 1' and self.conn.autocommit
            self.conn.pings += 1
            if self.conn.fail:
                raise psycopg2.OperationalError('stale connection')

    first, replacement = Connection(fail_ping), Connection()
    class Pool:
        def __init__(self):
            self.available = [first, replacement]
            self.discarded = []
        def getconn(self): return self.available.pop(0)
        def putconn(self, conn, close=False):
            if close: self.discarded.append(conn)
            else: self.available.insert(0, conn)

    pool = Pool()
    monkeypatch.setattr(db_pool, '_pool', pool)
    monkeypatch.setattr(db_pool, '_identity', (os.getpid(), 'test-idle-probe'))
    lease = db_pool.connect('test-idle-probe')
    active = replacement if fail_ping else first
    assert lease._conn is active and not lease.autocommit
    assert first.pings == 1 and first.rollbacks == 0
    assert not first.autocommit
    assert pool.discarded == ([first] if fail_ping else [])
    lease.close()
    assert active.rollbacks == 1

    # Burst reuse stays cheap; an expired check probes again before any writes.
    pings = active.pings
    lease = db_pool.connect('test-idle-probe')
    assert active.pings == pings and not lease.autocommit
    lease.close()
    clock[0] += 6
    lease = db_pool.connect('test-idle-probe')
    assert active.pings == pings + 1 and not lease.autocommit
    assert active.rollbacks == 2
    lease.close()


def test_every_screen_on_the_landing_page_is_served(backend):
    client, page = backend.app.test_client(), (ROOT / 'saathi.html').read_text(encoding='utf-8')
    for shot in re.findall(r'data-shot="(\w+)"', page):
        for language in ('en', 'gu', 'hi'):
            assert client.get(f'/landing-{shot}-{language}.webp').status_code == 200, (shot, language)


def test_a_page_never_loads_the_letters_of_another_script():
    """A language's own name, the rupee sign and the danda come from files of a few KB, so a cheap phone is spared 150 to 400 KB."""
    from pathlib import Path

    import app as backend
    client, root = backend.app.test_client(), Path(backend.__file__).parent
    for name in ('gujarati', 'devanagari', 'signs'):
        got = client.get(f'/vendor/names-{name}.woff2')
        assert got.status_code == 200 and len(got.data) < 8000
    for page in ('landing.css', 'get.css', 'public.css', 'study-desk.css', 'account.html', '404.html', '500.html', 'offline.html'):
        text = (root / page).read_text()
        for line in text.replace('}', '}\n').splitlines():
            if 'anek-gujarati.woff2' in line:
                assert 'U+20B9' not in line and 'U+0964' not in line, page
