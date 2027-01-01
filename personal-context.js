/* What a person tells about themselves, kept as a blue inland letter. Each line is read by the AI only if they allow that line. */
(function(){
  'use strict';
  const {t,el,own,action}=window.SaathiSky,DAY=864e5,TONES=['Gentle','Direct and respectful'];
  const LINES={
    care:[['conditions','I live with','For example: diabetes, back pain'],['allergies','What does not suit me','For example: peanuts, penicillin'],['clinician_instructions','My doctor told me','In the doctor’s words'],['food_preferences','How I eat','For example: no onion, simple food'],['accessibility','What helps me','For example: short answers, large words']],
    study:[['level','What I study','For example: second year, mechanical'],['subjects','My subjects','For example: maths, thermodynamics'],['goal','What I want','For example: to clear maths this time'],['available_time','My time for it','For example: two hours in the evening'],['tone','Speak to me','']]
  };
  let api,notify,sheet=null,about='care',fields=[],writing=null,drafts={};
  const find=key=>fields.find(item=>item.category===about&&item.field===key),old=item=>Date.now()-new Date(item.reviewed_at)>90*DAY;
  const said=(key,value)=>key==='tone'&&TONES.includes(value)?t(value==='Gentle'?'gently':'plainly, with respect'):value;
  const path=key=>'/api/personal-context/'+about+'/'+key;
  async function load(){fields=(await api('/api/personal-context')).fields;if(sheet)draw()}
  const back=key=>sheet?.querySelector(`[data-line="${key}"]`)?.focus();

  function write(key,label,hint,item){
    const form=el('form',null,'letter-write'),name=el('label',t(label)),allow=el('label',null,'letter-allow'),tick=el('input'),error=el('p',null,'letter-error'),acts=el('div',null,'letter-acts'),save=el('button',t('Save'),'letter-save');let words;
    if(key==='tone'){words=el('select');for(const value of [...TONES,...(item&&!TONES.includes(item.value)?[item.value]:[])]){const option=own(el('option',said('tone',value)));option.value=value;words.append(option)}words.value=item?.value||TONES[0]}
    else{words=own(el('textarea'));words.maxLength=1500;words.rows=3;words.placeholder=t(hint);words.value=item?.value||''}
    words.value=drafts[about+key]??words.value;words.oninput=()=>{drafts[about+key]=words.value};
    words.required=true;words.id='letterWords';name.htmlFor='letterWords';error.setAttribute('role','alert');tick.type='checkbox';tick.checked=Boolean(item?.use_in_ai);save.type='submit';
    allow.append(tick,el('span',t(about==='care'?'Swasthi may read this line when we talk about my health.':'Swasthi may read this line when we study.')));
    const leave=()=>{delete drafts[about+key];writing=null;draw();back(key)};
    acts.append(save,action('Close',leave,'letter-link'));
    if(item)acts.append(action('Remove',async()=>{if(!await confirmAction({title:t('Remove this line?'),message:t('It is deleted from your account.'),confirmLabel:t('Remove')}))return;await api(path(key),{method:'DELETE',body:JSON.stringify({version:item.version})});writing=null;await load();back(key)},'letter-link'));
    form.append(name,words,allow,error,acts);
    form.onsubmit=async event=>{event.preventDefault();if(save.disabled)return;save.disabled=true;error.textContent='';try{await put(key,words.value,tick.checked,item);delete drafts[about+key];writing=null;await load();back(key)}catch(problem){error.textContent=t(problem.message);save.disabled=false}};
    return form;
  }
  // Pressing Save on words one has just written is the confirmation itself.
  const put=(key,value,use_in_ai,item)=>api(path(key),{method:'PUT',body:JSON.stringify({value,use_in_ai,version:item?.version||0,confirmed:true})});
  function draw(){
    const head=el('header'),title=el('h2',t(about==='care'?'About my health':'About my studies')),body=el('div',null,'letter-lines'),foot=el('footer'),other=about==='care'?'study':'care';title.id='letterTitle';
    head.append(title,action(other==='care'?'About my health':'About my studies',()=>{about=other;writing=null;draw();sheet.querySelector('h2').focus()},'letter-link'));title.tabIndex=-1;
    for(const [key,label,hint] of LINES[about]){
      const item=find(key),line=el('div',null,'letter-line');
      if(writing===key){line.append(write(key,label,hint,item));body.append(line);continue}
      const open=el('button');open.type='button';open.dataset.line=key;open.append(el('span',t(label)));if(item)open.append(own(el('b',said(key,item.value))));else open.append(el('i',t('write here')));
      open.onclick=()=>{writing=key;draw();document.getElementById('letterWords').focus()};line.append(open);
      if(item){
        const state=el('p',null,'letter-state');
        if(old(item))state.append(el('span',t('You wrote this more than 90 days ago, so it is not read.')+' '),action('It is still true',async()=>{await put(key,item.value,item.use_in_ai,item);await load();back(key)},'letter-link'));
        else state.textContent=t(item.use_in_ai?'Swasthi may read this line.':'Only you can read this line.');
        line.append(state);
      }
      body.append(line);
    }
    foot.append(el('p',t('No line is read until you allow it. A line you allow goes to the AI service that writes the replies, and only in talks about this subject. Your family never sees this letter.')));
    if(fields.some(item=>item.use_in_ai))foot.append(action('Let Swasthi read none of it',async()=>{await api('/api/personal-context/revoke',{method:'POST',body:'{}'});notify(t('No line will be read from now on. What was already sent cannot be taken back.'));await load()},'letter-link'));
    foot.append(action('Fold the letter',()=>sheet.close(),'letter-link'));
    sheet.replaceChildren(head,body,foot);
  }
  async function open(kind){
    about=kind;writing=null;sheet?.close();
    const here=sheet=el('dialog',null,'letter');here.setAttribute('aria-labelledby','letterTitle');const wait=el('h2',t('Loading...'));wait.id='letterTitle';here.append(wait);
    here.addEventListener('close',()=>{here.remove();if(sheet===here)sheet=null});
    // A stray Escape closes the line, not the letter, and the words wait in it.
    here.addEventListener('cancel',event=>{if(writing){event.preventDefault();const key=writing;writing=null;draw();back(key)}});
    document.body.append(here);here.showModal();
    const begin=async()=>{try{await load();sheet?.querySelector('h2').focus()}catch(error){if(sheet!==here)return;const line=el('p',t(error.message),'letter-error');line.setAttribute('role','alert');const title=el('h2',t('The letter could not be opened.'));title.id='letterTitle';const acts=el('div',null,'letter-acts');acts.append(action('Try again',begin,'letter-save'),action('Close',()=>here.close(),'letter-link'));here.replaceChildren(title,line,acts)}};
    await begin();
  }
  function connect(options){({api,notify}=options);document.querySelectorAll('[data-personal-context]').forEach(button=>button.onclick=()=>open(button.dataset.personalContext))}
  new MutationObserver(()=>{if(sheet&&!writing)draw()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.SaathiPersonal={connect,open};
})();
