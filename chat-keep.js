(()=>{
  'use strict';
  /* What is written to Swasthi in a conversation can already be a thing to keep: "doctor tomorrow at 5", "milk 60".
     It is understood on this device by the same words as the box on Today. It is only offered: nothing is sent and
     nothing is kept until the person touches it. */
  const t=text=>window.SaathiI18n?.t(text)||text,QUIET=/^(?:explain|write|solve|summari[sz]e|describe|translate|define|why|how|what|who|tell|make|create|generate|give|samjav\p{L}*|samjha\p{L}*|lakhi\p{L}*|likh\p{L}*|kem|shu|kya|kyu\p{L}*|સમજાવ[\p{L}\p{M}]*|લખી[\p{L}\p{M}]*|કેમ|શું|समझा[\p{L}\p{M}]*|लिख[\p{L}\p{M}]*|क्यों|क्या)(?![\p{L}\p{M}])/iu;
  let ready=null,offer=null,turn=0,input,box,options;
  const el=(tag,text,name)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(name)node.className=name;return node};
  const press=(label,run)=>{const button=el('button',label,'sky-link');button.type='button';button.onclick=run;return button};
  const load=()=>ready??=['/festivals.js?v=e4a9ff3e80','/everyday.js?v=96505c3478','/capture.js?v=2c83bb5dd7','/answers.js?v=bf6830b2d6','/deeds.js?v=c76ecaf0f5'].reduce((before,src)=>before.then(()=>new Promise((done,failed)=>{const script=el('script');script.src=src;script.onload=done;script.onerror=()=>{script.remove();failed(Error('offline'))};document.head.append(script)})),Promise.resolve()).then(()=>window.SaathiCapture.connect({api:options.api,notify:options.notify,saved:()=>{}})).catch(()=>{ready=null});
  function hide(){offer=null;box.hidden=true;box.replaceChildren()}
  async function look(){
    const mine=++turn,words=input.value.trim();if(!words||words.length>200||/\n/.test(words))return hide();
    await load();if(mine!==turn||!window.SaathiCapture?.offer)return;
    const found=window.SaathiCapture.offer(words);if(!found?.ask&&QUIET.test(words))return hide();
    // "Light bill bhari didhu" marks the bill. With a price in it, what was bought is money gone.
    let deed=found?.ask||found?.go?null:window.SaathiDeeds?.didAll(words)||window.SaathiDeeds?.did(words)||null;if(found?.items&&['more','ate'].includes(deed?.kind))deed=null;
    if(!found&&!deed)return hide();
    window.SaathiAnswers?.hush();offer=found||{};
    const line=el('p',null,'chat-keep-line');
    if(found?.ask)line.append(press(t('Answer from what I wrote'),()=>answer(words)));
    else if(found?.go)line.append(press(found.go.set?t('Change it'):t('Open {page}').replace('{page}',t(found.go.name)),()=>{const way=found.go;options.clear();turn++;hide();window.SwasthiPlaces.go(way,options).catch(error=>options.notify(t(error.message),'error'))}));
    else if(deed)line.append(press(t('Mark it done'),()=>done(deed,words,found)));
    else kept(line,found);
    box.replaceChildren(line);box.hidden=false;
  }
  function kept(line,found){
      const said=el('span');said.setAttribute('data-user-content','');
      found.items.forEach((item,index)=>{if(index)said.append('; ');said.append(el('strong',item.title),item.line?' '+item.line:'')});
      line.append(said,press(t('Keep it'),keep));
  }
  async function keep(event){
    const mine=offer,button=event.currentTarget;if(!mine||button.disabled)return;button.disabled=true;
    try{
      const undo=await mine.keep()||[];const views=[...new Map(mine.items.map(item=>[item.view,item.place]))];
      if(offer===mine){options.clear();turn++;offer=null;const line=el('p',t(mine.items.length===1?'1 thing is in its place.':'{count} things are in their places.').replace('{count}',new Intl.NumberFormat(document.documentElement.lang||'en').format(mine.items.length)),'chat-keep-line');
        for(const [view,place] of views){const link=el('a',t('Open {page}').replace('{page}',t(place)),'sky-link');link.href='/dashboard#'+view;line.append(link)}
        if(undo.length)line.append(press(t('Undo'),async event=>{const back=event.currentTarget;back.disabled=true;try{while(undo.length){await undo.at(-1)();undo.pop()}line.replaceChildren(t('It is as it was before.'));input.focus()}catch(error){back.disabled=false;options.notify(t(error.message),'error')}}));
        box.replaceChildren(line);box.hidden=false;input.focus()}
    }catch(error){button.disabled=false;options.notify(t(error.message),'error')}
  }
  async function done(deed,words,found){
    const tools={api:options.api,notify:options.notify,changed:async()=>{},aloud:false};hide();
    try{
      if(Array.isArray(deed)){const left=await window.SaathiDeeds.tellAll(deed,words,tools);if(left.length===deed.length)return none(found);options.clear();turn++;if(left.length)input.value=left.join(', ');return}
      const told=await window.SaathiDeeds.tell(deed,words,tools);if(told===true){options.clear();turn++}else if(!told)none(found);
    }catch(error){options.notify(t(error.message),'error')}
  }
  function none(found){
    options.notify(t('Nothing by that name is here.'),'info');if(!found?.items)return;
    offer=found;const line=el('p',null,'chat-keep-line');kept(line,found);box.replaceChildren(line);box.hidden=false;
  }
  async function answer(words){
    const ask=offer?.ask;if(!ask)return;hide();
    try{if(await window.SaathiAnswers.answer(ask,words,options.api,false)){options.clear();turn++}else window.SaathiHub?.search(words)}catch(error){options.notify(t(error.message),'error')}
  }
  /** options: {input, box, api, notify, clear} */
  function connect(value){options=value;({input,box}=value);let wait=0;input.addEventListener('input',()=>{clearTimeout(wait);turn++;if(!input.value.trim())return hide();wait=setTimeout(()=>void look(),250)});input.closest('form')?.addEventListener('submit',()=>{clearTimeout(wait);turn++;hide();window.SaathiAnswers?.hush()})}
  window.SwasthiChatKeep={connect};
})();
