/* Keys for home. Eight things only one person in a house may know, each hung where the others can find it.
   An empty place is only an outline, never a task that is late. Nothing here opens anything: passwords and full numbers are refused. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sheet,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  // Each key has its own head, so a person knows it by its shape as they know the keys in their pocket.
  const KEYS=[
    ['call','Who to call first','Who should they call, and why that person?','Bhavesh, my brother. He knows about the shop and the house.','M0 2 A16 16 0 1 1 -.1 2Z M0 10 A8 8 0 1 0 .1 10Z'],
    ['papers','Where the papers are','Where are the house, identity and medical papers?','Blue file, second shelf of the steel cupboard.','M-15 3 H15 V33 H-15Z M-7 11 V25 H7 V11Z'],
    ['bank','Bank and savings','Which banks, and who is the nominee?','SBI, Paldi branch. Nominee is Meena. Locker key is with Ba.','M0 0 L18 18 L0 36 L-18 18Z M0 11 L-7 18 L0 25 L7 18Z'],
    ['cover','Insurance and pension','Which policies, and who helps with a claim?','LIC policy is in the blue file. Agent is Rakesh.','M0 36 C-26 24 -18 2 0 2 C18 2 26 24 0 36Z M0 25 C10 20 9 11 0 11 C-9 11 -10 20 0 25Z'],
    ['owed','What is owed','What is still to be paid, and what should come back?','Home loan at HDFC until 2031. Ramesh has our drill.','M-9 4 A10 10 0 1 1 -9.1 24 A10 10 0 0 1 -9 4Z M9 4 A10 10 0 1 1 8.9 24 A10 10 0 0 1 9 4Z M-9 10 A4 4 0 1 0 -8.9 18 A4 4 0 0 0 -9 10Z M9 10 A4 4 0 1 0 9.1 18 A4 4 0 0 0 9 10Z M-5 20 H5 V36 H-5Z'],
    ['runs','What runs by itself','What gets paid or delivered without anyone asking?','Rent on the 5th. Milk, internet and school fees.','M0 0 L5 12 L18 12 L8 21 L12 35 L0 27 L-12 35 L-8 21 L-18 12 L-5 12Z'],
    ['accounts','Photos and accounts','Where are the photos, and who may open what?','Photos are in Google Photos. Meena is my contact there.','M-18 18 C-10 2 10 2 18 18 C10 34 -10 34 -18 18Z M0 12 A6 6 0 1 0 .1 12Z'],
    ['letter','Words for them','What would you like them to have in writing?','What you are proud of in them, and how you like things done.','M0 36 C-8 28 -20 22 -18 11 C-16 1 -4 1 0 9 C4 1 16 1 18 11 C20 22 8 28 0 36Z']
  ];
  const of=kind=>KEYS.find(([key])=>key===kind);
  let data=null,looking=null,editing=null,open=false,fresh=null;const drafts={};
  const kept=kind=>data.keys.find(item=>item.kind===kind);
  const day=value=>new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{timeZone:window.SaathiClock.zone?.(),day:'numeric',month:'long',year:'numeric'}).format(new Date(value));
  function choose(kind){if(!kept(kind))return write(kind);looking=kind;open=false;fresh=null;render();focus($('keysTitle'),$('keysSky'))}
  function back(){looking=null;open=false;render();focus($('keysTitle'),$('keysSky'))}
  async function remove(){
    if(!await confirmAction({title:t('Take this key down?'),message:t('What you wrote on it will be deleted.'),confirmLabel:t('Delete')}))return;
    await api('/api/keys/'+looking,{method:'DELETE'});looking=null;await reload('keys');$('keysTitle').focus();
  }
  async function still(){await api('/api/keys/'+looking,{method:'PUT',body:JSON.stringify({still:true})});await reload('keys');toast(t('Good. Nothing to change.'),'success');$('keysTitle').focus()}
  function words(){
    const item=looking&&kept(looking),title=$('keysTitle'),line=$('keysSay'),text=$('keysWords'),acts=$('keysActs');if(!item)looking=null;
    acts.replaceChildren();text.hidden=$('keysAll').hidden=!item;$('keysBelow').hidden=!data.keys.length;
    if(item){
      title.textContent=t(of(looking)[1]);own(text).textContent=item.words;say(line,item.old?'You last looked at this on {day}. Is it still true?':'True on {day}.',{day:day(item.checked)});
      const edit=()=>write(looking);acts.append(item.old?action('Still true',still,'sky-primary'):action('Change it',edit,'sky-primary'),...(item.old?[action('Change it',edit,'sky-secondary')]:[]),...more('keysMore',t(of(looking)[1]),open,()=>{open=!open;render()},[action('Delete',remove)]));return;
    }
    title.textContent=t('So they never have to ask');const next=KEYS.find(([kind])=>!kept(kind));
    line.textContent=t(fresh?'It hangs where they can find it.':data.keys.length?'Press a key to read it. An outline is a place for one more.':'Some things in a home only you know. Hang a key for each, for a day when you are travelling, unwell or simply asleep.');
    if(next)acts.append(action(data.keys.length?'Hang another key':'Hang the first key',()=>write(next[0]),'sky-primary'));
  }

  const place=(width,height)=>{
    const phone=small(),rows=phone?[3,2,3]:width>=620?[4,4]:[3,2,3],tall=height/rows.length,scale=Math.min(phone?1:1.5,(tall-70)/112),spots=[];
    rows.forEach((count,row)=>{
      const across=Math.max(...rows),step=width/(rows.length===2?across+.5:across);
      for(let n=0;n<count;n++)spots.push({x:rows.length===2?step*(n+.5+(row%2)*.5):width/2+(n-(count-1)/2)*step,y:row*tall+Math.max(18,(tall-112*scale-56)*.62)+((n*37+row*11)%3)*(phone?5:12),w:step-8});
    });
    return {spots,scale,tall};
  };
  function draw(){
    if(!data)return;const stage=$('keysStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const {spots,scale,tall}=place(width,height),svg=$('keysHung');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    svg.innerHTML=`<defs><linearGradient id="keyMetal" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff0c2"/><stop offset=".35" stop-color="#e9b95c"/><stop offset=".7" stop-color="#a8702a"/><stop offset="1" stop-color="#e2b566"/></linearGradient><linearGradient id="keyDull" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#b8aa8a"/><stop offset="1" stop-color="#6d5a3c"/></linearGradient><linearGradient id="keyThread" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${-Math.min(tall*.6,120)}" y2="0"><stop stop-color="#e8d9b0" stop-opacity="0"/><stop offset="1" stop-color="#e8d9b0" stop-opacity=".62"/></linearGradient><radialGradient id="keyGlow"><stop stop-color="#ffd37a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd37a" stop-opacity="0"/></radialGradient></defs>`+KEYS.map(([kind,,,,head],n)=>{
      const item=kept(kind),{x,y}=spots[n],cls=(item?item.old?'dull':'hung':'empty')+(kind===looking?' chosen':'')+(kind===fresh?' fresh':''),s=scale;
      // The teeth differ too, so no two keys would open the same lock.
      const teeth=[[9,6,12],[12,8,7],[7,12,9],[13,7,11],[8,11,6],[11,6,10],[6,10,13],[12,9,8]][n];
      const shaft=`M-3.4 34 H3.4 V74 H${teeth[0]+3} V79 H3.4 V83 H${teeth[1]+3} V88 H3.4 V91 H${teeth[2]+1} V97 H-3.4Z`;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" class="key ${cls}"><g class="sway" style="animation-delay:${-n*.9}s;transform-origin:0 ${-Math.min(tall*.6,120)}px"><path class="thread" d="M.01 ${-Math.min(tall*.6,120)} L0 0"/><circle class="halo" cy="${50*s}" r="${86*s}"/><g transform="scale(${s.toFixed(3)})"><path class="shape" fill-rule="evenodd" d="${head}"/><path class="shape" d="${shaft}"/></g></g></g>`;
    }).join('');
    lights($('keysList'),KEYS.map(([kind,name],n)=>{const item=kept(kind),{x,y,w}=spots[n];return {key:kind,w,x,y:y+22-6,name:t(name),line:t(item?'Written':'Not yet'),chosen:kind===looking,cls:'doorkey '+(item?'kept':'bare'),vars:{'--key':(106*scale).toFixed(0)+'px'}}}),choose);
    for(const label of $('keysList').querySelectorAll('b,small'))label.removeAttribute('data-user-content');
  }
  function render(value){if(value?.keys)data=value;if(!data)return;words();draw();if($('keySheet').open)phrase()}

  const field=$('keyWords'),care=$('keyCare');
  function phrase(){const [,name,question,hint]=of(editing);$('keySheetTitle').textContent=t(question);field.placeholder=t(hint);field.setAttribute('aria-label',t(name))}
  const heavy=()=>{care.hidden=!window.SaathiCapture?.danger?.(field.value)};
  function write(kind){editing=kind;$('keyError').textContent='';phrase();field.value=drafts[kind]??kept(kind)?.words??'';heavy();$('keySheet').showModal();field.focus()}
  field.oninput=heavy;
  // Closing the sheet does not throw away what was half written.
  $('keySheet').addEventListener('close',()=>{if(editing===null)return;if(field.value.trim()&&field.value.trim()!==kept(editing)?.words)drafts[editing]=field.value;else delete drafts[editing]});
  sheet({dialog:$('keySheet'),form:$('keyForm'),error:$('keyError'),close:$('keyClose'),back:$('keysTitle'),save:async()=>{
    const kind=editing;await api('/api/keys/'+kind,{method:'PUT',body:JSON.stringify({words:field.value})});
    delete drafts[kind];editing=null;looking=null;fresh=kind;$('keySheet').close();await reload('keys');focus($('keysTitle'),$('keysSky'));
  }});
  $('keysAll').onclick=back;
  /** The phone or computer makes the page itself, on paper or as a PDF, so nothing leaves this device. */
  $('keysPrint').onclick=()=>{
    document.querySelector('.story-book')?.remove();const page=own(el('article',null,'story-book key-page'));page.append(el('h1',t('Keys for home')),el('p',[state.user?.name,day(Date.now())].filter(Boolean).join(', ')));
    for(const [kind,name] of KEYS){const item=kept(kind);if(!item)continue;const part=el('div');part.append(el('h3',t(name)),el('p',item.words));page.append(part)}
    page.append(el('small',t('Urgent help: 112. No passwords are written here.')));document.body.append(page);addEventListener('afterprint',()=>page.remove(),{once:true});print();
  };
  $('keysTell').onclick=async()=>{
    const text=t('I have written down where everything at home is, for a day when you cannot ask me. Ask me where the page is, and I will show you.');
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('Could not open sharing. Select the words and copy them instead.'),'error')}
  };
  watch($('keysSky'),$('keysStage'),()=>requestAnimationFrame(draw));
  window.SaathiKeys={render,show:choose};
})();
