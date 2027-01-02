// Exercise production UI controllers with a small DOM and stubbed account APIs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.events={};this.disabled=false;this.hidden=false;this.value='';this.checked=false;this.open=false;this._text=''}
 set textContent(v){this._text=String(v);this.children=[]}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')}
 get firstChild(){return {set textContent(v){},textContent:this._text}}
 append(...ns){for(const n of ns){n.parentNode=this;this.children.push(n)}}
 replaceChildren(...ns){this._text='';this.children=[];this.append(...ns)}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,fn){this.events[k]=fn}
 querySelectorAll(selector){const all=this.children.flatMap(x=>[x,...x.querySelectorAll('*')]);if(selector==='*')return all;return all.filter(x=>x.tag===selector)}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null}
 get options(){return this.children}
 showModal(){this.open=true}close(){this.open=false;this.events.close?.()}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this)}
 focus(){this.focused=true}
}
const tick=()=>new Promise(r=>setImmediate(r));
function setup(api){
 const ids=Object.fromEntries(['careSmallStep','careLightenPlan','dailySettings','dailyPreferenceSummary','personaliseWorkspace'].map(id=>[id,new Element()]));
 const body=new Element('body'),document={body,documentElement:{lang:'en'},getElementById:id=>ids[id]||null,createElement:tag=>new Element(tag),querySelector:()=>null};
 const notices=[],opened=[],window={SaathiWorkspace:{openNotes:async()=>opened.push('notes'),openNote:async id=>opened.push(id)},open:()=>{}};
 const ctx={window,document,Intl,Date,Math,location:{hash:''}},options={api,notify:(...args)=>notices.push(args),openView:id=>opened.push(id),confirm:async()=>true,tasks:()=>[],refreshTasks:async()=>{}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('account-clock.js','utf8'),ctx);vm.runInContext(fs.readFileSync('daily-workspace.js','utf8'),ctx);
 return {window,ids,body,controller:window.SaathiDaily,options,notices,opened};
}
const pref={language:'en',goal:'explore',onboarding_done:true,timezone:'Asia/Kolkata',quiet_enabled:false,quiet_start:'22:00',quiet_end:'08:00',notification_mode:'immediate',digest_time:'18:00',celebrations:false};
(async()=>{
 let calls=[];
 const api=async(path,options={})=>{
  calls.push([path,options.method||'GET',JSON.parse(options.body||'{}')]);
  if(path==='/api/workspace/preferences')return {preferences:{...pref}};
  throw Error('Unexpected '+path);
 };
 const e=setup(api);assert.equal(e.controller.allowImmediateAlerts(),false,'No browser alerts before preferences load');
 await e.controller.connect(e.options);assert.equal(e.controller.allowImmediateAlerts(),true);
 const asked=[];e.window.SaathiTools={load:async key=>{asked.push(key)}};e.window.SaathiLighter={connect(options){asked.push(typeof options.api)},balloon(){asked.push('balloon')},match(){asked.push('match')}};
 await e.ids.careLightenPlan.onclick();await e.ids.careSmallStep.onclick();assert.deepEqual(asked,['lighter','function','balloon','lighter','function','match'],'The tools for a hard day load only when they are opened');assert.equal(calls.some(([path])=>path.startsWith('/api/care/')),false);
 const quiet={...pref,quiet_enabled:true};
 assert.equal(e.controller.quietAt(quiet,new Date('2026-09-15T16:30:00Z')),true);
 assert.equal(e.controller.quietAt(quiet,new Date('2026-09-16T02:30:00Z')),false);
 const digest=setup(async()=>({preferences:{...pref,notification_mode:'digest'}}));await digest.controller.connect(digest.options);assert.equal(digest.controller.allowImmediateAlerts(),false,'Daily summary mode suppresses individual in-tab notifications');
 let saved=[];
 const o=setup(async(path,options={})=>{if(options.method==='PATCH'){saved.push(JSON.parse(options.body));return {preferences:{...pref,onboarding_done:true}}}return {preferences:{...pref,onboarding_done:false}}});
 await o.controller.connect(o.options);const welcome=o.body.children.find(x=>x.tag==='dialog'),skip=welcome.querySelectorAll('button').find(x=>x.textContent==='Skip for now');await skip.onclick();
 assert.equal(saved.length,1);assert.equal(saved[0].onboarding_done,true);assert.equal(welcome.open,false);
 // The first meeting: a language, what matters most, and one thing that is kept at once. A question is carried to the box on Today.
 const sent=[],m=setup(async(path,options={})=>{if(options.method==='PATCH'){sent.push(JSON.parse(options.body));return {preferences:{...pref,...JSON.parse(options.body)}}}return {preferences:{...pref,onboarding_done:false}}});
 let kept=0;m.window.SaathiCapture={begin:words=>/\?/.test(words)?null:{items:[{title:'Doctor',line:'Sunday at 5',place:'Meeting'}],keep:async()=>{kept++}},spoken:text=>text,listen:(button,help,said,done)=>{button.hidden=false;button.onclick=()=>{said('Doctor tomorrow at 5');done()};return ()=>{}}};let simple=null;m.window.SaathiSimpleView={apply:on=>{simple=on}};
 await m.controller.connect(m.options);const meet=m.body.children.find(x=>x.tag==='dialog'),press=async word=>{await meet.querySelectorAll('button').find(x=>x.textContent.includes(word)).onclick()};
 await press('Hello');await press('One thing at a time');assert.equal(simple,true);assert.deepEqual([sent[0].goal,sent[0].language,sent[0].onboarding_done],['explore','en',true]);
 const told=meet.querySelector('input');await press('Speak');assert.equal(told.value,'Doctor tomorrow at 5');assert.match(meet.textContent,/Meeting: Sunday at 5/);await press('Keep it');assert.equal(kept,1);assert.match(meet.textContent,/It is kept/);await press('See my day');assert.equal(meet.open,false);assert.equal(m.opened.at(-1),'overview');
 console.log('PASS: lazy tools for a hard day, timezone boundaries, digest suppression and skippable onboarding');
})().catch(error=>{console.error(error);process.exitCode=1});
