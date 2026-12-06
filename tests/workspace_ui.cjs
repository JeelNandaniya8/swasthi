// Visual regressions use the same isolated API fixtures as the core browser suite.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function reviewUI(page,width,base){
 const views=['overview','tasks','reminders','habits','journal','checkins','memory','family','study','healer','mocktests','mindmaps','account'];
 const artifacts=process.env.SAATHI_UI_ARTIFACTS;
 if(artifacts)fs.mkdirSync(artifacts,{recursive:true});
 await page.emulateMedia({reducedMotion:'reduce'});
 async function capture(name){if(artifacts&&([1280,360].includes(width)||(/(?:homepage|dashboard)-v3/.test(name)&&[768,390,320].includes(width)))){await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});await page.screenshot({path:path.join(artifacts,`${width}-${name}.png`),fullPage:!name.includes('notes')&&!/(?:homepage|dashboard)-v3/.test(name),animations:'disabled'})}}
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

 // Actual dashboard entrypoint: OS preference, real controls and same-origin landing choice.
 async function assertAppearance(theme){
  await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
  const expected=theme==='dark'?['#101622','#192232','#141d2d','#f2f5fc']:['#fbfaf6','#fff','#efeee9','#191b18'];
  const actual=await page.evaluate(()=>{const s=getComputedStyle(document.body);return ['--canvas','--paper','--side','--ink'].map(k=>s.getPropertyValue(k).trim())});
  assert.deepEqual(actual,expected,'Dashboard uses the landing palette in '+theme);
  assert.equal(await page.locator('#themeButton').getAttribute('aria-pressed'),String(theme==='dark'));
  assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),theme);
  assert.ok(await page.locator('#themeButton .theme-'+(theme==='dark'?'sun':'moon')).isVisible(),'Appearance action has a distinct visible icon');
  assert.ok(!await page.locator('#themeButton .theme-'+(theme==='dark'?'moon':'sun')).isVisible());
  const surfaces=await page.evaluate(()=>['.workspace-header','.today-layout','.today-plan','.focus-card'].map(s=>getComputedStyle(document.querySelector(s)).backgroundColor));
  const paper=theme==='dark'?'rgb(25, 34, 50)':'rgb(255, 255, 255)';
  assert.deepEqual(surfaces,[paper,paper,'rgba(0, 0, 0, 0)','rgba(0, 0, 0, 0)'],'One paper daily section, no isolated focus or plan boxes');
  // Force a synchronous style read of root and body in one browser task.
  // No retries or sleep waiting for the expected paint: a stale canvas is a failure.
  const snapshot=await page.evaluate(()=>{
   const painted=Object.fromEntries(['html','body','.shell','.main','.content','.workspace-header','.topbar','.hero-panel.workspace-hero','.focus-card','.today-layout','.today-plan','.today-reminder','.today-conversation'].map(selector=>{
    const css=getComputedStyle(document.querySelector(selector));return [selector,{color:css.backgroundColor,image:css.backgroundImage,canvas:css.getPropertyValue('--canvas').trim(),transition:css.transitionProperty}];
   }));
   return {theme:document.documentElement.dataset.theme,painted};
  });
  const painted=snapshot.painted;
  const canvas=theme==='dark'?'rgb(16, 22, 34)':'rgb(251, 250, 246)',clear='rgba(0, 0, 0, 0)';
  assert.equal(snapshot.theme,theme,'Theme and canvas read in the same task');
  for(const selector of ['html','body']){
   assert.equal(painted[selector].canvas,expected[0],selector+' resolved canvas token '+JSON.stringify(snapshot));
   assert.equal(painted[selector].color,canvas,selector+' actual canvas '+JSON.stringify(snapshot));
  }
  assert.equal(painted.html.image,'none','Root has no legacy image');
  assert.equal(painted.html.transition,'none','Root paint never animates between themes');
  assert.ok(painted.body.image.includes(theme==='dark'?'rgba(100, 126, 216, 0.12)':'rgba(223, 204, 150, 0.2)'),theme+' landing glow');
  for(const selector of ['.shell','.main','.content','.topbar','.hero-panel.workspace-hero','.focus-card','.today-plan','.today-reminder','.today-conversation']){
   assert.equal(painted[selector].color,clear,selector+' blends into the landing canvas/sheet');
   assert.equal(painted[selector].image,'none',selector+' has no legacy gradient');
  }
  for(const selector of ['.workspace-header','.today-layout'])assert.equal(painted[selector].color,paper,selector+' actual paper');
  await fits(theme+' actual dashboard');
 }
 async function assertPaintedPalette(theme,scope){
  const bad=await page.evaluate(({theme,scope})=>{
   const legacy=new Set(['rgb(21, 23, 19)','rgb(29, 32, 27)','rgb(17, 19, 15)','rgb(32, 34, 31)','rgb(41, 44, 39)','rgb(27, 30, 26)','rgb(50, 54, 47)','rgb(43, 43, 43)','rgb(28, 32, 27)','rgb(37, 42, 35)','rgb(25, 29, 24)','rgb(32, 36, 31)']);
   return [...document.querySelectorAll(scope)].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').flatMap(el=>{const css=getComputedStyle(el);const colors=[css.backgroundColor,...(css.backgroundImage.match(/rgb\([^)]*\)/g)||[])];return colors.some(color=>legacy.has(color))?[{element:el.id||String(el.className),background:css.backgroundColor,image:css.backgroundImage}]:[]});
  },{theme,scope});
  assert.deepEqual(bad,[],theme+' visible legacy charcoal surfaces');
 }
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 await page.goto(base+'/dashboard');
 await page.locator('#todayTasks .hub-task-title').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('saathi-theme')),null,'Fresh context starts with system preference');
 await assertAppearance('dark');
 await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
 await assertAppearance('light');
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 await assertAppearance('dark');
 await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
 await assertAppearance('light');
 assert.equal(await page.evaluate(()=>localStorage.getItem('saathi-theme')),null,'System changes do not create an explicit choice');
 await page.locator('#themeButton').focus();
 await page.keyboard.press('Enter');
 await assertAppearance('dark');
 assert.equal(await page.evaluate(()=>localStorage.getItem('saathi-theme')),'dark');
 await page.reload();
 await page.locator('#todayTasks .hub-task-title').waitFor();
 await assertAppearance('dark');
 await page.evaluate(()=>openView('account'));
 await page.locator('#accountThemeButton').click();
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 assert.equal(await page.evaluate(()=>localStorage.getItem('saathi-theme')),'light');
 await page.goto(base+'/');
 await page.locator('[data-theme-action]').first().click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('saathi-theme')),'dark','Public theme choice uses the same key');
 await page.goto(base+'/dashboard');
 await page.locator('#todayTasks .hub-task-title').waitFor();
 await assertAppearance('dark');
 await page.locator('#themeButton').click();
 await assertAppearance('light');
 console.log('PASS: actual dashboard system theme, keyboard toggle, reload, Account toggle, shared landing preference '+width+'px');

 // The exact public homepage and signed-in dashboard are captured at the same viewport.
 // Only synthetic ordinary task/reminder and bootstrap responses are substituted for these images.
 if(artifacts){
  const tasks=[{id:1,title:'Prepare bag',details:'',priority:'medium',completed:false,due_at:null},{id:2,title:'Plan the weekend',details:'',priority:'low',completed:false,due_at:null}];
  const reminder={id:1,title:'Water plants',note:'',active:true,recurrence:'daily',next_run_at:'2027-01-02T12:00:00Z',email_enabled:false};
  const sample={
   '/api/me':{user:{id:1,name:'Alex Morgan',username:'fixture',email:'fixture@example.test',plan:'free',timezone:'Asia/Kolkata',language:'en'},csrf_token:'fixture'},
   '/api/workspace/today':{tasks,revision_due:0,recent_chat:{id:7,title:'Weekend plans'}},
   '/api/overview':{pending_tasks:2,conversations:1,active_reminders:1,active_memories:0,next_reminder:reminder},
   '/api/tasks':{tasks},'/api/reminders':{reminders:[reminder]}
  };
  const routePattern=/\/api\/(me|workspace\/today|overview|tasks|reminders)(\?.*)?$/;
  const fixtureRoute=async route=>{assert.equal(route.request().method(),'GET','Comparison is read-only');const url=new URL(route.request().url());assert.equal(url.origin,base,'Comparison stays on the synthetic origin');const pathname=url.pathname;return route.fulfill({contentType:'application/json',body:JSON.stringify(sample[pathname])})};
  await page.route(routePattern,fixtureRoute);
  try{
   for(const theme of ['light','dark']){
    await page.goto(base+'/');
    await page.locator('#heroH1').waitFor();
    if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('[data-theme-action]').first().click();
    await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
    await page.evaluate(()=>document.fonts.ready);
    await fits('homepage '+theme);
    // Compare the unchanged homepage after its own theme animation has painted.
    // The dashboard canvas itself must still pass the immediate checks above.
    const homepageCanvas=theme==='dark'?'rgb(16, 22, 34)':'rgb(251, 250, 246)';
    await page.waitForFunction(color=>getComputedStyle(document.body).backgroundColor===color,homepageCanvas,{timeout:2000});
    const homePaint=await page.evaluate(()=>{const body=getComputedStyle(document.body),nav=getComputedStyle(document.querySelector('.nav'));return {canvas:body.backgroundColor,glow:body.backgroundImage,nav:nav.backgroundColor}});
    await capture('homepage-v3-'+theme);
    await page.goto(base+'/dashboard');
    await page.waitForFunction(()=>document.querySelector('#todayFocusTitle')?.textContent==='Prepare bag');
    await page.waitForFunction(()=>document.querySelector('#workspaceStatus').hidden);
    await assertAppearance(theme);
    const dashPaint=await page.evaluate(()=>{const body=getComputedStyle(document.body),nav=getComputedStyle(document.querySelector('.workspace-header'));return {canvas:body.backgroundColor,glow:body.backgroundImage,nav:nav.backgroundColor}});
    assert.equal(dashPaint.canvas,homePaint.canvas,'Homepage and dashboard actual canvas match');
    assert.equal(dashPaint.glow,homePaint.glow,'Homepage and dashboard actual glow match');
    if(theme==='dark')assert.equal(dashPaint.nav,homePaint.nav,'Dark navigation matches homepage');
    await assertPaintedPalette(theme,'body, .shell, .main, .workspace-header, .topbar, .view.active, .view.active *');
    await page.evaluate(()=>document.fonts.ready);
    if(width===1280){
     const primaryNav=await page.locator('.sidebar .nav > button, .sidebar .nav > a, .sidebar .nav-more > summary').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top+r.height/2}}));
     assert.equal(primaryNav.length,5,'All desktop primary actions are available');
     assert.ok(primaryNav.every((item,index)=>Math.abs(item.y-primaryNav[0].y)<=3&&(!index||item.x>primaryNav[index-1].x)),'Desktop nav is one horizontal row');
    }
    const focus=await page.locator('#todayFocusStart').boundingBox(),greeting=await page.locator('#greeting').boundingBox(),sheet=await page.locator('.today-layout').boundingBox();
    assert.ok(focus&&focus.y+focus.height<=900,'Primary next action visible in initial viewport');
    assert.ok(greeting.y<focus.y&&focus.y+focus.height<=sheet.y,'Welcome, action, then daily section');
    assert.ok(await contrast('#todayFocusStart')>=4.5,'Primary contrast');
    await capture('dashboard-v3-comparison-'+theme);
   }
  }finally{await page.unroute(routePattern,fixtureRoute)}
  await page.goto(base+'/dashboard');await page.locator('#todayTasks .hub-task-title').waitFor();
  if(await page.locator('html').getAttribute('data-theme')!=='light')await page.locator('#themeButton').click();
  await assertAppearance('light');
  console.log('PASS: actual homepage and dashboard comparison '+width+'px light/dark');
 }
 // Check actual navigation: desktop primary buttons directly in header; mobile retains drawer and bottom nav.
 if(width>780){
  const geometry=await page.evaluate(()=>{const h=document.querySelector('.workspace-header').getBoundingClientRect(),s=document.querySelector('#sidebar').getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();return {headerBottom:h.bottom,navBottom:s.bottom,mainTop:m.top,position:getComputedStyle(document.querySelector('#sidebar')).position}});
  assert.equal(geometry.position,'static','No persistent desktop rail');
  assert.ok(geometry.navBottom<=geometry.headerBottom+1&&geometry.mainTop>=geometry.headerBottom-1,'Header and content are separate');
  await page.locator('.nav-more>summary').focus();await page.keyboard.press('Enter');
  assert.ok(await page.locator('#moreNavigation').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(!await page.locator('#moreNavigation').isVisible(),'Escape closes secondary menu');
  assert.ok(await page.locator('.nav-more>summary').evaluate(el=>document.activeElement===el));
  await page.locator('.nav > button[data-view="tasks"]').click();
  await page.locator('#tasks.active').waitFor();
  await page.locator('.nav > button[data-view="overview"]').click();
 }else{
  await page.locator('#menuButton').click();
  assert.ok(await page.locator('#sidebar').evaluate(el=>el.classList.contains('open')&&!el.inert));
  assert.ok(await page.locator('main').evaluate(el=>el.inert));
  assert.ok(await page.locator('.topbar').evaluate(el=>el.inert));
  assert.ok(await page.locator('.workspace-bottom-nav').evaluate(el=>el.inert));
  assert.equal(await page.locator('#sidebar').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(239, 238, 233)');
  assert.equal(await page.locator('#scrim').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(16, 22, 34, 0.42)','Mobile drawer overlay uses navy, not charcoal');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#sidebar').evaluate(el=>el.inert));
  assert.ok(await page.locator('.topbar').evaluate(el=>!el.inert));
  assert.ok(await page.locator('.workspace-bottom-nav').evaluate(el=>!el.inert));
  assert.ok(await page.locator('#menuButton').evaluate(el=>document.activeElement===el));
  await page.locator('.workspace-bottom-nav [data-open="tasks"]').click();
  await page.locator('#tasks.active').waitFor();
  await page.locator('.workspace-bottom-nav [data-open="overview"]').click();
 }
 await page.locator('#todayTasks .hub-task-title').waitFor();
 assert.equal(await page.locator('#sidebar .brand img').getAttribute('src'),'/saathi-icon.svg','Dashboard retains the existing Saathi logo');
 assert.equal(await page.locator('#todayFocusTitle').textContent(),'Search','Focus uses the actual returned task');
 if(width>780){
  const focus=await page.locator('.focus-card').boundingBox(),plan=await page.locator('.today-layout').boundingBox();
  assert.ok(Math.abs(focus.width-plan.width)<2&&focus.y+focus.height<=plan.y,'Dashboard focus spans the desk above the returned plan');
 }
 await page.locator('#todayFocusStart').click();
 const focusDialog=page.locator('.hub-dialog[open]');
 await focusDialog.locator('select').first().waitFor();
 await page.waitForFunction(()=>document.querySelector('.hub-dialog select')?.value==='1');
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
 await page.evaluate(()=>openView('tasks'));
 assert.equal(await page.locator('#taskEditor').getAttribute('open'),null,'Saved tasks lead before the editor is requested');
 await page.locator('#tasks .planning-head button').click();
 assert.ok(await page.locator('#taskEditor').evaluate(editor=>editor.open),'Add task expands the actual editor');
 await page.locator('#taskTitle').fill('Unsaved study step');
 await page.locator('#taskEditor>summary').click();
 await page.locator('#tasks .planning-head button').click();
 assert.equal(await page.locator('#taskTitle').inputValue(),'Unsaved study step','Collapsing an editor preserves its exact unsaved draft');
 await page.locator('#taskTitle').fill('');
 for(const theme of ['light','dark']){
  await page.evaluate(theme=>SaathiTheme.apply(theme),theme);
  for(const view of views){
   await page.evaluate(view=>openView(view),view);
   await page.waitForFunction(()=>!state.sectionRequests?.size&&!state.failedTool);
   await fits(`${theme}/${view}`);
   await assertPaintedPalette(theme,'.workspace-header, .view.active, .view.active *');
   if(view==='account')assert.equal(await page.locator('.plan-card').evaluate(el=>getComputedStyle(el).backgroundColor),theme==='dark'?'rgb(25, 34, 50)':'rgb(255, 255, 255)');
   if(view==='overview'){
    assert.ok(await contrast('#todayFocusStart')>=4.5,`${theme} focus action remains readable`);
    const complete=await page.locator('.hub-task-complete').first().boundingBox();
    assert.ok(complete.width>=44&&complete.height>=44,'Completing a task has a distinct full-size touch target');
   }
   if(view==='tasks'){
    await page.locator('#tasks .planning-head button').click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),'taskTitle','Add task focuses the actual planner form');
    if(width<=780)assert.equal(await page.locator('.workspace-bottom-nav [data-open="tasks"]').getAttribute('aria-current'),'page','Mobile navigation follows the active planner');
   }
   if(view==='healer')for(const control of ['#healerConsultBtn','#zenToggleBtn'])assert.ok(await contrast(control)>=4.5,`${theme} Care action text remains readable`);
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
  assert.equal(await notes.evaluate(el=>getComputedStyle(el).backgroundColor),theme==='dark'?'rgb(25, 34, 50)':'rgb(255, 255, 255)');
  await assertPaintedPalette(theme,'.quick-notes-dialog[open], .quick-notes-dialog[open] *');
  await capture(`${theme}-notes`);
  const bounds=await notes.evaluate(node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight}});
  assert.ok(bounds.left>=0&&bounds.right<=bounds.width+1&&bounds.bottom<=bounds.height+1,`${theme} notes stays inside the viewport`);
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
  assert.ok(await contrast('#mindmapViewerWrap button.primary')>=4.5,`${theme} export action remains readable`);
  assert.ok(await page.locator('#mindmapsHistoryList .empty').count(),'Empty map history uses a full-width reading surface');
  if(width===1280)console.log(`Map contrast ${theme}: controls ${mapContrast.toFixed(2)}:1; branch ${titleContrast.toFixed(2)}:1`);
 }
 for(const language of ['en','gu','hi']){
  await page.goto(base+'/dashboard#account');
  await page.locator('#languageSelect').selectOption(language);
  await page.waitForFunction(language=>document.documentElement.lang===language,language);
  await page.goto(base+'/dashboard');
  await page.locator('#todayFocusStart:not([disabled])').waitFor();
  if(language!=='en')assert.notEqual(await page.locator('#focusHeading').textContent(),'Today’s focus','New dashboard labels follow the saved language');

  // Exercise both modes through the actual visible dashboard control in each saved language.
  for(const theme of ['light','dark']){
   if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#themeButton').click();
   await assertAppearance(theme);
   await fits(language+'/'+theme+'/dashboard');
   assert.ok(await contrast('#greeting')>=4.5,language+'/'+theme+' welcome contrast');
   assert.ok(await contrast('#todayFocusStart')>=4.5,language+'/'+theme+' focus action contrast');
   await capture('dashboard-v3-'+language+'-'+theme);
   await page.evaluate(()=>openView('tasks'));
   await page.locator('#tasks .planning-head button').click();
   await fits(language+'/'+theme+'/planner');
   assert.ok(await contrast('#taskTitle')>=4.5,language+'/'+theme+' input contrast');
   await page.evaluate(()=>openView('overview'));
   await page.locator('#todayFocusStart').click();
   await page.locator('.hub-dialog[open] select').first().waitFor();
   await fits(language+'/'+theme+'/focus-dialog');
   assert.equal(await page.locator('.hub-dialog[open]').evaluate(el=>getComputedStyle(el).backgroundColor),theme==='dark'?'rgb(25, 34, 50)':'rgb(255, 255, 255)');
   assert.equal(await page.locator('.hub-dialog[open]').evaluate(el=>getComputedStyle(el,'::backdrop').backgroundColor),'rgba(16, 22, 34, 0.42)','Focus dialog overlay uses navy');
   assert.equal(await page.locator('.hub-dialog[open] select').first().evaluate(el=>getComputedStyle(el).backgroundColor),theme==='dark'?'rgb(16, 22, 34)':'rgb(251, 250, 246)','Dialog input uses the actual canvas');
   await assertPaintedPalette(theme,'.hub-dialog[open], .hub-dialog[open] *');
   assert.ok(await contrast('.hub-dialog[open] select')>=4.5,language+'/'+theme+' dialog input contrast');
   await page.keyboard.press('Escape');
   await page.locator('.hub-dialog[open]').waitFor({state:'detached'});
  }
  await page.evaluate(()=>SaathiWorkspace.openNotes());
  assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'TEXTAREA','Opening Notes does not request a typing keyboard');
  if(language!=='en')assert.notEqual(await page.locator('#quickNotesTitle').textContent(),'Your notes','Notes heading follows the saved language');
  await page.keyboard.press('Escape');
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
