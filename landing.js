/* The landing page: the sun that follows the reader, screens in the chosen language, and one small form. */
(() => {
  const copy = {
    en: {title:'Tell me',email:'Email',privacy:'We keep your email only to tell you when a paid plan is ready. Nothing is charged.',success:'Thank you. We will write to you when it is ready.',error:'We could not save your email. Please try again.',busy:'Saving…',limit:'Please try again in an hour.'},
    gu: {title:'મને જણાવજો',email:'ઇમેઇલ',privacy:'પૈસાવાળો પ્લાન તૈયાર થાય ત્યારે જણાવવા માટે જ તમારો ઇમેઇલ રાખીએ છીએ. કોઈ પૈસા લેવાતા નથી.',success:'આભાર. તૈયાર થશે ત્યારે લખીશું.',error:'ઇમેઇલ સાચવી શકાયો નહીં. ફરી પ્રયત્ન કરો.',busy:'સાચવીએ છીએ…',limit:'એક કલાક પછી ફરી પ્રયત્ન કરો.'},
    hi: {title:'मुझे बताएँ',email:'ईमेल',privacy:'पैसे वाला प्लान तैयार होने पर बताने के लिए ही आपका ईमेल रखते हैं। कोई पैसा नहीं लिया जाता।',success:'धन्यवाद। तैयार होने पर लिखेंगे।',error:'ईमेल सहेजा नहीं जा सका। फिर कोशिश करें।',busy:'सहेज रहे हैं…',limit:'एक घंटे बाद फिर कोशिश करें।'}
  };
  const metadata={"en": {"title": "Swasthi · One calm place for a whole life", "description": "Put down everything you are carrying in your head. Swasthi keeps it, and tells you one thing at a time. Free, in English, Gujarati and Hindi.", "locale": "en_IN"}, "gu": {"title": "Swasthi · આખી જિંદગી માટે એક શાંત જગ્યા", "description": "મનમાં જે કંઈ ઊંચકીને ફરો છો, એ બધું અહીં મૂકી દો. Swasthi એ સાચવશે, અને એક વખતે એક જ વાત કહેશે. મફત, અંગ્રેજી, ગુજરાતી અને હિન્દીમાં.", "locale": "gu_IN"}, "hi": {"title": "Swasthi · पूरी ज़िंदगी के लिए एक शांत जगह", "description": "मन में जो कुछ उठाए फिरते हैं, सब यहाँ रख दीजिए। Swasthi उसे संभालेगा, और एक बार में एक ही बात कहेगा। मुफ़्त, अंग्रेज़ी, गुजराती और हिन्दी में।", "locale": "hi_IN"}};
  const $=id=>document.getElementById(id),dialog=$('waitlistDialog'),form=$('waitlistForm'),status=$('waitlistStatus'),submit=$('waitlistSubmit');
  let lang='en',plan='plus',busy=false;

  // Where the sun stands when each part of the day is in the middle of the screen: across and down, in screen shares.
  const wide=[['.opening',.76,.84],['#morning',.93,.46],['#study',.62,.14],['#ask',.93,.15],['#bills',.93,.6],['.horizon',.8,.9],['#people',.8,1.4]];
  const narrow=[['.opening',.76,.85],['#morning',.86,.3],['#study',.84,.13],['#ask',.9,.03],['#bills',.86,.5],['.horizon',.76,.8],['#people',.76,1.4]];
  const sun=$('sun');let waiting=false;
  function moveSun(){
    waiting=false;const middle=scrollY+innerHeight/2,path=innerWidth>820?wide:narrow;
    const points=path.map(([selector,x,y],index)=>{const box=document.querySelector(selector).getBoundingClientRect(),top=box.top+scrollY;return[index?top+Math.min(box.height,innerHeight)/2:innerHeight/2,x,y]});
    let next=points.findIndex(point=>point[0]>middle);if(next<0)next=points.length;
    const from=points[Math.max(0,next-1)],to=points[Math.min(points.length-1,next)],share=to[0]>from[0]?Math.min(1,Math.max(0,(middle-from[0])/(to[0]-from[0]))):0,at=index=>from[index]+(to[index]-from[index])*share;
    sun.style.transform=`translate(${at(1)*innerWidth}px,${at(2)*innerHeight}px)`;
  }
  const follow=()=>{if(!waiting){waiting=true;requestAnimationFrame(moveSun)}};
  addEventListener('scroll',follow,{passive:true});addEventListener('resize',follow);addEventListener('load',follow);moveSun();

  // One question and its one sentence. It is read aloud by the phone itself, when the phone has a voice for this language.
  const hear=$('askHear'),voice=()=>{const all=window.speechSynthesis?.getVoices?.().filter(one=>one.lang?.toLowerCase().split(/[-_]/)[0]===lang)||[];return all.find(one=>/[-_]IN$/i.test(one.lang))||all[0]};
  function hearable(){window.speechSynthesis?.cancel?.();hear.hidden=!voice()}
  document.querySelectorAll('[data-ask]').forEach(button=>button.addEventListener('click',()=>{
    window.speechSynthesis?.cancel?.();
    document.querySelectorAll('[data-told]').forEach(one=>{one.hidden=one.dataset.told!==button.dataset.ask});
    document.querySelectorAll('[data-ask]').forEach(one=>{one.hidden=one===button});
    document.querySelector('[data-ask]:not([hidden])').focus({preventScroll:true});
  }));
  hear.addEventListener('click',()=>{const chosen=voice();if(!chosen)return;speechSynthesis.cancel();const words=new SpeechSynthesisUtterance(document.querySelector('[data-told]:not([hidden]) .sentence').textContent);words.voice=chosen;words.lang=chosen.lang;words.rate=.92;speechSynthesis.speak(words)});
  window.speechSynthesis?.addEventListener?.('voiceschanged',hearable);

  function update(value){
    lang=copy[value]?value:'en';const words=copy[lang];document.documentElement.lang=lang;
    $('waitlistTitle').textContent=words.title;$('waitlistLabel').textContent=words.email;$('waitlistPrivacy').textContent=words.privacy;submit.textContent=busy?words.busy:words.title;
    document.querySelectorAll('[data-shot]').forEach(image=>{const next=`/landing-${image.dataset.shot}-${lang}.webp`;if(image.getAttribute('src')!==next)image.src=next});
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
    const meta=metadata[lang];document.title=meta.title;document.querySelector('meta[name="description"]').content=meta.description;
    for(const key of ['title','description','locale'])document.querySelector(`meta[property="og:${key}"]`).content=meta[key];
    document.querySelector('meta[property="og:url"]').content=document.querySelector('link[rel="canonical"]').href=url.origin+'/?lang='+lang;
    hearable();
    follow();
  }
  window.updateLandingLanguage=update;
  let saved='';try{saved=localStorage.getItem('saathi-language')}catch(_){}
  update(new URLSearchParams(location.search).get('lang')||saved||document.documentElement.lang);

  document.querySelectorAll('[data-waitlist]').forEach(button=>button.addEventListener('click',()=>{if(busy)return;plan=button.dataset.waitlist;form.reset();status.textContent='';update(lang);dialog.showModal();$('waitlistEmail').focus()}));
  $('waitlistClose').addEventListener('click',()=>dialog.close());
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;busy=true;submit.disabled=true;update(lang);status.textContent='';
    const payload={email:form.email.value.trim(),plan,language:lang};
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
    try{
      const sessionResponse=await fetch('/api/me',{signal:controller.signal});
      if(!sessionResponse.ok)throw Error();
      const session=await sessionResponse.json();
      const response=await fetch('/api/waitlist',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf_token||''},body:JSON.stringify(payload)});
      if(!response.ok){status.textContent=response.status===429?copy[lang].limit:copy[lang].error;return;}
      status.textContent=copy[lang].success;form.reset();
    }catch(_){status.textContent=copy[lang].error;}finally{clearTimeout(timer);busy=false;submit.disabled=false;update(lang);}
  });
})();

