/* A closed door on a shared phone. The device's own fingerprint, face or code opens it. It hides what is on the screen from
   someone who is holding an unlocked phone; it is not a second password, and the account settings say so. */
(function(){
  'use strict';
  const KEY='swasthi-lock',OPEN='swasthi-open',GRACE=60000,root=document.documentElement;
  const WORDS={
    en:['Swasthi is closed.','Your things are behind this door.','Open','It did not open. Try once more.','Log out instead','Could not log out. Check your internet and try again.','Call 112 for urgent help'],
    gu:['Swasthi બંધ છે.','તમારું બધું આ બારણાની અંદર છે.','ખોલો','ખૂલ્યું નહીં. ફરી એકવાર પ્રયત્ન કરો.','એના બદલે લૉગ આઉટ કરો','લૉગ આઉટ થયું નહીં. ઇન્ટરનેટ જુઓ અને ફરી પ્રયત્ન કરો.','તાત્કાલિક મદદ માટે 112 પર ફોન કરો'],
    hi:['Swasthi बंद है।','आपका सब कुछ इस दरवाज़े के अंदर है।','खोलें','खुला नहीं। एक बार फिर कोशिश करें।','इसके बजाय लॉग आउट करें','लॉग आउट नहीं हुआ। इंटरनेट देखें और फिर कोशिश करें।','तुरंत मदद के लिए 112 पर फ़ोन करें']
  };
  const STYLE=`#swasthiLock{position:fixed;inset:0;box-sizing:border-box;width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:24px;border:0;overflow:auto;background:linear-gradient(180deg,#05080f,#0d1726 62%,#14202c);color:#f2f7f9;font-family:"Anek Latin","Anek Gujarati","Anek Devanagari",system-ui,sans-serif;text-align:center}
#swasthiLock::backdrop{background:#05080f}#swasthiLock[open]{display:grid;place-content:center;justify-items:center}
#swasthiLock .door{position:relative;width:132px;height:212px;margin-bottom:40px;border-radius:66px 66px 3px 3px;background:#0a111c;box-shadow:0 0 0 2px #ffcf87,0 0 34px 5px rgb(255 190 105/.5),0 0 110px 26px rgb(255 170 80/.2)}
#swasthiLock .door::before{content:"";position:absolute;right:20px;top:112px;width:10px;height:10px;border-radius:50%;background:#ffcf87}#swasthiLock .door::after{content:"";position:absolute;left:-46px;right:-46px;bottom:-30px;height:28px;background:radial-gradient(50% 100% at 50% 0,rgb(255 200 120/.62),transparent)}
#swasthiLock h1{margin:0;font-size:clamp(30px,6vw,44px);font-weight:600;line-height:1.25;letter-spacing:-.01em;outline:0}#swasthiLock p{margin:10px 0 0;max-width:30ch;color:#cfdfe7;font-size:20px;line-height:1.5}#swasthiLock p:empty{display:none}#swasthiLock .wrong{color:#ffc0a6}
#swasthiLock button,#swasthiLock a{min-height:52px;margin-top:26px;padding:10px 34px;border:0;border-radius:30px;background:#f4cf7b;color:#14202c;font-family:inherit;font-size:21px;font-weight:600;line-height:1.4;cursor:pointer}#swasthiLock .quiet{margin-top:14px;padding:10px 16px;background:none;color:#dbe8ee;font-size:18px;font-weight:400;text-decoration:none}#swasthiLock .quiet:hover{text-decoration:underline;text-underline-offset:5px}
#swasthiLock :is(button,a):focus-visible{outline:3px solid #f6cf7a;outline-offset:4px}#swasthiLock button:disabled{opacity:.6}html[data-text-size="large"] #swasthiLock p{font-size:24px}html[data-text-size="large"] #swasthiLock .quiet{font-size:22px}
html[data-locked] [popover]{display:none!important}`;
  let box=null,locked=false,asking=false,left=0;
  const read=()=>{try{const value=JSON.parse(localStorage.getItem(KEY)||'null');return value?.id?value:null}catch(_){return null}};
  const stamp=()=>{try{sessionStorage.setItem(OPEN,String(Date.now()))}catch(_){}},fresh=()=>{try{return Date.now()-Number(sessionStorage.getItem(OPEN)||0)<GRACE}catch(_){return false}};
  const bytes=size=>crypto.getRandomValues(new Uint8Array(size)),pack=buffer=>btoa(String.fromCharCode(...new Uint8Array(buffer))),unpack=text=>Uint8Array.from(atob(text),sign=>sign.charCodeAt(0));
  const words=()=>WORDS[read()?.lang]||WORDS.en;

  async function ask(){
    const saved=read();if(!saved)return true;
    await navigator.credentials.get({publicKey:{challenge:bytes(32),allowCredentials:[{type:'public-key',id:unpack(saved.id),transports:['internal']}],userVerification:'required',timeout:60000}});return true;
  }
  function open(){locked=false;delete root.dataset.locked;stamp();box?.close();box?.remove();box=null}
  async function leave(wrong){
    try{
      const me=await fetch('/api/me',{credentials:'same-origin'});
      if(me.ok){const {csrf_token}=await me.json(),out=await fetch('/api/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf_token||''},body:'{}'});if(!out.ok)throw Error()}else if(me.status!==401)throw Error();
      window.SaathiRecovery?.forgetAccount();try{localStorage.removeItem(KEY)}catch(_){}if(window.SwasthiPhone?.forget())await new Promise(done=>setTimeout(done,900));location.replace('/');
    }catch(_){wrong.textContent=words()[5]}
  }
  function close(){
    if(locked||!read())return;locked=true;root.dataset.locked='';const copy=words(),make=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node};
    box=make('dialog');box.id='swasthiLock';box.lang=read().lang||'en';box.setAttribute('aria-labelledby','swasthiLockTitle');const door=make('div',null,'door'),title=make('h1',copy[0]),line=make('p',copy[1]),wrong=make('p',null,'wrong'),button=make('button',copy[2]),out=make('button',copy[4],'quiet'),help=make('a',copy[6],'quiet');
    title.id='swasthiLockTitle';door.setAttribute('aria-hidden','true');wrong.setAttribute('role','alert');button.type=out.type='button';help.href='tel:112';out.hidden=navigator.onLine===false;out.onclick=()=>leave(wrong);
    button.onclick=async()=>{if(asking)return;asking=button.disabled=true;wrong.textContent='';try{await ask();open()}catch(_){wrong.textContent=copy[3]}finally{asking=button.disabled=false}};
    // Escape and Back do not open a door.
    box.addEventListener('cancel',event=>event.preventDefault());box.addEventListener('close',()=>{if(locked&&box&&!box.open)raise()});
    box.append(door,title,line,wrong,button,out,help);root.append(box);raise();
  }
  const show=HTMLDialogElement.prototype.showModal;
  function raise(){if(!box?.isConnected)return;if(box.open)box.close();show.call(box);box.querySelector('button').focus()}
  // A sheet that opens by itself while the door is closed stays behind it.
  HTMLDialogElement.prototype.showModal=function(){const answer=show.call(this);if(locked&&this!==box)raise();return answer};

  root.append(Object.assign(document.createElement('style'),{textContent:STYLE}));
  if(read()&&!fresh())close();
  addEventListener('pagehide',()=>{if(!locked&&read())stamp()});
  document.addEventListener('visibilitychange',()=>{if(!read()||asking)return;if(document.hidden){left=Date.now();if(!locked)stamp()}else if(left&&Date.now()-left>=GRACE)close()});
  addEventListener('pageshow',event=>{if(event.persisted&&read()&&!fresh())close()});
  addEventListener('storage',event=>{if(event.key===KEY&&!event.newValue&&locked)open()});

  async function possible(){try{return Boolean(window.isSecureContext&&window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(_){return false}}
  async function turnOn(){
    const made=await navigator.credentials.create({publicKey:{challenge:bytes(32),rp:{name:'Swasthi'},user:{id:bytes(16),name:'Swasthi',displayName:'Swasthi'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});
    localStorage.setItem(KEY,JSON.stringify({id:pack(made.rawId),lang:root.lang||'en'}));stamp();
  }
  async function turnOff(){await ask();localStorage.removeItem(KEY)}
  // The door speaks the language the person last used here.
  new MutationObserver(()=>{const saved=read();if(saved&&!locked&&saved.lang!==root.lang)try{localStorage.setItem(KEY,JSON.stringify({...saved,lang:root.lang}))}catch(_){}}).observe(root,{attributes:true,attributeFilter:['lang']});
  window.SaathiLock={possible,on:()=>Boolean(read()),turnOn,turnOff,close};
})();
