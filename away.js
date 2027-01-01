/* When the internet goes away. If the person asked for it, the coming week stays readable on this phone, and words written
   in the meantime wait here until they can be sorted. Nothing in this file sends anything to anyone but Swasthi itself. */
(function(){
  'use strict';
  const WEEK='swasthi-week',KEEP='swasthi-keep-week',LATER='swasthi-later',GONE='swasthi-was-away',HOLD=40;
  const get=(key,other)=>{try{return JSON.parse(localStorage.getItem(key)??'null')??other}catch(_){return other}};
  const put=(key,value)=>{try{value===null?localStorage.removeItem(key):localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}};
  const waiting=()=>{const all=get(LATER,[]);return Array.isArray(all)?all.filter(item=>typeof item==='string'&&item):[]};
  const later={
    all:waiting,
    add(words){words=String(words).replace(/\s+/g,' ').trim().slice(0,1000);const all=waiting();if(!words||all.includes(words))return Boolean(words);return all.length<HOLD&&put(LATER,[...all,words])},
    drop(words){const rest=waiting().filter(item=>item!==words);put(LATER,rest.length?rest:null)}
  };
  const keeping=()=>get(KEEP,false)===true;
  let asking=false;
  /** Copies the coming week to this phone: names and times only, never an amount, a note or a health number. */
  async function refresh(user,force=false){
    const kept=get(WEEK,null);if(kept&&kept.user!==user)put(WEEK,null);
    if(!keeping()||asking||!force&&kept?.user===user&&Date.now()-kept.at<6e5)return false;
    asking=true;try{const found=await window.api('/api/ahead');return keeping()&&put(WEEK,{user,at:Date.now(),lang:document.documentElement.lang||'en',from:found.today,items:found.items.map(({day,time,title,kind})=>({day,time,title,kind}))})}catch(_){return false}finally{asking=false}
  }
  async function keep(on,user){put(KEEP,on||null);put(GONE,null);if(on)return refresh(user,true);put(WEEK,null);return true}
  window.SaathiAway={later,keeping,refresh,keep,missed:()=>get(GONE,false)===true&&!keeping()};

  const page=document.getElementById('awayPage');if(!page)return;
  const SAID={
    en:{none:'You are offline.',have:'No internet. Your week is still here.',safe:'What you saved is safe. It will be here when the internet returns.',seen:'This is how it was on {when}.',write:'Write it now, sort it later',hint:'Doctor tomorrow at 5',keep:'Keep it',again:'Try again',today:'Today',tomorrow:'Tomorrow',free:'Nothing is waiting today.',waits:'Waiting for the internet',let:'Let it go',back:'The internet is back.',open:'Open Swasthi',wake:'Swasthi is waking up.',soon:'It rests when nobody is here. This takes about a minute, and the page opens by itself.',up:'Swasthi is awake.',full:'This phone could not keep it. Write it on paper for now.',bill:'Bill',birthday:'Birthday',home:'Home',exam:'Exam'},
    gu:{none:'ઇન્ટરનેટ નથી.',have:'ઇન્ટરનેટ નથી. તમારું અઠવાડિયું અહીં જ છે.',safe:'તમે સાચવેલું બધું સલામત છે અને ઇન્ટરનેટ આવે ત્યારે અહીં જ હશે.',seen:'{when}એ આવું હતું.',write:'અત્યારે લખી લો, ગોઠવીશું પછી',hint:'કાલે 5 વાગ્યે ડૉક્ટર',keep:'સાચવો',again:'ફરી પ્રયત્ન કરો',today:'આજે',tomorrow:'આવતીકાલે',free:'આજે કશું બાકી નથી.',waits:'ઇન્ટરનેટની રાહ જુએ છે',let:'જવા દો',back:'ઇન્ટરનેટ આવી ગયું.',open:'Swasthi ખોલો',wake:'Swasthi જાગી રહ્યું છે.',soon:'કોઈ ન હોય ત્યારે તે આરામ કરે છે. લગભગ એક મિનિટ લાગશે, પછી પાનું જાતે ખૂલશે.',up:'Swasthi જાગી ગયું.',full:'આ ફોન સાચવી ન શક્યો. હમણાં કાગળ પર લખી લો.',bill:'બિલ',birthday:'જન્મદિવસ',home:'ઘર',exam:'પરીક્ષા'},
    hi:{none:'इंटरनेट नहीं है।',have:'इंटरनेट नहीं है। आपका हफ़्ता यहीं है।',safe:'आपका सहेजा सब कुछ सुरक्षित है और इंटरनेट आते ही यहीं मिलेगा।',seen:'{when} को ऐसा था।',write:'अभी लिख लें, बाद में जमा लेंगे',hint:'कल 5 बजे डॉक्टर',keep:'रख लें',again:'फिर कोशिश करें',today:'आज',tomorrow:'कल',free:'आज कुछ बाकी नहीं है।',waits:'इंटरनेट का इंतज़ार है',let:'जाने दें',back:'इंटरनेट आ गया।',open:'Swasthi खोलें',wake:'Swasthi जाग रहा है।',soon:'जब कोई नहीं होता तब यह आराम करता है। लगभग एक मिनट लगेगा, फिर पन्ना अपने आप खुलेगा।',up:'Swasthi जाग गया।',full:'यह फ़ोन इसे रख नहीं सका। अभी काग़ज़ पर लिख लें।',bill:'बिल',birthday:'जन्मदिन',home:'घर',exam:'परीक्षा'}
  };
  const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};
  const kept=get(WEEK,null),chose=(()=>{try{return localStorage.getItem('saathi-language')}catch(_){return null}})(),spoken=(navigator.language||'').slice(0,2),lang=[kept?.lang,chose,spoken].find(item=>SAID[item])||'en',say=SAID[lang],waking='waking' in document.documentElement.dataset;
  const pad=value=>String(value).padStart(2,'0'),dated=at=>at.getFullYear()+'-'+pad(at.getMonth()+1)+'-'+pad(at.getDate()),now=new Date(),today=dated(now),clock=pad(now.getHours())+':'+pad(now.getMinutes());
  const plus=(day,by)=>new Date(Date.parse(day)+by*864e5).toISOString().slice(0,10),form=(at,options)=>window.SaathiClock.say(at,options,options.timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone);
  const items=Array.isArray(kept?.items)?kept.items.filter(item=>item&&item.day>=today):[],fresh=kept&&today<=plus(kept.from,6);
  document.documentElement.lang=lang;
  $('awayTitle').textContent=waking?say.wake:fresh?say.have:say.none;if(waking)document.title='Swasthi';
  $('awaySay').textContent=(waking?say.soon+' ':'')+(waking&&!fresh?'':fresh?say.seen.replace('{when}',form(new Date(kept.at),{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'})):say.safe);
  if(!kept&&lang==='en'&&!waking)for(const other of ['hi','gu']){const line=el('p',SAID[other].none+' '+SAID[other].safe);line.lang=other;$('awaySay').after(line)}
  $('awayLabel').textContent=say.write;$('awayText').placeholder=say.hint;$('awayKeep').textContent=say.keep;$('awayAgain').textContent=say.again;
  if(fresh){
    const week=$('awayWeek');week.hidden=false;
    for(const day of [...new Set([today,...items.map(item=>item.day)])].sort()){
      const part=el('section'),list=el('ul'),these=items.filter(item=>item.day===day);part.append(el('h2',day===today?say.today:day===plus(today,1)?say.tomorrow:form(new Date(day+'T00:00:00Z'),{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'})));
      for(const item of these){const row=el('li',null,day===today&&item.time&&item.time<clock?'past':'');row.append(el('span',item.time?form(new Date('2024-01-01T'+item.time+':00Z'),{timeZone:'UTC',hour:'numeric',minute:'2-digit'}):say[item.kind]||''),el('b',item.title));list.append(row)}
      part.append(these.length?list:el('p',say.free));week.append(part);
    }
  }else if(!kept&&!waking)put(GONE,true);
  function queue(){
    const all=waiting(),box=$('awayLater');box.hidden=!all.length;if(!all.length)return box.replaceChildren();
    box.replaceChildren(el('h2',say.waits),...all.map(words=>{const row=el('p'),drop=el('button',say.let);drop.type='button';drop.setAttribute('aria-label',say.let+': '+words);drop.onclick=()=>{later.drop(words);queue();$('awayText').focus()};row.append(el('span',words),drop);return row}));
  }
  $('awayForm').onsubmit=event=>{event.preventDefault();const field=$('awayText');if(!field.value.trim())return field.focus();if(later.add(field.value)){field.value='';$('awayNote').textContent=''}else $('awayNote').textContent=say.full;queue();field.focus()};
  $('awayAgain').onclick=()=>location.reload();
  // The page opens again by itself, unless someone is in the middle of a sentence.
  const ready=words=>{if(!$('awayText').value.trim())return location.reload();$('awayNote').textContent=words;$('awayAgain').textContent=say.open};
  addEventListener('online',()=>ready(say.back));
  // Asks quietly until Swasthi itself answers, not the page its host shows in the meantime.
  async function knock(tries){
    try{const answer=await fetch('/api/health',{cache:'no-store'});if(answer.ok&&(await answer.json()).status==='ok')return ready(say.up)}catch(_){}
    if(tries<60)setTimeout(()=>knock(tries+1),3000);
  }
  if(waking)knock(0);
  queue();
})();
