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
    en:{name:'English',hello:'Hello',ask:'What shall we begin with?',skip:'Skip for now',back:'Back',later:'You can change this any day, in Account.',
      goals:{study:['My studies','Exams, classes and homework'],routines:['Home and work','Bills, tasks and appointments'],simple:['One thing at a time','Large letters and a few big buttons'],wellbeing:['My mind','A lighter day, and someone to call'],explore:['All of it','My whole life in one place']},
      tell:'Tell me one thing you do not want to forget.',field:'One thing to remember',keep:'Keep it',not:'Not now',kept:'It is kept. Your mind can put it down.',where:'The box on Today takes the next one, in your own words.',go:'See my day',
      tries:{study:['Maths exam on Friday','Submit assignment on Monday'],routines:['Light bill 1200 on the 10th','Doctor tomorrow at 5'],simple:['Medicine every day at 8 am','Call my son on Sunday'],wellbeing:['Walk every evening at 6','Talk to Asha tomorrow at 7 pm'],explore:['Doctor tomorrow at 5','Milk 60']}},
    gu:{name:'ગુજરાતી',hello:'કેમ છો?',ask:'શરૂઆત શેનાથી કરીએ?',skip:'હમણાં છોડો',back:'પાછળ',later:'આ ક્યારેય પણ ખાતામાંથી બદલી શકાશે.',
      goals:{study:['મારો અભ્યાસ','પરીક્ષા, ક્લાસ અને ઘરકામ'],routines:['ઘર અને કામ','બિલ, કાર્યો અને મુલાકાતો'],simple:['એક સમયે એક જ વાત','મોટા અક્ષરો અને થોડાં મોટાં બટન'],wellbeing:['મારું મન','હળવો દિવસ, અને વાત કરવા કોઈ'],explore:['બધું જ','આખું જીવન એક જગ્યાએ']},
      tell:'એક વાત કહો, જે ભૂલવી નથી.',field:'યાદ રાખવાની એક વાત',keep:'સાચવી લો',not:'હમણાં નહીં',kept:'સચવાઈ ગયું. હવે મનને હળવું રાખો.',where:'બીજી વાત આજના પાના પર, તમારા શબ્દોમાં લખજો.',go:'મારો દિવસ જુઓ',
      tries:{study:['શુક્રવારે ગણિતની પરીક્ષા','સોમવારે અસાઇનમેન્ટ જમા કરવાનું છે'],routines:['લાઇટ બિલ 1200 10 તારીખે','કાલે સાંજે 5 વાગ્યે ડૉક્ટર'],simple:['રોજ સવારે 8 વાગ્યે દવા','રવિવારે દીકરાને ફોન કરવાનો છે'],wellbeing:['રોજ સાંજે 6 વાગ્યે ચાલવું','કાલે સાંજે 7 વાગ્યે આશા સાથે વાત'],explore:['કાલે સાંજે 5 વાગ્યે ડૉક્ટર','દૂધ 60']}},
    hi:{name:'हिन्दी',hello:'नमस्ते',ask:'शुरुआत किससे करें?',skip:'अभी छोड़ें',back:'पीछे',later:'इसे कभी भी खाते से बदला जा सकता है।',
      goals:{study:['मेरी पढ़ाई','परीक्षा, क्लास और होमवर्क'],routines:['घर और काम','बिल, काम और मुलाक़ातें'],simple:['एक समय में एक बात','बड़े अक्षर और थोड़े बड़े बटन'],wellbeing:['मेरा मन','हल्का दिन, और बात करने को कोई'],explore:['सब कुछ','पूरी ज़िंदगी एक जगह']},
      tell:'एक बात बताइए, जो भूलनी नहीं है।',field:'याद रखने की एक बात',keep:'रख लें',not:'अभी नहीं',kept:'रख लिया। अब मन को हल्का रखिए।',where:'अगली बात आज के पन्ने पर, अपने शब्दों में लिखिए।',go:'मेरा दिन देखें',
      tries:{study:['शुक्रवार को गणित की परीक्षा','सोमवार को असाइनमेंट जमा करना है'],routines:['बिजली का बिल 1200 10 तारीख को','कल शाम 5 बजे डॉक्टर'],simple:['रोज़ सुबह 8 बजे दवा','रविवार को बेटे को फोन करना है'],wellbeing:['रोज़ शाम 6 बजे टहलना','कल शाम 7 बजे आशा से बात'],explore:['कल शाम 5 बजे डॉक्टर','दूध 60']}}
  };
  /** A first meeting, not a form. Each answer is one touch and brings the morning a little nearer. The last one is already of use. */
  async function onboarding(){
    if(!state.prefs){state.prefs=(await state.api('/api/workspace/preferences')).preferences}
    const before=state.prefs.onboarding_done,zone=state.prefs.timezone||'Asia/Kolkata';let language=state.prefs.language||'en',mood='explore',staying=false;
    const d=node('dialog',undefined,'sky-sheet first-meeting'),title=node('h2'),body=node('div',undefined,'first-body'),error=node('p','','sky-error'),acts=node('div',undefined,'sky-acts'),ground=node('i',undefined,'first-dawn');
    title.id='beginTitle';title.tabIndex=-1;d.setAttribute('aria-labelledby',title.id);d.setAttribute('data-user-content','');error.setAttribute('role','alert');ground.setAttribute('aria-hidden','true');
    const copy=()=>onboardingCopy[language]||onboardingCopy.en,t=value=>window.SaathiI18n?.t(value)||value,leave=()=>d.close();
    const trying=(el,work)=>run(el,async()=>{error.textContent='';try{await work()}catch(problem){error.textContent=t(problem.message)}});
    const press=(text,work,cls)=>{const el=node('button',text,cls);el.type='button';el.onclick=()=>trying(el,work);return el};
    const skip=()=>press(copy().skip,async()=>{await savePreferences({onboarding_done:true,timezone:zone});leave()},'sky-link');
    const scene=(step,text,parts,buttons)=>{d.dataset.step=String(step);d.lang=language;error.textContent='';title.textContent=text;body.replaceChildren(...parts);acts.replaceChildren(...buttons);if(d.open)title.focus()};
    const choice=(big,small,chosen,work,lang)=>{const el=press('',work,'first-choice'),name=node('b',big);if(lang)el.lang=lang;if(chosen)el.setAttribute('aria-current','true');el.append(name,node('span',small));return el};
    const telling=items=>items.map(item=>item.place+(item.line?': '+item.line:'')).join('; ');
    function greet(){
      scene(0,'Swasthi',['gu','hi','en'].map(key=>{const one=onboardingCopy[key];return choice(one.hello,one.name,before&&key===language,()=>{language=key;begin()},key)}),[skip()]);
    }
    function begin(){
      const words=copy();
      scene(1,words.ask,Object.entries(words.goals).map(([key,[big,small]])=>choice(big,small,before&&key===state.prefs.goal,()=>chosen(key))),[press(words.back,greet,'sky-link'),...(before?[]:[skip()])]);
      body.append(node('p',words.later,'sky-promise'));
    }
    async function chosen(key){
      mood=key;await savePreferences({onboarding_done:true,goal:key==='simple'?'explore':key,language,timezone:zone});
      // A change of language opens the page afresh and shuts what stands over it. The meeting is not over yet.
      staying=true;await state.setLanguage?.(language);staying=false;if(!d.open){document.body.append(d);d.showModal()}
      if(key==='simple')window.SaathiSimpleView?.apply(true);
      if(before||!window.SaathiCapture?.begin){leave();state.openView({study:'study',routines:'tasks',wellbeing:'healer'}[key]||'overview');return}
      tell();
    }
    function tell(){
      const words=copy(),field=node('input'),seen=node('p','','first-seen'),tries=node('div',undefined,'first-tries'),keep=press(words.keep,store,'sky-primary');
      field.type='text';field.maxLength=300;field.setAttribute('aria-label',words.field);field.setAttribute('enterkeyhint','done');field.autocomplete='off';seen.setAttribute('aria-live','polite');keep.disabled=true;
      const read=()=>{const got=field.value.trim()?window.SaathiCapture.begin(field.value):null;seen.textContent=got?telling(got.items):'';keep.disabled=!field.value.trim();return got};
      field.oninput=read;field.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing&&field.value.trim()){event.preventDefault();keep.onclick()}};
      const speak=node('button',undefined,'capture-speak first-speak'),help=node('p','','first-help');speak.type='button';speak.hidden=true;speak.setAttribute('aria-pressed','false');const lamp=node('i');lamp.setAttribute('aria-hidden','true');speak.append(lamp,node('span',t('Speak')));
      const hush=window.SaathiCapture.listen?.(speak,help,text=>{error.textContent='';field.value=window.SaathiCapture.spoken(text).slice(0,300);read()},()=>(keep.disabled?field:keep).focus(),message=>{error.textContent=message});if(hush)d.addEventListener('close',hush,{once:true});
      for(const line of words.tries[mood]){const el=node('button',line);el.type='button';el.onclick=()=>{field.value=line;read();keep.focus()};tries.append(el)}
      async function store(){
        const got=read();
        // What is a question, or needs care before anything else, belongs to the box on Today. It is carried there as it stands.
        if(!got){const text=field.value.trim(),box=$('captureText');leave();state.openView('overview');if(box){box.value=text;box.dispatchEvent(new Event('input',{bubbles:true}));box.focus()}return}
        await got.keep();lit(got.items);
      }
      scene(2,words.tell,[field,speak,help,seen,tries],[keep,press(words.not,()=>{leave();state.openView('overview')},'sky-link')]);field.focus();
    }
    function lit(items){
      const words=copy(),star=node('p',undefined,'first-star');star.append(node('i'),node('b',items.map(item=>item.title).join(', ')));
      const go=press(words.go,()=>{leave();state.openView('overview')},'sky-primary');scene(3,words.kept,[star,node('p',telling(items),'first-seen'),node('p',words.where,'sky-promise')],[go]);go.focus();
    }
    greet();d.append(title,body,error,acts,ground);document.body.append(d);d.addEventListener('close',()=>{if(!staying&&!d.open)d.remove()});d.showModal();title.focus();
  }
  async function connect(options){Object.assign(state,options);if(state.ready)return;state.ready=true;const bind=(id,fn)=>{const el=$(id);if(el)el.onclick=()=>run(el,fn)};for(const [id,name] of [['careSmallStep','match'],['careLightenPlan','balloon']])bind(id,async()=>{await window.SaathiTools.load('lighter');window.SaathiLighter.connect(state);return window.SaathiLighter[name]()});bind('dailySettings',settings);bind('personaliseWorkspace',onboarding);try{const data=await state.api('/api/workspace/preferences');state.prefs=data.preferences;renderPreferenceSummary();if(!state.prefs.onboarding_done&&!document.querySelector('dialog[open]'))await onboarding()}catch(error){state.notify('Preferences could not load. Open Account to retry.','error')}}
  window.SaathiDaily={connect,settings,renderPreferenceSummary,quietAt,allowImmediateAlerts};
})();
