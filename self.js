/* Account. The person is the light in the middle, and everything else goes around them. */
(function(){
  'use strict';
  const {t,own,lights,sentence,watch,focus}=window.SaathiSky,$=id=>document.getElementById(id);let chosen=null;
  // [name, line under the light, title when open, what it says, place on a wide stage, place on a phone]. Leaving stands farthest away.
  const parts={
    look:['How it looks','Light, letters, Simple view','How it looks','These belong to this device only.',[-.58,.24],[-.32,.5]],
    voice:['When it speaks','Alerts and quiet hours','When it speaks','Swasthi speaks only when you allow it, and never tries to call you back.',[.52,-.34],[.32,-.62]],
    keeps:['What it keeps','Your words and your data','What it keeps','All of it is yours. Take it with you, or let it go.',[.34,.72],[.62,.66]],
    leave:['Leaving','Log out or delete','Leaving','You can go whenever you want, and come back the same way.',[-.56,-.8],[-.6,-.78]]
  };
  function draw(){
    const stage=$('selfStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width||!state.user)return;
    const phone=width<560,cx=width/2,cy=height/2-(phone?10:20),rx=phone?Math.min(150,width*.4):width*.44,ry=height*(phone?.4:.38),w=phone?Math.min(118,width*.33):Math.min(170,width*.22),at=([x,y])=>[cx+x*rx,cy+y*ry],spot=part=>part[phone?5:4];
    lights($('selfList'),[{key:'you',x:cx,y:cy,w,name:state.user.name,line:'',cls:'self-you',chosen:chosen==='you',vars:{'--near':'1'}},...Object.entries(parts).map(([key,part])=>{const [x,y]=at(spot(part));return {key,x,y,w,name:t(part[0]),line:phone?'':t(part[1]),chosen:chosen===key,vars:{'--near':chosen===key?'1':'.25'}}})],open);
    const you=$('selfList').querySelector('.self-you i');if(!you.firstChild)you.append($('profileAvatar'));
    $('selfRings').innerHTML=Object.entries(parts).map(([key,part])=>{const [x,y]=spot(part),far=Math.hypot(x,y);return `<ellipse class="orbit${chosen===key?' lit':''}" cx="${cx}" cy="${cy}" rx="${(far*rx).toFixed(1)}" ry="${(far*ry).toFixed(1)}"/>`}).join('');
  }
  function render(){
    if(!state.user)return;const title=$('selfTitle'),line=$('selfSay'),part=parts[chosen];for(const node of [title,line])node.removeAttribute('data-user-content');
    title.textContent=chosen==='you'?state.user.name:t(part?part[2]:'Everything here goes around you.');line.textContent=chosen==='you'?state.user.email:t(part?part[3]:'Press a light to change something. The one in the middle is you.');if(chosen==='you'){own(title);own(line)}
    sentence($('selfSpeak'),'Swasthi speaks {language}.',{language:$('languageSelect')});sentence($('profileSentence'),'Call me {name}. My username is {username}.',{name:$('profileName'),username:$('profileUsername')});
    for(const node of document.querySelectorAll('#account [data-part]'))node.hidden=node.dataset.part!==(chosen||'all');
    $('selfBack').hidden=!chosen;$('selfSky').classList.toggle('open',Boolean(chosen));renderReferralData();lock();window.SaathiDaily?.renderPreferenceSummary();draw();
  }
  function open(key){chosen=chosen===key?null:key;render();focus($('selfTitle'),$('selfSky'))}
  async function lock(){
    window.SwasthiPhone?.paint();
    const can=await window.SaathiLock.possible(),on=window.SaathiLock.on(),button=$('lockToggle');button.disabled=!can&&!on;button.textContent=t(on?'Take the lock off':can?'Lock it':'Not available');
  }
  $('lockToggle').onclick=async()=>{
    const button=$('lockToggle'),on=window.SaathiLock.on();button.disabled=true;
    try{await (on?window.SaathiLock.turnOff():window.SaathiLock.turnOn());toast(t(on?'The lock is off.':'Locked. Swasthi closes when you have been away for a minute.'),'success')}
    catch(error){toast(t(error.name==='NotAllowedError'?'Nothing changed. It needs your fingerprint, face or phone code.':'This device could not do it.'),'error')}finally{await lock();button.focus()}
  };
  $('selfBack').onclick=()=>{chosen=null;render();$('selfTitle').focus()};watch($('selfSky'),$('selfStage'),draw);render();
  window.SaathiSelf={render,open:key=>{chosen=key;render()}};
})();
