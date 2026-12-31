const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const clock = (await import(pathToFileURL(path.join(__dirname, '../functions/alertsclock/index.mjs')))).default;
  const logs = [], log = console.log, realFetch = globalThis.fetch;
  let calls = [], answers = [];
  globalThis.fetch = async (url, options) => { calls.push([url, options]); const next = answers.shift(); if (next instanceof Error) throw next; return new Response(JSON.stringify(next.body), { status: next.status || 200 }); };
  const batch = (sent, failed = 0, skipped = 0) => ({ body: { ok: true, sent, failed, skipped } });
  const run = async (list, { at = new Date().toISOString(), header = 'run-1', method = 'POST' } = {}) => {
    calls = []; answers = list;
    const headers = header ? { 'x-neon-trigger-invocation-id': header } : {};
    const response = await clock.fetch(new Request('https://clock.test/', { method, headers, ...(method === 'POST' ? { body: JSON.stringify({ data: { scheduled_at: at } }) } : {}) }));
    return { status: response.status, body: await response.json() };
  };
  console.log = line => logs.push(line);
  try {
    delete process.env.ALERTS_CLOCK_SECRET;
    process.env.ALERTS_URL = 'https://app.test/api/cron/background-alerts';
    assert.equal((await run([])).body.ok, false);
    process.env.ALERTS_CLOCK_SECRET = 'fixture-secret';
    assert.equal((await run([], { header: null })).status, 401);
    assert.equal((await run([], { method: 'GET' })).status, 401);
    assert.equal(calls.length, 0);
    let result = await run([batch(10), batch(7, 0, 3), batch(2)]);
    assert.deepEqual(result, { status: 200, body: { ok: true, sent: 19 } });
    assert.equal(calls.length, 3);
    assert.equal(calls[0][0], process.env.ALERTS_URL);
    assert.equal(calls[0][1].headers['X-Cron-Secret'], 'fixture-secret');
    assert.equal(calls[0][1].redirect, 'error');
    await run(Array.from({ length: 20 }, () => batch(10)));
    assert.equal(calls.length, 6);
    await run([batch(0, 0, 10)]);
    assert.equal(calls.length, 1);
    for (const bad of [{ status: 401, body: {} }, { body: {} }, { body: { ok: true, sent: '1', failed: 0, skipped: 0 } }, batch(1, 1), new TypeError('network')]) {
      result = await run([bad]);
      assert.equal(result.status, 503); assert.equal(calls.length, 1);
    }
    for (const at of [new Date(Date.now() - 3600_000).toISOString(), 'nonsense']) {
      result = await run([], { at });
      assert.equal(result.status, 200); assert.equal(calls.length, 0);
    }
    assert.ok(!logs.join('\n').includes('fixture-secret'));
  } finally { console.log = log; globalThis.fetch = realFetch; }
  console.log('alerts clock ok');
})().catch(error => { console.error(error); process.exit(1); });
