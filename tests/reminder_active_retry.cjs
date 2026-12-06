// Execute the real dashboard functions with an isolated, scripted API; no network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(path.join(__dirname,'..','dashboard.html'),'utf8');
function extract(start,end){
  const a=page.indexOf(start),b=end?page.indexOf(end,a+start.length):page.length;
  assert(a>=0&&b>a,`Missing ${start}`);return page.slice(a,b);
}
const src=extract('function reminderItem(reminder)','function renderReminders()')+
  extract('async function reminderAction(',page.includes('async function deleteReminder(')?'async function deleteReminder(':null);
function element(){return {dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},append(...items){this.children.push(...items)}}}
function fixture(loss){
  const server={id:1,title:'Water plants',note:'',recurrence:'daily',email_enabled:false,
    active:true,active_revision:0,next_run_at:'2027-01-01T18:30:00Z'};
  const state={reminders:[{...server}],overview:{}},calls=[],errors=[];
  let lost=false,writes=0;
  function apply(body){
    calls.push(body);
    if(body.action==='toggle'){server.active=!server.active;server.active_revision++;writes++;return}
    assert.equal(body.action,'set_active');assert.equal(typeof body.active,'boolean');
    assert(Number.isInteger(body.active_revision));
    if(body.active_revision===server.active_revision){server.active=body.active;server.active_revision++;writes++;return}
    if(body.active_revision+1===server.active_revision&&body.active===server.active)return;
    throw Object.assign(Error('Synthetic stale state'),{code:'REMINDER_STATE_CONFLICT'});
  }
  const api=async(url,options)=>{
    assert.equal(url,'/api/reminders/1');
    if(options?.method==='PATCH'){
      apply(JSON.parse(options.body));
      if(loss==='patch'&&!lost){lost=true;throw Error('Synthetic lost PATCH response')}
    }else if(loss==='readback'&&!lost){lost=true;throw Error('Synthetic failed GET')}
    return {reminder:{...server}};
  };
  const item=new Function('document','state','api','formatDate','renderReminders','playChime','toast',src+'\nreturn reminderItem;')(
    {createElement:element},state,api,x=>x,()=>{},()=>{},x=>errors.push(x));
  return {server,state,calls,errors,apply,writes:()=>writes,control:()=>item(state.reminders[0]).children[0]};
}
(async()=>{
  for(const loss of ['patch','readback']){
    const f=fixture(loss),pause=f.control();assert.equal(pause.attributes['aria-label'],'Pause reminder');
    await pause.onclick();assert.equal(f.server.active,false);assert.equal(f.state.reminders[0].active,true);
    await f.control().onclick();assert.deepEqual(f.calls,[{action:'set_active',active:false,active_revision:0},{action:'set_active',active:false,active_revision:0}]);
    assert.equal(f.server.active,false);assert.equal(f.server.active_revision,1);assert.equal(f.writes(),1);
    assert.equal(f.control().attributes['aria-label'],'Resume reminder');console.log('PASS',loss,'same intent, one write');
  }
  const f=fixture('patch'),stale=f.control();await stale.onclick();
  f.apply({action:'set_active',active:true,active_revision:1}); // deliberate Resume in another client
  await stale.onclick();assert.equal(f.server.active,true);assert.equal(f.server.active_revision,2);
  assert.equal(f.writes(),2);assert.equal(f.state.reminders[0].active_revision,2);
  assert.equal(f.control().attributes['aria-label'],'Pause reminder');assert(f.errors.includes('Synthetic stale state'));
  console.log('PASS stale Pause cannot override newer Resume; read-back reconciles');
  const g=fixture(),pause=g.control();await Promise.all([pause.onclick(),pause.onclick()]);
  assert.equal(g.calls.length,1);assert.equal(g.writes(),1);await pause.onclick();assert.equal(g.writes(),1);
  const resume=g.control();await resume.onclick();await resume.onclick();assert.equal(g.server.active,true);assert.equal(g.writes(),2);
  assert.equal(g.server.active_revision,2);console.log('PASS concurrent/repeated Pause and Resume');
})().catch(e=>{console.error(e);process.exitCode=1});
