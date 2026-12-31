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
  $('urgentKeep').onclick=()=>{try{if(kept())forget();else keep()}catch(_){toast(t('This phone does not allow Swasthi to keep it.'),'error')}render()};
  $('urgentWrite').onclick=()=>openView('body');
  window.SaathiUrgent={render,forget,async load(data){people=(data.people||[]).filter(person=>person.phone).slice(0,4);render();try{facts=(await api('/api/body')).facts||{};render()}catch(_){/* The calls and the map still work. */}}};
})();
