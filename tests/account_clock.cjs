const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={window:{},Intl,Date,document:{documentElement:{lang:'en'}}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('account-clock.js','utf8'),ctx);const clock=ctx.window.SaathiClock;
clock.setZone('Asia/Kolkata');assert.equal(clock.date('2026-10-13T20:00:00Z'),'2026-10-14');assert.equal(clock.hour('2026-10-13T20:00:00Z'),1);assert.equal(clock.period('2026-10-13T20:00:00Z'),'night');assert.equal(clock.period('2026-10-14T01:30:00Z'),'morning');assert.equal(clock.fromInput('2026-10-15T19:00'),'2026-10-15T13:30:00.000Z');
clock.setZone('America/New_York');assert.throws(()=>clock.fromInput('2026-03-08T02:30'));assert.throws(()=>clock.fromInput('2026-11-01T01:30'));
clock.setZone('Asia/Kolkata');const five='2027-01-01T12:00:00Z',both={day:'numeric',month:'long',hour:'numeric',minute:'2-digit'},only={hour:'numeric',minute:'2-digit'};
assert.match(clock.say(five,only),/^5:30.pm$/i);ctx.document.documentElement.lang='gu';assert.equal(clock.say(five,only),'સાંજે\u00a05:30');assert.equal(clock.say(five,both),'1 જાન્યુઆરી, સાંજે\u00a05:30');assert.equal(clock.say(five,{hour:'numeric'}),'સાંજે\u00a05');
ctx.document.documentElement.lang='hi';assert.equal(clock.say(five,both),'1 जनवरी, शाम\u00a05:30');assert.equal(clock.say('2027-01-01T20:00:00Z',only),'रात\u00a01:30');assert.equal(clock.say(five,{day:'numeric',month:'long'}),'1 जनवरी');
console.log('PASS times in the words people use, EN/GU/HI');
console.log('PASS account timezone, India midnight and ambiguous daylight-saving times');
// Work with a day and no hour is due when the day ends, and no hour is made up for it.
ctx.document.documentElement.lang='en';const whole=clock.fromInput('2027-01-18T23:59');assert.equal(clock.allDay(whole),true);assert.equal(clock.allDay('2027-01-18T14:30:00Z'),false);
assert.equal(clock.due(whole,{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}),'18 January');assert.equal(clock.due(whole,{hour:'numeric'}),'');assert.match(clock.due('2027-01-18T14:30:00Z',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}),/8:00/);
