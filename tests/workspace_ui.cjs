// Visual regressions use the same isolated API fixtures as the core browser suite.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function reviewUI(page,width,base){
 const views=['overview','tasks','calendar','week','balance','money','body','home','keys','sleep','bills','people','urgent','real','classes','exams','nights','results','trips','applications','gifts','food','supplies','bring','daily','debts','dreams','someday','cycle','kin','moves','pegs','moments','stories','meetings','reminders','habits','journal','checkins','memory','family','study','healer','mocktests','mindmaps','account'];
 const artifacts=process.env.SAATHI_UI_ARTIFACTS;
 if(artifacts)fs.mkdirSync(artifacts,{recursive:true});
 await page.emulateMedia({reducedMotion:'reduce'});
 async function capture(name){if(artifacts&&[1280,360].includes(width)){await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});await page.screenshot({path:path.join(artifacts,`${width}-${name}.png`),fullPage:!name.includes('notes'),animations:'disabled'})}}
 async function fits(name){
  const size=await page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(size.scroll<=size.viewport+1,`${name} fits ${width}px: ${JSON.stringify(size)}`);
 }
 async function contrast(selector){
  return page.locator(selector).first().evaluate(el=>{
   const style=getComputedStyle(el),canvas=document.createElement('canvas');canvas.width=canvas.height=1;
   let surface=el,background=style.backgroundColor;
   while(background==='rgba(0, 0, 0, 0)'&&surface.parentElement){surface=surface.parentElement;background=getComputedStyle(surface).backgroundColor}
   const ctx=canvas.getContext('2d');
   function rgb(color){ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3)}
   function light(color){const values=rgb(color).map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});return values[0]*.2126+values[1]*.7152+values[2]*.0722}
   const a=light(style.color),b=light(background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
 }
 await page.goto(base+'/dashboard');
 await page.locator('#todayTasks .hub-task-title').waitFor();
 assert.equal(await page.locator('#sidebar .brand img').getAttribute('src'),'/saathi-icon.svg','Dashboard retains the existing Saathi logo');
 assert.equal(await page.locator('#todayFocusTitle').textContent(),'Search','Focus uses the actual returned task');
 assert.equal(await page.locator('.day-moment b').first().textContent(),'Timed fixture','The day shows only returned moments');
 assert.equal(await page.locator('.life-area').count(),12);assert.match(await page.locator('#life-work').textContent(),/3/);assert.match(await page.locator('#life-study').textContent(),/2/);
 for(const phase of ['dawn','day','dusk','night']){
  await page.evaluate(value=>document.querySelector('.main').dataset.phase=value,phase);
  await page.waitForTimeout(20);
  const ratio=await page.evaluate(()=>{const lum=c=>{const v=c.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return v[0]*.2126+v[1]*.7152+v[2]*.0722},rgb=s=>s.match(/\d+(\.\d+)?/g).slice(0,3).map(Number);
   const sky=document.getElementById('daySky'),ink=lum(rgb(getComputedStyle(sky.querySelector('.day-hour')).color)),stops=getComputedStyle(sky).backgroundImage.match(/rgb\([^)]+\)/g).map(s=>lum(rgb(s)));
   return Math.min(...stops.map(s=>(Math.max(s,ink)+.05)/(Math.min(s,ink)+.05)))});
  assert.ok(ratio>=4.5,`${phase} sky text contrast ${ratio.toFixed(2)}`);
 }
 await page.locator('#dayScrub').focus();await page.keyboard.press('End');
 assert.equal(await page.locator('.main').getAttribute('data-phase'),'night','The keyboard can look through the day');
 assert.match(await page.locator('#dayBrief').textContent(),/Nothing else is timed today/);
 assert.equal(await page.locator('.day-stars .star').count(),2,'Each finished task is one star');
 await page.waitForFunction(()=>getComputedStyle(document.getElementById('dayStars')).opacity==='1');
 await page.locator('#dayReset').click();assert.equal(await page.locator('#dayReset').isVisible(),false,'Back to now restores the live day');
 await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0)});
 assert.equal(await page.locator('#todayNext').textContent(),'If you do one thing');assert.equal(await page.locator('.today-next .lead').count(),1,'One task leads, the rest wait');
 await page.locator('#todayFocusStart').click();
 const focusDialog=page.locator('.candle-room[open]');
 await focusDialog.locator('select').first().waitFor();
 await page.waitForFunction(()=>document.querySelector('.candle-room select')?.value==='1');
 await page.keyboard.press('Escape');
 await focusDialog.waitFor({state:'detached'});
 let releaseCompletion;
 const completionGate=new Promise(resolve=>releaseCompletion=resolve);
 await page.route('**/api/tasks/1',async route=>{await completionGate;return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Temporary fixture save failure'})})});
 const complete=page.locator('.hub-task-complete').first();
 await complete.hover();
 assert.equal(await complete.evaluate(button=>getComputedStyle(button,'::after').content),'none','Hover must not depict an unfinished task as completed');
 await complete.click();
 assert.equal(await complete.getAttribute('aria-busy'),'true','Task completion distinguishes the pending write');
 assert.ok(await complete.isDisabled(),'Pending completion cannot be submitted twice');
 releaseCompletion();
 await page.waitForFunction(()=>{const button=document.querySelector('.hub-task-complete');return button&&!button.disabled&&!button.hasAttribute('aria-busy')});
 assert.equal(await page.locator('#todayFocusTitle').textContent(),'Search','A failed completion keeps the real task visible');
 await page.unroute('**/api/tasks/1');
 await page.waitForFunction(()=>!document.getElementById('toast')?.classList.contains('show'));
 // Bills state the month, then one tap records a payment for exactly the period shown.
 await page.evaluate(()=>openView('bills'));await page.locator('#billList .light').first().waitFor();await fits('bills');
 assert.match(await page.locator('#billsFoot').textContent(),/At least ₹1,240.50 to pay this month/);
 await page.locator('#billList .light').nth(1).click();assert.match(await page.locator('#billsSay').textContent(),/2 days late, every month/);await page.locator('#billList .light').first().click();
 await page.locator('#billsMore').click();assert.ok(await page.locator('#billsActs').getByRole('button',{name:'Delete'}).isVisible(),'Rare choices open from the three dots');await page.locator('#billsMore').click();
 await page.locator('#billAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'billTitle');await fits('bill sentence');await page.keyboard.press('Escape');
 let payment=null;await page.route('**/api/bills/1/payment',route=>{payment=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:'{"ok":true}'})});
 await page.getByRole('button',{name:'Mark paid: Electricity'}).click();await page.waitForFunction(()=>document.activeElement?.id==='billsTotal');
 assert.deepEqual(payment,{due_date:'2027-01-05',paid:true});assert.match(await page.locator('#billsTotal').textContent(),/Electricity is off your mind/);
 await page.unroute('**/api/bills/1/payment');await page.evaluate(()=>openView('overview'));
 // Money is one number for today. An entry can be taken back, and a new count starts from what is left.
 assert.equal(await page.locator('#life-money').textContent(),'₹228 for today');
 await page.evaluate(()=>openView('money'));await page.locator('.money-sun').waitFor();await fits('money');
 assert.equal(await page.locator('#moneyTitle').textContent(),'₹228 for today.');assert.match(await page.locator('#moneyFoot').textContent(),/₹7,400 in all. ₹1,240.50 of it is kept aside for bills. Some bills have no amount yet/);
 let entry=null;await page.route('**/api/money/entries',route=>{entry=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:'{"id":4}'})});
 await page.getByRole('button',{name:'I spent something'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'moneyAmount');await fits('money sentence');
 await page.locator('#moneyAmount').fill('40');await page.locator('#moneyNote').fill('Bus');await page.locator('#moneyWhen').selectOption('-1');await page.locator('#moneySave').click();
 await page.waitForFunction(()=>document.activeElement?.id==='moneyTitle');delete entry.client_id;assert.deepEqual(entry,{kind:'spent',amount:'40',note:'Bus',day:'2027-01-04'});
 assert.ok(await page.locator('#moneyActs').getByRole('button',{name:'Undo'}).isVisible());await page.unroute('**/api/money/entries');
 // A wrong sum is put right where it stands.
 let mended=null;await page.route('**/api/money/entries/*',route=>{mended=[route.request().method(),route.request().postDataJSON()];return route.fulfill({contentType:'application/json',body:'{"ok":true}'})});
 await page.locator('#moneyEntriesSection').evaluate(box=>{box.open=true});const fix=page.locator('#moneyEntries button[data-of]').first(),of_=await fix.getAttribute('data-of');await fix.click();assert.notEqual(await page.locator('#moneyAmount').inputValue(),'');await fits('money put right');
 await page.locator('#moneyAmount').fill('30');await page.locator('#moneySave').click();await page.waitForFunction(id=>document.activeElement?.dataset.of===id,of_);assert.equal(mended[0],'PUT');assert.equal(mended[1].amount,'30');await page.unroute('**/api/money/entries/*');
 await page.locator('#moneyMore').click();await page.getByRole('button',{name:'Count again'}).click();assert.equal(await page.locator('#moneyAmount').inputValue(),'7400');assert.equal(await page.locator('#moneyUntil').inputValue(),'2027-01-31');await page.keyboard.press('Escape');
 // A statement: locked first, then seen as streams, kept without what is unticked, and taken back whole.
 const brought=[],json=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)}),paid=(day,note,amount,kind='spent',here=false)=>({day,note,amount,kind,here});
 await page.route('**/api/money/statement**',route=>{const path=new URL(route.request().url()).pathname;if(path.endsWith('/keep')||path.endsWith('/undo')){brought.push([path,route.request().postDataJSON()]);return json(route,path.endsWith('/keep')?{ids:[7,8]}:{ok:true},path.endsWith('/keep')?201:200)}
  return route.request().postData().includes('name="password"')?json(route,{rows:[paid('2026-12-03','Shree Hari','8000'),paid('2026-12-04','Chai','20'),paid('2026-12-05','Chai','30'),paid('2026-12-06','Dipa','500','came'),paid('2026-12-07','Bus','40','spent',true)],unsure:2,cut:0,again:[{title:'Shree Hari',amount:'8000',due_date:'2027-01-03',months:2}]}):json(route,{error:'This file has a password.',code:'statement_locked'},422)});
 let rent=null;await page.route('**/api/bills',route=>route.request().method()==='POST'?(rent=route.request().postDataJSON(),json(route,{bill:{id:31}},201)):route.fallback());await page.route('**/api/bills/31',route=>{brought.push([route.request().method(),'bill']);return json(route,{ok:true})});
 if(!await page.getByRole('button',{name:'Bring a statement'}).count())await page.locator('#moneyMore').click();await page.getByRole('button',{name:'Bring a statement'}).click();await page.locator('#statementSheet').waitFor();await fits('statement');
 await page.locator('#statementFile').setInputFiles({name:'december.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4')});await page.locator('#statementPassword').fill('1234');await page.locator('#statementLock button').click();
 await page.locator('#statementKeep').waitFor();await fits('statement streams');assert.match(await page.locator('#statementSum').textContent(),/₹8,050 went out. ₹500 came in./);assert.match(await page.locator('#statementParts').textContent(),/2 times.*1 payment was already written.*2 lines were not clear/);assert.equal(await page.locator('#statementKeep').textContent(),'Keep these 4');
 await page.locator('.stream',{hasText:'Dipa'}).locator('input').uncheck();await page.locator('.again input').check();await page.locator('#statementKeep').click();await page.waitForFunction(()=>document.activeElement?.id==='moneyTitle');
 assert.deepEqual(brought[0][1].rows.map(row=>row.note),['Shree Hari','Chai','Chai']);assert.deepEqual([rent.title,rent.due_date,rent.repeats],['Shree Hari','2027-01-03','monthly']);assert.match(await page.locator('#moneyWhere').textContent(),/₹640 went out in January.*Petrol.*₹500/);await fits('where it went');
 await page.locator('#moneyActs').getByRole('button',{name:'Undo'}).click();await page.waitForFunction(()=>![...document.querySelectorAll('#moneyActs button')].some(button=>button.textContent==='Undo'));assert.deepEqual(brought.slice(1),[['/api/money/statement/undo',{ids:[7,8]}],['DELETE','bill']]);
 await page.unroute('**/api/money/statement**');await page.unroute('**/api/bills');await page.unroute('**/api/bills/31');
 await page.evaluate(()=>openView('overview'));
 // Health keeps numbers without judging them, and hands them over on one screen.
 await page.evaluate(()=>openView('body'));await page.locator('#bodyList .light').first().waitFor();await fits('health');
 assert.equal(await page.locator('#bodyTitle').textContent(),'Ready for the doctor.');assert.equal(await page.locator('.bone.lit').count(),3);
 const starred=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#bodyList .light')].map(node=>node.getBoundingClientRect());return spots.some((a,i)=>spots.slice(i+1).some(b=>a.left<b.right-6&&b.left<a.right-6&&a.top<b.bottom-10&&b.top<a.bottom-10))});assert.equal(starred,false,'Star names stay apart at '+width);
 await page.locator('#bodyList .light',{hasText:'Blood pressure'}).click();assert.match(await page.locator('#bodyTitle').textContent(),/130\/85/);assert.match(await page.locator('#bodyFoot').textContent(),/128\/82/);
 let measured=null;await page.route('**/api/body/readings',route=>{measured=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:'{"id":3}'})});
 await page.getByRole('button',{name:'Write a new one'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'bodyValue');await fits('health sentence');
 await page.locator('#bodyValue').fill('126');await page.locator('#bodySecond').fill('80');await page.locator('#bodySave').click();await page.waitForFunction(()=>document.activeElement?.id==='bodyTitle');
 delete measured.client_id;assert.deepEqual(measured,{kind:'pressure',value:'126',second:'80',meal:''});await page.unroute('**/api/body/readings');
 await page.getByRole('button',{name:'Show the doctor'}).click();assert.match(await page.locator('#bodyCardList').textContent(),/What hurtsA deliberately long thing.*: since 2 January, 4 days.*What hurt beforeHeadache: 20 December to 22 December, 3 days.*B\+.*A deliberately long medicine name.*130\/85.*142.5 mg\/dL, after food/);await fits('doctor card');assert.deepEqual(await page.locator('#bodyCardList .body-line text:not(.day)').allTextContents(),['141','128','130','92','82','85']);assert.equal(await page.locator('#bodyCardList .body-line .day').count(),3);await page.locator('#bodyCardClose').click();
 // What hurts is a raised hand: it stops with one press, and is written in the person's own words.
 const aches=[];await page.route('**/api/body/aches**',route=>{const request=route.request(),body=request.postDataJSON();aches.push([request.method(),new URL(request.url()).pathname,body]);return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ache:{id:1,words:'x',began_on:'2027-01-05',ended_on:null,days:1}})})});
 await page.locator('#bodyList .light',{hasText:'What hurts'}).click();assert.match(await page.locator('#bodyTitle').textContent(),/behind the left knee/);assert.equal(await page.locator('#bodySay').textContent(),'Since 2 January, 4 days. If it stays, a doctor can look at it.');await fits('what hurts');
 await page.getByRole('button',{name:'It stopped',exact:true}).click();await page.getByText('Good. The day it stopped is written down.',{exact:true}).first().waitFor();assert.deepEqual(aches.pop(),['PUT','/api/body/aches/1',{ended:true}]);await page.locator('#bodyActs').getByRole('button',{name:'Undo'}).click();await page.waitForFunction(()=>/knee/.test(document.getElementById('bodyTitle').textContent));assert.deepEqual(aches.pop(),['PUT','/api/body/aches/1',{ended:false}]);
 await page.getByRole('button',{name:'Write another one'}).click();await fits('what hurts sentence');await page.locator('#bodyText').fill('My back hurts');await page.locator('#bodySince').fill('2026-12-30');await page.locator('#bodySave').click();await page.waitForFunction(()=>!document.getElementById('bodySheet').open);delete aches[0][2].client_id;assert.deepEqual(aches,[['POST','/api/body/aches',{words:'My back hurts',began_on:'2026-12-30'}]]);await page.unroute('**/api/body/aches**');
 await page.evaluate(()=>openView('overview'));
 // One small thing is noticed in a day. Waving it away keeps that kind quiet, and nothing else takes its place today.
 const noticed=await page.evaluate(()=>{localStorage.removeItem('swasthi-hushed');const base={tasks:[],day:[],stars:[]},say=items=>{SaathiHub.renderToday({...base,noticed:items});const box=document.getElementById('todayNoticed');return box.hidden?null:box.firstChild.textContent};
  const all=[...['heavy','year','full','late','short'].map(kind=>say([{kind,count:3}])),say([{kind:'heavy',light:true}]),say([{kind:'went',id:1,title:'Viva'}]),...['exam','doctor'].flatMap(about=>[0,1].map(count=>say([{kind:'ready',id:2,title:'It',about,count}])))],first=say([{kind:'measure',what:'pressure',count:12},{kind:'late',count:4}]);document.querySelector('#todayNoticed button:last-child').click();
  const after=say([{kind:'measure',what:'pressure',count:12},{kind:'late',count:4}]),saved=JSON.parse(localStorage.getItem('swasthi-hushed'));saved.last='2020-01-01';localStorage.setItem('swasthi-hushed',JSON.stringify(saved));
  const next=say([{kind:'measure',what:'pressure',count:12},{kind:'late',count:4}]),title=say([{kind:'waiting',id:5,title:'<b>Old</b>',count:40}]);localStorage.removeItem('swasthi-hushed');return {all,first,after,next,title,none:say([])}});
 assert.ok(noticed.all.every(line=>line&&!line.includes('{')));assert.equal(noticed.first,'You usually write down your blood pressure. The last time was 12 days ago.');assert.equal(noticed.after,null);assert.match(noticed.next,/^4 nights/);assert.equal(noticed.title,'<b>Old</b> has waited 40 days. It is all right to let it go.');assert.equal(noticed.none,null);
 // Lights glide to their place, so a slow machine is given time to let them arrive before anything is measured.
 const still=()=>page.waitForFunction(()=>{const now=[...document.querySelectorAll('.view.active .light')].map(node=>{const box=node.getBoundingClientRect();return Math.round(box.left)+','+Math.round(box.top)}).join(';'),same=now===window.lastPlaces;window.lastPlaces=now;return same},null,{polling:300});
 // In the large letters the night has one button and the morning has one; nothing else speaks of sleep.
 const nights=await page.evaluate(async()=>{const hour=SaathiClock.hour,box=document.getElementById('plainNight'),today={people:[],stars:[]},seen=[],say=(at,asleep)=>{SaathiClock.hour=()=>at;SaathiHub.plainNight({...today,asleep});seen.push(box.hidden?'':box.innerText.trim()||box.textContent)};const lying={id:50,slept_at:new Date(Date.now()-6e5).toISOString()};say(14,null);say(21,null);say(22,lying);say(7,lying);SaathiClock.hour=hour;SaathiHub.plainNight(today);return seen.map(text=>text.replace(/\s+/g,' '))});assert.deepEqual(nights,['','Good night','Sleep well.I am up','I am up']);
 // Before anything is written, each page shows a faint outline of what will stand there.
 const outlines=await page.evaluate(async()=>{const wait=()=>new Promise(done=>setTimeout(done,250)),kept=[state.mockTests,state.mindmaps,state.memories,state.habits];await openView('mocktests');await openView('mindmaps');await openView('memory');await openView('habits');Object.assign(state,{mockTests:[],mindmaps:[],memories:[],habits:[]});await wait();await openView('mocktests');renderMockTestHistory(false);await wait();const test=document.querySelectorAll('#testHint circle').length&&document.getElementById('testHint').offsetHeight>0;openView('mindmaps');renderMindmapsHistory();await wait();const map=!!document.querySelector('#mapHills .hint-of path');[state.mockTests,state.mindmaps,state.memories,state.habits]=kept;renderMockTestHistory(false);renderMindmapsHistory();return {test,map}});assert.deepEqual(outlines,{test:true,map:true});
 // Keys for home: every key apart and in reach, an old one asks if it is still true, a refused one keeps its words, and the page prints.
 {
 await page.evaluate(()=>openView('keys'));await page.locator('#keysList .light').first().waitFor();await still();await fits('keys');assert.equal(await page.evaluate(()=>{const sky=document.getElementById('keysSky').getBoundingClientRect(),below=document.getElementById('keysBelow').getBoundingClientRect();return Math.round(below.top-sky.bottom)}),0,'No strip of bare page shows between the sky and what stands below it');
 const keys=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#keysList .light')].map(node=>node.getBoundingClientRect()),stage=document.querySelector('#keysStage').getBoundingClientRect();return {count:spots.length,inside:spots.every(a=>a.left>=0&&a.right<=innerWidth&&a.top>=stage.top-4&&a.bottom<=stage.bottom+4),apart:spots.every((a,n)=>spots.slice(n+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))}});assert.ok(keys.count===8&&keys.inside&&keys.apart,JSON.stringify(keys));
 const light=name=>page.locator('#keysList .light',{hasText:name});await light('Who to call first').click();assert.equal(await page.locator('#keysWords').textContent(),'Bhavesh.\n\nThen Meena.');assert.ok(await page.getByRole('button',{name:'Still true',exact:true}).count()===0);
 await light('Bank and savings').click();await fits('an old key');assert.match(await page.locator('#keysSay').textContent(),/2 November 2025\. Is it still true\?/);
 const sent=[];await page.route('**/api/keys/**',route=>{const body=JSON.parse(route.request().postData());sent.push([route.request().url().split('/').pop(),body]);return sent.length===2?route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Leave out passwords, PINs and full numbers. The last four digits are enough to find the right one.'})}):route.fulfill({contentType:'application/json',body:JSON.stringify({keys:[]})})});
 await page.getByRole('button',{name:'Still true',exact:true}).click();await page.waitForFunction(()=>document.activeElement?.id==='keysTitle');assert.deepEqual(sent[0],['bank',{still:true}]);
 await page.locator('#keysAll').click();await light('What is owed').click();await fits('writing a key');await page.locator('#keyWords').fill('PIN 4821');await page.locator('#keyForm [type=submit]').click();await page.waitForFunction(()=>document.getElementById('keyError').textContent);assert.equal(await page.locator('#keyWords').inputValue(),'PIN 4821','A refusal keeps the words');
 assert.ok(await page.locator('#keyCare').isHidden());await page.locator('#keyWords').fill('I want to die');assert.ok(await page.locator('#keyCare').isVisible(),'Help is close when the words are heavy');await page.locator('#keyWords').fill('Ramesh has our drill.');assert.ok(await page.locator('#keyCare').isHidden());
 await page.locator('#keyClose').click();await light('What is owed').click();assert.equal(await page.locator('#keyWords').inputValue(),'Ramesh has our drill.','A half-written key is still there');await page.locator('#keyForm [type=submit]').click();await page.waitForFunction(()=>!document.getElementById('keySheet').open);assert.deepEqual(sent.at(-1),['owed',{words:'Ramesh has our drill.'}]);
 await page.evaluate(()=>{window.print=()=>{window.keyPage=document.querySelector('.key-page').textContent}});await page.locator('#keysPrint').click();await page.waitForFunction(()=>window.keyPage);assert.match(await page.evaluate(()=>window.keyPage),/Keys for home[\s\S]*Who to call first[\s\S]*Then Meena[\s\S]*Bank and savings/);await page.evaluate(()=>dispatchEvent(new Event('afterprint')));await page.unroute('**/api/keys/**');
 }
 // Sleep: every night apart and inside, one press to lie down and one to get up, and a night written by hand crosses midnight the right way.
{
 await page.evaluate(()=>openView('sleep'));await page.locator('#sleepList .light').first().waitFor();await still();await fits('sleep');
 const nights=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#sleepList .light')].map(node=>node.getBoundingClientRect()),stage=document.querySelector('#sleepStage').getBoundingClientRect();return {count:spots.length,inside:spots.every(a=>a.left>=0&&a.right<=innerWidth&&a.top>=stage.top-4&&a.bottom<=stage.bottom+6),apart:spots.every((a,n)=>spots.slice(n+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))}});assert.ok(nights.count>=5&&nights.inside&&nights.apart,JSON.stringify(nights));
 assert.match(await page.locator('#sleepTitle').textContent(),/You last slept 7.hours\.|How was the night\?/);await page.locator('#sleepList .light').last().click();assert.match(await page.locator('#sleepSay').textContent(),/from 11:30.pm to 6:30.am\./);await fits('one night');await page.getByRole('button',{name:'Done',exact:true}).click();
 const sent=[];let nightly=null;const took=async route=>{const request=route.request(),method=request.method();if(method==='GET')return nightly?route.fulfill({contentType:'application/json',body:JSON.stringify(nightly)}):route.fallback();const body=request.postDataJSON();sent.push([method,body]);nightly={nights:[{id:50,slept_at:body.slept_at,woke_at:body.woke_at||null}]};return route.fulfill({contentType:'application/json',body:JSON.stringify({night:nightly.nights[0]})})};
 await page.route('**/api/sleep',took);await page.route('**/api/sleep/*',took);
 await page.getByRole('button',{name:'Good night',exact:true}).click();await page.waitForFunction(()=>document.getElementById('sleepTitle').textContent==='Sleep well.');assert.equal(sent[0][0],'POST');assert.ok(!('woke_at'in sent[0][1])&&sent[0][1].client_id);await fits('asleep');
 nightly.nights[0].slept_at=new Date(Date.now()-7*36e5-6e5).toISOString();await page.evaluate(()=>loadViewSections('sleep',true));await page.getByRole('button',{name:'I am up',exact:true}).click();await page.waitForFunction(()=>/^You slept 7.hours 10.minutes/.test(document.getElementById('sleepTitle').textContent));assert.equal(sent[1][0],'PUT');
 await page.getByRole('button',{name:'Done',exact:true}).click();await page.getByRole('button',{name:'Write a night',exact:true}).click();await fits('writing a night');await page.locator('#sleepNight').fill('2026-12-20');await page.locator('#sleepFrom').fill('00:40');await page.locator('#sleepTo').fill('07:10');await page.locator('#sleepForm [type=submit]').click();await page.waitForFunction(()=>!document.getElementById('sleepSheet').open);
 assert.deepEqual([sent[2][1].slept_at,sent[2][1].woke_at],['2026-12-20T19:10:00.000Z','2026-12-21T01:40:00.000Z']);
 await page.unroute('**/api/sleep',took);await page.unroute('**/api/sleep/*',took);await page.evaluate(()=>loadViewSections('sleep',true));
}
// Journal: every step apart and in reach, a page read back whole, a half-written one still there after a reload, and a failed save that keeps the words.
 {
 await page.evaluate(()=>openView('journal'));await page.locator('#journalSteps .light').first().waitFor();await still();await fits('journal');
 const steps=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#journalSteps .light')].map(node=>node.getBoundingClientRect()),stage=document.querySelector('#journalStage').getBoundingClientRect();return {count:spots.length,inside:spots.every(a=>a.left>=0&&a.right<=innerWidth&&a.top>=stage.top-4&&a.bottom<=stage.bottom+4),large:spots.every(a=>a.width>=100&&a.height>=44),names:[...document.querySelectorAll('#journalSteps b')].map(node=>node.getBoundingClientRect()).every((a,n,all)=>all.slice(n+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))}});assert.ok(steps.count>=5&&steps.inside&&steps.large&&steps.names,JSON.stringify(steps));
 assert.equal(await page.locator('#journalFoot').isHidden(),true,'A page is for today until someone asks for another day');await page.locator('#journalWhen').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'journalTitle');await fits('journal with a name and a day');
 await page.locator('#journalContent').fill('Half a page.\n\nNot finished.');
 await page.locator('#journalSteps .light').nth(1).click();assert.equal(await page.locator('#journalName').textContent(),'A deliberately long name for a day that had too much in it');assert.match(await page.locator('#journalWords').textContent(),/and more\.\n\nAnother line\./);await fits('a journal page');
 await page.locator('#journalNew').click();assert.equal(await page.locator('#journalContent').inputValue(),'Half a page.\n\nNot finished.','Reading another page does not lose the one being written');
 await page.reload();await page.evaluate(()=>openView('journal'));await page.waitForFunction(()=>document.getElementById('journalContent').value.startsWith('Half a page.'));
 const kept=[];await page.route('**/api/journal',route=>{if(route.request().method()!=='POST')return route.fallback();kept.push(route.request().postDataJSON());return kept.length===1?route.fulfill({status:500,contentType:'application/json',body:'{"error":"Something went wrong. Please try again."}'}):route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({entry:{id:90,title:'Half a page.',content:kept[1].content,entry_date:kept[1].entry_date}})})});
 await page.locator('#journalSave').click();await page.waitForFunction(()=>!document.getElementById('journalSave').disabled);assert.equal(await page.locator('#journalContent').inputValue(),'Half a page.\n\nNot finished.');
 await page.locator('#journalSave').click();await page.waitForFunction(()=>document.getElementById('journalSaid').textContent);assert.equal(kept[1].title,'');assert.equal(await page.locator('#journalContent').inputValue(),'');assert.equal(await page.evaluate(()=>SaathiRecovery.getDraft('journal','new')),null);
 await page.locator('#journalList .sky-row',{hasText:'The old road'}).click();assert.ok(await page.evaluate(()=>{const box=document.getElementById('journalName').getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight}),'A page chosen from the list is in view');await page.locator('#journalNew').click();await page.unroute('**/api/journal');
 }
 // Stories: a question to ask, a sheet that keeps a half-written answer, and words read back exactly as they were told.
 {
 await page.evaluate(()=>openView('stories'));await page.locator('#storiesList .light').first().waitFor();await still();await fits('stories');
 const embers=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#storiesList .light')].map(node=>node.getBoundingClientRect()),stage=document.querySelector('#storiesStage').getBoundingClientRect();return {count:spots.length,inside:spots.every(a=>a.left>=0&&a.right<=innerWidth&&a.top>=stage.top-4&&a.bottom<=stage.bottom+4),large:spots.every(a=>a.width>=44&&a.height>=44),apart:spots.every((a,n)=>spots.slice(n+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.top+44<=b.top+1||b.top+44<=a.top+1)),fire:document.querySelector('.story-art .flame').getBoundingClientRect().height>60}});assert.ok(embers.count>=3&&embers.inside&&embers.large&&embers.apart&&embers.fire,JSON.stringify(embers));
 const first=await page.locator('#storiesTitle').textContent();assert.notEqual(first,'How did you get your name?','What was asked is not asked again');assert.equal(await page.locator('#storiesSay').textContent(),'A question for Ba, when you talk next.');assert.equal(await page.locator('#storiesActs a').getAttribute('href'),'tel:+919800000000');
 await page.getByRole('button',{name:'Another question',exact:true}).click();const second=await page.locator('#storiesTitle').textContent();assert.notEqual(second,first);
 const told=[];await page.route('**/api/stories**',route=>{const request=route.request();if(request.method()==='GET'&&!request.url().includes('after'))return route.fallback();if(request.method()==='GET')return route.fulfill({contentType:'application/json',body:JSON.stringify({people:[],more:false,stories:[{id:2,person_id:null,who:'Dada',question:'An old question?',words:'An old answer',day:'2025-03-02'}]})});told.push([request.method(),request.postDataJSON()]);return told.length===1?route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Something went wrong.'})}):route.fulfill({contentType:'application/json',body:JSON.stringify({story:{id:41,person_id:null,who:'Ba',question:'How did you get your name?',words:'After the midwife who walked through the rain.',day:'2026-12-28'}})})});
 await page.getByRole('button',{name:'They told me'}).click();assert.deepEqual(await page.evaluate(()=>['storyWho','storyAsked'].map(id=>document.getElementById(id).value)),['Ba',second]);await fits('writing a story');
 await page.locator('#storyTold').fill('We ran.\n\nNobody caught us.');await page.locator('#storyClose').click();await page.getByRole('button',{name:'They told me'}).click();assert.equal(await page.locator('#storyTold').inputValue(),'We ran.\n\nNobody caught us.','A half-written story is still there');
 await page.locator('#storyForm [type=submit]').click();await page.waitForFunction(()=>document.getElementById('storyError').textContent);assert.equal(await page.locator('#storyTold').inputValue(),'We ran.\n\nNobody caught us.');
 await page.locator('#storyForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='storiesTitle');assert.deepEqual(told.map(([method,body])=>[method,body.who,body.question,body.words]),[1,2].map(()=>['POST','Ba',second,'We ran.\n\nNobody caught us.']));assert.equal(told[0][1].client_id,told[1][1].client_id,'A retry cannot keep it twice');assert.match(await page.locator('#storiesSay').textContent(),/It is kept/);
 await page.locator('#storiesRows .sky-row').first().click();assert.ok(await page.evaluate(()=>{const box=document.getElementById('storiesTitle').getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight}),'A story chosen from the list is in view');assert.equal(await page.locator('#storiesTitle').textContent(),'How did you get your name?');assert.equal(await page.locator('#storiesWords').textContent(),'After the midwife who walked through the rain.\n\nNobody else came.');assert.equal(await page.locator('#storiesSay').textContent(),'Ba, 28 December 2026');await still();await fits('a story');
 await page.evaluate(()=>{window.print=()=>{window.printed=document.querySelector('.story-book').innerText||document.querySelector('.story-book').textContent}});await page.locator('#storiesBook').click();await page.waitForFunction(()=>window.printed);assert.match(await page.evaluate(()=>window.printed),/What they told me[\s\S]*An old answer[\s\S]*Nobody else came/,'The book holds the older ones too');await page.evaluate(()=>{dispatchEvent(new Event('afterprint'));delete window.print});assert.equal(await page.locator('.story-book').count(),0);
 await page.locator('#storiesNew').click();assert.ok(await page.locator('#storiesWords').isHidden());await page.unroute('**/api/stories**');
 }
 // Good moments: one line makes one flower, a flower reads back what was written, and nothing counts them aloud.
 {
 await page.evaluate(()=>openView('moments'));await page.locator('#momentsList .light').first().waitFor();await still();await fits('good moments');assert.ok(await page.locator('#momentsForm').isVisible());
 const flowers=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#momentsList .light')].map(node=>node.getBoundingClientRect()),stage=document.querySelector('#momentsStage').getBoundingClientRect();return {count:spots.length,apart:spots.every((a,n)=>spots.slice(n+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1)),inside:spots.every(a=>a.left>=0&&a.right<=innerWidth&&a.top>=stage.top-4&&a.bottom<=stage.bottom+4),large:spots.every(a=>a.width>=44&&a.height>=44)}});assert.ok(flowers.count>=5&&flowers.apart&&flowers.inside&&flowers.large,JSON.stringify(flowers));assert.doesNotMatch(await page.locator('#momentsSky .sky-words').innerText(),/\d/);
 const kept=[];await page.route('**/api/moments**',route=>{const request=route.request(),path=new URL(request.url()).pathname+new URL(request.url()).search;if(request.method()==='GET'&&!path.includes('any')&&!path.includes('after'))return route.fallback();if(request.method()!=='GET')kept.push([request.method(),path,request.postDataJSON()?.words]);if(kept.length===1&&request.method()==='POST')return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Something went wrong.'})});return route.fulfill({contentType:'application/json',body:JSON.stringify(path.includes('after')?{moments:[{id:900,words:'An old one',day:'2025-03-02'}],more:false}:{moment:{id:3,words:'Chai in the rain',day:'2027-01-03'}})})});
 await page.locator('#momentWords').fill('The bus waited');await page.locator('#momentSave').click();await page.waitForFunction(()=>document.getElementById('momentError').textContent);assert.equal(await page.locator('#momentWords').inputValue(),'The bus waited','Words stay when saving fails');
 await page.locator('#momentSave').click();await page.waitForFunction(()=>document.activeElement?.id==='momentsTitle');assert.equal(await page.locator('#momentWords').inputValue(),'');assert.match(await page.locator('#momentsSay').textContent(),/It is open now/);
 await page.getByRole('button',{name:'Show me one'}).click();await page.waitForFunction(()=>document.getElementById('momentsTitle').textContent==='Chai in the rain');assert.ok(await page.locator('#momentsForm').isHidden());assert.equal(await page.locator('#momentsSay').textContent(),'Sunday, 3 January 2027');
 await page.locator('#momentsMore').click();await page.locator('.sky-more button',{hasText:'Edit'}).click();assert.equal(await page.locator('#momentWords').inputValue(),'Chai in the rain');await page.locator('#momentWords').fill('Chai in the rain with Meet');await page.locator('#momentSave').click();await page.waitForFunction(()=>document.activeElement?.id==='momentsTitle');
 assert.deepEqual(kept,[['POST','/api/moments','The bus waited'],['POST','/api/moments','The bus waited'],['PUT','/api/moments/3','Chai in the rain with Meet']]);
 await page.locator('#momentsOlder').click();await page.locator('#momentsRows .sky-row',{hasText:'An old one'}).click();assert.equal(await page.locator('#momentsTitle').textContent(),'An old one');await fits('an old moment');await page.locator('#momentsAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'momentWords');await page.unroute('**/api/moments**');
 }
 // Dreams: every one can be reached, a step can be taken back, and the tree grows with what is there.
 await page.evaluate(()=>openView('dreams'));await page.locator('#dreamsList .light').first().waitFor();await fits('dreams');assert.equal(await page.locator('#dreamsTitle').textContent(),'₹48,800.50 is growing.');await still();
 const art=await page.evaluate(()=>{const edge=[...document.querySelectorAll('.dream-tree')].map(node=>node.getBoundingClientRect()),names=[...document.querySelectorAll('#dreamsList .light')].map(node=>node.getBoundingClientRect());return {left:Math.min(...edge.map(box=>box.left)),right:Math.max(...edge.map(box=>box.right)),clear:names.every((a,n)=>names.slice(n+1).every(b=>a.right<=b.left+1||b.right<=a.left+1))}});assert.ok(art.left>=-4&&art.right<=await page.evaluate(()=>innerWidth)+4&&art.clear,JSON.stringify(art));
 await page.locator('#dreamsRows .sky-row',{hasText:'Laptop'}).click();assert.equal(await page.locator('#dreamsSay').textContent(),'₹19,500.50 of ₹45,000 is here. ₹2,834 a month brings it by October 2027.');
 const before=await page.evaluate(()=>document.querySelector('.dream-tree.chosen').querySelectorAll('circle').length),steps=[];
 await page.route('**/api/dreams/1/moves**',route=>{const request=route.request();steps.push([request.method(),request.method()==='POST'?[request.postDataJSON().amount,request.postDataJSON().way]:request.url().split('/').pop()]);return route.fulfill({contentType:'application/json',body:JSON.stringify({dream:{},move:31})})});
 await page.getByRole('button',{name:'Put some aside'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'dreamSome');await fits('a step for a dream');await page.locator('#dreamSome').fill('500');await page.locator('#dreamStepForm [type=submit]').click();
 await page.waitForFunction(()=>document.activeElement?.id==='dreamsTitle');assert.equal(await page.locator('#dreamsTitle').textContent(),'It grew.');await page.getByRole('button',{name:'Undo'}).click();await page.waitForFunction(()=>document.activeElement?.id==='dreamsTitle');
 assert.deepEqual(steps,[['POST',['500','in']],['DELETE','31']]);await page.unroute('**/api/dreams/1/moves**');
 await page.locator('#dreamsRows .sky-row',{hasText:'A journey'}).click();assert.match(await page.locator('#dreamsSay').textContent(),/It is ready when you are/);assert.ok(await page.evaluate(()=>document.querySelector('.dream-tree.chosen .leaves.ready').children.length)>before);
 await page.locator('#dreamsRows .sky-row',{hasText:'Wedding'}).click();assert.match(await page.locator('#dreamsSay').textContent(),/Trees do not know dates/);
 await page.locator('#dreamsRows .sky-row',{hasText:'Shoes'}).click();assert.match(await page.locator('#dreamsSay').textContent(),/It came true in December 2026/);
 await page.locator('#dreamsAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'dreamName');await fits('dream sheet');await page.keyboard.press('Escape');
 // Whatever a person can press or read is on the screen sideways, on every page, in ordinary and in large letters.
 // These pages are empty in the shared fixture, so here they are given something to show.
 const full=require('./full_pages.json'),fill=route=>{const found=full[new URL(route.request().url()).pathname];return found&&route.request().method()==='GET'?route.fulfill({contentType:'application/json',body:JSON.stringify(found)}):route.fallback()};await page.route('**/api/**',fill);await page.evaluate(()=>state.loadedSections?.clear());
 for(const size of ['normal','large']){await page.evaluate(size=>{if(size==='large')document.documentElement.dataset.textSize='large';else delete document.documentElement.dataset.textSize},size);const lost=[];
  for(const view of views){await page.evaluate(view=>openView(view),view);await page.waitForTimeout(180);lost.push(...await page.evaluate(view=>[...document.getElementById(view).querySelectorAll('button,a,h1,h2,h3,p,label,input,select')].filter(node=>{const box=node.getBoundingClientRect();if(!node.offsetParent||box.width<2)return false;for(let up=node.parentElement;up&&up.id!==view;up=up.parentElement)if(/auto|scroll/.test(getComputedStyle(up).overflowX))return false;return box.right>innerWidth+2||box.left<-2}).slice(0,3).map(node=>view+': '+(node.id||node.className)),view));
   // No name stands on another name or on another light.
   lost.push(...await page.evaluate(view=>{const clip=(node,range=document.createRange())=>{range.selectNodeContents(node);const a=range.getBoundingClientRect(),b=node.getBoundingClientRect();return {left:Math.max(a.left,b.left),right:Math.min(a.right,b.right),top:Math.max(a.top,b.top),bottom:Math.min(a.bottom,b.bottom)}},meet=(a,b)=>a.left<b.right-3&&b.left<a.right-3&&a.top<b.bottom-5&&b.top<a.bottom-5,
    all=[...document.getElementById(view).querySelectorAll('.light')].filter(item=>item.offsetParent).map(item=>({name:item.querySelector('b').textContent,words:[...item.querySelectorAll('b,small')].filter(node=>node.textContent&&getComputedStyle(node).clipPath==='none').map(node=>clip(node))})),out=[];
    all.forEach((one,n)=>all.slice(n+1).forEach(two=>{if(one.words.some(a=>two.words.some(b=>meet(a,b))))out.push(view+': '+one.name+' stands on '+two.name)}));return out},view))}
  await page.evaluate(()=>{delete document.documentElement.dataset.textSize});assert.deepEqual(lost,[],'Something is off the screen, letters '+size)}
 assert.ok(await page.locator('#habitList .moon-row').count()===3&&await page.locator('#habitList .moon.now').count()===3,'The pages are not empty while they are checked');
 // No English is left behind in the other languages. Names people wrote and product names are not ours to translate.
 if(width===390){for(const tongue of ['gu','hi']){
  await page.evaluate(tongue=>{state.user.language=tongue;applyLanguage(tongue)},tongue);assert.doesNotMatch(await page.locator('#greeting').textContent(),/Good|Welcome/,'The greeting changes language at once');await page.waitForFunction(tongue=>document.documentElement.lang===tongue&&SaathiI18n.t('Your day')!=='Your day',tongue);await page.waitForTimeout(200);const left=[];
  for(const view of views){await page.evaluate(view=>openView(view),view);await page.waitForTimeout(150);left.push(...await page.evaluate(view=>{const found=[],walk=document.createTreeWalker(document.getElementById(view),NodeFilter.SHOW_TEXT);
   while(walk.nextNode()){const text=walk.currentNode.textContent.trim(),box=walk.currentNode.parentElement;if(box.closest('[data-user-content],[data-i18n],script,style,option,pre')||!box.offsetParent)continue;if(/[A-Za-z]{3,}/.test(text.replace(/Swasthi|Google|Tele-MANAS|WhatsApp|Classroom|PDF|PIN|AI|Asia\/Kolkata|Search|PM|AM/g,'')))found.push(view+': '+text.slice(0,80))}return found},view))}
  assert.deepEqual([...new Set(left)],[],'Words left in English: '+tongue)}
  await page.evaluate(()=>{state.user.language='en';applyLanguage('en')});await page.waitForTimeout(200)}
 await page.unroute('**/api/**',fill);await page.evaluate(()=>state.loadedSections?.clear());
 // Without the internet: the kept week opens in the person's language, and words written there wait to be sorted.
 const offlineContext=await page.context().browser().newContext({viewport:page.viewportSize(),serviceWorkers:'block'}),away=await offlineContext.newPage(),disk=require('node:fs');await away.clock.setFixedTime(new Date('2027-01-05T06:30:00Z'));
 await away.route('**/*',route=>{const name=new URL(route.request().url()).pathname;return name==='/'||!/^\/(offline\.html|away\.js|account-clock\.js|vendor\/[a-z-]+\.woff2)$/.test(name)?route.abort():route.fulfill({contentType:name.endsWith('.html')?'text/html':name.endsWith('.js')?'text/javascript':'font/woff2',body:disk.readFileSync('.'+name)})});
 const wide=async label=>assert.ok(await away.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' fits');
 await away.goto('http://localhost:8765/offline.html');assert.equal(await away.locator('h1').textContent(),'You are offline.');await wide('offline');assert.equal(await away.evaluate(()=>localStorage.getItem('swasthi-was-away')),'true');
 await away.fill('#awayText','  Ravi ne 500   udhar aapya ');await away.press('#awayText','Enter');await away.fill('#awayText','<b>Tea</b>');await away.press('#awayText','Enter');
 assert.deepEqual(await away.evaluate(()=>SaathiAway.later.all()),['Ravi ne 500 udhar aapya','<b>Tea</b>']);await away.getByRole('button',{name:'Let it go: <b>Tea</b>'}).click();
 await away.evaluate(()=>{const long='A deliberately long meeting name with the whole project team';localStorage.setItem('swasthi-week',JSON.stringify({user:1,at:Date.parse('2027-01-04T05:00:00Z'),lang:'gu',from:'2027-01-04',items:[{day:'2027-01-04',time:null,title:'Gone',kind:'bill'},{day:'2027-01-05',time:'00:01',title:'Early',kind:'task'},{day:'2027-01-05',time:null,title:'Ba',kind:'birthday'},{day:'2027-01-09',time:'16:30',title:long,kind:'meeting'}]}))});
 await away.reload();await wide('kept week');assert.equal(await away.locator('html').getAttribute('lang'),'gu');assert.deepEqual(await away.locator('#awayWeek b').allTextContents(),['Early','Ba','A deliberately long meeting name with the whole project team']);assert.equal(await away.locator('#awayWeek .past').count(),1);assert.match(await away.locator('#awayLater').textContent(),/Ravi ne 500/);
 await away.evaluate(()=>{const week=JSON.parse(localStorage.getItem('swasthi-week'));week.from='2026-12-20';localStorage.setItem('swasthi-week',JSON.stringify(week))});await away.reload();assert.ok(await away.locator('#awayWeek').isHidden(),'An old week is not shown as this one');await offlineContext.close();
 // Back online, the words find their place, and the week is copied only after a yes.
 const home=await page.evaluate(async()=>{openView('overview');SaathiAway.later.add('Ravi ne 500 udhar aapya');SaathiCapture.waiting();const line=captureLater.textContent;captureLater.querySelector('button').click();const kind=document.querySelector('#captureKinds [aria-pressed=true]').textContent,held=SaathiAway.later.all().length;captureText.value='';captureText.oninput();const again=!captureLater.hidden;captureLater.querySelectorAll('button')[1].click();
  localStorage.setItem('swasthi-was-away','true');localStorage.removeItem('swasthi-week');localStorage.removeItem('swasthi-hushed');SaathiHub.renderToday({tasks:[],day:[],stars:[],noticed:[]});const asked=todayNoticed.textContent,before=localStorage.getItem('swasthi-week');await todayNoticed.querySelector('button').onclick();
  const copy=JSON.parse(localStorage.getItem('swasthi-week')),on=keepWeek.checked;keepWeek.checked=false;await keepWeek.onchange();return {line,kind,held,again,left:SaathiAway.later.all().length,asked,before,items:copy.items,on,after:localStorage.getItem('swasthi-week')}});
 assert.match(home.line,/Ravi ne 500 udhar aapya/);assert.equal(home.kind,'Lent and borrowed');assert.deepEqual([home.held,home.again,home.left],[1,true,0]);assert.match(home.asked,/The internet went away for a while/);assert.equal(home.before,null);assert.deepEqual(home.items,[{day:'2027-01-05',time:'09:00',title:'Physics',kind:'class'}]);assert.deepEqual([home.on,home.after],[true,null]);
 // Urgent help: the calls are plain links, the place never leaves the phone by itself, and a copy is kept only when asked.
 await page.evaluate(()=>openView('debts'));await page.locator('#debtsList .light').first().waitFor();await fits('debts');
 await still();const boats=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#debtsList .light')].map(node=>({name:node.children[1].textContent,...node.getBoundingClientRect().toJSON()})),bank=document.querySelector('#debtsAdd').getBoundingClientRect().top;return spots.flatMap((a,i)=>[...(a.bottom>bank?[a.name+' on land']:[]),...spots.slice(i+1).filter(b=>a.left<b.right-8&&b.left<a.right-8&&a.top<b.bottom-10&&b.top<a.bottom-10).map(b=>a.name+' covers '+b.name)])});assert.deepEqual(boats,[]);
 assert.equal(await page.locator('#debtsTitle').textContent(),'₹1,21,390.50 is with others.');assert.match(await page.locator('#debtsSay').textContent(),/And ₹3,850 with you belongs to others/);
 await page.locator('#debtsRows .sky-row',{hasText:'Meera'}).click();assert.match(await page.locator('#debtsSay').textContent(),/You lent ₹2,000 on 20 December 2026. ₹1,200 came back, ₹800 is still with them/);await fits('debt chosen');
 let gave=null;await page.route('**/api/debts/2/returned',route=>{gave=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:JSON.stringify({debt:{id:2,way:'lent',name:'Meera',amount:'2000.00',returned:'1500.10',note:'',since:'2026-12-20',closed:null,closed_on:null}})})});
 await page.locator('#debtsMore').click();await page.getByRole('button',{name:'A part came back'}).click();await page.locator('#debtPart').fill('300.10');await fits('debt part');await page.locator('#debtPartForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='debtsTitle');
 assert.deepEqual(gave,{total:'1500.1',seen:'1200.00',closed:null,gift:false});assert.equal(await page.locator('#debtsTitle').textContent(),'₹499.90 more will come from Meera.');
 await page.getByRole('button',{name:'Undo'}).click();await page.waitForFunction(()=>document.activeElement?.id==='debtsTitle');assert.deepEqual(gave,{total:'1200.00',seen:'1500.10',closed:null,gift:false});await page.unroute('**/api/debts/2/returned');
 await page.locator('#debtsAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'debtName');await fits('debt sheet');await page.keyboard.press('Escape');
 await page.evaluate(()=>openView('classes'));await page.locator('#classesList .light').first().waitFor();await fits('classes');
 const kites=await page.evaluate(()=>{const rule=document.querySelector('#classesRule').getBoundingClientRect().top,spots=[...document.querySelectorAll('#classesList .light')].map(node=>({...node.getBoundingClientRect().toJSON(),name:node.children[1].textContent,low:node.classList.contains('low')}));return {wrong:spots.filter(spot=>spot.low?spot.top<rule-30:/Physics|English|Economics/.test(spot.name)&&spot.top>rule).map(spot=>spot.name),over:spots.flatMap((a,i)=>spots.slice(i+1).filter(b=>a.left<b.right-8&&b.left<a.right-8&&a.top<b.bottom-8&&b.top<a.bottom-8).map(b=>[a.name,a.top|0,a.bottom|0,b.name,b.top|0,b.bottom|0].join(' ')))}});assert.deepEqual(kites,{wrong:[],over:[]},'A kite stays on its own side of the line and never covers another');
 assert.equal(await page.locator('#classesTitle').textContent(),'Chemistry lab. Were you there?');let said=null;await page.route('**/api/classes/3/mark',route=>{said=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:'{"ok":true}'})});
 await page.getByRole('button',{name:'I missed it'}).click();await page.waitForFunction(()=>document.activeElement?.id==='classesTitle');assert.deepEqual(said,{day:'2027-01-05',starts:'09:00',state:'missed'});assert.match(await page.locator('#classesTitle').textContent(),/One class is one class/);assert.match(await page.locator('#classesSay').textContent(),/Go to the next 4, and it is back at 75%/);await page.unroute('**/api/classes/3/mark');
 await page.locator('#classesList .light',{hasText:'English'}).click();assert.match(await page.locator('#classesSay').textContent(),/You were at 15 of 18. You can miss 7/);assert.equal(await page.evaluate(()=>document.querySelectorAll('#classesList .light').length+[...document.querySelectorAll('#classesWeek section')].filter(part=>/Higher up/.test(part.textContent)).flatMap(part=>[...part.querySelectorAll('li')]).length),8,'Every class can be reached');await fits('class chosen');
 let lesson=null;await page.route('**/api/classes',route=>route.request().method()==='POST'?(lesson=route.request().postDataJSON(),route.fulfill({status:201,contentType:'application/json',body:'{"id":4}'})):route.fallback());
 await page.locator('#classesAdd').click();await page.locator('#className').fill('Biology');await page.locator('#classMoreTime').click();assert.equal(await page.evaluate(()=>document.activeElement.value),'2');await page.locator('#classThere').fill('3');await page.locator('#classHeld').fill('4');await fits('class sheet');
 await page.locator('#classForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='classesTitle');delete lesson.client_id;assert.deepEqual(lesson,{name:'Biology',place:'',need:75,there:3,held:4,times:[{weekday:1,starts:'09:00'},{weekday:2,starts:'09:00'}]});await page.unroute('**/api/classes');
 // An empty shelf, a full one with long names, and both sheets.
 await page.evaluate(()=>openView('supplies'));await page.locator('#suppliesActs .food-chip').first().waitFor();await fits('supplies, empty');for(let n=0;n<7;n++){await page.evaluate(async n=>{await api('/api/supplies',{method:'POST',body:JSON.stringify({name:n?'Thing '+n:'Telmisartan and amlodipine tablets for Dada',unit:'tablets',amount:String(4+n*9),used:'2',every_days:1,remind_days:3,client_id:crypto.randomUUID()})});await SaathiSky.reload('supplies')},n)}
 await page.waitForFunction(()=>document.querySelectorAll('#suppliesList .jar-name').length>=6);await fits('supplies');assert.ok(await page.evaluate(()=>{const shelf=document.getElementById('suppliesStage').getBoundingClientRect();return [...document.querySelectorAll('#suppliesList .jar-name')].every(jar=>{const box=jar.getBoundingClientRect();return box.left>=shelf.left-2&&box.right<=shelf.right+2&&box.height>=44})}),'Every jar stays on the shelf');
 await page.locator('#suppliesAdd').click();await fits('supplies sheet');await page.keyboard.press('Escape');await page.locator('#suppliesActs .sky-primary').click();await fits('supplies, bought more');await page.keyboard.press('Escape');
 // The wall with an empty month, with several calendars and a long name, and each of its sheets.
 await page.evaluate(()=>openView('daily'));await page.locator('#dailyActs .food-chip').first().waitFor();await fits('daily, empty');await page.evaluate(async()=>{for(const one of [{name:'Cow milk from the dairy near the old temple',unit:'litre',usual:'2',rate:'62',monthly:false},{name:'Savita',unit:'',usual:'1',rate:'3000',monthly:true},{name:'Newspaper',unit:'',usual:'1',rate:'6',monthly:false}])await api('/api/daily',{method:'POST',body:JSON.stringify({...one,rest_days:[],since:'month',client_id:crypto.randomUUID()})});await SaathiSky.reload('daily')});
 await page.waitForFunction(()=>document.querySelectorAll('#dailyNames button').length===3);await fits('daily');assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#dailyGrid button')].every(day=>day.getBoundingClientRect().height>=44)),'Every day can be touched');await page.locator('#dailyGrid .today').click();await fits('daily, one day');await page.keyboard.press('Escape');await page.locator('#dailyNames button').nth(1).click();await page.locator('#dailyActs .sky-primary').click();await fits('daily, settling');await page.keyboard.press('Escape');await page.locator('#dailyAdd').click();await fits('daily sheet');await page.keyboard.press('Escape');
 // A plate with nothing on it, a full one with a long name, and its sheet.
 await page.evaluate(()=>openView('food'));await page.locator('#foodActs .food-chip').first().waitFor();await fits('food, empty');for(const chip of await page.locator('#foodActs .food-chip').all())await chip.click();await page.locator('#foodActs .sky-primary').click();await page.locator('#foodAdd').waitFor();
 await page.locator('#foodAdd').click();await page.locator('#foodName').fill('Undhiyu with puri, jalebi and green garlic chutney');await fits('food sheet');await page.locator('#foodForm [type=submit]').click();await page.waitForFunction(()=>document.getElementById('foodTitle').textContent.startsWith('Undhiyu'));await fits('food, long name');
 assert.ok(await page.evaluate(()=>{const plate=document.getElementById('foodStage').getBoundingClientRect();return [...document.querySelectorAll('#foodList .bowl')].every(bowl=>{const box=bowl.getBoundingClientRect();return box.left>=plate.left-2&&box.right<=plate.right+2&&box.height>=44})}),'Every bowl stays on the plate');
 // The next exam is chosen first, the other one can be pressed, and the board and the timetable name the same stop.
 await page.evaluate(()=>openView('exams'));await page.locator('#examsList .light').first().waitFor();await fits('exams');
 assert.equal(await page.locator('#examsList .chosen b').textContent(),'Chemistry');assert.equal(await page.locator('.exam-stops input').count(),3);assert.equal(await page.locator('.exam-stops .late').count(),1);assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.exam-stops label,#examsActs button')].every(node=>node.getBoundingClientRect().height>=44)));
 await page.locator('#examsList .light').nth(1).click();assert.match(await page.locator('#examsTitle').textContent(),/^Mathematics for computer engineers, second paper is 30 days away/);await fits('exams, long name');
 await page.locator('#examsMore').click();await page.getByRole('button',{name:'The date changed',exact:true}).click();await fits('exam date sheet');await page.keyboard.press('Escape');
 await page.evaluate(()=>openView('real'));await page.locator('#realActs .sky-primary').waitFor();await fits('real');
 await page.locator('#realPaper').fill('Mummy, I will be late tonight');await page.locator('#realActs .sky-primary').click();assert.equal(await page.locator('#realTitle').textContent(),'No sign that I know.');assert.equal(await page.locator('#realBelow').isVisible(),false);
 await page.getByRole('button',{name:'Another message'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'realPaper');assert.equal(await page.locator('#realPaper').inputValue(),'');
 const calls=[];const listen=request=>calls.push(request.url());page.on('request',listen);await page.locator('#realPaper').fill('<b>KYC</b> expired. Your account will be blocked today. Share the OTP with our officer');await page.locator('#realActs .sky-primary').click();
 assert.equal(await page.locator('#realTitle').textContent(),'Wait. Do not answer it yet.');assert.equal(await page.evaluate(()=>document.activeElement.id),'realTitle');assert.equal(await page.locator('#realLit').textContent(),'<b>KYC</b> expired. Your account will be blocked today. Share the OTP with our officer');assert.equal(await page.locator('#realSigns li').count(),await page.locator('#realLit mark').count());await fits('real signs');page.off('request',listen);assert.deepEqual(calls,[],'The message never leaves the phone');
 await page.evaluate(()=>openView('urgent'));await page.locator('#urgentFacts dd').first().waitFor();await fits('urgent help');
 assert.deepEqual(await page.locator('#urgentSky .sky-words a').evaluateAll(nodes=>nodes.slice(0,2).map(node=>node.getAttribute('href'))),['tel:112','tel:108']);
 assert.ok((await page.locator('#urgentPeople a').first().getAttribute('href')).startsWith('tel:'));assert.equal(await page.evaluate(()=>localStorage.getItem('swasthi-urgent')),null);
 await page.evaluate(()=>{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:ok=>ok({coords:{latitude:23.0225,longitude:72.5714,accuracy:12.4}})}})});
 await page.getByRole('button',{name:'Find where I am'}).click();assert.equal(await page.locator('#urgentPlace').textContent(),'Found, to within 12 metres.');
 assert.match(decodeURIComponent(await page.locator('#urgentSend a').first().getAttribute('href')),/^sms:\+?\d+\?&body=I need help\. This is where I am: https:\/\/maps\.google\.com\/\?q=23\.02250,72\.57140$/);await fits('urgent place');
 await page.evaluate(()=>{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(ok,no)=>no({code:1})}})});await page.getByRole('button',{name:'Look again'}).click();assert.match(await page.locator('#urgentPlace').textContent(),/could not find/);
 await page.locator('#urgentKeep').click();const copy=await page.evaluate(()=>JSON.parse(localStorage.getItem('swasthi-urgent')));assert.ok(copy.people.length&&copy.facts.length);
 await page.locator('#urgentKeep').click();assert.equal(await page.evaluate(()=>localStorage.getItem('swasthi-urgent')),null);
 await page.evaluate(()=>window.openView('urgent'));await page.locator('#urgentTroubles button',{hasText:'A strong want'}).click();await page.locator('#waySteps button',{hasText:'Stay with me until it passes'}).click();await page.locator('#careSky[data-mode="wave"]').waitFor();await page.locator('#careActs button',{hasText:'It is still strong'}).click();assert.equal(await page.locator('#careActs a[href="tel:14446"]').count(),1);await page.locator('#careActs button',{hasText:'It has passed'}).click();await page.locator('#careTitle',{hasText:'The water went down'}).waitFor();await page.locator('#careActs button',{hasText:'Finish'}).click();assert.equal(await page.locator('#careSky').getAttribute('data-mode'),'rest');await page.evaluate(()=>window.openView('urgent'));
 await page.locator('#urgentTroubles button',{hasText:'Money taken by fraud'}).click();assert.equal(await page.locator('#wayTitle').textContent(),'Money taken by fraud');assert.equal(await page.locator('#waySteps li.now a').getAttribute('href'),'tel:1930');await fits('a way through trouble');
 await page.getByRole('button',{name:'Done, next'}).click();assert.equal(await page.locator('#waySteps li.done').count(),1);assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-current')),'step');
 await page.getByRole('button',{name:'Back to Urgent help'}).click();assert.ok(await page.locator('#urgentMain').isVisible());
 await page.evaluate(()=>openView('overview'));await page.getByLabel('What is on your mind?').fill('dada padi gaya');assert.match(await page.locator('#captureWay').textContent(),/Do not pull them up/);await fits('first step under the words');await page.getByLabel('What is on your mind?').fill('');assert.ok(await page.locator('#captureWay').isHidden());await page.evaluate(()=>openView('urgent'));
 await page.evaluate(()=>openView('overview'));
 // Care: a breath with no score, then one sense at a time. Leaving the page ends the breath.
 await page.evaluate(()=>openView('healer'));await page.locator('#careActs .sky-primary').waitFor();await fits('care');
 await page.getByRole('button',{name:'Breathe with me'}).click();assert.match(await page.locator('#careTitle').textContent(),/Breathe in 4/);await page.waitForFunction(()=>/Breathe out/.test(careTitle.textContent),null,{timeout:8000});await fits('breathing');
 await page.locator('#careActs button').click();assert.equal(await page.locator('#careTitle').textContent(),'That was enough.');
 await page.getByRole('button',{name:'Come back to this moment'}).click();assert.equal(await page.locator('.care-star').count(),5);await page.getByRole('button',{name:'Done'}).click();assert.equal(await page.locator('.care-star').count(),4);assert.equal(await page.locator('#careTitle').textContent(),'Touch 4 things near your hands.');
 for(let n=0;n<4;n++)await page.getByRole('button',{name:'Done'}).click();assert.equal(await page.locator('#careActs a').getAttribute('href'),'tel:14416');await page.getByRole('button',{name:'Finish'}).click();
 await page.locator('[data-sound=rain]').click();assert.equal(await page.locator('[data-sound=rain]').getAttribute('aria-pressed'),'true');await page.locator('[data-sound=rain]').click();assert.equal(await page.locator('[data-sound][aria-pressed=true]').count(),0);
 await page.evaluate(()=>openView('overview'));
 // Home is a house: a window lights as its day comes near, and a place can be found by name.
 await page.evaluate(()=>openView('home'));await page.locator('#homeList .light').first().waitFor();await fits('home');
 assert.equal(await page.locator('#homeTitle').textContent(),'Gas cylinder');const glow=await page.locator('#homeList .light').evaluateAll(nodes=>nodes.map(node=>Number(node.style.getPropertyValue('--near'))));assert.ok(glow[0]===1&&glow[0]>glow[1]&&glow[1]>glow[2],'Windows glow by nearness');
 const panes=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#homeList .light')].map(node=>node.getBoundingClientRect());return spots.some((a,i)=>spots.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))});assert.equal(panes,false,'Windows stay apart at '+width);
 let finished=null;await page.route('**/api/home/events',route=>{finished=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:'{"id":7,"event":{"id":7}}'})});
 await page.getByRole('button',{name:'Taken care of'}).click();await page.waitForFunction(()=>/taken care of/.test(homeTitle.textContent));delete finished.client_id;assert.deepEqual(finished,{thing_id:1,kind:'done',next_on:'2027-01-05'});assert.ok(await page.locator('#homeActs').getByRole('button',{name:'Undo'}).isVisible());await page.unroute('**/api/home/events');
 await page.locator('#homeList .light',{hasText:'Passport'}).click();assert.match(await page.locator('#homeSay').textContent(),/Blue cupboard/);
 let stored=null;await page.route('**/api/home',route=>route.request().method()==='POST'?(stored=route.request().postDataJSON(),route.fulfill({status:201,contentType:'application/json',body:'{"thing":{"id":3}}'})):route.fallback());
 await page.locator('#homeAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'homeName');await fits('home sentence');
 await page.locator('#homeName').fill('Keys');await page.locator('#homePlace').fill('Under the lamp');await page.locator('#homeSave').click();await page.waitForFunction(()=>document.activeElement?.id==='homeTitle');
 delete stored.client_id;assert.deepEqual(stored,{title:'Keys',place:'Under the lamp',next_on:null,every_months:null,every_days:null,remind_days:7});await page.unroute('**/api/home');
 await page.locator('#homeAllSection summary').click();await page.locator('#homeFind').fill('steel');assert.equal(await page.locator('#homeRows .sky-row').count(),1);await page.locator('#homeFind').fill('zzz');assert.ok(await page.locator('#homeNone').isVisible());await fits('home search');await page.locator('#homeFind').fill('');
 await page.evaluate(()=>openView('overview'));
 // Family: a window is lit only by the one who lives there, and each person chooses what the other can see.
 await page.evaluate(()=>openView('family'));await page.locator('#familyList .light').first().waitFor();await fits('family');
 assert.equal(await page.locator('#familyTitle').textContent(),'Are you well today?');assert.match(await page.locator('#familySay').textContent(),/nobody has to wonder/);assert.equal(await page.locator('#familyList .light').count(),4);
 const homes=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#familyList .light')].map(node=>node.getBoundingClientRect());return spots.some((a,i)=>spots.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))});assert.equal(homes,false,'Homes stay apart at '+width);
 let lamp=null;await page.route('**/api/family/light',route=>{lamp=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:'{"ok":true}'})});
 await page.getByRole('button',{name:'I am well',exact:true}).click();await page.waitForFunction(()=>document.activeElement?.id==='familyTitle');assert.deepEqual(lamp,{words:''});await page.unroute('**/api/family/light');
 await page.locator('#familyList .light',{hasText:'Ba'}).click();await page.locator('#familyShared').waitFor();assert.match(await page.locator('#familyRows').textContent(),/Electricity.*Tomorrow.*Passport.*Blue cupboard.*BP tablets.*Enough until 7 January.*B\+.*130\/85/);await fits('family shared');
 // What runs out soon for someone close can be taken on. It goes into one's own Planner only.
 let brings=null;await page.route('**/api/tasks',route=>{if(route.request().method()!=='POST')return route.fallback();brings=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:'{"task":{"id":99}}'})});
 assert.equal(await page.getByRole('button',{name:'I will bring it',exact:true}).count(),1);await page.getByRole('button',{name:'I will bring it',exact:true}).click();await page.locator('#familyRows').getByText('It is in your Planner.',{exact:true}).waitFor();assert.match(brings.title,/^Bring BP tablets for Ba/);await page.unroute('**/api/tasks');
 await page.locator('#familyMore').click();await page.getByRole('button',{name:'What they see'}).click();await fits('family choices');assert.equal(await page.locator('#share-light').isChecked(),true);assert.equal(await page.locator('#share-health').isChecked(),false);
 let allowed=null;await page.route('**/api/family/1',route=>{allowed=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:'{"ok":true}'})});
 await page.locator('#share-bills').check();await page.locator('#familySave').click();await page.waitForFunction(()=>document.activeElement?.id==='familyTitle');assert.deepEqual(allowed,{share:{light:true,bills:true,home:false,supplies:false,bring:false,health:false}});await page.unroute('**/api/family/1');
 await page.locator('#familyList .light',{hasText:'a.deliberately'}).click();assert.match(await page.locator('#familyTitle').textContent(),/is not here yet/);assert.equal(await page.locator('#familyShared').isVisible(),false);await fits('family invitation');
 await page.getByRole('button',{name:'Tell them',exact:true}).click();await fits('family message');await page.evaluate(()=>{window.sent=[];Object.defineProperty(navigator,'share',{configurable:true,value:async({text})=>{window.sent.push(text);if(window.sent.length===1)throw new DOMException('','AbortError')}})});
 await page.locator('#familyTongue').selectOption('gu');assert.match(await page.locator('#familyTellWords').textContent(),/દીવો.*a\.deliberately/);await page.locator('#familyTellForm [type=submit]').click();assert.equal(await page.locator('#familyTellSheet').isVisible(),true,'Changing your mind in the share sheet keeps the message');assert.equal(await page.locator('#familyTellError').textContent(),'');
 await page.locator('#familyTellForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='familyTitle');const door=new URL((await page.evaluate(()=>window.sent[1])).split('\n')[1]);assert.deepEqual([door.pathname,door.hash,...door.searchParams],['/account','',['tab','signup'],['lang','gu'],['view','simple'],['next','/dashboard#family']]);
 await page.locator('#familyAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'familyEmail');for(const box of await page.locator('.family-choice input').all())assert.equal(await box.isChecked(),false);await page.keyboard.press('Escape');
 await page.evaluate(()=>openView('overview'));
 // Speaking fills the box as words arrive, saves nothing by itself, and says plainly who hears the sound.
 await page.evaluate(()=>{window.SpeechRecognition=class{start(){window.ear=this;setTimeout(()=>this.onresult({results:[[{transcript:'doctor tomorrow at half past five'}]]}),30)}stop(){this.onend()}abort(){this.onerror({error:'aborted'})}};const button=document.getElementById('captureSpeak'),fresh=button.cloneNode(true);fresh.hidden=true;button.replaceWith(fresh);SaathiCapture.hear()});
 await page.locator('#captureSpeak').click();assert.match(await page.locator('#captureHelp').textContent(),/never keeps the sound/);await page.waitForFunction(()=>captureText.value==='doctor tomorrow at 5:30');await fits('speaking');assert.equal(await page.locator('#captureHelp').isVisible(),true);
 await page.locator('#captureSpeak').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'captureSave');assert.equal(await page.locator('#captureSpeak').getAttribute('aria-pressed'),'false');
 await page.locator('#captureSpeak').click();await page.evaluate(()=>window.ear.onerror({error:'not-allowed'}));assert.equal(await page.locator('#captureSpeak').getAttribute('aria-pressed'),'false');await page.evaluate(()=>{captureText.value='';SaathiCapture.show()});
 // In simple view a whole thing can be kept by voice: Swasthi says what it heard, and yes, no or a new hour answers it.
 const sayTo=async words=>{await page.evaluate(words=>{window.aloud=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:document.documentElement.lang,name:'v'}],speak:one=>window.aloud.push(one.text),cancel(){},addEventListener(){}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};window.saying=words},words);await page.locator('#captureSpeak').click();await page.waitForFunction(()=>captureSpeak.getAttribute('aria-pressed')==='false')};
 await page.evaluate(()=>{const button=document.getElementById('captureSpeak'),fresh=button.cloneNode(true);fresh.hidden=true;button.replaceWith(fresh);window.wasSimple=SaathiSimpleView.on;SaathiSimpleView.on=()=>true;window.SpeechRecognition=class{start(){setTimeout(()=>{this.onresult({results:[[{transcript:window.saying}]]});this.onend()},20)}stop(){}abort(){}};SaathiCapture.hear()});
 await sayTo('light bill 2300');assert.equal(await page.locator('#captureSave').isDisabled(),true);assert.equal((await page.evaluate(()=>window.aloud)).length,1);
 await sayTo('tomorrow');assert.equal(await page.locator('#captureSave').isDisabled(),false);assert.equal(await page.evaluate(()=>captureText.value),'light bill 2300');assert.match((await page.evaluate(()=>window.aloud)).join(),/2,300/);
 await sayTo('no');assert.equal(await page.evaluate(()=>captureText.value),'');assert.equal((await page.evaluate(()=>window.aloud)).length,1);
 await sayTo('doctor tomorrow at 5 pm');await sayTo('no, 6 pm');const six=(await page.evaluate(()=>window.aloud)).join();assert.match(six,/6/);assert.doesNotMatch(six,/5:00/);await sayTo('no');
 await sayTo('yes');assert.equal(await page.evaluate(()=>captureText.value),'','a yes with nothing waiting is not a thing to keep');
 await page.evaluate(()=>{SaathiSimpleView.on=window.wasSimple;captureText.value='';SaathiCapture.show()});
 // Calendar: each day wears its real moon, and only a day that holds something turns gold.
 await page.evaluate(()=>openView('calendar'));await page.locator('.moon.chosen').waitFor();await fits('calendar');
 {const back=page.getByRole('button',{name:'Back to today'});if(await back.count())await back.click();await page.getByRole('button',{name:'Put it in my phone’s calendar'}).click();await fits('phone calendar');const take=await page.locator('#phoneTake').evaluate(node=>[node.getAttribute('href'),node.download,node.getBoundingClientRect().height>=44]);assert.deepEqual(take,['/api/calendar.ics','swasthi.ics',true]);await page.locator('#phoneClose').click();assert.equal(await page.locator('#phoneSheet').evaluate(node=>node.open),false)}
 assert.equal(await page.locator('#monthDays .moon').count(),31);assert.deepEqual(await page.locator('#monthDays .moon.full-day').evaluateAll(nodes=>nodes.map(node=>node.dataset.date)),['2027-01-05','2027-01-22']);
 const eclipses=await page.evaluate(()=>['2026-08-12T17:37Z','2026-08-28T04:18Z','2027-02-06T15:56Z','2027-08-02T10:05Z'].map(at=>SaathiMonth.moon(Date.parse(at))));eclipses.forEach((angle,n)=>assert.ok(Math.abs(((angle-(n===1?180:0)+540)%360)-180)<.6,'The moon is where an eclipse says it was'));
 await page.locator('[data-date="2027-01-22"]').click();assert.match(await page.locator('#monthSay').textContent(),/Full moon/);assert.match(await page.locator('#monthList').textContent(),/Birthday.*Ba/);assert.equal(await page.evaluate(()=>document.activeElement.dataset.date),'2027-01-22');
 await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>document.activeElement.dataset.date),'2027-01-29');await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>document.activeElement.dataset.date==='2027-02-05');assert.equal(await page.locator('#monthDays .moon').count(),28);
 let planned=null;await page.route('**/api/tasks',route=>route.request().method()==='POST'?(planned=route.request().postDataJSON(),route.fulfill({status:201,contentType:'application/json',body:'{"task":{"id":9}}'})):route.fallback());
 await page.getByRole('button',{name:'Add to this day'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'monthWhat');await fits('calendar sentence');await page.locator('#monthWhat').fill('Dentist');await page.locator('#monthForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='monthTitle');
 assert.equal(planned.title,'Dentist');assert.equal(planned.due_at,'2027-02-05T04:30:00.000Z');await page.unroute('**/api/tasks');await page.getByRole('button',{name:'Back to today'}).click();await page.waitForFunction(()=>document.querySelector('.moon.chosen')?.dataset.date==='2027-01-05');
 await page.evaluate(()=>openView('overview'));
 // Your week: one star for each finished thing, all of them pressable, and an empty week is only quiet.
 await page.evaluate(()=>openView('week'));await page.locator('.week-star').first().waitFor();await fits('week');assert.equal(await page.locator('.week-star').count(),11);
 const stars=await page.locator('.week-star').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return [box.x,box.y,box.width]}));stars.forEach(([x,y,wide],n)=>{assert.ok(wide>=24);stars.slice(n+1).forEach(other=>assert.ok(Math.hypot(other[0]-x,other[1]-y)>=24,'Stars never cover each other'))});
 assert.match(await page.locator('#weekSay').textContent(),/11 things were finished\. One of them was a talk/);assert.doesNotMatch(await page.locator('#week').textContent(),/%|score|missed/i);
 await page.locator('.week-star.talk').click();assert.equal(await page.locator('#weekTitle').textContent(),'Ba');assert.doesNotMatch(await page.locator('#weekSay').textContent(),/:/);await page.getByRole('button',{name:'The whole week'}).click();
 const touch=far=>page.evaluate(far=>{const stage=document.getElementById('weekStage'),box=document.querySelector('.week-star.talk').getBoundingClientRect();stage.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:box.left+box.width/2,clientY:far===null?-900:box.top+box.height/2+far}));return weekTitle.textContent},far);assert.equal(await touch(2),'Ba','A thumb near a star finds it');assert.equal(await touch(null),'The shape of your week.','Open sky lets go of it');
 let line=null;await page.route('**/api/journal',route=>route.request().method()==='POST'?(line=route.request().postDataJSON(),route.fulfill({status:201,contentType:'application/json',body:'{"entry":{"id":9}}'})):route.fallback());
 await page.getByRole('button',{name:'Keep one line about it'}).click();await fits('week sentence');await page.locator('#weekLine').fill('the evening walk');await page.locator('#weekForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='weekTitle');
 assert.equal(line.content,'the evening walk');assert.equal(line.entry_date,'2027-01-05');await page.unroute('**/api/journal');
 // The whole year: light around one star, a month to press, a picture without names, and the way back.
 await page.getByRole('button',{name:'The whole year'}).click();await page.waitForFunction(()=>document.activeElement?.id==='yearTitle');await fits('year');assert.equal(await page.locator('#yearKey').isVisible(),width>760);assert.ok(await page.locator('#weekSky').isHidden());assert.match(await page.locator('#yearSay').textContent(),/^February 2026 – January 2027\. 32 things were finished\. 6 of them were talks .* You talked with Ba most often\.$/);
 const around=await page.locator('#yearMonths button').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return [box.left,box.right,box.top,box.bottom,node.getAttribute('aria-label')]}));assert.equal(around.length,12);assert.ok(around.every(([left,right])=>left>=0&&right<=width));around.forEach((one,n)=>around.slice(n+1).forEach(two=>assert.ok(one[1]<=two[0]+1||two[1]<=one[0]+1||one[3]<=two[2]+1||two[3]<=one[2]+1,`${one[4]} covers ${two[4]}`)));
 await page.locator('[data-month="2026-10"]').click();assert.equal(await page.locator('#yearTitle').textContent(),'October 2026');assert.match(await page.locator('#yearSay').textContent(),/You kept: “The evening walk/);assert.equal(await page.evaluate(()=>document.activeElement.dataset.month),'2026-10');await fits('year month');
 await page.locator('[data-month="2026-03"]').click();assert.match(await page.locator('#yearSay').textContent(),/that is all it means/);await page.locator('#yearActs').getByRole('button',{name:'The whole year'}).click();
 const light=page.waitForEvent('download');await page.getByRole('button',{name:'Keep this picture'}).click();assert.equal((await light).suggestedFilename(),'swasthi-2027-01.png');
 await page.getByRole('button',{name:'The year before'}).click();await page.waitForFunction(()=>yearTitle.textContent==='A quiet year.');assert.equal(await page.locator('#yearBelow').isVisible(),false);assert.equal(await page.getByRole('button',{name:'Keep this picture'}).count(),0);await fits('quiet year');assert.doesNotMatch(await page.locator('#yearSky').textContent(),/%|score|missed/i);
 await page.getByRole('button',{name:'Back to the week'}).click();assert.ok(await page.locator('#weekSky').isVisible());assert.ok(await page.locator('#yearSky').isHidden());
 await page.getByRole('button',{name:'The week before'}).click();await page.waitForFunction(()=>weekTitle.textContent==='A quiet week.');assert.equal(await page.locator('#weekAll').isVisible(),false);await page.getByRole('button',{name:'The week after'}).click();await page.waitForFunction(()=>document.querySelectorAll('.week-star').length===11);
 await page.evaluate(()=>openView('overview'));
 // Memory: one firefly for each thing said. A name is made from the words, sleep is one press, and letting go asks first.
 await page.evaluate(()=>openView('memory'));await page.waitForFunction(()=>knownTitle.textContent==='Swasthi knows nothing about you yet.');
 let told=[];await page.route('**/api/memories**',route=>{const method=route.request().method(),body=route.request().postDataJSON();if(method==='GET')return route.fallback();told.push([method,body]);const stamp='2027-01-01T00:00:00Z';return route.fulfill({contentType:'application/json',body:JSON.stringify(method==='DELETE'?{ok:true}:{memory:{id:7,label:'I learn best when the house is still quiet…',content:'I learn best when the house is still quiet, before six',active:true,created_at:stamp,updated_at:stamp,...body}})})});
 await page.getByRole('button',{name:'Tell Swasthi something'}).click();await fits('memory sentence');await page.locator('#knownText').fill('I learn best when the house is still quiet, before six');await page.locator('#knownForm [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='knownTitle');
 assert.deepEqual(told[0][1],{label:'I learn best when the house is still…',content:'I learn best when the house is still quiet, before six'});assert.match(await page.locator('#knownSay').textContent(),/before six/);await fits('memory');
 await page.evaluate(()=>{state.memories=[...state.memories,...Array.from({length:14},(_,n)=>({id:20+n,label:'A deliberately long thing that Swasthi was told '+n,content:'x',active:n%2===0}))];SaathiKnown.render()});await fits('many memories');await page.waitForTimeout(1600);
 const flies=await page.locator('.firefly').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return [box.left,box.top,box.right,box.bottom]}));flies.forEach((a,n)=>flies.slice(n+1).forEach(b=>assert.ok(a[2]<=b[0]+1||b[2]<=a[0]+1||a[3]<=b[1]+1||b[3]<=a[1]+1,'Fireflies never cover each other')));
 await page.getByRole('button',{name:'Let it sleep'}).click();await page.getByRole('button',{name:'Wake it'}).waitFor();assert.deepEqual(told[1],['PATCH',{active:false}]);
 await page.locator('#knownMore').click();await page.getByRole('button',{name:'Let it go',exact:true}).click();assert.equal(told.length,2);await page.locator('dialog[open]').getByRole('button',{name:'Let it go'}).click();await page.waitForFunction(()=>!state.memories.some(item=>item.id===7));assert.equal(told[2][0],'DELETE');
 await page.unroute('**/api/memories**');await page.evaluate(()=>{state.memories=[];openView('overview')});
 // Study: one question at a time. The answer waits, a failed save keeps the question, and a subject is a lamp on the path.
 let failed=true,round=0;const asked=[];const subjects=[{id:1,name:'A deliberately long subject name for the final year',color:'blue',item_count:9},{id:2,name:'History',color:'blue',item_count:0},...Array.from({length:9},(_,n)=>({id:3+n,name:'Subject '+n,color:'blue',item_count:n%4}))];
 await page.route('**/api/revision**',route=>{const request=route.request(),json=(status,body)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});if(request.method()==='PATCH'){asked.push(request.postDataJSON());if(failed){failed=false;return json(503,{error:'Connection interrupted'})}round=1;return json(200,{ok:true})}return json(200,{spaces:subjects,due:round?0:1,upcoming:round,next_at:round?'2027-01-12T06:00:00Z':null,items:round?[]:[{id:8,version:1,topic:'Optics',front:'Why does a straight stick look bent in water? <script>literal</script>',back:'Light bends as it leaves the water.'}]})});
 await page.evaluate(()=>{state.loadedSections.delete('study');openView('study')});await page.getByRole('button',{name:'Bring one back'}).waitFor();await fits('study');await page.waitForTimeout(1600);
 const lamps=await page.locator('#study .beacon').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return [box.left,box.top,box.right,box.bottom]}));assert.ok(lamps.length>=3);lamps.forEach((a,n)=>lamps.slice(n+1).forEach(b=>assert.ok(a[2]<=b[0]+1||b[2]<=a[0]+1||a[3]<=b[1]+1||b[3]<=a[1]+1,'Lamps never cover each other')));
 await page.getByRole('button',{name:'Bring one back'}).click();assert.match(await page.locator('#studyTitle').textContent(),/<script>literal/);assert.doesNotMatch(await page.locator('#studySay').textContent(),/Light bends/);await fits('study question');
 await page.getByRole('button',{name:'Show the answer'}).click();assert.match(await page.locator('#studySay').textContent(),/Light bends/);await page.getByRole('button',{name:'I knew it'}).click();await page.waitForFunction(()=>!document.querySelector('#studyActs .sky-primary').disabled);assert.match(await page.locator('#studySay').textContent(),/Light bends/,'A failed save keeps the question');
 await page.getByRole('button',{name:'I knew it'}).click();await page.waitForFunction(()=>/Nothing is slipping away/.test(studySay.textContent));assert.deepEqual(asked[1],{version:1,rating:'good'});
 await page.route('**/api/subject-spaces/1/items',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({space:subjects[0],items:[{id:5,kind:'note',resource_id:3,title:'Lenses'}]})}));await page.route('**/api/subject-resources**',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({resources:[{id:4,title:'Mirrors'}],has_more:false})}));
 await page.locator('.beacon[data-key="1"]').click();await page.locator('#studyThings').getByText('Lenses').waitFor();await fits('subject');await page.getByRole('button',{name:'Keep something here'}).click();await page.locator('#studyFound').getByText('Mirrors').waitFor();await fits('study find');await page.getByRole('button',{name:'Done'}).click();await page.waitForFunction(()=>document.activeElement?.id==='studyTitle');
 await page.unroute('**/api/revision**');await page.unroute('**/api/subject-spaces/1/items');await page.unroute('**/api/subject-resources**');await page.evaluate(()=>openView('overview'));
 // Mock tests: a ring of stars for each test, never a percentage; one question at a time, and finishing early asks first.
 let handed=null;const exam=Array.from({length:5},(_,n)=>({id:n+1,question:'A deliberately long question about how light behaves inside a glass prism, number '+(n+1),options:{A:'It bends',B:'It stops',C:'It turns green',D:'It sings'}}));
 await page.route('**/api/mock-tests/**',route=>{const request=route.request(),path=new URL(request.url()).pathname,json=body=>route.fulfill({contentType:'application/json',body:JSON.stringify(body)}),now=new Date().toISOString();
  if(path.endsWith('/history'))return json({tests:Array.from({length:14},(_,n)=>({id:70+n,topic:n?'Topic '+n:'A deliberately long topic name for the final year',question_count:n%2?20:5,graded_count:n%2?20:5,score:n?n:null,time_limit_minutes:10,difficulty:'medium',created_at:now,attempted_at:n?now:null}))});
  if(path.endsWith('/submit')){handed=request.postDataJSON();return json({attempt:{score:1,total_questions:5,excluded_questions:0},review:exam.map((item,n)=>({...item,user_answer:n?null:'A',correct_answer:'A',accepted_answers:['A'],graded:true,answer_verified:true,is_correct:!n,explanation:'Glass slows light.'}))})}
  if(path.endsWith('/70'))return json({test:{id:70,topic:'Light',time_limit_minutes:10,expires_at:new Date(Date.now()+600000).toISOString(),questions:exam}});return route.fallback()});
 await page.evaluate(()=>{state.loadedSections.delete('mocktests');openView('mocktests')});await page.locator('.ring').first().waitFor();await page.waitForTimeout(1600);await fits('mock tests');
 const apart=async(selector,what)=>{const boxes=await page.locator(selector).evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return [box.left,box.top,box.right,box.bottom]}));assert.ok(boxes.length>=2,what);boxes.forEach((a,n)=>boxes.slice(n+1).forEach(b=>assert.ok(a[2]<=b[0]+1||b[2]<=a[0]+1||a[3]<=b[1]+1||b[3]<=a[1]+1,what+' never overlap')))};await apart('.ring','Tests');
 await page.locator('.ring[data-key="70"]').click();assert.match(await page.locator('#testSay').textContent(),/waiting for you/);await page.getByRole('button',{name:'Go on with it'}).click();await page.locator('#mockTestRunnerBox').waitFor();await fits('test question');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'qTextDisplay');await page.locator('#qOptionsWrap').getByText('It bends').click();await page.locator('#qNextBtn').click();assert.match(await page.locator('#qNumberDisplay').textContent(),/2 of 5/);
 await page.locator('#runnerSubmitBtn').click();assert.equal(handed,null,'Finishing early asks first');await page.locator('dialog[open] button').last().click();await page.locator('#mockTestResultsBox').waitFor();assert.deepEqual(handed.answers,{1:'A'});
 assert.equal(await page.locator('#resHeroTitle').textContent(),'You knew 1 of 5.');assert.doesNotMatch(await page.locator('#mocktests').innerText(),/%|beat/i);assert.equal(await page.locator('#resultStars circle.lit').count(),1);await fits('test answers');
 await page.getByRole('button',{name:'Back to your tests'}).click();await page.getByRole('button',{name:/^(All of them|Ask me questions)$/}).first().click();await page.evaluate(()=>{state.mockChosen=null;renderMockTestHistory(false);if(!testSheet.open)openTestSheet()});await fits('test sentence');await page.keyboard.press('Escape');
 await page.unroute('**/api/mock-tests/**');
 // Mind maps: a tree for each map, standing on its own hill, and an open map keeps to the same night.
 await page.evaluate(()=>{state.loadedSections.delete('mindmaps');openView('mindmaps')});await page.getByRole('button',{name:'Grow a new map'}).waitFor();await fits('no maps');
 await page.evaluate(()=>{state.mindmaps=Array.from({length:14},(_,n)=>({id:62+n,topic:n?'Map '+n:'A deliberately long name for a map of everything',created_at:new Date().toISOString()}));SaathiMaps.render()});await page.waitForTimeout(1600);await fits('mind maps');await apart('.tree','Trees');
 await page.getByRole('button',{name:'Grow a new map'}).click();await fits('map sentence');await page.keyboard.press('Escape');await page.locator('.tree[data-key="62"]').click();await page.locator('#mindmapActiveTitle').getByText('Exact linked map').waitFor();await fits('open map');
 await page.getByRole('button',{name:'Back to your maps'}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'mapTitle');await page.evaluate(()=>{state.mindmaps=[];openView('overview')});
 // Account: the person in the middle. Every choice is one light away, leaving asks first, and nothing sells anything.
 await page.evaluate(()=>openView('account'));await page.locator('.self-you').waitFor();await page.waitForTimeout(1600);await fits('account');assert.equal(await page.locator('#selfList .light').count(),5);await apart('#selfList .light','Account lights');
 await page.evaluate(()=>{sessionStorage.setItem('swasthi-app','1');SwasthiPhone.paint()});await page.locator('#selfList [data-key="look"]').click();assert.equal(await page.locator('#dayRow').isVisible(),true,'Inside the app the home screen can be asked for');assert.equal(await page.locator('#installRow').isVisible(),false);await fits('inside the app');await page.evaluate(()=>{sessionStorage.removeItem('swasthi-app');SwasthiPhone.paint()});assert.equal(await page.locator('#dayRow').isVisible(),false);await page.locator('#selfBack').click();
 for(const part of ['look','voice','keeps','leave','you']){await page.locator(`#selfList [data-key="${part}"]`).click();assert.equal(await page.locator(`#account [data-part="${part}"]`).isVisible(),true);assert.equal(await page.locator('#account [data-part]:visible').count(),1);await fits('account '+part)}
 assert.doesNotMatch(await page.locator('#account').textContent(),/coming soon|upgrade|₹/i);await page.locator('#account summary').first().click();await page.locator('#currentPassword').fill('not kept');await fits('password');await page.locator('#selfBack').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'selfTitle');
 let rhythm=null;await page.route('**/api/workspace/preferences',route=>route.request().method()==='PATCH'?(rhythm=route.request().postDataJSON(),route.fulfill({contentType:'application/json',body:JSON.stringify({preferences:{...rhythm,onboarding_done:true,language:'en'}})})):route.fallback());
 await page.locator('#selfList [data-key="voice"]').click();await page.locator('#dailySettings').click();await page.locator('#rhythmMode').selectOption('digest');await page.locator('#rhythmQuiet').selectOption('on');await page.locator('#rhythmDigest').fill('18:30');await fits('rhythm');await page.getByRole('button',{name:'Keep this'}).click();await page.locator('dialog[open]').waitFor({state:'detached'});
 assert.deepEqual([rhythm.notification_mode,rhythm.digest_time,rhythm.quiet_enabled,rhythm.timezone],['digest','18:30',true,'Asia/Kolkata']);assert.match(await page.locator('#dailyPreferenceSummary').textContent(),/Once a day at 18:30/);
 await page.locator('#personaliseWorkspace').click();const begin=page.locator('dialog[open]');await fits('first words');assert.doesNotMatch(await begin.textContent(),/undefined|\{/);assert.equal(await begin.locator('.first-choice').count(),3);await begin.getByRole('button',{name:'કેમ છો?'}).click();assert.match(await begin.textContent(),/શરૂઆત શેનાથી/);assert.equal(await begin.locator('.first-choice').count(),5);await fits('first choices');await begin.getByRole('button',{name:'પાછળ'}).click();await begin.getByRole('button',{name:'Hello'}).click();assert.match(await begin.textContent(),/What shall we begin with/);await page.keyboard.press('Escape');
 await page.unroute('**/api/workspace/preferences');await page.locator('#selfBack').click();await page.evaluate(()=>openView('overview'));
 // Focus: the candle burns with the server's time, goes out on a pause, and shows no running clock.
 let burning=null;await page.route('**/api/focus**',route=>{const method=route.request().method();if(method==='POST')burning={id:5,task_id:1,status:'running',version:1,duration_seconds:1500,remaining_seconds:750};if(method==='PATCH')burning={...burning,status:route.request().postDataJSON().action==='pause'?'paused':'cancelled',version:2};return route.fulfill({contentType:'application/json',body:JSON.stringify({session:burning})})});
 await page.evaluate(()=>SaathiHub.focus(1));const room=page.locator('.candle-room');await room.getByRole('button',{name:'Start focus'}).click();await room.getByText('13 minutes left.').waitFor();await fits('candle');
 assert.ok(await page.locator('.candle.lit').count());const wax=await page.locator('.candle').evaluate(node=>Number(node.style.getPropertyValue('--left')));assert.ok(wax>.48&&wax<=.5,'Half the time leaves half the candle');assert.doesNotMatch(await room.textContent(),/\d:\d/);
 await room.getByRole('button',{name:'Pause'}).click();await room.getByText('The candle is out.').waitFor();assert.equal(await page.locator('.candle.lit').count(),0);await room.getByRole('button',{name:'End session'}).click();await room.getByRole('button',{name:'Start focus'}).waitFor();await page.keyboard.press('Escape');await page.unroute('**/api/focus**');
 // People are lights: far ones waited longer, names never overlap, and Swasthi never records a talk by itself.
 await page.evaluate(()=>openView('people'));await page.locator('#peopleList .light').first().waitFor();await fits('people');
 // A message is made ready, and only the person's own app can send it.
 await page.getByRole('button',{name:'Write to them'}).click();await fits('letter');const worded=await page.locator('#toldWords').inputValue();assert.match(worded,/Ba/);await page.getByRole('button',{name:'Other words'}).click();assert.notEqual(await page.locator('#toldWords').inputValue(),worded);await page.locator('#toldWords').fill('Kem cho, Ba?');
 assert.equal(await page.getByRole('link',{name:'Open WhatsApp'}).evaluate(link=>{link.addEventListener('click',event=>event.preventDefault());link.click();return link.href}),'https://wa.me/919800000000?text=Kem%20cho%2C%20Ba%3F');await page.locator('#letterSheet').waitFor({state:'hidden'});
 assert.equal(await page.locator('#peopleTitle').textContent(),'Hear Ba’s voice today?');assert.match(await page.locator('#peopleAsk').textContent(),/^If you want a beginning, ask: .+\?$/);
 assert.equal(await page.locator('#peopleActs a').getAttribute('href'),'tel:+919800000000');
 const crowd=Array.from({length:20},(_,n)=>({id:n+1,name:n%3?'Person '+n:'A rather long family name '+n,phone:'',every_days:7,since:'2026-12-20',last:'2026-12-24',days:n,due:n>7,due_on:'2026-12-31',paused:n===5,talked_today:!n}));
 const covered=await page.evaluate(people=>{SaathiPeople.render({today:'2027-01-05',people});const boxes=[...document.querySelectorAll('#peopleList .light')].map(node=>{const at=new DOMMatrix(node.style.transform);return {x:at.e+node.offsetWidth/2,y:at.f,w:node.offsetWidth}}),bad=[];boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>{if(Math.abs(a.x-b.x)<(a.w+b.w)/2-4&&Math.abs(a.y-b.y)<66)bad.push([a,b])}));return bad.length},crowd);
 assert.equal(covered,0,'20 lights keep their names readable at '+width);await fits('twenty people');
 await page.evaluate(()=>loadViewSections('people',true));await page.waitForFunction(()=>document.querySelectorAll('#peopleList .light').length===2);
 let talk=null;await page.route('**/api/people/1/talk',route=>{talk=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:'{"person":{}}'})});
 await page.evaluate(()=>{const call=document.querySelector('#peopleActs a'),saved=call.onclick;call.onclick=event=>{event?.preventDefault();saved()};call.click()});
 await page.getByText('Did you talk to').waitFor();assert.equal(talk,null);
 await page.getByRole('button',{name:'Yes, we talked'}).click();await page.waitForFunction(()=>document.activeElement?.id==='peopleTitle');
 assert.deepEqual(talk,{answer:'talked'});await page.unroute('**/api/people/1/talk');
 await page.locator('#peopleAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'personName');await fits('person sentence');await page.keyboard.press('Escape');
 // A meeting shows its link and its clash, and a decision is saved with its next step.
 await page.evaluate(()=>openView('meetings'));await page.locator('.meeting-note').waitFor();await fits('meetings');
 let decided=null;await page.route('**/api/meetings/3/note',route=>{decided=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:'{"ok":true,"task_added":true}'})});
 await page.getByLabel('What was decided?').fill('Topic is water.');await page.getByLabel(/Your next step/).fill('Send the outline');
 await page.evaluate(()=>window.SaathiHub.relabel());assert.equal(await page.getByLabel('What was decided?').inputValue(),'Topic is water.');
 await page.locator('.meeting-note button[type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='meetingsTitle');
 assert.deepEqual(decided,{held_at:'2026-12-30T10:00:00Z',note:'Topic is water.',next_step:'Send the outline'});await page.unroute('**/api/meetings/3/note');
 await page.locator('#meetingList .light').first().click();assert.equal(await page.getByRole('link',{name:/^Join/}).getAttribute('href'),'https://meet.example.com/abc');
 assert.match(await page.locator('#meetingsClash').textContent(),/At the same time as Doctor/);await fits('one meeting');
 const onRoad=await page.evaluate(()=>{const spots=[...document.querySelectorAll('#meetingList .light')].map(node=>({name:node.children[1].textContent,...node.getBoundingClientRect().toJSON()}));return spots.flatMap((a,i)=>spots.slice(i+1).filter(b=>a.left<b.right-10&&b.left<a.right-10&&a.top<b.bottom-10&&b.top<a.bottom-10).map(b=>a.name+' covers '+b.name))});assert.deepEqual(onRoad,[]);
 // Questions wait for the doctor. One is ticked, one is added, and a half-written one survives a new drawing.
 await page.locator('#meetingList .light',{hasText:'Doctor'}).click();await page.locator('.meeting-asks').waitFor();await fits('questions for the doctor');
 const sent=[];await page.route('**/api/meetings/2/asks**',route=>{const request=route.request(),body=request.postDataJSON();sent.push([request.method(),new URL(request.url()).pathname.split('/').pop(),body]);return route.fulfill({contentType:'application/json',body:JSON.stringify({ask:request.method()==='POST'?{id:7,words:body.words,done:false}:{id:5,words:'Both tablets?',done:!!body?.done}})})});
 const long=page.locator('.meeting-ask').first();assert.equal(await long.getAttribute('aria-checked'),'false');await long.click();await page.waitForFunction(()=>document.activeElement?.dataset.ask==='5'&&document.activeElement.getAttribute('aria-checked')==='true');
 const more=page.getByRole('textbox',{name:'To ask or say'});await more.fill('Is the cough');await page.evaluate(()=>window.SaathiHub.relabel());assert.equal(await more.inputValue(),'Is the cough');
 await more.fill('Is the cough normal?');await more.press('Enter');await page.locator('[data-ask="7"]').waitFor();assert.equal(await more.inputValue(),'');assert.ok(await more.evaluate(node=>node===document.activeElement));
 await page.getByRole('button',{name:'Remove: Is the cough normal?'}).click();await page.locator('[data-ask="7"]').waitFor({state:'detached'});
 assert.deepEqual(sent,[['PUT','5',{done:true}],['POST','asks',{words:'Is the cough normal?'}],['DELETE','7',null]]);await page.unroute('**/api/meetings/2/asks**');
 await page.evaluate(()=>SaathiMeetings.show(3));assert.match(await page.locator('#meetingsTitle').textContent(),/How did Teacher go/);assert.equal(await page.locator('.meeting-left').textContent(),'You also meant to ask: The deadline');
 await page.locator('#meetingAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'meetingTitle');await fits('meeting sentence');await page.keyboard.press('Escape');
 // One box: the guess is shown, can be changed, and nothing is saved before Save.
 await page.evaluate(()=>openView('overview'));let kept=null;
 await page.route('**/api/meetings',route=>{if(route.request().method()!=='POST')return route.fallback();kept=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:'{"meeting":{}}'})});
 await page.getByLabel('What is on your mind?').fill('Doctor tomorrow at 5 pm');
 assert.equal(await page.locator('#captureKinds [aria-pressed=true]').textContent(),'Meeting');assert.match(await page.locator('#captureDetail').textContent(),/5:00/);await fits('capture');
 await page.getByRole('button',{name:'Bill',exact:true}).click();assert.equal(await page.locator('#captureKinds [aria-pressed=true]').textContent(),'Bill');assert.equal(kept,null);
 await page.locator('[data-kind=meeting]').click();await page.locator('#captureTitle').fill('Dr Shah');await page.locator('#captureSave').click();
 await page.waitForFunction(()=>captureText.value===''&&capturePreview.hidden);assert.equal(kept.title,'Dr Shah');assert.match(kept.starts_at,/T11:30:00/);assert.equal(kept.remind_minutes,60);
 // Money put aside finds its tree. An unknown name asks which one, and never guesses.
 let given=null;await page.route('**/api/dreams/1/moves',route=>{given=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:'{"dream":{},"move":1}'})});
 await page.getByLabel('What is on your mind?').fill('laptop mate 500 bachavya');await page.locator('#captureTreeList [aria-pressed=true]').waitFor();assert.equal(await page.locator('#captureDetail').textContent(),'₹500, Laptop');await fits('capture tree');
 await page.getByLabel('What is on your mind?').fill('put 500 aside for the scooter');assert.ok(await page.locator('#captureSave').isDisabled());await page.locator('#captureTreeList button',{hasText:'Laptop'}).click();await page.locator('#captureSave').click();
 await page.waitForFunction(()=>captureText.value===''&&capturePreview.hidden);assert.equal(given.amount,'500');assert.equal(given.way,'in');assert.ok(given.client_id);await page.unroute('**/api/dreams/1/moves');
 await page.getByLabel('What is on your mind?').fill('put 500 aside for the scooter');await page.getByRole('button',{name:'Something new'}).click();await page.waitForFunction(()=>dreamName.value==='scooter'&&document.activeElement===dreamAmount);await page.keyboard.press('Escape');await page.evaluate(()=>openView('overview'));
 // A question is answered in one sentence under the box. A name that is not kept is looked for instead.
 const questions=[];await page.route('**/api/answer**',route=>{const q=Object.fromEntries(new URL(route.request().url()).searchParams);questions.push(q);return route.fulfill({contentType:'application/json',body:JSON.stringify(q.words==='zorro'?{about:'talked',items:[]}:{about:'talked',items:[{title:'<b>Ba</b>',day:'2026-12-20',days:12,due:true,phone:'+91 98000 00000'}]})})});
 // "No, 60" changes what was kept a moment ago, and "undo" takes it back.
 const mends=[],mending=route=>{const ask=route.request();if(ask.method()==='GET')return route.fallback();mends.push([ask.method(),new URL(ask.url()).pathname,ask.postDataJSON()?.amount]);return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:40+mends.length})})};await page.route('**/api/money/entries**',mending);
 for(const [words,button,left] of [['chai 50','Save',/Chai, ₹50/],['no, 60','Change it',/Chai, ₹60/],['undo','Undo',null]]){await page.getByLabel('What is on your mind?').fill(words);assert.equal(await page.locator('#captureSave').textContent(),button);await page.locator('#captureSave').click();if(left){await page.waitForFunction(source=>new RegExp(source).test(document.getElementById('captureLast').textContent),left.source);await fits('what was kept last')}else await page.waitForFunction(()=>!/Chai/.test(document.getElementById('captureLast').textContent))}
 assert.deepEqual(mends,[['POST','/api/money/entries','50'],['POST','/api/money/entries','60'],['DELETE','/api/money/entries/41',undefined],['DELETE','/api/money/entries/42',undefined]]);await page.unroute('**/api/money/entries**');
 await page.getByLabel('What is on your mind?').fill('when did I last talk to Ba?');assert.equal(await page.locator('#captureSave').textContent(),'Ask');await page.locator('#captureSave').click();await page.locator('#captureAnswer .answer-line').waitFor();
 assert.equal(await page.locator('#captureAnswer .answer-line').textContent(),'You last talked to <b>Ba</b> on Sunday, 20 December.');assert.equal(await page.locator('#captureAnswer a').getAttribute('href'),'tel:+919800000000');assert.deepEqual(questions,[{about:'talked',words:'ba'}]);assert.equal(await page.evaluate(()=>captureText.value===''&&capturePreview.hidden&&document.activeElement.className),'answer-line');await fits('answer');
 await page.getByLabel('What is on your mind?').fill('when did I last talk to Zorro?');assert.ok(await page.locator('#captureAnswer').isHidden());await page.locator('#captureSave').click();await page.locator('#captureAnswer').waitFor();assert.match(await page.locator('#captureAnswer').textContent(),/Nothing is written here about zorro yet\./i);await page.locator('#captureAnswer').getByRole('button',{name:'Look everywhere'}).click();await page.locator('dialog[open]').waitFor();await page.keyboard.press('Escape');await page.getByLabel('What is on your mind?').fill('');await page.unroute('**/api/answer**');
 // What is said to be done is marked where it belongs, in one press, and can be taken back. Two that fit are asked about.
 const marked=[],owing=(id,title)=>({id,title,amount:'1240',day:'2027-01-01',already:false});let fits2=[owing(7,'<b>Electricity</b>')];
 await page.route('**/api/answer**',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({about:'done',kind:'paid',items:new URL(route.request().url()).searchParams.get('words')==='zorro'?[]:fits2})}));
 await page.route('**/api/bills/*/payment',route=>{marked.push([new URL(route.request().url()).pathname,route.request().postDataJSON()]);return route.fulfill({contentType:'application/json',body:'{"ok":true}'})});
 // Someone who does not know how to begin touches an example. It is put in the box and nothing is kept yet.
 await page.locator('#captureHow').click();assert.equal(await page.locator('#captureAnswer .answer-try').count(),4);assert.equal(await page.locator('#captureAnswer a[href="tel:112"]').count(),1);assert.ok(await page.locator('#captureHow').isHidden());await page.locator('.answer-try').nth(1).click();
 assert.deepEqual(await page.evaluate(()=>[captureText.value,captureAnswer.hidden,captureList.querySelectorAll('li').length,document.activeElement.id]),['Vegetables 120 and milk 60',true,2,'captureText']);await page.getByLabel('What is on your mind?').fill('');
 const mind=page.getByLabel('What is on your mind?'),told2=page.locator('#captureAnswer');await mind.fill('light bill bhari didhu');assert.equal(await page.locator('#captureSave').textContent(),'Mark it done');assert.deepEqual(marked,[],'Writing it marks nothing');
 await page.locator('#captureSave').click();await told2.locator('.answer-line').waitFor();assert.equal(await told2.locator('.answer-line').textContent(),'<b>Electricity</b> is paid.');assert.equal(await told2.locator('b').count(),0);await fits('deed marked');
 await told2.getByRole('button',{name:'Undo',exact:true}).click();await told2.getByText('It is as it was before.',{exact:true}).waitFor();assert.deepEqual(marked,[['/api/bills/7/payment',{due_date:'2027-01-01',paid:true}],['/api/bills/7/payment',{due_date:'2027-01-01',paid:false}]]);
 fits2=[owing(7,'Electricity'),owing(8,'School fees')];await mind.fill('paid the bill');await page.locator('#captureSave').click();await told2.getByText('Which one?',{exact:true}).waitFor();assert.equal(marked.length,2,'Nothing is marked before it is chosen');await told2.getByRole('button',{name:/^School fees/}).click();await told2.getByText('School fees is paid.',{exact:true}).waitFor();assert.equal(marked[2][0],'/api/bills/8/payment');
 // Two things in one breath: both are marked, and what fits nothing stays in the box.
 fits2=[owing(7,'Electricity')];await mind.fill('paid the light bill, paid the zorro bill, paid the rent');await page.locator('#captureSave').click();await told2.getByText('2 things are marked.',{exact:true}).waitFor();assert.equal(marked.length,5);assert.equal(await mind.inputValue(),'paid the zorro bill');await fits('deeds marked');
 await told2.getByRole('button',{name:'Undo',exact:true}).click();await told2.getByText('It is as it was before.',{exact:true}).waitFor();assert.deepEqual(marked.slice(5).map(one=>one[1].paid),[false,false]);marked.length=3;
 await mind.fill('paid the zorro bill');assert.ok(await told2.isHidden());await page.locator('#captureSave').click();await page.waitForFunction(()=>document.getElementById('captureSave').textContent==='Save');assert.equal(await mind.inputValue(),'paid the zorro bill','Words that fit nothing stay, to be saved');assert.equal(marked.length,3);
 await mind.fill('');await page.unroute('**/api/answer**');await page.unroute('**/api/bills/*/payment');
 // A birthday goes beside the name that is already there; a heavy line becomes a page; pay that came is not spent.
 const wrote=[],keep=route=>{const ask=route.request();if(ask.method()==='GET')return route.fallback();wrote.push([ask.method(),new URL(ask.url()).pathname,ask.postDataJSON()]);return route.fulfill({status:201,contentType:'application/json',body:'{"person":{},"entry":{}}'})},doors=['**/api/people**','**/api/people/**','**/api/journal','**/api/money/entries'];for(const door of doors)await page.route(door,keep);
 for(const words of ['Ba no birthday 14 March','Nani no birthday 2 May','aaj mood bahut kharab hai','salary aavi 25000','lecture tomorrow 9 to 11 am']){await page.getByLabel('What is on your mind?').fill(words);if(words.startsWith('lecture')){assert.match(await page.locator('#captureDetail').textContent(),/9:00.am – 11:00.am/);break}await fits('capture '+words);await page.locator('#captureSave').click();await page.waitForFunction(()=>captureText.value===''&&capturePreview.hidden)}
 assert.deepEqual(wrote.map(([method,path])=>method+' '+path),['PATCH /api/people/1','POST /api/people','POST /api/journal','POST /api/money/entries']);assert.deepEqual(wrote[0][2],{birthday:'03-14'});assert.equal(wrote[1][2].name,'Nani');assert.equal(wrote[1][2].birthday,'05-02');assert.equal(wrote[2][2].content,'aaj mood bahut kharab hai');assert.equal(wrote[3][2].kind,'came');
 for(const door of doors)await page.unroute(door,keep);
 // In January the whole year is one press away.
 await page.evaluate(()=>{localStorage.removeItem('swasthi-hushed');SaathiHub.renderToday({tasks:[],day:[],stars:[],noticed:[{kind:'turned'}]})});await page.getByRole('button',{name:'See the whole year'}).click();await page.waitForFunction(()=>document.activeElement?.id==='yearTitle');await page.evaluate(()=>openView('overview'));await page.waitForFunction(()=>yearSky.hidden&&!weekSky.hidden);
 // A question is looked for and nothing is saved.
 await page.getByLabel('What is on your mind?').fill('passport kya che?');assert.equal(await page.locator('#captureSave').textContent(),'Ask');assert.equal(await page.locator('#captureKinds [aria-pressed=true]').count(),0);await fits('capture question');
 // Nothing by that name was given a place, so the search opens.
 await page.route('**/api/answer**',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({about:'where',items:[]})}));await page.locator('#captureSave').click();await page.locator('.hub-result').first().waitFor();await page.unroute('**/api/answer**');assert.equal(await page.locator('dialog[open] input[type=search]').inputValue(),'passport kya che?');await page.keyboard.press('Escape');
 await page.locator('[data-kind=task]').click();assert.equal(await page.locator('#captureSave').textContent(),'Save');
 // A question about a day or about spending is answered in place, and the answer leads to its page.
 const posted=[];page.on('request',call=>{if(call.method()!=='GET'&&/api.(tasks|meetings|quick|notes)/.test(call.url()))posted.push(call.url())});
 await page.getByLabel('What is on your mind?').fill('aa mahine ketla kharchya');assert.equal(await page.locator('#captureDetail').textContent(),'Swasthi will answer from what you wrote.');await page.route('**/api/answer**',route=>{const q=new URL(route.request().url()).searchParams;return route.fulfill({contentType:'application/json',body:JSON.stringify(q.get('about')==='day'?{about:'day',day:q.get('from'),items:[]}:{about:'spent',amount:'640',many:2,bills:'299',items:[{title:'Petrol',amount:'600'},{title:'tea',amount:'40'}]})})});await page.locator('#captureSave').click();await page.locator('.answer-line').waitFor();assert.equal(await page.locator('.answer-line').textContent(),'This month: ₹640 was spent.');assert.deepEqual(await page.locator('.answer-more li').allTextContents(),['Petrol: ₹600','tea: ₹40','Bills paid: ₹299']);await fits('spent answer');await page.getByRole('button',{name:'Open Money',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.nav button[aria-current]')?.dataset.view==='money');await page.evaluate(()=>openView('overview'));
 await page.getByLabel('What is on your mind?').fill('what do I have tomorrow?');await fits('capture day question');const day=await page.evaluate(()=>{const at=new Date(SaathiClock.input(new Date()).slice(0,10)+'T00:00Z');at.setUTCDate(at.getUTCDate()+1);return at.toISOString().slice(0,10)});
 await page.locator('#captureSave').click();await page.getByRole('button',{name:'Open Calendar',exact:true}).click();await page.unroute('**/api/answer**');await page.waitForFunction(day=>document.querySelector('.nav button[aria-current]')?.dataset.view==='calendar'&&document.querySelector('#monthDays .chosen')?.dataset.date===day,day);await fits('day opened');assert.deepEqual(posted,[]);await page.evaluate(()=>openView('overview'));
 await page.getByLabel('What is on your mind?').fill('I want to die');assert.equal(await page.locator('#captureCare a').getAttribute('href'),'tel:14416');assert.ok(await page.locator('#captureCare').isVisible());await page.getByLabel('What is on your mind?').fill('ghar ma aag lagi che');assert.equal(await page.locator('#captureUrgent a').getAttribute('href'),'tel:112');assert.ok(await page.locator('#captureUrgent').isVisible()&&!await page.locator('#captureCare').isVisible());await page.getByLabel('What is on your mind?').fill('I want to die');
 await page.evaluate(()=>{journalContent.value='mare jivvu nathi';journalContent.dispatchEvent(new Event('input',{bubbles:true}))});assert.equal(await page.evaluate(()=>journalCare.hidden),false);await page.evaluate(()=>{journalContent.value='Good day';journalContent.dispatchEvent(new Event('input',{bubbles:true}))});assert.equal(await page.evaluate(()=>journalCare.hidden),true);
 await page.getByLabel('What is on your mind?').fill('');await page.unroute('**/api/meetings');
 // Closing the day: one unfinished item, one decision, then a clear end.
 let closed=false,moved=null;
 await page.route('**/api/tasks/1',route=>{moved=route.request().postDataJSON();closed=true;return route.fulfill({contentType:'application/json',body:'{"task":{}}'})});
 await page.route('**/api/workspace/today',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({tasks:closed?[]:[{id:1,title:'Lab file',due_at:'2027-01-05T11:00:00Z',completed:false}],day:[],stars:[{id:21,today:true}],open_tasks:1,revision_due:0})}));
 await page.clock.setFixedTime(new Date('2027-01-05T15:00:00Z'));
 await page.evaluate(()=>loadWorkspaceSections(workspaceSections.filter(item=>item.key==='today')));
 await page.locator('#dayBrief').getByRole('button',{name:'Close the day'}).click();
 assert.match(await page.locator('#dayBrief').textContent(),/Lab file is still open/);await fits('closing the day');
 await page.locator('#dayBrief').getByRole('button',{name:'Move to tomorrow'}).click();
 await page.locator('#dayBrief').getByText('That is enough for today.').waitFor();
 assert.deepEqual(moved,{due_at:'2027-01-06T11:00:00.000Z'},'The task keeps its time and moves one day');
 assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Good night','Focus follows the last step');
 await page.locator('#dayBrief').getByRole('button',{name:'Back to today'}).click();
 assert.match(await page.locator('#dayBrief').textContent(),/The day is done.*One thing finished today/);
 await page.unroute('**/api/tasks/1');await page.unroute('**/api/workspace/today');await page.clock.setSystemTime(new Date());
 await page.evaluate(()=>openView('tasks'));
 // A week laid out: nothing moves before the yes, a touch changes the day, and Undo sends back what was there.
 const laid=[],weekOf=Array.from({length:7},(_,n)=>({day:new Date(Date.now()+n*864e5+198e5).toISOString().slice(0,10),room:n===2?0:2,why:n===2?'trip':null,hours:['10:00','17:00'],items:n===1?[{title:'Dentist',time:'17:00',kind:'meeting'}]:[]}));
 await page.route('**/api/week/lay',route=>{if(route.request().method()==='POST'){laid.push(route.request().postDataJSON().moves);return route.fulfill({contentType:'application/json',body:JSON.stringify({before:laid.at(-1).map(one=>({id:one.id,due_at:null}))})})}return route.fulfill({contentType:'application/json',body:JSON.stringify({days:weekOf,tasks:[{id:71,title:'Return the library book',late:true,high:false,day:weekOf[0].day,time:'10:00'},{id:72,title:'Call the plumber',late:false,high:true,day:weekOf[1].day,time:'10:00'},{id:73,title:'Sort the photos',late:false,high:false,day:null,time:null}]})})});
 await page.evaluate(()=>SaathiHub.layWeek());const layer=page.locator('#weekLay');await layer.getByText('You are travelling.',{exact:true}).waitFor();assert.equal(await layer.locator('.week-step').count(),7);assert.equal(laid.length,0);await fits('week laid out');
 await layer.getByRole('button',{name:/^Return the library book/}).click();await layer.locator('.week-days button').nth(1).click();assert.equal(await layer.locator('.week-step').nth(1).locator('.week-lamp').count(),2);await layer.getByRole('button',{name:/^Call the plumber/}).click();await layer.getByRole('button',{name:'Let it wait',exact:true}).click();assert.equal(await layer.locator('.week-water .week-lamp').count(),2);
 await layer.getByRole('button',{name:'Give it its day',exact:true}).click();await layer.getByText('It has its day now.',{exact:true}).waitFor();assert.deepEqual(laid[0].map(one=>one.id),[71]);assert.ok(laid[0][0].due_at.startsWith(weekOf[1].day),'The day that was touched is the day that is kept');
 await layer.getByRole('button',{name:'Undo',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#weekLay').open);assert.deepEqual(laid[1],[{id:71,due_at:null}]);await page.unroute('**/api/week/lay');
 // A paper: it is read only after it is chosen, and only what stays ticked is kept.
 const told3=[];await page.route('**/api/photo',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({paper:'bill',things:[{kind:'bill',title:'Torrent Power',day:weekOf[6].day,until:null,time:null,amount:'1240',out_of:null,quantity:null,weekdays:[],sure:true},{kind:'spent',title:'Medical store',day:null,until:null,time:null,amount:null,out_of:null,quantity:null,weekdays:[],sure:false}]})}));await page.route('**/api/bills',route=>{if(route.request().method()!=='POST')return route.fallback();told3.push(route.request().postDataJSON());return route.fulfill({status:201,contentType:'application/json',body:'{"bill":{"id":5}}'})});
 await page.evaluate(()=>openView('overview'));await page.locator('#capturePhoto').click();const paper=page.locator('#paperSheet');await paper.locator('input[type=file]').last().setInputFiles({name:'bill.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4')});await paper.getByText('This is what I read',{exact:true}).waitFor();await fits('paper read');
 assert.equal(told3.length,0);await paper.getByRole('button',{name:/^Keep/}).click();await page.waitForFunction(()=>!document.querySelector('#paperSheet').open);assert.deepEqual([told3.length,told3[0].title,String(told3[0].amount)],[1,'Torrent Power','1240']);await page.unroute('**/api/photo');await page.unroute('**/api/bills');await page.evaluate(()=>openView('tasks'));
 assert.equal(await page.locator('#taskEditor').getAttribute('open'),null,'Saved tasks lead before the editor is requested');
 await page.locator('#taskAdd').click();
 assert.ok(await page.locator('#taskEditor').evaluate(editor=>editor.open),'Add task expands the actual editor');
 await page.locator('#taskTitle').fill('Unsaved study step');
 await page.keyboard.press('Escape');
 await page.locator('#taskAdd').click();
 assert.equal(await page.locator('#taskTitle').inputValue(),'Unsaved study step','Closing the sheet keeps its exact unsaved draft');
 await page.locator('#taskTitle').fill('');
 await page.keyboard.press('Escape');assert.ok(await page.locator('#taskList .band').count()>0,'Tasks are grouped by when they happen');
 await page.evaluate(()=>openView('habits'));await page.locator('#habitAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'habitEditName');await fits('habit sentence');await page.keyboard.press('Escape');
 await page.evaluate(()=>openView('reminders'));await page.locator('#reminderAdd').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'reminderTitle');await fits('reminder sentence');await page.keyboard.press('Escape');
 for(const theme of ['light','dark']){
  await page.evaluate(theme=>SaathiTheme.apply(theme),theme);
  for(const view of views){
   await page.evaluate(view=>openView(view),view);
   await page.waitForFunction(()=>!state.sectionRequests?.size&&!state.failedTool);
   await fits(`${theme}/${view}`);
   if(view==='overview'){
    assert.ok(await contrast('#todayFocusStart')>=4.5,`${theme} focus action remains readable`);
    const complete=await page.locator('.hub-task-complete').first().boundingBox();
    assert.ok(complete.width>=44&&complete.height>=44,'Completing a task has a distinct full-size touch target');
   }
   if(view==='tasks'){
    await page.locator('#taskAdd').click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),'taskTitle','Add task focuses the actual planner form');await page.keyboard.press('Escape');
    if(width<=780)assert.equal(await page.locator('.workspace-bottom-nav [data-open="tasks"]').getAttribute('aria-current'),'page','Mobile navigation follows the active planner');
   }
   if(view==='healer')assert.ok(await contrast('#careActs .sky-primary')>=4.5,`${theme} Care action text remains readable`);
   if(theme==='light')await capture(view);
  }
  await page.evaluate(()=>SaathiWorkspace.openNote(3));
  const notes=page.locator('.quick-notes-dialog[open]');
  await page.waitForFunction(()=>!document.querySelector('[data-qn="title"]').disabled);
  await notes.locator('.qn-more>summary').click();
  assert.ok(await notes.locator('[data-qn="exportpdf"]').isVisible(),'Occasional note actions remain reachable in their named menu');
  await notes.locator('.qn-more>summary').click();
  await notes.locator('[data-qn="content"]').fill('Electric potential is energy per unit charge. V = U / q.');
  await notes.locator('[data-qn="save"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-qn="status"]').textContent==='Saved to your account.');
  await capture(`${theme}-notes`);
  const bounds=await notes.evaluate(node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight}});
  assert.ok(bounds.left>=0&&bounds.right<=bounds.width+1&&bounds.bottom<=bounds.height+1,`${theme} notes stays inside the viewport`);
  const perched=await notes.evaluate(node=>{const rows=[...node.querySelectorAll('.qn-note')];return {rows:rows.length,on:rows.every(row=>{const bird=row.querySelector('.bird').getBoundingClientRect(),perch=row.querySelector('.qn-perch').getBoundingClientRect();return bird.left>=perch.left&&bird.right<=perch.right&&Math.abs(bird.bottom-perch.bottom)<9}),count:node.querySelector('[data-qn=counter]').hidden}});
  assert.ok(perched.rows&&perched.on&&perched.count,'Every note is a bird on its wire '+JSON.stringify(perched));
  await page.keyboard.press('Escape');
  await page.evaluate(()=>SaathiWorkspace.openNote(3));
  assert.equal(await notes.locator('[data-qn="content"]').inputValue(),'Electric potential is energy per unit charge. V = U / q.','Notes reopen from the persisted fixture read');
  await page.keyboard.press('Escape');
  await page.goto(base+'/dashboard?mindmap=62#mindmaps');
  await page.locator('.mm-node:not(.root) .mm-title').waitFor();
  const mapContrast=await contrast('.mindmap-toolbar button');
  await capture(`${theme}-saved-map`);
  assert.ok(mapContrast>=4.5,`${theme} mindmap controls have readable contrast: ${mapContrast.toFixed(2)}:1`);
  const titleContrast=await contrast('.mm-node:not(.root) .mm-title');
  assert.ok(titleContrast>=4.5,`${theme} map branch text remains readable: ${titleContrast.toFixed(2)}:1`);
  assert.ok(await contrast('#mindmapViewerWrap .sky-primary')>=4.5,`${theme} way back remains readable`);
  if(width===1280)console.log(`Map contrast ${theme}: controls ${mapContrast.toFixed(2)}:1; branch ${titleContrast.toFixed(2)}:1`);
 }
 for(const language of ['en','gu','hi']){
  await page.goto(base+'/dashboard#account');
  await page.locator('#languageSelect').selectOption(language);
  await page.waitForFunction(language=>document.documentElement.lang===language,language);
  await page.goto(base+'/dashboard');
  await page.locator('#todayFocusStart:not([disabled])').waitFor();
  if(language!=='en')assert.notEqual(await page.locator('#todayNext').textContent(),'If you do one thing','New dashboard labels follow the saved language');
  await page.evaluate(()=>SaathiWorkspace.openNotes());
  assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'TEXTAREA','Opening Notes does not request a typing keyboard');
  if(language!=='en')assert.notEqual(await page.locator('#quickNotesTitle').textContent(),'Your notes','Notes heading follows the saved language');
  if(language!=='en'){await page.waitForTimeout(400);assert.doesNotMatch(await page.locator('#quickNotesTitle').locator('xpath=ancestor::dialog').evaluate(box=>[...box.querySelectorAll('.qn-status,.qn-empty,button,label')].map(el=>el.innerText).join(' ')),/saved|notes/i,'Notes leave no English behind')}
  await page.keyboard.press('Escape');
  if(language!=='en'){await page.goto(base+'/chat');await page.waitForFunction(()=>state.ready);await page.evaluate(()=>showTitle('New conversation'));await page.waitForFunction(()=>document.getElementById('chatTitle').textContent!=='New conversation');await page.evaluate(()=>showTitle('My New conversation'));assert.equal(await page.locator('#chatTitle').textContent(),'My New conversation','A title the person wrote is left alone')}
  await page.goto(base+'/chat?conversation=7');
  await page.locator('.message.assistant .message-content').waitFor();
  for(const theme of ['light','dark']){
   await page.evaluate(theme=>SaathiTheme.apply(theme),theme);
   await fits(`${language}/${theme}/chat`);
   assert.ok(await contrast('.message.assistant .message-content')>=4.5,`${language}/${theme} assistant text remains readable on the open conversation surface`);
   const controls=await page.evaluate(()=>{
    const selector=document.querySelector('#chatMode'),context=document.querySelector('.composer-toolbar>.message-tool');
    const style=getComputedStyle(selector),r=selector.getBoundingClientRect(),c=context.getBoundingClientRect();
    return {modeWidth:r.width,modeHeight:r.height,font:parseFloat(style.fontSize),contextHeight:c.height,contextVisible:getComputedStyle(context).fontSize!=='0px',overlap:r.left<c.right&&c.left<r.right&&r.top<c.bottom&&c.top<r.bottom};
   });
   assert.ok(controls.font>=14&&controls.modeWidth>=120,`${language} mode name has room to read: ${JSON.stringify(controls)}`);
   assert.ok(controls.modeHeight>=44&&controls.contextHeight>=44&&controls.contextVisible&&!controls.overlap,'Mode and context are named, separate touch targets');
   await capture(`${language}-${theme}-chat`);
  }
  await page.evaluate(()=>{state.attachmentLimits.remaining_today=0;attachmentMeta()});
  assert.ok(await page.locator('#uploadLimitsDetails').evaluate(details=>details.open),'Exhausted upload quota reveals its limits instead of hiding the explanation');
  assert.ok(await page.locator('#attachButton').isDisabled(),'Exhausted uploads remain disabled');
  await page.locator('#chatInput').fill('A text-only question');
  assert.ok(await page.locator('#sendButton').isEnabled(),'Upload exhaustion still permits an ordinary text draft');
  await page.locator('#chatInput').fill('');
  await page.evaluate(()=>{state.attachmentLimits.remaining_today=5;attachmentMeta();document.getElementById('uploadLimitsDetails').open=false});
  for(const theme of ['light','dark']){
   await page.evaluate(theme=>SaathiTheme.apply(theme),theme);
   const savedMessages=await page.evaluate(()=>state.messages);
   await page.evaluate(()=>renderChatLoading());
   await page.waitForFunction(()=>document.querySelector('.chat-placeholder p').textContent===SaathiI18n.t('Loading conversation…'));
   assert.ok(await page.locator('.chat-placeholder').isVisible(),'Loading state includes a visible native label');
   await page.evaluate(()=>{state.messages=[];renderMessages()});
   await fits(`${language}/empty-chat`);
   assert.equal(await page.locator('.prompts>.prompt').count(),3);
   assert.equal(await page.locator('.prompt-secondary>.prompt:visible').count(),2,'Secondary starting points remain reachable on mobile');
   if(language!=='en')assert.equal(await page.locator('.empty h2').evaluate(heading=>getComputedStyle(heading).letterSpacing),'normal','Native headings retain script shaping rather than Latin tracking');
   const welcome=await page.evaluate(()=>{
    const composer=document.querySelector('#composer').getBoundingClientRect(),prompts=document.querySelector('.prompts').getBoundingClientRect(),last=document.querySelector('.prompt-secondary').getBoundingClientRect();
    return {forms:document.querySelectorAll('#composer').length,composerBottom:composer.bottom,promptsTop:prompts.top,lastBottom:last.bottom,height:innerHeight};
   });
   assert.equal(welcome.forms,1,'Empty chat retains one actual composer');
   assert.ok(welcome.composerBottom<=welcome.promptsTop&&welcome.lastBottom<=welcome.height,`Composer precedes reachable starting points: ${JSON.stringify(welcome)}`);
   await capture(`${language}-${theme}-empty-chat`);
   await page.locator('.prompts>.prompt').first().click();
   const starter=await page.locator('#chatInput').inputValue();
   assert.ok(starter.length>0,'Starting point prepares a draft without sending it');
   const mode=await page.locator('#chatMode').inputValue();
   const recovered=await page.evaluate(()=>SaathiRecovery.getDraft('chat',state.activeId));
   assert.equal(recovered.content,starter,'A prepared starting point is persisted before leaving the page');
   assert.equal(recovered.mode,mode,'Starting-point recovery retains the selected mode');
   assert.equal(recovered.request_id,null,'A new starting point cannot reuse an earlier failed request ID');
   await page.locator('[data-start-prompt="Talk it through"]').click();
   assert.equal(await page.locator('#chatInput').inputValue(),starter,'Another starting point cannot overwrite an existing draft');
   assert.equal(await page.locator('#chatMode').inputValue(),mode,'A protected draft also retains its mode');
   await page.locator('#chatInput').fill('');
   await page.locator('[data-start-prompt="Talk it through"]').click();
   assert.ok(await page.locator('#chatMode').inputValue(),'Starting points cannot select a mode missing from the account');
   for(const prompt of await page.locator('[data-start-prompt]').all()){
    await page.locator('#chatInput').fill('');
    await prompt.click();
    assert.ok((await page.locator('#chatInput').inputValue()).trim(),'Every starting point prepares a usable draft');
   }
   await page.locator('#chatInput').fill('');
   await page.evaluate(messages=>{state.messages=messages;renderMessages()},savedMessages);
  }
 }
 if(width<=390){
  await page.setViewportSize({width,height:520});
  await page.waitForFunction(()=>document.querySelector('#sendButton').getBoundingClientRect().bottom<=innerHeight);
  await fits('Short mobile viewport');
  const visible=await page.evaluate(()=>{const message=document.querySelector('#messages').getBoundingClientRect(),send=document.querySelector('#sendButton').getBoundingClientRect();return {messageHeight:message.height,bottom:send.bottom,height:innerHeight}});
  if(artifacts)await page.screenshot({path:path.join(artifacts,`${width}-short-chat.png`),animations:'disabled'});
  assert.ok(visible.messageHeight>=140&&visible.bottom<=visible.height,'A short mobile viewport keeps the conversation and Send visible: '+JSON.stringify(visible));
  await page.setViewportSize({width,height:900});
 }
 await page.evaluate(()=>{SaathiTheme.apply('light');return SaathiI18n.setLanguage('en')});
 await require('./notes_mobile.cjs')(page,width,base,true);
 await require('./notes_mobile.cjs')(page,width,base);
 await require('./chat_keyboard_ui.cjs')(page,width,base);
 await require('./mobile_viewport_ui.cjs')(page,width,base);
 console.log(`PASS: UI ${width}px, 13 workspace views, light/dark map contrast, EN/GU/HI chat, short mobile viewport`);
};
