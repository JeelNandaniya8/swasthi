// The door on a shared phone: a real Chromium with a pretend fingerprint reader. No account or network is used.
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const lock=fs.readFileSync('lock.js','utf8');
const page_=`<!DOCTYPE html><html lang="gu"><head><meta charset="utf-8"><script src="/lock.js"></script></head><body><p id="private">Private words</p><dialog id="sheet"><button>In a sheet</button></dialog></body></html>`;
(async()=>{
  const sent=[],server=http.createServer((req,res)=>{
    if(req.url==='/lock.js'){res.setHeader('Content-Type','text/javascript');return res.end(lock)}
    if(req.url.startsWith('/api/')){sent.push([req.method,req.url,req.headers['x-csrf-token']||'']);res.setHeader('Content-Type','application/json');return res.end('{"csrf_token":"t"}')}
    res.setHeader('Content-Type','text/html');res.end(page_);
  }).listen(0,'127.0.0.1');await new Promise(done=>server.once('listening',done));const url='http://localhost:'+server.address().port+'/dashboard';
  const browser=await chromium.launch(),context=await browser.newContext({viewport:{width:360,height:640}}),page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  const cdp=await context.newCDPSession(page);await cdp.send('WebAuthn.enable');
  const {authenticatorId}=await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await page.goto(url);assert.equal(await page.locator('#swasthiLock').count(),0,'No door until someone asks for one');
  assert.equal(await page.evaluate(()=>SaathiLock.possible()),true);await page.evaluate(()=>SaathiLock.turnOn());assert.equal(await page.evaluate(()=>SaathiLock.on()),true);
  // Moving between pages, or a quick look at another app, does not close it. Time away does.
  await page.reload();assert.equal(await page.locator('#swasthiLock').count(),0);
  const later=async()=>{await page.goto('about:blank');await page.addInitScript(()=>{if(location.hostname==='localhost'&&!window.name){const now=Date.now;Date.now=()=>now()+120000}});await page.goto(url)};
  await later();const door=page.locator('#swasthiLock');await door.waitFor();assert.equal(await door.locator('h1').textContent(),'Swasthi બંધ છે.','The door speaks the last language');
  assert.equal(await page.evaluate(()=>{const spot=document.getElementById('private').getBoundingClientRect();return document.elementFromPoint(spot.left+5,spot.top+5).closest('#swasthiLock')!==null}),true,'Nothing behind it can be touched');
  const face=await door.boundingBox();assert.ok(face.width>=360&&face.height>=640,'It covers the whole screen');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.waitForTimeout(150);assert.ok(await door.isVisible(),'Escape is not a key');
  await page.evaluate(()=>document.getElementById('sheet').showModal());await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2).closest('#swasthiLock')!==null),true,'A sheet that opens stays behind the door');
  await cdp.send('WebAuthn.setUserVerified',{authenticatorId,isUserVerified:false});await door.getByRole('button',{name:'ખોલો',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#swasthiLock .wrong').textContent);assert.ok(await door.isVisible(),'Another person cannot open it');
  assert.equal(await door.locator('a').getAttribute('href'),'tel:112','Urgent help is never behind a lock');
  await cdp.send('WebAuthn.setUserVerified',{authenticatorId,isUserVerified:true});await door.getByRole('button',{name:'ખોલો',exact:true}).click();await door.waitFor({state:'detached'});assert.ok(await page.locator('#private').isVisible());
  // Taking it off needs the same finger.
  await cdp.send('WebAuthn.setUserVerified',{authenticatorId,isUserVerified:false});assert.equal(await page.evaluate(()=>SaathiLock.turnOff().catch(error=>error.name)),'NotAllowedError');assert.equal(await page.evaluate(()=>SaathiLock.on()),true);
  // Losing the finger is not losing the account: logging out is always possible.
  await page.evaluate(()=>SaathiLock.close());await door.getByRole('button',{name:'એના બદલે લૉગ આઉટ કરો'}).click();await page.waitForURL(address=>address.pathname==='/');assert.deepEqual(sent,[['GET','/api/me',''],['POST','/api/logout','t']]);assert.equal(await page.evaluate(()=>localStorage.getItem('swasthi-lock')),null);
  assert.deepEqual(errors,[]);await browser.close();server.close();console.log('PASS the door: closes after a minute away, opens with the device lock only, and logging out stays possible');
})().catch(error=>{console.error(error);process.exit(1)});
