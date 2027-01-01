/* For a hard day: a balloon that rises as you set things down until tomorrow, and a match that asks for only two minutes. */
(function(){
  'use strict';
  const {t,el,own,action,say}=window.SaathiSky;let api,refreshTasks;
  const number=value=>new Intl.NumberFormat(document.documentElement.lang||'en').format(value);
  const DAY=864e5,when=at=>{const clock=window.SaathiClock,day=clock.date(new Date(at)),away=Math.round((Date.parse(day)-Date.parse(clock.date()))/DAY),hour=clock.say(at,{hour:'numeric',minute:'2-digit'});return (away===0?t('Today'):away===1?t('Tomorrow'):away===-1?t('Yesterday'):clock.say(at,{day:'numeric',month:'short'}))+', '+hour};
  function room(cls){
    const d=el('dialog',null,cls),words=el('div'),title=el('h1'),line=el('p'),acts=el('div',null,'sky-acts'),error=el('p',null,'sky-error');
    title.id='lighterTitle';title.tabIndex=-1;d.setAttribute('aria-labelledby',title.id);line.setAttribute('role','status');error.setAttribute('role','alert');words.append(title,line,acts,error);d.append(words);document.body.append(d);d.addEventListener('close',()=>d.remove());
    return {d,words,title,line,acts,error,leave:(label='Close')=>action(label,()=>d.close())};
  }
  const SACKS=6,BALLOON='<svg viewBox="0 0 220 330"><defs><radialGradient id="balloonSkin" cx=".5" cy=".82" r=".85"><stop offset="0" stop-color="#fff0c2"/><stop offset=".3" stop-color="#f4b860"/><stop offset=".7" stop-color="#c4604a"/><stop offset="1" stop-color="#6d3348"/></radialGradient></defs><path d="M110 6C52 6 14 48 14 102c0 52 40 88 74 128h44c34-40 74-76 74-128C206 48 168 6 110 6Z" fill="url(#balloonSkin)"/><path d="M110 6C84 30 70 62 70 104c0 48 14 88 28 126M110 6c26 24 40 56 40 98 0 48-14 88-28 126M110 6v224" fill="none" stroke="#fff3d0" stroke-opacity=".3" stroke-width="1.5"/><path d="M90 230l6 38M130 230l-6 38" stroke="#e8d3b0" stroke-width="1.6"/><path class="balloon-fire" d="M110 262c-9-9-4-18 0-27 4 9 9 18 0 27Z" fill="#fff2b8"/><path d="M92 268h36l-4 27a5 5 0 0 1-5 4h-18a5 5 0 0 1-5-4Z" fill="#8a5a35"/><path d="M92 268h36M94 279h32M95 289h30" stroke="#c99a68" stroke-width="2"/>'+Array.from({length:SACKS},(_,i)=>{const x=86+i*9.6;return `<g class="sack"><path d="M${x} 270v${12+i%2*13}" stroke="#d9c4a0" stroke-width="1"/><path d="M${x-4.6} ${298+i%2*13-12}c-4 6-2 13 4.6 13s8.6-7 4.6-13l-3-5h-3.2Z" fill="#b89b6c"/></g>`}).join('')+'</svg>';
  /** Nothing is moved until the person says so, and what matters most is never offered. */
  async function balloon(){
    const plan=await api('/api/care/plan-preview'),{d,words,title,line,acts,error,leave}=room('balloon-room'),sky=el('div',null,'balloon-sky'),basket=el('div',null,'balloon');
    let items=plan.tasks,chosen=new Set(),saving=false;sky.setAttribute('aria-hidden','true');basket.innerHTML=BALLOON;sky.append(basket);d.append(sky);
    const list=el('ul',null,'balloon-things');line.after(list);
    const go=action('Until tomorrow',async()=>{
      if(!chosen.size)return;saving=true;error.textContent='';draw();
      try{const {moved}=await api('/api/care/lighten-plan',{method:'POST',body:JSON.stringify({items:items.filter(item=>chosen.has(item.id)).map(({id,due_at,proposed_at})=>({id,due_at,proposed_at}))})});
        list.remove();basket.classList.add('away');title.textContent=t('Lighter now.');say(line,moved===1?'One thing will wait until tomorrow.':'{count} things will wait until tomorrow.',{count:document.createTextNode(number(moved))});const done=leave();done.className='sky-primary';acts.replaceChildren(done);done.focus();refreshTasks()?.catch?.(()=>{});
      }catch(problem){saving=false;error.textContent=t(problem.message);items=(await api('/api/care/plan-preview')).tasks;draw()}
    },'sky-primary');
    function draw(){
      chosen=new Set([...chosen].filter(id=>items.some(item=>item.id===id)));
      const down=items.length?chosen.size/items.length:1,hung=Math.min(SACKS,items.length),gone=Math.round(hung*down);basket.style.setProperty('--lift',down.toFixed(3));
      [...basket.querySelectorAll('.sack')].forEach((sack,i)=>{sack.classList.toggle('none',i>=hung);sack.classList.toggle('down',i<gone)});
      if(!items.length){title.textContent=t('Your day is already light.');line.textContent=t('Nothing here can wait for tomorrow. What is left today is important, or there is nothing.');list.replaceChildren();acts.replaceChildren(leave());return}
      title.textContent=t('What can wait for tomorrow?');line.textContent=t('Set down a few things and see. What you marked as important stays with you.');
      for(const item of items){let row=[...list.children].find(one=>one.firstChild.dataset.id===String(item.id));
        if(!row){row=el('li');const sack=el('button');sack.type='button';sack.dataset.id=item.id;sack.append(own(el('b',item.title)),own(el('span')));sack.onclick=()=>{if(saving)return;chosen.has(item.id)?chosen.delete(item.id):chosen.add(item.id);draw()};row.append(sack);list.append(row)}
        const sack=row.firstChild,down=chosen.has(item.id);sack.setAttribute('aria-pressed',String(down));sack.lastChild.textContent=when(down?item.proposed_at:item.due_at)}
      for(const row of [...list.children])if(!items.some(item=>String(item.id)===row.firstChild.dataset.id))row.remove();
      go.hidden=!chosen.size;if(!go.isConnected)acts.replaceChildren(go,leave());
    }
    draw();d.showModal();title.focus();
  }
  const STEPS=['Drink a glass of water, slowly.','Open a window and look far away.','Wash your face with cool water.','Put one thing back in its place.','Stand up and stretch your arms.','Say hello to one person.','Count ten slow breaths.'],BURN=120;
  /** Two minutes, because beginning is the hard part. The match never asks why it was put out. */
  async function match(){
    const open=(await api('/api/tasks')).tasks.filter(task=>!task.completed).sort((a,b)=>(a.due_at||'9').localeCompare(b.due_at||'9')).slice(0,4),offers=[],first=Math.floor(Date.now()/36e5);
    for(let i=0;i<STEPS.length;i++){if(open[i])offers.push({task:open[i]});offers.push({step:STEPS[(first+i)%STEPS.length]})}
    const {d,title,line,acts,leave}=room('match-room'),stick=el('div',null,'match');stick.setAttribute('aria-hidden','true');stick.append(el('b'),el('i'),el('u'));d.append(stick);
    let at=0,timer=null,from=0;const offer=()=>offers[at%offers.length],strong=(label,run)=>action(label,run,'sky-primary'),stop=()=>{clearInterval(timer);timer=null;stick.classList.remove('lit')};
    d.addEventListener('close',stop);
    const ask=()=>{stop();stick.style.setProperty('--burnt',0);const {task,step}=offer();if(task)say(title,'{name}: only two minutes.',{name:task.title});else title.textContent=t(step);line.textContent=t(task?'One match. When it goes out you may stop, and it counts.':'One small thing for the body. There is nothing to write down.');acts.replaceChildren(strong('Strike the match',strike),action('Something else',()=>{at++;ask();title.focus()}),leave())};
    function strike(){from=Date.now();stick.classList.add('lit');line.textContent=t('Swasthi stays quiet until it burns out.');acts.replaceChildren(action('It is done',finish),action('Blow it out',()=>over('It is out. You began, and that counts.')));acts.firstChild.focus();clearInterval(timer);timer=setInterval(()=>{const gone=Math.min(1,(Date.now()-from)/1000/BURN);stick.style.setProperty('--burnt',gone.toFixed(4));if(gone===1)over('The match is out. You began, and that was the hard part.')},500)}
    async function finish(){const {task}=offer();if(task){await api('/api/tasks/'+task.id,{method:'PATCH',body:JSON.stringify({completed:true})});refreshTasks()?.catch?.(()=>{});for(let i=offers.length;i--;)if(offers[i].task?.id===task.id)offers.splice(i,1);at--}over('You did it.',true)}
    function over(words,done=false){
      stop();title.textContent=t(words);line.textContent=t('You can rest now. Nothing more is expected.');const {task}=done?{}:offer(),next=action('Another small thing',()=>{at++;ask();title.focus()});
      acts.replaceChildren(leave('Rest'),...(task?[action('Go on by candle',()=>{d.close();return window.SaathiHub.focus(task.id)})]:[]),next);acts.firstChild.className='sky-primary';acts.firstChild.focus();
    }
    ask();d.showModal();title.focus();
  }
  window.SaathiLighter={connect(options){({api,refreshTasks}=options)},balloon,match};
})();
