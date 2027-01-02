/* A week laid out. Seven landings of the stepwell go down to the water. Each holds what already has its hour, and the
   things without a day are set on the landings that still have room. A touch moves one to another day, or lets it float.
   Nothing moves before a yes, and one press puts it all back. */
(function(){
  'use strict';
  const {t,el,own,action}=window.SaathiSky,clock=window.SaathiClock;
  const WHY={trip:'You are travelling.',exam:'An exam day stays empty.',eve:'The exam is the next day. Nothing more.',late:'The day is nearly over.',full:'This day already holds a lot.',rest:'A lighter day.'};
  const fill=(key,values)=>t(key).replace(/\{(\w+)\}/g,(whole,name)=>values[name]??whole),number=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(value);
  const at=(day,time='12:00')=>clock.fromInput(day+'T'+time),say=(day,options)=>clock.say(at(day),options),hour=(day,time)=>clock.say(at(day,time),{hour:'numeric',minute:'2-digit'});
  let sheet,stairs,title,words,acts,error,week,open=null,before=null;

  function build(){
    if(sheet)return;sheet=el('dialog',null,'sky-sheet week-lay');sheet.id='weekLay';sheet.setAttribute('aria-labelledby','weekLayTitle');
    title=el('h2');title.id='weekLayTitle';title.tabIndex=-1;words=el('p',null,'week-say');stairs=el('div',null,'week-stairs');error=el('p',null,'sky-error');error.setAttribute('role','alert');acts=el('div',null,'sky-acts');
    sheet.append(title,words,stairs,error,acts);document.body.append(sheet);sheet.addEventListener('close',()=>{open=null});
  }
  const primary=(label,run)=>{const button=el('button',label,'sky-primary');button.type='button';button.onclick=run;return button};
  const link=(label,run)=>{const button=action(label,run);button.classList.add('sky-link');return button};
  const placed=()=>week.tasks.filter(task=>task.day);

  /** The first free hour of that day that no other thing here has taken. */
  function put(task,day){
    task.day=day;if(!day){task.time=null;return}
    const hours=week.days.find(one=>one.day===day).hours,taken=week.tasks.filter(one=>one!==task&&one.day===day).map(one=>one.time);
    task.time=hours.find(time=>!taken.includes(time))||hours.at(-1);
  }
  function lamp(task){
    const box=el('li',null,'week-task'+(task.high?' strong':'')+(open===task.id?' open':'')),face=el('button',null,'week-lamp');face.type='button';face.dataset.task=task.id;face.setAttribute('aria-expanded',String(open===task.id));
    face.append(el('i'),own(el('b',task.title)));if(task.day)face.append(el('small',hour(task.day,task.time)));
    face.onclick=()=>{open=open===task.id?null:task.id;draw(task.id)};box.append(face);
    if(open===task.id){
      const days=el('div',null,'week-days');days.setAttribute('role','group');days.setAttribute('aria-label',t('Another day'));
      for(const one of week.days){const choice=el('button',say(one.day,{weekday:'short'}));choice.type='button';choice.setAttribute('aria-pressed',String(task.day===one.day));choice.setAttribute('aria-label',say(one.day,{weekday:'long',day:'numeric',month:'long'}));choice.onclick=()=>{put(task,one.day);open=null;draw(task.id)};days.append(choice)}
      const wait=el('button',t('Let it wait'));wait.type='button';wait.setAttribute('aria-pressed',String(!task.day));wait.onclick=()=>{put(task,null);open=null;draw(task.id)};days.append(wait);box.append(days);
    }
    return box;
  }
  function draw(focus){
    const moving=placed(),waiting=week.tasks.filter(task=>!task.day);
    stairs.replaceChildren(...week.days.map((one,index)=>{
      const step=el('section',null,'week-step'),head=el('h3',index===0?t('Today'):index===1?t('Tomorrow'):say(one.day,{weekday:'long'}));step.style.setProperty('--step',index);head.append(el('small',say(one.day,{day:'numeric',month:'long'})));step.append(head);
      if(one.items.length){const fixed=el('ul',null,'week-fixed');for(const item of one.items.slice(0,6))fixed.append(own(el('li',(item.time?hour(one.day,item.time)+', ':'')+item.title)));if(one.items.length>6)fixed.append(el('li',fill('And {count} more',{count:number(one.items.length-6)})));step.append(fixed)}
      const here=moving.filter(task=>task.day===one.day).sort((a,b)=>a.time<b.time?-1:1);
      if(one.why&&(one.why==='rest'||!here.length))step.append(el('p',t(WHY[one.why]),'week-why'));
      if(here.length){const list=el('ul',null,'week-lamps');list.append(...here.map(lamp));step.append(list)}
      return step;
    }));
    if(waiting.length){const water=el('section',null,'week-water'),list=el('ul',null,'week-lamps');water.append(el('h3',t('These can wait')),el('p',t('A week does not have to hold everything.'),'week-why'));list.append(...waiting.map(lamp));water.append(list);stairs.append(water)}
    acts.replaceChildren(...(moving.length?[primary(moving.length===1?t('Give it its day'):fill('Give {count} things their day',{count:number(moving.length)}),keep)]:[]),link('Close',()=>sheet.close()));
    if(focus)stairs.querySelector('[data-task="'+focus+'"]')?.focus({preventScroll:true});
  }
  const refresh=()=>loadWorkspaceSections(workspaceSections.filter(item=>['tasks','today'].includes(item.key)));
  const send=moves=>api('/api/week/lay',{method:'POST',body:JSON.stringify({moves})});
  async function keep(event){
    const button=event.currentTarget;button.disabled=true;error.textContent='';
    try{before=(await send(placed().map(task=>({id:task.id,due_at:at(task.day,task.time)})))).before}catch(problem){error.textContent=problem.message;button.disabled=false;return}
    const count=before.length;title.textContent=count===1?t('It has its day now.'):fill('{count} things have their day now.',{count:number(count)});words.textContent=t('You can move any of them again from the planner.');stairs.replaceChildren();
    acts.replaceChildren(primary(t('Done'),()=>sheet.close()),link('Undo',async()=>{try{await send(before)}catch(problem){error.textContent=problem.message;return}sheet.close();toast(t('It is as it was before.'),'success');void refresh()}));title.focus({preventScroll:true});void refresh();
  }
  async function show(){
    build();open=null;error.textContent='';stairs.replaceChildren();acts.replaceChildren(link('Close',()=>sheet.close()));title.textContent=t('Looking at your week…');words.textContent='';if(!sheet.open)sheet.showModal();sheet.scrollTop=0;title.focus({preventScroll:true});
    try{week=await api('/api/week/lay')}catch(problem){title.textContent=t('Your week');error.textContent=problem.message;return}
    if(!sheet.open)return;const moving=placed().length;title.textContent=t(week.tasks.length?'A week you can carry':'Your week');
    words.textContent=!week.tasks.length?t('Everything already has its day. This is how the week stands.'):moving?t('These had no day, or their day had passed. I set them where there is room. Touch one to move it.'):t('This week is full. What has no day can wait.');draw();
  }
  window.SwasthiWeek={show};
})();
