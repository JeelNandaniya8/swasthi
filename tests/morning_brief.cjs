// Runs inside the browser suite: a morning says what is coming and when the day becomes free.
const assert = require('node:assert/strict');
module.exports = async function morningBrief(page, base) {
  const hour = h => `2026-10-01T${String(h - 6).padStart(2, '0')}:30:00Z`; // h:00 in India
  await page.clock.setFixedTime(new Date('2026-10-01T02:30:00Z'));
  await page.addInitScript(() => {
    window.spoken = [];
    const voices = [{ lang: 'en-IN', name: 'fixture' }];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => voices, addEventListener() {}, cancel() {}, speak: words => window.spoken.push(words) } });
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
  });
  await page.goto(base + '/dashboard');
  await page.waitForFunction(() => window.SaathiHub && window.SaathiClock && document.querySelector('.day-line'));
  const show = day => page.evaluate(items => { window.SaathiHub.renderToday({ tasks: [], stars: [], bills: [], people: [], day: items, open_tasks: 0, revision_due: 0 }); return document.getElementById('dayBrief').textContent.replace(/[\u202f\u00a0]/g, ' '); }, day);
  const item = (h, title, extra = {}) => ({ kind: 'task', id: h, title, at: hour(h), ...extra });
  let text = await show([item(9, 'One'), item(10, 'Two'), item(11, 'Three'), item(12, 'Four'), item(16, 'Five', { kind: 'meeting', minutes: 60 })]);
  assert.match(text, /One at 9:00 am/i); assert.match(text, /And 2 more after that\./); assert.match(text, /After 5:00 pm, the day is yours\./i); assert.doesNotMatch(text, /Four/);
  text = await show([item(9, 'One')]); assert.doesNotMatch(text, /more after/); assert.match(text, /After 9:00 am/i);
  text = await show([item(22, 'Late')]); assert.doesNotMatch(text, /is yours/);
  text = await show([]); assert.match(text, /Your day is open/); assert.doesNotMatch(text, /is yours/);
  await page.locator('#dayHear').click();
  assert.match(await page.evaluate(() => window.spoken[0].text), /Your day is open/);
  assert.equal(await page.locator('#dayHear').textContent(), 'Stop');
  await page.evaluate(() => window.spoken[0].onend());
  assert.equal(await page.locator('#dayHear').textContent(), 'Hear my day');
  console.log('PASS morning brief and reading aloud');
};
