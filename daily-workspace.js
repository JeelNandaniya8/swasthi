/* The person's rhythm, a gentle start, and a lighter plan for a hard day. */
(function(){
  'use strict';
  const state={api:null,notify:()=>{},openView:()=>{},prefs:null,ready:false};
  const $=id=>document.getElementById(id);
  function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
  function button(text,action,cls='dw-button'){const n=node('button',text,cls);n.type='button';n.onclick=()=>run(n,action);return n}
  async function run(control,action){if(control.disabled)return;control.disabled=true;try{await action()}catch(error){state.notify(error.message||'Could not connect. Please retry.','error')}finally{if(!control.dataset.keepDisabled)control.disabled=false}}
  function request(path,method,body){return state.api(path,{method,body:body===undefined?undefined:JSON.stringify(body)})}
  function status(box,text){box.replaceChildren(node('p',text,'dw-muted'))}
  function dialog(title,description){
    const d=node('dialog',undefined,'dw-dialog');const head=node('header',undefined,'dw-dialog-head');const h=node('h2',title);h.id='dw-dialog-'+Math.random().toString(36).slice(2);d.setAttribute('aria-labelledby',h.id);
    const close=button('Close',()=>d.close());head.append(h,close);d.append(head,node('p',description,'dw-muted'));document.body.append(d);
    d.addEventListener('close',()=>d.remove());return d;
  }
  function field(label,type,value){const wrap=node('label',label,'dw-field'),input=node('input');input.type=type;input.value=value??'';wrap.append(input);return {wrap,input}}
  function select(label,choices,value){const wrap=node('label',label,'dw-field'),input=node('select');for(const [key,title] of Object.entries(choices)){const o=node('option',title);o.value=key;input.append(o)}input.value=value;wrap.append(input);return {wrap,input}}
  function checkbox(label,value){const wrap=node('label',undefined,'dw-check'),input=node('input');input.type='checkbox';input.checked=Boolean(value);wrap.append(input,node('span',label));return {wrap,input}}
  function localTime(pref,now=new Date()){return new Intl.DateTimeFormat('en-GB',{timeZone:pref.timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)}
  function quietAt(pref,now=new Date()){if(!pref?.quiet_enabled)return false;const t=localTime(pref,now),a=pref.quiet_start,b=pref.quiet_end;return a<b?t>=a&&t<b:t>=a||t<b}
  function allowImmediateAlerts(){return Boolean(state.prefs&&state.prefs.notification_mode==='immediate'&&!quietAt(state.prefs))}
  function date(value,zone){return new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short',timeZone:zone||state.prefs?.timezone||'UTC'}).format(new Date(value))}
  async function savePreferences(data){const result=await request('/api/workspace/preferences','PATCH',data);state.prefs=result.preferences;window.SaathiClock?.setZone(state.prefs.timezone);if(typeof CustomEvent==='function')window.dispatchEvent?.(new CustomEvent('saathi-timezone'));renderPreferenceSummary();return result}
  function renderPreferenceSummary(){const el=$('dailyPreferenceSummary');if(el)el.textContent=state.prefs?(state.prefs.notification_mode==='digest'?'Daily browser summary at '+state.prefs.digest_time:'Browser alerts as reminders become due')+' · '+state.prefs.timezone+(state.prefs.quiet_enabled?' · Quiet '+state.prefs.quiet_start+' to '+state.prefs.quiet_end:''):'Choose your language, timezone and reminder rhythm.'}
  async function settings(){
    if(!state.prefs){const result=await state.api('/api/workspace/preferences');state.prefs=result.preferences}
    const p=state.prefs,d=dialog('Your rhythm','These settings control browser alerts. Reminder emails keep the schedule you chose for each reminder.');
    const form=node('form',undefined,'dw-form'),zone=field('Timezone','text',p.timezone);zone.input.required=true;zone.input.maxLength=80;
    const zones=node('datalist');zones.id='dw-timezones';let names=['UTC','Asia/Kolkata','Europe/London','America/New_York'];try{names=Intl.supportedValuesOf('timeZone')}catch(_){}for(const name of names){const o=node('option');o.value=name;zones.append(o)}zone.input.setAttribute('list',zones.id);
    const device=button('Use device timezone',()=>{zone.input.value=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'});
    const mode=select('Browser alerts',{immediate:'When each reminder is due',digest:'One daily summary'},p.notification_mode),digest=field('Daily summary time','time',p.digest_time);
    const quiet=checkbox('Use quiet hours',p.quiet_enabled),start=field('Quiet hours start','time',p.quiet_start),end=field('Quiet hours end','time',p.quiet_end),celebrate=checkbox('Celebrate habit milestones and completed tests',p.celebrations);
    const sync=()=>{digest.wrap.hidden=mode.input.value!=='digest';start.wrap.hidden=end.wrap.hidden=!quiet.input.checked};mode.input.onchange=quiet.input.onchange=sync;sync();
    const notice=node('p','Daily summaries need background alerts enabled on a supported device. They are sent only when reminders need review.','dw-muted');
    const error=node('p','','dw-error');error.setAttribute('role','alert');const save=node('button','Save preferences','dw-button dw-primary');save.type='submit';
    form.append(zone.wrap,zones,device,mode.wrap,digest.wrap,quiet.wrap,start.wrap,end.wrap,celebrate.wrap,notice,error,save);d.append(form);
    form.onsubmit=event=>{event.preventDefault();run(save,async()=>{error.textContent='';try{await savePreferences({timezone:zone.input.value.trim(),notification_mode:mode.input.value,digest_time:digest.input.value,quiet_enabled:quiet.input.checked,quiet_start:start.input.value,quiet_end:end.input.value,celebrations:celebrate.input.checked});d.close();state.notify('Your preferences are saved.')}catch(e){error.textContent=e.message}})};d.showModal();
  }
  const onboardingCopy={
    en:{title:'Make a little space for you',intro:'Choose a starting point. You can change these later.',language:'Language',goal:'What brings you here?',first:'Start with',save:'Save and start',skip:'Skip for now',goals:['Study','Everyday routines','Wellbeing','Explore'],actions:['Study space','Planner','Care','Quick notes']},
    gu:{title:'તમારા માટે થોડી જગ્યા',intro:'શરૂઆત પસંદ કરો. પછીથી બદલી શકશો.',language:'ભાષા',goal:'તમારો મુખ્ય હેતુ?',first:'શરૂઆત કરો',save:'સાચવો અને શરૂ કરો',skip:'હમણાં છોડો',goals:['અભ્યાસ','રોજની દિનચર્યા','સુખાકારી','શોધખોળ'],actions:['અભ્યાસ','આયોજક','કાળજી','ઝડપી નોંધો']},
    hi:{title:'अपने लिए थोड़ी जगह',intro:'एक शुरुआत चुनें। बाद में बदल सकते हैं।',language:'भाषा',goal:'आपका मुख्य उद्देश्य?',first:'यहाँ से शुरू करें',save:'सहेजें और शुरू करें',skip:'अभी छोड़ें',goals:['पढ़ाई','दैनिक दिनचर्या','खुशहाली','खोजें'],actions:['पढ़ाई','योजनाकार','देखभाल','त्वरित नोट्स']}
  };
  async function onboarding(){
    if(!state.prefs){state.prefs=(await state.api('/api/workspace/preferences')).preferences}
    const d=dialog('Make a little space for you',''),form=node('form',undefined,'dw-form');
    const language=select('Language',{en:'English',gu:'ગુજરાતી',hi:'हिन्दी'},state.prefs?.language||'en'),goal=select('Your goal',{study:'Study',routines:'Routines',wellbeing:'Wellbeing',explore:'Explore'},state.prefs?.goal||'explore');
    const first=select('Start with',{study:'Study space',tasks:'Planner',healer:'Care',notes:'Quick notes'},'study'),save=node('button','Save and start','dw-button dw-primary'),skip=button('Skip for now',async()=>{await savePreferences({onboarding_done:true,timezone:state.prefs?.timezone||'Asia/Kolkata'});d.close()});save.type='submit';
    const changeCopy=()=>{const c=onboardingCopy[language.input.value];d.querySelector('h2').textContent=c.title;d.querySelector('p').textContent=c.intro;for(const [f,text] of [[language,c.language],[goal,c.goal],[first,c.first]])f.wrap.firstChild.textContent=text;Array.from(goal.input.options).forEach((o,i)=>o.textContent=c.goals[i]);Array.from(first.input.options).forEach((o,i)=>o.textContent=c.actions[i]);save.textContent=c.save;skip.textContent=c.skip};language.input.onchange=changeCopy;
    goal.input.onchange=()=>{first.input.value={study:'study',routines:'tasks',wellbeing:'healer',explore:'notes'}[goal.input.value]};
    const error=node('p','','dw-error');error.setAttribute('role','alert');form.append(language.wrap,goal.wrap,first.wrap,error,save,skip);d.append(form);changeCopy();
    form.onsubmit=event=>{event.preventDefault();run(save,async()=>{try{await savePreferences({onboarding_done:true,goal:goal.input.value,language:language.input.value,timezone:state.prefs?.timezone||'Asia/Kolkata'});state.setLanguage?.(language.input.value);d.close();if(first.input.value==='notes')await window.SaathiWorkspace.openNotes();else state.openView(first.input.value)}catch(e){error.textContent=e.message}})};
    d.showModal();
  }
  function showSmallStep(){const d=dialog('One small next step','Choose something manageable. You can leave it for later.');const task=state.tasks().find(t=>!t.completed);d.append(node('p',task?'Try just the first two minutes of “'+task.title+'”.':'Write down one thing you would like to make easier today.','dw-question'));d.append(button(task?'Open planner':'Write a note',()=>{d.close();if(task)state.openView('tasks');else return window.SaathiWorkspace.openNotes()},'dw-button dw-primary'));d.showModal()}
  async function lightenPlan(){const data=await state.api('/api/care/plan-preview'),d=dialog('Make today a little lighter','Choose tasks to move to tomorrow. High-priority tasks stay in place. Times are shown in '+data.timezone+'.');if(!data.tasks.length){d.append(node('p','There are no dated, lower-priority tasks to move today. Your plan stays as it is.','dw-muted'));d.showModal();return}const form=node('form',undefined,'dw-form'),list=node('div',undefined,'dw-plan-list'),selected=[];for(const task of data.tasks){const choice=checkbox(task.title,false);choice.wrap.setAttribute('data-user-content','');choice.wrap.append(node('small',date(task.due_at,data.timezone)+' → '+date(task.proposed_at,data.timezone)));list.append(choice.wrap);selected.push({input:choice.input,task})}const save=node('button','Move selected tasks','dw-button dw-primary');save.type='submit';save.disabled=true;list.onchange=()=>{if(!form.dataset.saving)save.disabled=!selected.some(x=>x.input.checked)};const error=node('p','','dw-error');error.setAttribute('role','alert');form.append(list,error,save);d.append(form);form.onsubmit=e=>{e.preventDefault();run(save,async()=>{form.dataset.saving='true';selected.forEach(x=>x.input.disabled=true);const items=selected.filter(x=>x.input.checked).map(x=>({id:x.task.id,due_at:x.task.due_at,proposed_at:x.task.proposed_at}));try{const result=await request('/api/care/lighten-plan','POST',{items});d.close();state.notify(result.moved+' tasks moved to tomorrow.');await state.refreshTasks()}catch(err){error.textContent=err.message}finally{delete form.dataset.saving;selected.forEach(x=>x.input.disabled=false)}})};d.showModal()}
  async function connect(options){Object.assign(state,options);if(state.ready)return;state.ready=true;const bind=(id,fn)=>{const el=$(id);if(el)el.onclick=()=>run(el,fn)};bind('careSmallStep',showSmallStep);bind('careLightenPlan',lightenPlan);bind('dailySettings',settings);bind('personaliseWorkspace',onboarding);try{const data=await state.api('/api/workspace/preferences');state.prefs=data.preferences;renderPreferenceSummary();if(!state.prefs.onboarding_done&&!document.querySelector('dialog[open]'))await onboarding()}catch(error){state.notify('Preferences could not load. Open Your rhythm in Account to retry.','error')}}
  window.SaathiDaily={connect,settings,quietAt,allowImmediateAlerts,celebrationsEnabled:()=>Boolean(state.prefs?.celebrations)};
})();
