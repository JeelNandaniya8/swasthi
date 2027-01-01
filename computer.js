/* The yes that lets the Swasthi app on this computer in. The app's seal stays after the # and waits here while the person logs in. */
(async()=>{
  'use strict';
  const COPY={en:{title:'Open Swasthi on this computer?',who:'The app will be open as {name}. Say yes only if you have just pressed the button in the app yourself.',yes:'Yes, open it',no:'No',stale:'Start from the app.',staleSay:'Open Swasthi on your computer and press “Open my browser”.',done:'Swasthi is open.',doneSay:'You can close this page. If the app has not opened, press the button again.',again:'Open it again',wrong:'That did not work. Please try again.'},
    gu:{title:'આ કમ્પ્યૂટર પર Swasthi ખોલીએ?',who:'ઍપ {name} ના નામે ખૂલશે. ઍપમાં બટન તમે જાતે હમણાં જ દબાવ્યું હોય તો જ હા કહો.',yes:'હા, ખોલો',no:'ના',stale:'ઍપથી શરૂ કરો.',staleSay:'કમ્પ્યૂટર પર Swasthi ખોલીને “મારું બ્રાઉઝર ખોલો” દબાવો.',done:'Swasthi ખૂલી ગયું.',doneSay:'આ પાનું બંધ કરી શકો. ઍપ ન ખૂલી હોય તો બટન ફરી દબાવો.',again:'ફરી ખોલો',wrong:'થયું નહીં. ફરી પ્રયત્ન કરો.'},
    hi:{title:'इस कंप्यूटर पर Swasthi खोलें?',who:'ऐप {name} के नाम से खुलेगा। ऐप में बटन आपने खुद अभी दबाया हो, तभी हाँ कहें।',yes:'हाँ, खोलें',no:'नहीं',stale:'ऐप से शुरू करें।',staleSay:'कंप्यूटर पर Swasthi खोलकर “मेरा ब्राउज़र खोलें” दबाएँ।',done:'Swasthi खुल गया।',doneSay:'यह पेज बंद कर सकते हैं। ऐप न खुला हो तो बटन फिर दबाएँ।',again:'फिर खोलें',wrong:'नहीं हो पाया। फिर कोशिश करें।'}};
  const $=id=>document.getElementById(id),KEY='swasthi-seal';
  let lang='en';try{lang=localStorage.getItem('saathi-language')||(navigator.language||'').slice(0,2)}catch(_){}if(!COPY[lang])lang='en';
  const words=COPY[lang];document.documentElement.lang=lang;document.title=words.title;
  const now=new Date().getHours(),sky=now<5||now>=20?['#040b14','#081726','#10293a']:now<8?['#123a4d','#2b6070','#b0784f']:now<17?['#15506a','#2a7085','#4f8a93']:['#0e2c40','#3b4f5e','#b86f48'];['--high','--mid','--low'].forEach((name,i)=>document.documentElement.style.setProperty(name,sky[i]));
  const say=(title,line)=>{$('title').textContent=title;$('say').textContent=line};
  const given=location.hash.match(/^#([0-9a-f]{64})$/);let seal='';
  try{if(given)sessionStorage.setItem(KEY,given[1]);seal=sessionStorage.getItem(KEY)||''}catch(_){seal=given?.[1]||''}
  history.replaceState(null,'',location.pathname);
  if(!seal)return say(words.stale,words.staleSay);
  let me={};try{const answer=await fetch('/api/me',{cache:'no-store'});if(answer.status!==401&&!answer.ok)throw Error();me=await answer.json()}catch(_){return say(words.title,words.wrong)}
  if(!me.user)return location.replace('/account?tab=login&next=/computer');
  say(words.title,words.who.replace('{name}',me.user.name||me.user.username||me.user.email||''));
  const yes=$('yes'),no=$('other');yes.textContent=words.yes;no.textContent=words.no;yes.hidden=no.hidden=false;
  no.onclick=()=>{try{sessionStorage.removeItem(KEY)}catch(_){}};
  yes.onclick=async()=>{
    yes.disabled=true;
    try{
      const answer=await fetch('/api/desk/code',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':me.csrf_token||''},body:JSON.stringify({seal})});if(!answer.ok)throw Error();
      location.href='swasthi://enter?code='+encodeURIComponent((await answer.json()).code);
      say(words.done,words.doneSay);yes.textContent=words.again;no.hidden=true;
    }catch(_){$('say').textContent=words.wrong}finally{yes.disabled=false}
  };
})();
