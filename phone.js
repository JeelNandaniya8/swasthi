/* Swasthi opened from its own app, on an Android phone or a computer. The app and the page speak only through addresses: nothing here can read the phone. */
(function(){
  'use strict';
  const PACKAGE='io.github.jeelnandaniya8.swasthi',IN='swasthi-app',OUT='swasthi-day-out';
  const read=(store,key)=>{try{return store.getItem(key)}catch(_){return null}},write=(store,key,value)=>{try{value?store.setItem(key,value):store.removeItem(key)}catch(_){}};
  const address=new URL(location.href);
  // Someone who is not signed in yet passes the sign-in page first.
  if(address.pathname==='/account'&&address.searchParams.get('next')==='/dashboard?in=app'){write(sessionStorage,IN,'1');address.searchParams.set('next','/dashboard');history.replaceState(null,'',address.pathname+address.search+address.hash)}
  if(address.searchParams.get('in')==='app'){write(sessionStorage,IN,'1');address.searchParams.delete('in');history.replaceState(null,'',address.pathname+address.search+address.hash)}
  const desk=!!window.SwasthiDesk,inside=()=>desk||read(sessionStorage,IN)==='1',$=id=>document.getElementById(id),t=value=>window.SaathiI18n?.t(value)||value;
  /** Hands something to the app on this phone. The package is named, so no other app can take it. */
  const hand=(what,key)=>{location.href=desk?`swasthi-desk://${what}${key?'?key='+encodeURIComponent(key):''}`:`intent://${what}#Intent;scheme=swasthi;package=${PACKAGE};${key?'S.key='+encodeURIComponent(key)+';':''}end`};
  function paint(){
    const row=$('dayRow');if(!row)return;const out=read(localStorage,OUT)==='1';
    row.hidden=!inside();$('installRow').hidden=inside();
    if(desk){row.querySelector('b').textContent=t('Your day by the clock');row.querySelector('p').textContent=t('The next thing waits in the small sun by the clock, and this computer tells you when its time comes. Never amounts or medicines. Anyone at this computer can read it.')}
    $('dayToggle').textContent=t(out?'Take it away':'Show it there');
  }
  /** On logging out, the home screen forgets too. Answers whether there was something to forget. */
  function forget(){if(!inside()||read(localStorage,OUT)!=='1')return false;write(localStorage,OUT,'');hand('away');return true}
  function connect({api,notify}){
    const button=$('dayToggle');if(!button)return;
    button.onclick=async()=>{
      if(read(localStorage,OUT)==='1'){forget();paint();return}
      button.disabled=true;
      try{const {key}=await api('/api/phone/key',{method:'POST',body:'{}'});write(localStorage,OUT,'1');hand('day',key);paint()}catch(error){notify(t(error.message),'error')}finally{button.disabled=false}
    };
    paint();
  }
  window.SwasthiPhone={connect,forget,inside,paint};
})();
