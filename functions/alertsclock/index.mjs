// The clock behind Swasthi's alerts. A Neon schedule trigger calls it every 30 minutes and it
// asks the app to deliver what is due. It holds no user data and never logs a response body.
const FULL = 10, ROUNDS = 6, BUDGET = 150_000, STALE = 20 * 60_000;
const counts = ['sent', 'failed', 'skipped'];

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

async function deliver(url, secret, budget) {
  const until = Date.now() + budget;
  let sent = 0;
  for (let round = 0; round < ROUNDS; round += 1) {
    const left = until - Date.now();
    if (left <= 0) break;
    // The first call may have to wake a sleeping server.
    const response = await fetch(url, { method: 'POST', redirect: 'error', headers: { 'X-Cron-Secret': secret }, signal: AbortSignal.timeout(Math.min(90_000, left)) });
    if (response.status !== 200) throw new Error('app answered ' + response.status);
    const data = await response.json();
    if (data?.ok !== true || counts.some(key => !Number.isInteger(data[key]) || data[key] < 0)) throw new Error('unexpected answer');
    sent += data.sent;
    if (data.failed) throw new Error('some deliveries failed');
    // A full batch may leave more waiting. Claims in the database stop anything going twice.
    if (!data.sent || data.sent + data.skipped < FULL) break;
  }
  return sent;
}

export default {
  async fetch(request) {
    // Neon strips this header from everyone else, so its presence means the trigger called.
    if (request.method !== 'POST' || !request.headers.get('x-neon-trigger-invocation-id')) return reply(401, { error: 'not a trigger call' });
    const { ALERTS_URL: url = '', ALERTS_CLOCK_SECRET: secret = '' } = process.env;
    if (!url.startsWith('https://') || !secret) { console.log('alerts clock: not configured'); return reply(200, { ok: false }); }
    const at = Date.parse((await request.json().catch(() => null))?.data?.scheduled_at);
    // A late retry has nothing to add: the next run already covered it.
    if (!(Date.now() - at < STALE)) { console.log('alerts clock: old run ignored'); return reply(200, { ok: true, ignored: true }); }
    try {
      const sent = await deliver(url, secret, BUDGET);
      console.log(`alerts clock ${new Date(at).toISOString()}: ${sent} accepted`);
      return reply(200, { ok: true, sent });
    } catch (error) {
      console.log(`alerts clock ${new Date(at).toISOString()}: ${error.name === 'TimeoutError' ? 'timed out' : error.message}`);
      return reply(503, { ok: false });
    }
  },
};
