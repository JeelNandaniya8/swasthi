/* The person's rhythm, and a gentle start. */
(function(){
  'use strict';
  const state={api:null,notify:()=>{},openView:()=>{},prefs:null,ready:false};
  const $=id=>document.getElementById(id);
  function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
  function button(text,action,cls='dw-button'){const n=node('button',text,cls);n.type='button';n.onclick=()=>run(n,action);return n}
  async function run(control,action){if(control.disabled)return;control.disabled=true;try{await action()}catch(error){state.notify(error.message||'Could not connect. Please retry.','error')}finally{if(!control.dataset.keepDisabled)control.disabled=false}}
  function request(path,method,body){return state.api(path,{method,body:body===undefined?undefined:JSON.stringify(body)})}
  function localTime(pref,now=new Date()){return new Intl.DateTimeFormat('en-GB',{timeZone:pref.timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)}
  function quietAt(pref,now=new Date()){if(!pref?.quiet_enabled)return false;const t=localTime(pref,now),a=pref.quiet_start,b=pref.quiet_end;return a<b?t>=a&&t<b:t>=a||t<b}
  function allowImmediateAlerts(){return Boolean(state.prefs&&state.prefs.notification_mode==='immediate'&&!quietAt(state.prefs))}
  async function savePreferences(data){const result=await request('/api/workspace/preferences','PATCH',data);state.prefs=result.preferences;window.SaathiClock?.setZone(state.prefs.timezone);if(typeof CustomEvent==='function')window.dispatchEvent?.(new CustomEvent('saathi-timezone'));renderPreferenceSummary();return result}
  function renderPreferenceSummary(){
    const el=$('dailyPreferenceSummary'),p=state.prefs;if(!el)return;const t=value=>window.SaathiI18n?.t(value)||value,put=(text,values)=>Object.entries(values).reduce((line,[key,value])=>line.replace('{'+key+'}',value),t(text));
    el.textContent=!p?t('Choose when Swasthi may speak.'):[p.notification_mode==='digest'?put('Once a day at {digest}.',{digest:p.digest_time}):t('As each thing comes due.'),p.quiet_enabled?put('Silent from {start} to {end}.',{start:p.quiet_start,end:p.quiet_end}):'',put('Clock: {zone}.',{zone:p.timezone})].filter(Boolean).join(' ');
  }
  /** Three short sentences decide when Swasthi may speak. */
  async function settings(){
    if(!state.prefs){const result=await state.api('/api/workspace/preferences');state.prefs=result.preferences}
    const p=state.prefs,{t,el,field:make,choices,sentence,action}=window.SaathiSky,d=el('dialog',null,'sky-sheet'),form=el('form'),title=el('h2',t('When may Swasthi speak?')),lines=[0,1,2].map(()=>el('p',null,'sky-sentence'));title.id='rhythmTitle';d.setAttribute('aria-labelledby',title.id);
    const mode=make('select','rhythmMode'),digest=make('input','rhythmDigest',{type:'time',value:p.digest_time||'18:00',required:true}),quiet=make('select','rhythmQuiet'),start=make('input','rhythmStart',{type:'time',value:p.quiet_start||'22:00',required:true}),end=make('input','rhythmEnd',{type:'time',value:p.quiet_end||'08:00',required:true}),zone=make('input','rhythmZone',{value:p.timezone,required:true,maxLength:80}),zones=el('datalist');
    choices(mode,['immediate','digest'],value=>t(value==='digest'?'once a day':'as each thing comes due'));choices(quiet,['off','on'],value=>t(value==='on'?'stay silent':'you may still speak'));mode.value=p.notification_mode;quiet.value=p.quiet_enabled?'on':'off';
    zones.id='rhythmZones';let names=['UTC','Asia/Kolkata','Europe/London','America/New_York'];try{names=Intl.supportedValuesOf('timeZone')}catch(_){}for(const name of names){const option=el('option');option.value=name;zones.append(option)}zone.setAttribute('list',zones.id);
    for(const [input,label] of [[mode,'Alerts'],[digest,'Daily summary time'],[quiet,'Quiet hours'],[start,'Quiet hours start'],[end,'Quiet hours end'],[zone,'Timezone']])input.setAttribute('aria-label',t(label));
    const draw=()=>{sentence(lines[0],mode.value==='digest'?'Tell me {mode}, at {digest}.':'Tell me {mode}.',{mode,digest});sentence(lines[1],quiet.value==='on'?'At night, {quiet} from {start} to {end}.':'At night, {quiet}.',{quiet,start,end});sentence(lines[2],'My clock follows {zone}.',{zone})};
    mode.onchange=()=>{draw();mode.focus()};quiet.onchange=()=>{draw();quiet.focus()};draw();
    const error=el('p',null,'sky-error'),save=el('button',t('Keep this'),'sky-primary'),acts=el('div',null,'sky-acts');error.setAttribute('role','alert');save.type='submit';
    acts.append(save,action('Use this device’s clock',()=>{zone.value=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}),action('Close',()=>d.close()));
    form.append(title,...lines,zones,el('p',t('Emails keep the time you chose for each reminder.'),'sky-promise'),error,acts);d.append(form);document.body.append(d);d.addEventListener('close',()=>d.remove());
    form.onsubmit=event=>{event.preventDefault();run(save,async()=>{error.textContent='';try{await savePreferences({timezone:zone.value.trim(),notification_mode:mode.value,digest_time:digest.value,quiet_enabled:quiet.value==='on',quiet_start:start.value,quiet_end:end.value});d.close();state.notify(t('Your preferences are saved.'))}catch(problem){error.textContent=t(problem.message)}})};d.showModal();mode.focus();
  }
  // The first words anyone reads here, in the language they pick, before any other text has loaded.
  const onboardingCopy={
    en:{title:'Let us begin.',line:'Speak {language} with me. I would like help with {goal}. Let us start with {first}.',labels:['Language','What brings you here?','Start with'],save:'Start',skip:'Skip for now',later:'All of this can change later.',goals:['my studies','my daily routine','my peace of mind','my whole life'],firsts:['Study','Planner','Care','Notes','Today']},
    gu:{title:'ચાલો શરૂ કરીએ.',line:'મારી સાથે {language}માં વાત કરો. મને {goal} માટે સાથ જોઈએ છે. શરૂઆત {first}થી કરીએ.',labels:['ભાષા','તમારો મુખ્ય હેતુ?','શરૂઆત કરો'],save:'શરૂ કરો',skip:'હમણાં છોડો',later:'આ બધું પછીથી બદલી શકાશે.',goals:['અભ્યાસ','રોજની દિનચર્યા','મનની શાંતિ','આખા જીવન'],firsts:['અભ્યાસ','આયોજન','કાળજી','નોંધો','આજ']},
    hi:{title:'चलिए शुरू करते हैं।',line:'मुझसे {language} में बात करें। मुझे {goal} के लिए साथ चाहिए। शुरुआत {first} से करें।',labels:['भाषा','आपका मुख्य उद्देश्य?','यहाँ से शुरू करें'],save:'शुरू करें',skip:'अभी छोड़ें',later:'यह सब बाद में बदला जा सकता है।',goals:['पढ़ाई','रोज़ की दिनचर्या','मन की शांति','पूरी ज़िंदगी'],firsts:['पढ़ाई','योजना','देखभाल','नोट्स','आज']}
  };
  async function onboarding(){
    if(!state.prefs){state.prefs=(await state.api('/api/workspace/preferences')).preferences}
    const pick=(values,value)=>{const input=node('select');for(const key of values){const option=node('option');option.value=key;input.append(option)}input.value=value;return input};
    const begin={study:'study',routines:'tasks',wellbeing:'healer',explore:'overview'},d=node('dialog',undefined,'sky-sheet'),form=node('form'),title=node('h2'),line=node('p',undefined,'sky-sentence'),later=node('p',undefined,'sky-promise'),error=node('p','','sky-error'),acts=node('div',undefined,'sky-acts');
    const language=pick(['en','gu','hi'],state.prefs?.language||'en'),goal=pick(['study','routines','wellbeing','explore'],state.prefs?.goal||'explore'),first=pick(['study','tasks','healer','notes','overview'],begin[goal.value]);title.id='beginTitle';d.setAttribute('aria-labelledby',title.id);d.setAttribute('data-user-content','');error.setAttribute('role','alert');
    const save=node('button','','sky-primary'),skip=button('Skip for now',async()=>{await savePreferences({onboarding_done:true,timezone:state.prefs?.timezone||'Asia/Kolkata'});d.close()},'sky-link');save.type='submit';
    const say=()=>{const copy=onboardingCopy[language.value],parts={'{language}':language,'{goal}':goal,'{first}':first};d.lang=language.value;title.textContent=copy.title;line.replaceChildren(...copy.line.split(/(\{\w+\})/).filter(Boolean).map(part=>parts[part]||node('span',part)));
      Array.from(language.options).forEach((option,n)=>{option.textContent=['English','ગુજરાતી','हिन्दी'][n]});Array.from(goal.options).forEach((option,n)=>{option.textContent=copy.goals[n]});Array.from(first.options).forEach((option,n)=>{option.textContent=copy.firsts[n]});[language,goal,first].forEach((input,n)=>input.setAttribute('aria-label',copy.labels[n]));save.textContent=copy.save;skip.textContent=copy.skip;later.textContent=copy.later};
    language.onchange=()=>{say();language.focus()};goal.onchange=()=>{first.value=begin[goal.value]};say();
    acts.append(save,skip);form.append(title,line,later,error,acts);d.append(form);document.body.append(d);d.addEventListener('close',()=>d.remove());
    form.onsubmit=event=>{event.preventDefault();run(save,async()=>{try{await savePreferences({onboarding_done:true,goal:goal.value,language:language.value,timezone:state.prefs?.timezone||'Asia/Kolkata'});state.setLanguage?.(language.value);d.close();if(first.value==='notes')await window.SaathiWorkspace.openNotes();else state.openView(first.value)}catch(problem){error.textContent=problem.message}})};
    d.showModal();
  }
  async function connect(options){Object.assign(state,options);if(state.ready)return;state.ready=true;const bind=(id,fn)=>{const el=$(id);if(el)el.onclick=()=>run(el,fn)};for(const [id,name] of [['careSmallStep','match'],['careLightenPlan','balloon']])bind(id,async()=>{await window.SaathiTools.load('lighter');window.SaathiLighter.connect(state);return window.SaathiLighter[name]()});bind('dailySettings',settings);bind('personaliseWorkspace',onboarding);try{const data=await state.api('/api/workspace/preferences');state.prefs=data.preferences;renderPreferenceSummary();if(!state.prefs.onboarding_done&&!document.querySelector('dialog[open]'))await onboarding()}catch(error){state.notify('Preferences could not load. Open Account to retry.','error')}}
  window.SaathiDaily={connect,settings,renderPreferenceSummary,quietAt,allowImmediateAlerts};
})();
