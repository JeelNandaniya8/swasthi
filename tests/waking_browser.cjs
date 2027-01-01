/* A sleeping server, in a real browser with the real service worker: its host's own page is never shown, and the page opens by itself. */
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
  let asleep=false,asked=0;const root=path.join(__dirname,'..'),TYPES={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
  const server=http.createServer((request,response)=>{
    const name=new URL(request.url,'http://localhost').pathname;
    if(asleep){if(name==='/api/health')asked++;response.writeHead(200,{'Content-Type':'text/html'});return response.end('<h1>The host is starting this service</h1>')}
    const head={'Server-Timing':'app;dur=1.0','Cache-Control':'no-store'};
    if(name==='/api/health'){response.writeHead(200,{...head,'Content-Type':'application/json'});return response.end('{"status":"ok"}')}
    if(['/','/dashboard','/account','/privacy','/terms','/limitations','/support'].includes(name)){response.writeHead(200,{...head,'Content-Type':'text/html'});return response.end('<title>Real</title><h1>Real '+name+'</h1>')}
    const file=path.join(root,path.basename(name)==='service-worker.js'?'service-worker.js':name);
    if(!file.startsWith(root)||!fs.existsSync(file)){response.writeHead(404,head);return response.end()}
    response.writeHead(200,{...head,'Content-Type':TYPES[path.extname(file)]||'text/plain'});response.end(fs.readFileSync(file));
  });
  await new Promise(done=>server.listen(0,'localhost',done));const home='http://localhost:'+server.address().port,browser=await chromium.launch();
  try{
    const context=await browser.newContext({viewport:{width:320,height:700},locale:'gu-IN'}),page=await context.newPage(),heading=()=>page.locator('h1').textContent();
    await page.goto(home+'/');await page.evaluate(async()=>{await navigator.serviceWorker.register('/service-worker.js');await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(done=>{navigator.serviceWorker.oncontrollerchange=done})});
    asleep=true;
    await page.goto(home+'/');assert.equal(await heading(),'Real /','A public page comes from this device at once');
    for(const place of ['/account','/dashboard#bills']){await page.goto('about:blank');await page.goto(home+place);assert.equal(await heading(),'Swasthi જાગી રહ્યું છે.',place)}
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await page.evaluate(()=>localStorage.getItem('swasthi-was-away')),null,'Waking is not being offline');
    if(process.env.SHOT)await page.screenshot({path:process.env.SHOT});
    await page.waitForTimeout(3500);assert.ok(asked>=2);assert.equal(await heading(),'Swasthi જાગી રહ્યું છે.','The host answering is not Swasthi answering');
    asleep=false;await page.waitForFunction(()=>document.title==='Real');assert.equal(await heading(),'Real /dashboard');assert.equal(page.url(),home+'/dashboard#bills');
    // Words being written are never lost to a reload.
    asleep=true;await page.reload();await page.fill('#awayText','Ba ne phone');asleep=false;await page.waitForFunction(()=>document.getElementById('awayNote').textContent==='Swasthi જાગી ગયું.');assert.equal(await page.inputValue('#awayText'),'Ba ne phone');
    await page.press('#awayText','Enter');await page.locator('#awayAgain').click();await page.waitForFunction(()=>document.title==='Real');assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('swasthi-later'))),['Ba ne phone']);
    console.log('PASS: a sleeping server shows our own page, in the person\'s language, and opens by itself');
  }finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
