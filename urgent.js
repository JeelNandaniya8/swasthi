/* Urgent help. The two calls are plain links in the page itself, so they work even when nothing here has loaded.
   Where someone is stays on their phone: Swasthi writes the message, the person sends it. */
(function(){
  'use strict';
  const {t,el,own,action,say,health}=window.SaathiSky,$=id=>document.getElementById(id),COPY='swasthi-urgent',FACTS=['blood','allergies','conditions','medicines'];
  let people=[],facts={},place=null,asking=0,looking=false;
  const kept=()=>{try{return Boolean(localStorage.getItem(COPY))}catch(_){return false}};
  function keep(){localStorage.setItem(COPY,JSON.stringify({people:people.map(({name,phone})=>({name,phone})),facts:FACTS.filter(kind=>facts[kind]).map(kind=>[t(health.names[kind]),facts[kind]]),title:t('Show this to whoever helps you.')}))}
  function forget(){try{localStorage.removeItem(COPY)}catch(_){}}
  const words=()=>t('I need help. This is where I am:')+' https://maps.google.com/?q='+place.at;
  function link(template,person,href){const node=el('a',null,'sky-secondary');node.href=href;const said=el('span');say(said,template,{name:person.name});node.append(said);return node}
  function locate(){
    const mine=++asking;looking=true;place=null;render();
    const done=found=>{if(mine!==asking)return;looking=false;place=found;render();$('urgentPlace').focus()};
    if(!navigator.geolocation)return done({});
    navigator.geolocation.getCurrentPosition(({coords})=>done({at:coords.latitude.toFixed(5)+','+coords.longitude.toFixed(5),near:Math.max(1,Math.round(coords.accuracy))}),()=>done({}),{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
  }
  async function send(){try{await navigator.share({text:words()})}catch(error){if(error.name!=='AbortError')toast(t('Could not open sharing. Choose a person instead.'),'error')}}
  function render(){
    const calls=$('urgentPeople'),where=$('urgentPlace'),sends=$('urgentSend');
    calls.replaceChildren(...people.map(person=>link('Call {name}',person,'tel:'+person.phone)));
    if(!people.length)calls.append(action('Add the people to call',()=>openView('people')));
    where.removeAttribute('data-user-content');sends.replaceChildren();
    if(looking)where.textContent=t('Finding where you are…');
    else if(!place)where.textContent=t('Your phone can write a message with a map to where you are. You send it.');
    else if(!place.at)where.textContent=t('Your phone could not find the place. Tell them the nearest road, shop or landmark.');
    else{
      where.textContent=t('Found, to within {count} metres.').replace('{count}',health.count(place.near));
      sends.append(...people.map(person=>link('Message {name}',person,'sms:'+person.phone+'?&body='+encodeURIComponent(words()))));
      if(navigator.share)sends.append(action('Send another way',send,people.length?'sky-link':'sky-secondary'));
      const map=el('a',t('See it on the map'),'sky-link');map.href='https://maps.google.com/?q='+place.at;map.target='_blank';map.rel='noopener';sends.append(map);
    }
    if(!looking)sends.append(action(place?'Look again':'Find where I am',locate,place?.at?'sky-link':'sky-secondary'));
    const list=$('urgentFacts');list.replaceChildren();for(const kind of FACTS)if(facts[kind])list.append(el('dt',t(health.names[kind])),own(el('dd',facts[kind])));
    $('urgentShow').textContent=t(list.children.length?'Show this to whoever helps you.':'What a doctor needs to know is not written yet.');
    $('urgentWrite').textContent=t(list.children.length?'Change it in Health':'Write it in Health');
    const on=kept();if(on)try{keep()}catch(_){}
    $('urgentKeep').textContent=t(on?'Take it off this phone':'Keep it on this phone');
    $('urgentKeepNote').textContent=t(on?'This phone shows these names, numbers and health details without internet and without a login.':'Then it also opens without internet. Anyone who opens Swasthi on this phone could read it without a login.');
  }
  /* One trouble, one way through it. The step to do now is lit, the done ones go quiet, the rest wait in order. */
  const WAYS=window.SwasthiTrouble?.WAYS||{};let way=null,at=0,keeping=false;
  function press(go,lead){
    if(!go.href)return action(go.label,()=>{if(go.way)return choose(go.way);openView(go.view);if(go.wave)window.SaathiTools.load('healer').then(()=>window.SaathiCare?.wave())},'sky-secondary');
    const node=el('a',t(go.label),lead?'sky-primary':'sky-secondary');node.href=go.href;if(go.out){node.target='_blank';node.rel='noopener'}return node;
  }
  function choose(kind){way=WAYS[kind]?kind:null;at=0;keeping=false;draw();scrollTo({top:0});$(way?'wayTitle':'urgentTitle').focus({preventScroll:true})}
  function move(to){at=to;draw();$('waySteps').children[at]?.focus({preventScroll:true});$('waySteps').children[at]?.scrollIntoView({block:'nearest'});if(at>=WAYS[way].steps.length)$('wayNote').focus()}
  function draw(){
    const one=way&&WAYS[way],list=$('waySteps'),acts=$('wayActs'),note=$('wayNote');
    $('urgentWay').hidden=!one;$('urgentMain').hidden=!!one;$('urgentSky').classList.toggle('on-way',!!one);
    $('urgentTroubles').replaceChildren(...Object.entries(WAYS).filter(([kind])=>kind!==way).map(([kind,{name}])=>action(name,()=>choose(kind),'sky-secondary')));
    if(!one){list.replaceChildren();return}
    $('wayTitle').textContent=t(one.name);list.classList.toggle('way-list',!!one.list);
    list.replaceChildren(...one.steps.map(([words,...goes],index)=>{
      const step=el('li'),line=el('p',t(words)),now=!one.list&&index===at;step.tabIndex=-1;step.className=one.list?'':index<at?'done':now?'now':'later';if(now)step.setAttribute('aria-current','step');step.append(line);
      if(goes.length||now){const box=el('div',null,'sky-acts');box.append(...goes.map((go,order)=>press(go,now&&!order&&!go.maybe&&/^tel:/.test(go.href||''))));if(now)box.append(action(index===one.steps.length-1?'Done':'Done, next',()=>move(index+1),'sky-link'));step.append(box)}
      return step}));
    note.tabIndex=-1;note.hidden=one.list||at<one.steps.length&&!one.later;note.textContent=at>=one.steps.length?t('That was all of it. You did it step by step.'):t('Some of this takes a few days. What is left can wait in your Planner.');
    acts.replaceChildren();
    if(one.later&&at<one.steps.length)acts.append(action('Keep what is left in the Planner',store,'sky-secondary'));
    if(at&&!one.list)acts.append(action('Start again',()=>move(0),'sky-link'));
    acts.append(action('Back to Urgent help',()=>choose(null),'sky-link'));
  }
  async function store(){
    if(keeping)return;keeping=true;const one=WAYS[way],left=one.steps.slice(at),name=t(one.name);
    try{for(const [words] of left)await api('/api/tasks',{method:'POST',body:JSON.stringify({title:(name+': '+t(words)).slice(0,120),details:t(words),due_at:null,priority:'high',client_id:crypto.randomUUID()})});$('wayNote').textContent=t('They are in your Planner now.');$('wayNote').focus();$('wayActs').firstChild?.remove();window.refreshWorkspace?.()}
    catch(error){keeping=false;toast(t(error.message),'error')}
  }
  $('urgentKeep').onclick=()=>{try{if(kept())forget();else keep()}catch(_){toast(t('This phone does not allow Swasthi to keep it.'),'error')}render()};
  $('urgentWrite').onclick=()=>openView('body');
  window.SaathiUrgent={render(){render();draw()},forget,open(kind){openView('urgent');choose(kind)},async load(data){draw();people=(data.people||[]).filter(person=>person.phone).slice(0,4);render();try{facts=(await api('/api/body')).facts||{};render()}catch(_){/* The calls and the map still work. */}}};
})();
