/* Search and focus are loaded only when opened. Today uses the existing data loader. */
(function(){
  'use strict';
  const state={api:null,user:null,notify:()=>{},openView:null,openTask:null};
  const t=value=>window.SaathiI18n?.t(value)||value;
  function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
  function button(label,action,cls='secondary'){const el=node('button',t(label),cls);el.type='button';
    // A press that could not finish says so; it never fails in silence.
    el.onclick=action&&(event=>{const done=action(event);if(done?.catch)done.catch(error=>state.notify?.(t(error.message),'error'));return done});return el}
  function dialog(title){const d=node('dialog',null,'hub-dialog'),head=node('header'),h=node('h2',t(title));h.id='hub-title-'+crypto.randomUUID();d.setAttribute('aria-labelledby',h.id);head.append(h,button('Close',()=>d.close()));d.append(head);document.body.append(d);d.addEventListener('close',()=>d.remove());return d}
  function showError(box,error){box.textContent=t(error.message||'Something went wrong.');box.setAttribute('role','alert')}
  async function openItem(item){
    if(item.kind==='conversation'){location.href='/chat?conversation='+item.id;return}
    if(item.kind==='note'){await window.SaathiWorkspace.openNote(item.id);return}
    const [view,tool,act]=PLACES[item.kind]||[];if(!view)return;
    // Chat has no pages of its own, so the thing opens on the dashboard.
    if(!state.openView){location.href='/dashboard?found='+encodeURIComponent(item.kind+'-'+(['key','gift'].includes(item.kind)?item.title:item.id))+'#'+view;return}
    if(item.kind==='task'&&state.openTask){await state.openTask(item.id);return}
    state.openView(view);await window.loadViewSections(view);
    if(item.kind==='reminder'){const found=(await state.api('/api/reminders/'+item.id)).reminder;window.editReminder(found);return}
    if(item.kind==='moment'&&!item.title)return;
    window[tool]?.[act](['key','gift'].includes(item.kind)?item.title:item.kind==='moment'?{id:item.id,words:item.title,day:item.excerpt}:item.id);
  }
  // Where each kind lives, and how that page opens one of them.
  const PLACES={peg:['pegs','SaathiPegs','show'],move:['moves','SaathiMoves','show'],learnt:['nights','SaathiNights','show'],kin:['kin','SaathiKin','show'],task:['tasks'],story:['stories','SaathiStories','show'],moment:['moments','SaathiMoments','show'],thing:['home','SaathiHome','show'],key:['keys','SaathiKeys','show'],bill:['bills','SaathiBills','show'],reminder:['reminders'],meeting:['meetings','SaathiMeetings','show'],person:['people','SaathiPeople','show'],health:['body'],exam:['exams','SaathiExams','show'],debt:['debts','SaathiDebts','show'],dream:['dreams','SaathiDreams','show'],dish:['food','SaathiFood','show'],wish:['someday','SaathiSomeday','show'],bring:['bring','SaathiBring','show'],supply:['supplies','SaathiSupplies','show'],comer:['daily','SaathiComers','show'],result:['results','SaathiResults','show'],trip:['trips','SaathiTrips','show'],chance:['applications','SaathiApplications','show'],gift:['gifts','SaathiGifts','show'],journal:['journal','SaathiJournal','show']};
  const KIND={learnt:'Study time',peg:'Who has what',move:'Movement',kin:'Family health',conversation:'Conversation',note:'Note',task:'Task',moment:'Good moments',story:'Stories',thing:'Home',key:'Keys for home',bill:'Bill',reminder:'Reminder',meeting:'Meeting',person:'Your people',health:'Health',exam:'Exam',debt:'Lent and borrowed',dream:'Dreams',dish:'Food',wish:'Someday',bring:'To bring',supply:'What runs out',comer:'Comes every day',journal:'Journal',result:'Results',trip:'Journeys',chance:'Applications',gift:'Gift book'};
  const KEY={call:'Who to call first',papers:'Where the papers are',bank:'Bank and savings',cover:'Insurance and pension',owed:'What is owed',runs:'What runs by itself',accounts:'Photos and accounts',letter:'Words for them'};
  /** One line that often answers the question by itself: where it is kept, how much, and when. */
  function found(item){
    const say=(at,options,zone)=>window.SaathiClock.say(at,options,zone),date=value=>say(value,{day:'numeric',month:'long',year:'numeric'},'UTC'),parts=[];
    if(item.kind==='moment')return date(item.excerpt);
    if(item.kind==='person')return item.excerpt?t('Birthday')+': '+say('2024-'+item.excerpt,{day:'numeric',month:'long'},'UTC'):'';
    if(item.kind==='thing'&&item.excerpt)parts.push(t('Kept: {place}').replace('{place}',item.excerpt));
    if(item.amount)parts.push(new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(item.amount)%1?2:0}).format(item.amount));
    if(item.at)parts.push(item.at.length>10?say(item.at,{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}):date(item.at));
    if(item.kind!=='thing'&&item.excerpt)parts.push(item.excerpt);
    return parts.join(', ');
  }
  /** Opens what a search in Chat found. */
  async function arrive(){
    const [,kind,id]=/^([a-z]+)-([a-z0-9]+)$/.exec(new URLSearchParams(location.search).get('found')||'')||[];if(!PLACES[kind])return;
    history.replaceState(history.state,'',location.pathname+location.hash);await openItem({kind,id:Number(id)||0,title:kind==='key'&&KEY[id]||kind==='gift'?id:'',excerpt:''});
  }
  function search(words=''){
    if(!state.user)return;
    const d=dialog('Search your workspace'),input=node('input'),list=node('div',null,'hub-results'),message=node('p',t('A word is enough. Ask where the passport is, or what Ba said.'),'helper');
    input.type='search';input.maxLength=100;input.placeholder=t('Where is the passport?');input.setAttribute('aria-label',t('Search your workspace'));message.setAttribute('role','status');
    d.append(input,message,list);let timeout,controller,sequence=0;
    async function run(){
      const query=input.value.trim(),turn=++sequence;controller?.abort();list.replaceChildren();
      if(query.length<2){message.textContent=t('Type at least two characters.');return}
      controller=new AbortController();message.textContent=t('Searching…');
      try{const data=await state.api('/api/workspace/search?q='+encodeURIComponent(query),{signal:controller.signal});if(turn!==sequence||!d.open)return;
        message.textContent=data.items.length?t('Results from your account.'):t('No matching items.');
        if(!data.items.length)list.append(button('Ask in the conversation',()=>{d.close();window.SwasthiPlaces.go({do:'talk',words:query},state)},'sky-link'));
        for(const item of data.items){const entry=node('button',null,'hub-result');entry.type='button';entry.append(node('small',t(KIND[item.kind])),node('strong',item.kind==='key'?t(KEY[item.title]):item.kind==='health'?t(window.SaathiSky?.health.names[item.title]||item.title):item.title),node('span',found(item)));entry.onclick=()=>{d.close();openItem(item).catch(error=>state.notify(t(error.message),'error'))};list.append(entry)}
      }catch(error){if(error.name!=='AbortError'&&turn===sequence)showError(message,error)}
    }
    input.oninput=()=>{clearTimeout(timeout);controller?.abort();sequence++;timeout=setTimeout(run,250)};
    input.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();d.close();return}if(event.key==='Enter'){event.preventDefault();clearTimeout(timeout);run()}};
    d.addEventListener('close',()=>{sequence++;clearTimeout(timeout);controller?.abort()});d.showModal();input.focus();if(typeof words==='string'&&words){input.value=words.slice(0,100);run()}
  }
  /** One candle. It burns down with the time, and it can be put out and lit again. No running digits to watch. */
  async function focus(taskId=null,asked=0){
    const sky=window.SaathiSky,d=node('dialog',null,'candle-room'),form=node('form'),title=node('h1'),sentence=node('p',null,'sky-sentence'),status=node('p'),actions=node('div',null,'sky-acts'),tasks=node('select'),length=node('select'),candle=node('div',null,'candle'),wax=node('i'),flame=node('b');
    title.id='candleTitle';title.tabIndex=-1;d.setAttribute('aria-labelledby',title.id);status.setAttribute('role','status');candle.setAttribute('aria-hidden','true');candle.append(flame,wax);tasks.setAttribute('aria-label',t('Choose a task'));length.setAttribute('aria-label',t('Session length'));
    for(const minutes of [25,50]){const option=node('option',minutes+' '+t('minutes'));option.value=String(minutes);length.append(option)}
    if(asked){if(![25,50].includes(asked)){const option=node('option',t(asked===1?'1 minute':'{count} minutes').replace('{count}',asked));option.value=String(asked);length.append(option)}length.value=String(asked)}
    form.append(title,sentence,status,actions);d.append(form,candle);document.body.append(d);d.addEventListener('close',()=>d.remove());
    let current=null,remaining=0,total=1500,measured=Date.now(),interval,busy=false,settling=false,clientId=crypto.randomUUID();
    // Three soft strokes of a bell when the candle has burned down. The sound is made here, so there is no file to fetch.
    let sound=null;const wake=()=>{try{sound??=new (window.AudioContext||window.webkitAudioContext)();sound.resume()}catch(_){}};
    function ring(){
      navigator.vibrate?.([200,120,200]);if(!sound)return;
      for(let stroke=0;stroke<3;stroke++)for(const [pitch,loud] of [[528,.22],[1056,.08],[1584,.03]]){const tone=sound.createOscillator(),level=sound.createGain(),at=sound.currentTime+stroke*1.5;tone.frequency.value=pitch;level.gain.setValueAtTime(loud,at);level.gain.exponentialRampToValueAtTime(.0001,at+1.4);tone.connect(level).connect(sound.destination);tone.start(at);tone.stop(at+1.45)}
    }
    d.addEventListener('close',()=>setTimeout(()=>sound?.close(),5000));if(asked)wake();
    const active=()=>['running','paused'].includes(current?.status),close=()=>button('Close',()=>d.close(),'sky-link');
    function tick(){
      const seconds=Math.max(0,remaining-(current?.status==='running'?Math.floor((Date.now()-measured)/1000):0)),minutes=Math.ceil(seconds/60);candle.style.setProperty('--left',(active()?seconds/total:current?.status==='completed'?0:1).toFixed(4));
      if(active()){const line=current.status==='paused'?t('The candle is out. Light it again when you are ready.'):t(minutes===1?'One minute left.':'{count} minutes left.').replace('{count}',minutes);if(status.textContent!==line)status.textContent=line}
      if(!seconds&&current?.status==='running'&&!settling){settling=true;refresh().catch(error=>showError(status,error))}
    }
    function render(session){
      const before=current?.status;current=session;if(session?.status==='completed'&&before==='running')ring();settling=false;measured=Date.now();remaining=session?.remaining_seconds??Number(length.value||25)*60;total=session?.duration_seconds||remaining||1500;status.removeAttribute('data-user-content');
      const chosen=active()&&[...tasks.options].find(option=>option.value===String(session.task_id||''));sentence.hidden=active();title.removeAttribute('data-user-content');
      title.textContent=active()?(chosen?.value?chosen.textContent:t('One thing at a time.')):t(session?.status==='completed'&&before==='running'?'That is enough. Rest your eyes.':'One candle, one thing.');if(chosen?.value)title.setAttribute('data-user-content','');
      candle.className='candle '+(session?.status==='running'?'lit':'');sky.sentence(sentence,'Stay with {task} for {length}.',{task:tasks,length});if(!active())status.textContent=t('You can put it out at any time. It keeps burning if you close this. A soft bell rings at the end while this is open.');
      actions.replaceChildren(...(active()?[button(session.status==='running'?'Pause':'Resume',()=>change(session.status==='running'?'pause':'resume'),'sky-primary'),button('End session',()=>change('end'),'sky-link'),close()]:[button('Start focus',start,'sky-primary'),close()]));tick();clearInterval(interval);interval=setInterval(tick,1000);
    }
    async function refresh(){const data=await state.api('/api/focus');if(d.open)render(data.session)}
    async function operate(action){if(busy)return;busy=true;actions.querySelectorAll('button').forEach(el=>el.disabled=true);try{await action();title.focus({preventScroll:true})}catch(error){showError(status,error)}finally{busy=false;actions.querySelectorAll('button').forEach(el=>el.disabled=false)}}
    function start(){wake();return operate(async()=>{const data=await state.api('/api/focus',{method:'POST',body:JSON.stringify({minutes:Number(length.value),task_id:tasks.value?Number(tasks.value):null,client_id:clientId})});clientId=crypto.randomUUID();if(d.open)render(data.session)})}
    function change(action){wake();return operate(async()=>{const data=await state.api('/api/focus/'+current.id,{method:'PATCH',body:JSON.stringify({action,version:current.version})});if(d.open)render(data.session)})}
    form.onsubmit=event=>{event.preventDefault();if(!active())start()};
    const visible=()=>{if(!document.hidden&&d.open)refresh().catch(error=>showError(status,error))};document.addEventListener('visibilitychange',visible);d.addEventListener('close',()=>{clearInterval(interval);document.removeEventListener('visibilitychange',visible)});
    status.textContent=t('Loading…');actions.append(close());d.showModal();
    try{const [saved,planner]=await Promise.all([state.api('/api/focus'),state.api('/api/tasks')]);if(!d.open)return;const none=node('option',t('one thing'));none.value='';tasks.append(none);for(const task of planner.tasks.filter(task=>!task.completed)){const option=node('option',task.title);option.value=task.id;option.setAttribute('data-user-content','');tasks.append(option)}tasks.value=String(saved.session?.task_id||taskId||'');if(!tasks.value)tasks.value='';if(taskId&&!['running','paused'].includes(saved.session?.status))tasks.value=String(taskId);render(saved.session);if(asked&&!active())await start();title.focus({preventScroll:true})}catch(error){showError(status,error);actions.replaceChildren(button('Retry',()=>{d.close();focus(taskId,asked)},'sky-primary'),close())}
  }
  // Today needs only the time; other days add the date. The account timezone applies to both.
  function shortTime(at){
    const clock=window.SaathiClock;if(!clock)return new Date(at).toLocaleString();
    const today=clock.date(at)===clock.date();
    return clock.say(at,{hour:'numeric',minute:'2-digit',...(today?{}:{day:'numeric',month:'short'})});
  }
  // The first task is the one thing: larger, with one action. The rest wait below it.
  function todayTask(task,lead){
    const row=node('div',null,lead?'hub-task lead':'hub-task'),title=node('button',task.title,'hub-task-title');
    title.id=lead?'todayFocusTitle':'today-task-'+task.id;title.type='button';title.setAttribute('data-user-content','');title.onclick=()=>openItem({kind:'task',id:task.id});
    const done=button('Complete',async()=>{
      done.disabled=true;done.setAttribute('aria-busy','true');
      try{
        await state.api('/api/tasks/'+task.id,{method:'PATCH',body:JSON.stringify({completed:true})});
        const from=done.getBoundingClientRect();await state.refreshToday();rise(task.id,from);
      }catch(error){done.disabled=false;state.notify(t(error.message),'error')}
      finally{done.removeAttribute('aria-busy')}
    },'hub-task-complete');
    done.setAttribute('aria-label',t('Complete'));done.setAttribute('aria-describedby',title.id);done.replaceChildren();
    const copy=node('div',null,'hub-task-copy');copy.append(title);
    if(task.due_at)copy.append(node('small',t(Date.parse(task.due_at)<Date.now()?'Overdue':'Due')+', '+(clock().allDay(task.due_at)?clock().date(task.due_at)===clock().date()?t('Today'):clock().due(task.due_at,{weekday:'long',day:'numeric',month:'long',hour:'numeric'}):shortTime(task.due_at)),'hub-task-deadline'));
    row.append(done,copy);if(lead){const start=button('Start focus',()=>focus(task.id),'sky-primary');start.id='todayFocusStart';row.append(start)}
    return row;
  }
  function renderTasks(data){
    const box=document.getElementById('todayTasks');if(!box)return;box.removeAttribute('aria-label');box.setAttribute('aria-busy','false');
    if(data.tasks.length&&!data.coming){box.replaceChildren(...data.tasks.map((task,index)=>todayTask(task,!index)));return}
    if(data.coming){box.replaceChildren(node('p',t('Nothing is due today. This comes next.'),'today-coming'),todayTask(data.coming,true),...data.tasks.slice(0,2).map(task=>todayTask(task,false)));return}
    const row=node('div',null,'hub-task lead'),title=node('p',t('Choose your next task.'),'hub-task-title'),add=button('Add task',()=>{state.openView('tasks');window.openWorkspaceEditor?.('taskEditor','taskTitle')},'sky-primary');
    title.id='todayFocusTitle';add.id='todayFocusStart';row.classList.replace('hub-task','today-empty');row.append(title,add);box.replaceChildren(row);
  }
  // The brand orb is the sun. It sits at the current time, and dragging it looks through the day.
  const clock=()=>window.SaathiClock,minutesOf=at=>{const [h,m]=clock().input(at).slice(11).split(':').map(Number);return h*60+m};
  const skyAt=minute=>minute<300||minute>=1170?'night':minute<480?'dawn':minute<1020?'day':'dusk';
  const height=x=>84-72*Math.sin(Math.PI*x);
  function place(el,minute){el.style.left=minute/14.4+'%';el.style.top=height(minute/1440)+'%'}
  function clockLabel(minute){return window.SaathiClock.say(Date.UTC(2026,0,1,0,minute),{hour:'numeric',minute:'2-digit'},'UTC')}
  let dayTimer=null,looking=null,travel=0;
  function briefLine(template,item,values){
    const line=node(item?'button':'p',null,'day-line');let text=t(template);
    for(const [key,value] of Object.entries(values||{}))text=text.replace('{'+key+'}',value);
    const [before,after]=text.split('{title}');line.append(document.createTextNode(before));
    if(after!==undefined){const title=node('b',item.title);title.setAttribute('data-user-content','');line.append(title,document.createTextNode(after))}
    if(item){line.type='button';line.classList.add('day-moment',item.kind);line.onclick=()=>item.kind==='task'||item.kind==='exam'?openItem({kind:item.kind,id:item.id}):state.openView({bill:'bills',festival:'calendar',person:'people',meeting:'meetings',family:'family',trip:'trips',chance:'applications',kin:'kin'}[item.kind]||'reminders')}
    return line;
  }
  // A star keeps its place for as long as its task stays finished. Stars that would sit behind words step back.
  const spread=(id,step)=>{const value=Math.sin(id*step)*43758.5453;return value-Math.floor(value)};
  function renderStars(){
    const sky=document.getElementById('dayStars');if(!sky)return;
    sky.replaceChildren(...(latestToday?.stars||[]).map(({kind,id,today})=>{const seed=id+(kind==='bill'?500000:kind==='talk'?900000:0),star=node('i',null,today?'star today':'star');star.dataset.star=(kind||'task')+id;star.style.left=2+96*spread(seed,12.9898)+'%';star.style.top=4+70*spread(seed,78.233)+'%';star.style.setProperty('--size',(today?6:2.5+2*spread(seed,37.719))+'px');return star}));
  }
  function clearWords(){
    const sky=document.getElementById('daySky');if(!sky||!sky.getClientRects().length)return;
    const range=document.createRange(),words=[...sky.querySelectorAll('h1,.workspace-date,.day-line,.day-note,.day-hour,.day-looking,.day-choices,.day-sun')].flatMap(el=>{range.selectNodeContents(el);const rects=[...range.getClientRects()];return rects.length?rects:[el.getBoundingClientRect()]});
    const stars=[...sky.querySelectorAll('.star')],spots=stars.map(star=>star.getBoundingClientRect());
    stars.forEach((star,i)=>star.classList.toggle('behind',words.some(r=>spots[i].right>r.left-6&&spots[i].left<r.right+6&&spots[i].bottom>r.top-4&&spots[i].top<r.bottom+4)));
  }
  const hasLight=()=>['dusk','night'].includes(document.querySelector('.main')?.dataset.phase);
  // Finishing something sends its light up to the place it will keep.
  function rise(id,from){
    const star=document.querySelector(`[data-star="task${Number(id)}"]`);if(!star)return;
    state.notify(t(hasLight()?'Done. It is in your sky now.':'Done. You will see it in your sky tonight.'));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!from.width)return;
    const to=star.getBoundingClientRect(),light=node('i',null,'rising-light'),x=from.left+from.width/2,y=from.top+from.height/2,dx=to.left+to.width/2-x,dy=to.top+to.height/2-y;
    light.setAttribute('aria-hidden','true');light.style.left=x+'px';light.style.top=y+'px';document.body.append(light);
    light.animate([{transform:'translate(-50%,-50%) scale(.4)'},{transform:`translate(-50%,-50%) translate(${dx*.25}px,${dy*.6}px) scale(1)`,offset:.55},{transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.45)`}],{duration:1100,easing:'cubic-bezier(.3,0,.2,1)'}).finished.catch(()=>{}).finally(()=>light.remove());
  }
  // Closing the day gives each unfinished item one decision, so nothing has to be carried in mind.
  let closing=false;
  const unfinished=()=>(latestToday?.tasks||[]).filter(task=>task.due_at&&Date.parse(task.due_at)<=Date.now());
  const evening=minute=>minute>=1080||minute<300;
  function finishedLine(){
    const count=(latestToday?.stars||[]).filter(star=>star.today).length;
    return node('p',t(!count?'Rest is part of the day too.':count===1?'One thing finished today. It is in your sky.':'{count} things finished today. They are in your sky.').replace('{count}',count),'day-note');
  }
  function renderClosing(box,focus){
    const task=unfinished()[0],choices=node('div',null,'day-choices');
    const leave=button('Back to today',()=>{closing=false;backToNow();document.getElementById('dayScrub').focus()},'day-plain');
    if(!task){
      box.replaceChildren(briefLine('That is enough for today.'),finishedLine(),choices);
      if(!latestToday?.asleep)choices.append(button('Good night',async()=>{await window.SaathiTools.load('sleep');await window.SaathiSleep.begin();stillLying=true;closing=false;await state.refreshToday();state.notify(t('Sleep well.'),'success')},'day-choice'));choices.append(leave);
    }else{
      const line=briefLine('{title} is still open.',{...task,kind:'task'});line.id='dayClosingTask';
      const error=node('p',null,'day-note');error.setAttribute('role','alert');error.hidden=true;
      const choose=(label,change)=>{const el=button(label,async()=>{
        const all=choices.querySelectorAll('button');all.forEach(item=>item.disabled=true);error.hidden=true;
        try{const from=el.getBoundingClientRect(),body=change();await state.api('/api/tasks/'+task.id,{method:'PATCH',body:JSON.stringify(body)});await state.refreshToday();if(body.completed)rise(task.id,from);renderClosing(document.getElementById('dayBrief'),true)}
        catch(problem){all.forEach(item=>item.disabled=false);error.textContent=t(problem.message);error.hidden=false;el.focus()}
      },'day-choice');el.setAttribute('aria-describedby',line.id);return el};
      choices.append(choose('Move to tomorrow',()=>({due_at:tomorrow(task.due_at)})),choose('Remove the date',()=>({due_at:null})),choose('It is done',()=>({completed:true})),leave);
      box.replaceChildren(line,node('p',t('Give it a place, and you can stop thinking about it.'),'day-note'),error,choices);
    }
    clearWords();if(focus)choices.querySelector('button').focus();
  }
  function tomorrow(at){
    const next=new Date(clock().date()+'T00:00Z');next.setUTCDate(next.getUTCDate()+1);
    return clock().fromInput(next.toISOString().slice(0,10)+clock().input(at).slice(10));
  }
  const narrow=window.matchMedia?.('(max-width:780px)')||{matches:false};
  let unfolded=false;
  function renderBrief(minute){
    const box=document.getElementById('dayBrief'),data=latestToday;if(!box||!data)return;box.setAttribute('aria-label',t('Your day'));
    if(closing&&looking===null){renderClosing(box);return}
    const ahead=(data.day||[]).filter(item=>minutesOf(item.at)>=minute),next=ahead.slice(0,narrow.matches?2:3),lines=[];
    // On a phone the box for a new thought must be in sight, so the day is told in fewer lines.
    next.forEach((item,index)=>lines.push(item.kind==='task'&&clock().allDay(item.at)?briefLine('{title}, today.',item):briefLine(index?'Then {title} at {time}.':'{title} at {time}.',item,{time:clockLabel(minutesOf(item.at))})));
    if(ahead.length>next.length){const more=ahead.length-next.length,line=briefLine(more===1?'And one more after that.':'And {count} more after that.',null,{count:more});lines.push(line)}
    const over=looking===null&&minute>=1170&&!next.length;
    if(over)lines.push(briefLine('The day is done.'),finishedLine());
    else if(!next.length)lines.push(briefLine(data.day?.length?'Nothing else is timed today.':'Your day is open.'));
    const owed=looking===null?(data.bills||[]).filter(item=>item.days<=0):[];
    if(owed.length>1){const line=briefLine('{count} bills need paying.',{kind:'bill'},{count:owed.length});line.setAttribute('data-user-content','');lines.push(line)}
    else if(owed.length)lines.push(briefLine(owed[0].days<0?'{title} is past its due date.':'{title} is due today.',{...owed[0],kind:'bill'}));
    // A day the whole street keeps is said on the day, and on the day before it, when there is still time.
    if(looking===null&&window.SwasthiFestivals){const F=window.SwasthiFestivals,today=clock().date(),next=new Date(Date.parse(today)+864e5).toISOString().slice(0,10),say=day=>new Intl.ListFormat((document.documentElement.lang||'en')+'-IN').format(F.on(day).map(item=>F.named(item,document.documentElement.lang)));for(const [day,words] of [[today,'Today is {title}.'],[next,'Tomorrow is {title}.']])if(say(day)){lines.push(briefLine(words,{kind:'festival',title:say(day)}));break}}
    const close=(data.people||[]).find(person=>person.due);
    if(looking===null&&close&&minute>=(close.birthday?360:480)&&minute<1290)lines.push(briefLine(close.birthday?'It is {title}’s birthday today.':'Talk to {title} today?',{id:close.id,title:close.name,kind:'person'}));
    if(looking===null&&data.family?.thoughts){const line=briefLine('Someone in your family is thinking of you.',{kind:'family'});lines.push(line)}
    if(looking===null&&data.next_exam){const days=data.next_exam.days_left;lines.push(briefLine(days>1?'Your exam is in {count} days.':days===1?'Your exam is tomorrow.':'Your exam is today.',{kind:'exam',id:data.next_exam.id},{count:days}))}
    if(looking===null&&data.peg){const {id,way,name,who,days}=data.peg;lines.push(briefLine(way==='in'?(days>0?'{title} goes back to {who} tomorrow.':days===0?'{title} goes back to {who} today.':'{title} was to go back to {who}.'):days>0?'{title} comes back tomorrow.':days===0?'{title} comes back today.':'{title} was to be back by now.',{kind:'peg',id,title:name},{who}))}
    if(looking===null&&data.chance){const {id,place,stage,days,at}=data.chance,met=stage==='called',when=at&&days<2?', '+window.SaathiClock.say('2026-01-01T'+at+'Z',{hour:'numeric',minute:'2-digit'},'UTC'):'';lines.push(briefLine(met?(days>1?'{title} meets you in {count} days.':days===1?'{title} meets you tomorrow{time}.':'{title} meets you today{time}.'):days>1?'{count} days are left to apply: {title}.':days===1?'Tomorrow is the last day to apply: {title}.':'Today is the last day to apply: {title}.',{kind:'chance',id,title:place},{count:days,time:when}))}
    if(looking===null&&data.kin){const {days,name}=data.kin;lines.push(briefLine(days>1?'{title}: the next vaccines are in {count} days.':days===1?'{title}: the next vaccines are from tomorrow.':'{title}: the next vaccines can be given now.',{kind:'kin',id:data.kin.id,title:name},{count:days}))}
    if(looking===null&&data.rest&&data.rest.days<2){const {days,left,words}=data.rest;lines.push(briefLine((words?'{title}: ':'')+t(days>0?'Tomorrow is a day off.':left>1?'You are off for {count} more days.':left?'You are off for 1 more day.':'Today is a day off.'),{kind:'festival',title:words},{count:left}))}
    if(looking===null&&data.trip){const {id,place,days,back,left}=data.trip;lines.push(briefLine(days>1?'{title} is in {count} days.':days===1?'You leave for {title} tomorrow.':days===0?'You leave for {title} today.':back?'You are away: {title}.':'You come home today from {title}.',{kind:'trip',id,title:place},{count:days}));
      if(days>=0&&days<3&&left)lines.push(briefLine(left===1?'1 thing is still to be taken.':'{count} things are still to be taken.',null,{count:left}))}
    // A morning is easier to begin when its end is in sight.
    const free=Math.max(0,...ahead.filter(item=>item.kind!=='task'||!clock().allDay(item.at)).map(item=>minutesOf(item.at)+(item.minutes||0)));
    if(looking===null&&minute>=300&&minute<720&&free>0&&free<1260)lines.push(briefLine('After {time}, the day is yours.',null,{time:clockLabel(free)}));
    if(looking===null&&evening(minute)&&unfinished().length)lines.push(button('Close the day',()=>{hush();closing=true;renderClosing(box,true)},'day-choice'));
    const listen=looking===null&&hearButton(box);
    // A full day can be many lines. The nearest stand first, and the rest wait behind one press. Reading aloud says them all.
    const told=lines.filter(line=>line.matches('.day-line')),keep=narrow.matches?5:7;
    if(!unfolded&&told.length>keep+1){const rest=told.slice(keep),all=button(t('And {count} more').replace('{count}',rest.length),()=>{unfolded=true;renderBrief(minute);rest.length&&box.querySelectorAll('.day-line')[keep]?.focus()},'day-line day-moment');for(const line of rest)line.hidden=true;lines.splice(lines.indexOf(rest.at(-1))+1,0,all)}
    box.replaceChildren(...lines,...(listen?[listen]:[]));clearWords();
  }
  // Reading the day aloud stays on the device, and is offered only when it has a voice for this language.
  let reading=null;
  const dayVoice=()=>{const lang=document.documentElement.lang||'en',voices=window.speechSynthesis?.getVoices?.().filter(voice=>voice.lang?.toLowerCase().split(/[-_]/)[0]===lang)||[];return voices.find(voice=>/[-_]IN$/i.test(voice.lang))||voices[0]};
  function hush(){if(!reading)return;reading=null;speechSynthesis.cancel()}
  function hearButton(box){
    const voice=dayVoice();if(!voice)return null;
    const el=button(reading?'Stop':'Hear my day',()=>{
      if(reading)hush();else{
        const words=new SpeechSynthesisUtterance([...box.querySelectorAll('.day-line,.day-note')].map(line=>line.textContent.trim()).join(' \n'));
        words.voice=voice;words.lang=voice.lang;words.rate=.92;reading=words;
        words.onend=words.onerror=()=>{if(reading===words){reading=null;el.textContent=t('Hear my day')}};
        speechSynthesis.cancel();speechSynthesis.speak(words);
      }
      el.textContent=t(reading?'Stop':'Hear my day');
    },'day-plain');el.id='dayHear';return el;
  }
  window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{if(latestToday&&looking===null&&!closing&&!document.getElementById('dayHear'))backToNow()});
  addEventListener('pagehide',hush);
  function showMinute(minute){
    const main=document.getElementById('daySky').closest('.main'),scrub=document.getElementById('dayScrub'),label=clockLabel(minute);
    if(main)main.dataset.phase=skyAt(minute);
    place(document.getElementById('daySun'),minute);scrub.value=minute;scrub.setAttribute('aria-valuetext',label);
    document.getElementById('dayLooking').textContent=looking===null?'':label;document.getElementById('dayReset').hidden=looking===null;
  }
  function backToNow(){looking=null;const minute=minutesOf(new Date());showMinute(minute);renderBrief(minute)}
  // One entrance: the sun travels from first light to now, once per page load.
  function sunrise(){
    const end=minutesOf(new Date()),begin=performance.now(),length=1300;
    if(travel||end<300||matchMedia('(prefers-reduced-motion: reduce)').matches){travel=1;return}
    travel=1;const sun=document.getElementById('daySun');
    requestAnimationFrame(function step(now){if(looking!==null||!sun.isConnected)return;const p=Math.min(1,Math.max(0,now-begin)/length);place(sun,300+(end-300)*(1-(1-p)**3));if(p<1)requestAnimationFrame(step)});
  }
  function renderDay(moments=[]){
    const path=document.getElementById('dayPath'),scrub=document.getElementById('dayScrub');if(!path||!scrub||!clock())return;
    const points=Array.from({length:49},(_,i)=>`${i/48*100},${height(i/48)}`).join(' ');
    path.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${points}"/></svg>`;
    for(const hour of [6,12,18]){const mark=node('span',window.SaathiClock.say(Date.UTC(2026,0,1,hour),{hour:'numeric'},'UTC'),'day-hour');mark.style.left=hour/24*100+'%';path.append(mark)}
    for(const item of moments){const dot=node('i',null,'day-dot '+item.kind);place(dot,minutesOf(item.at));path.append(dot)}
    const sun=node('i',null,'day-sun');sun.id='daySun';path.append(sun);
    scrub.oninput=()=>{hush();closing=false;looking=Number(scrub.value);showMinute(looking);renderBrief(looking)};
    document.getElementById('dayReset').onclick=()=>{backToNow();scrub.focus()};
    if(looking===null){backToNow();sunrise()}else{showMinute(looking);renderBrief(looking)}
    if(dayTimer)return;
    dayTimer=setInterval(()=>{if(!document.hidden&&looking===null&&!closing&&!reading)backToNow()},60000);
    addEventListener('resize',clearWords);document.fonts?.ready.then(clearWords);
  }
  const rupees=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Math.floor(value));
  // The same light in the menu: a place that needs the person today has one beside its name.
  const wait=(view,calls)=>{const place=document.querySelector('.nav [data-view="'+view+'"]');if(!place)return;place.classList.toggle('waiting',Boolean(calls));if(calls)place.setAttribute('aria-description',t('Something is waiting here'));else place.removeAttribute('aria-description')};
  function renderAreas(data){
    const set=(id,text,count,calls)=>{wait(id==='work'?'tasks':id,calls);const el=document.getElementById('life-'+id);if(el){el.parentElement.classList.toggle('calls',Boolean(calls));el.textContent=t(text).replace('{count}',count);el.toggleAttribute('data-user-content',count!==undefined)}};
    if(data.next_exam){const days=data.next_exam.days_left;if(days>1)set('study','Exam in {count} days',days,days<4);else set('study',days?'Exam tomorrow':'Exam today',undefined,true)}
    else if(data.revision_due>0)set('study','{count} to revise',data.revision_due,true);
    else set('study','Plan and practise');
    const bill=data.bills?.[0];
    if(!bill)set('bills','Add a due date');else if(bill.days<0)set('bills','Past the due date',undefined,true);else if(bill.days<2)set('bills',bill.days?'Due tomorrow':'Due today',undefined,!bill.days);else set('bills','Next in {count} days',bill.days);
    const purse=data.money;
    if(!purse)set('money','What today can hold');else if(purse.over)set('money','Ready to begin again');else if(Number(purse.short)>0)set('money','Bills need a little more');else if(Number(purse.today_left)>0){set('money','{amount} for today');const line=document.getElementById('life-money');if(line)line.textContent=t('{amount} for today').replace('{amount}',rupees(purse.today_left))}else set('money','Today’s share is used');
    const circle=data.family;if(circle?.thoughts)set('family','Someone is thinking of you',undefined,true);else if(circle?.asked)set('family','Someone would like to join',undefined,true);else if(circle?.lit)set('family',circle.lit===1?'One light is on':'{count} lights are on',circle.lit);else set('family',circle?.people?'Say you are well':'Keep a light on');
    const house=data.home;if(!house)set('home','Where things are');else if(house.days<=0)set('home','Something needs you',undefined,true);else if(house.days===1)set('home','One tomorrow');else set('home','Next in {count} days',house.days);
    const meeting=data.meeting;
    if(!meeting)set('meetings','Add a time');else if(meeting.days<1)set('meetings','One today',undefined,true);else if(meeting.days===1)set('meetings','One tomorrow');else set('meetings','Next in {count} days',meeting.days);
    const call=data.people?.some(person=>person.due),born=data.people?.some(person=>person.due&&person.birthday);set('people',born?'A birthday today':call?'Someone to call':'Stay close',undefined,call);
    if(data.open_tasks>0)set('work','{count} open',data.open_tasks,unfinished().length);else set('work','Open your planner');
  }
  // Words built from counts and dates need another pass once a language file arrives.
  let latestToday=null;
  function relabel(){window.SwasthiPlaces?.draw();if(latestToday)renderToday(latestToday);window.SaathiBills?.render();window.SaathiMoney?.render();window.SaathiBody?.render();window.SaathiSleep?.render();window.SaathiCare?.render();window.SaathiHome?.render();window.SaathiFamily?.render();window.SaathiMonth?.render();window.SaathiWeek?.render();window.SaathiKnown?.render();window.SaathiSelf?.render();window.SaathiStudy?.render();window.SaathiExams?.render();window.SaathiResults?.render();window.SaathiTrips?.render();window.SaathiApplications?.render();window.SaathiGifts?.render();window.SaathiBring?.render();window.SaathiSomeday?.render();window.SaathiCycle?.render();window.SaathiKin?.render();window.SaathiMoves?.render();window.SaathiBalance?.render();window.SaathiNights?.render();window.SaathiPegs?.render();window.SaathiFood?.render();window.SaathiSupplies?.render();window.SaathiComers?.render();window.SaathiTests?.render();window.SaathiMaps?.render();window.SaathiPeople?.render();window.SaathiUrgent?.render();window.SaathiReal?.render?.();window.SaathiClasses?.render();window.SaathiDebts?.render();window.SaathiDreams?.render();window.SaathiMoments?.render();window.SaathiStories?.render();window.SaathiKeys?.render();window.SaathiJournal?.render();window.SaathiMeetings?.render();window.SaathiCapture?.show();window.SaathiPlans?.relabel();window.SaathiWorkspace?.relabel?.()}
  // Simple view: the people to call, as buttons a thumb cannot miss. After a call it asks once whether they talked.
  let calling=null;
  /** In the large letters: one button for the night, one for the morning, and nothing about sleep in between. */
  function renderPlainNight(data){
    const box=document.getElementById('plainNight');if(!box)return;
    const hour=clock().hour(),late=hour>=20||hour<4,lying=data.asleep,sleep=async()=>{await window.SaathiTools.load('sleep');return window.SaathiSleep};box.hidden=!(late||lying);box.replaceChildren();document.getElementById('plainPeople')[lying?'before':'after'](box);
    if(lying){
      if(late&&Date.now()-Date.parse(lying.slept_at)<4*36e5)box.append(node('p',t('Sleep well.'),'plain-ask'));
      box.append(window.SaathiSky.action('I am up',async()=>{
        // A night left open too long needs its hours asked, and that sentence lives on the Sleep page.
        if(Date.now()-Date.parse(lying.slept_at)>16*36e5)await reach('sleep');
        await (await sleep()).up();await state.refreshToday();
      },late?'sky-secondary':'sky-primary'));
    }else if(late)box.append(window.SaathiSky.action('Good night',async()=>{await (await sleep()).begin();await state.refreshToday()},'sky-secondary'));
  }
  /** The one thing that is waiting, with its whole answer under it: done, or tomorrow. */
  function renderPlainDue(data){
    const box=document.getElementById('plainDue');if(!box)return;
    const task=unfinished()[0]||(data.tasks||[]).find(item=>item.due_at);box.hidden=!task;if(!task){box.replaceChildren();return}
    const line=node('p',null,'plain-ask');window.SaathiSky.say(line,'Is “{title}” done?',{title:task.title});
    const change=body=>async()=>{await state.api('/api/tasks/'+task.id,{method:'PATCH',body:JSON.stringify(body)});state.notify(t(body.completed?'Good. It is done.':'It will wait for you tomorrow.'),'success');await state.refreshToday();document.querySelector('#plainDue button')?.focus({preventScroll:true})};
    box.replaceChildren(line,window.SaathiSky.action('It is done',change({completed:true}),'sky-secondary'));
    if(Date.parse(task.due_at)<=Date.now())box.append(window.SaathiSky.action('Move to tomorrow',change({due_at:tomorrow(task.due_at)}),'sky-link'));
  }
  /** Lighting the family light without opening its page. It is offered only when someone is there to see it. */
  function renderPlainWell(data){
    const box=document.getElementById('plainWell');if(!box)return;const circle=data.family;box.hidden=!circle?.people;if(box.hidden){box.replaceChildren();return}
    if(circle.mine){box.replaceChildren(node('p',t('Your family light is on today.'),'plain-lit'));return}
    box.replaceChildren(window.SaathiSky.action('I am well',async()=>{await state.api('/api/family/light',{method:'PUT',body:JSON.stringify({words:''})});await state.refreshToday();const lit=box.firstElementChild;if(lit){lit.tabIndex=-1;lit.focus({preventScroll:true})}},'sky-secondary'));
  }
  /** The writing box is one and the same. In simple view it stands among the large buttons, and goes back after. */
  function settleCapture(){
    const form=document.getElementById('captureForm'),slot=document.getElementById('plainSay'),header=document.getElementById('daySky');if(!form||!slot||!header)return;
    const simple=Boolean(window.SaathiSimpleView?.on());if(simple&&form.parentElement!==slot)slot.append(form);else if(!simple&&form.parentElement===slot)header.after(form);
  }
  /** The three things asked most often of somebody in the house. One press, and the answer is said aloud. */
  function renderPlainAsks(){
    const box=document.getElementById('plainAsks');if(!box||!window.SaathiSimpleView?.on())return;
    const ask=(words,about)=>window.SaathiSky.action(words,async()=>{
      await window.SaathiAnswers.answer(about(),t(words),state.api,true);document.getElementById('captureAnswer')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    },'sky-link');
    box.replaceChildren(ask('What is there today?',()=>({about:'day',from:clock().date()})),ask('My medicines today',()=>({about:'doses',words:[]})),ask('What day is it?',()=>({about:'now',kind:'day'})));
  }
  function renderPlain(data){
    settleCapture();renderPlainAsks();renderPlainDue(data);renderPlainWell(data);renderPlainNight(data);const box=document.getElementById('plainPeople');if(!box)return;
    const name=(template,person)=>{const words=node('span'),[before,after]=t(template).split('{name}');const who=node('span',person.name);who.setAttribute('data-user-content','');words.append(before,who,after||'');return words};
    const answer=(person,value)=>async event=>{
      const pressed=event.currentTarget;pressed.disabled=true;
      try{if(value)await state.api('/api/people/'+person.id+'/talk',{method:'POST',body:JSON.stringify({answer:'talked'})});calling=null;if(value)await window.SaathiSky.reload('people');else renderPlain(latestToday)}
      catch(error){pressed.disabled=false;state.notify(t(error.message),'error')}
    };
    const asked=(data.people||[]).find(person=>person.id===calling);
    if(asked){
      const line=node('p',null,'plain-ask');line.append(name('Did you talk to {name}?',asked));line.tabIndex=-1;
      const yes=button('Yes, we talked',null,'sky-primary'),no=button('Not yet',null,'sky-secondary');yes.onclick=answer(asked,true);no.onclick=answer(asked,false);
      box.replaceChildren(line,yes,no);return;
    }
    const near=(data.people||[]).filter(person=>person.phone).slice(0,4);
    if(!near.length){box.replaceChildren(window.SaathiSky.action('Add someone to call',()=>reach('people'),'sky-secondary'));return}
    box.replaceChildren(...near.map(person=>{
      const call=node('a',null,'plain-call'),face=node('i');face.dataset.first=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(person.name)][0]?.segment.toLocaleUpperCase()||'';face.setAttribute('aria-hidden','true');call.href='tel:'+person.phone;call.append(face,name('Call {name}',person));
      call.onclick=()=>{calling=person.id;setTimeout(()=>renderPlain(latestToday),900)};return call;
    }));
  }
  // A page is ready only when its tools and its own data have come.
  const reach=async view=>{state.openView(view);await window.loadViewSections(view)};
  async function year(){await reach('week');await window.SaathiTools.load('year');await window.SaathiYear.open()}
  // One small thing a day, said once. "Not now" keeps that kind quiet for two weeks, on this device.
  const HUSHED='swasthi-hushed';
  const meetingsAt=async id=>{await reach('meetings');await window.SaathiMeetings?.show(id)};
  let stillLying=false;
  function renderNoticed(data){
    const box=document.getElementById('todayNoticed');if(!box)return;
    // A night that is still going on comes before anything Swasthi noticed.
    if(data.asleep&&!stillLying){
      const words=node('p',null,'noticed-words');window.SaathiSky.say(words,'You said good night at {time}. Are you up?',{time:window.SaathiClock.say(data.asleep.slept_at,{hour:'numeric',minute:'2-digit'})});box.hidden=false;
      box.replaceChildren(words,button('I am up',async()=>{await window.SaathiTools.load('sleep');state.openView('sleep');await window.SaathiSleep.up()},'sky-link noticed-way'),button('Not yet',()=>{stillLying=true;renderNoticed(data)},'sky-link'));return;
    }
    let hushed={};try{hushed=JSON.parse(localStorage.getItem(HUSHED)||'{}')||{}}catch(_){}
    const today=clock().date(),key=item=>item.kind+(item.id||''),quiet=item=>Date.parse(today)-Date.parse(hushed[key(item)]||0)<14*864e5;
    const away=window.SaathiAway?.missed()?[{kind:'away'}]:[],item=hushed.last===today?null:[...away,...(data.noticed||[])].find(item=>!quiet(item));box.hidden=!item;if(!item){box.replaceChildren();return}
    const hush=()=>{try{localStorage.setItem(HUSHED,JSON.stringify({...hushed,last:today,...(item.kind==='ache'?{}:{[key(item)]:today})}))}catch(_){}box.hidden=true};
    const names=window.SaathiSky.health.names,ways={
      heavy:['These days have been heavy. You do not have to carry them alone.','Call someone',()=>state.openView('people')],
      exam:['{title} is in {count} days. Shall the syllabus be parted into small days?','Make a plan',async()=>{await reach('exams');window.SaathiExams?.begin(item.title,item.id)}],
      went:['How did {title} go?','Write a line',()=>meetingsAt(item.id)],
      ready:[item.about==='exam'?(item.count?'{title} is tomorrow. Is everything to carry in one place?':'{title} is today. Is everything to carry with you?'):(item.count?'{title} is tomorrow. What do you want to ask?':'{title} is today. What do you want to ask?'),item.about==='exam'?'Make a small list':'Write it down',()=>meetingsAt(item.id)],
      year:[item.count===1?'A year ago today, you wrote something in your journal.':'{count} years ago today, you wrote something in your journal.','Read it',async()=>{await reach('journal');if(item.id)await window.SaathiJournal?.show(item.id)}],
      ends:[item.count<0?'{title} should have run out by now.':item.count===0?'{title} runs out today.':item.count===1?'{title} runs out tomorrow.':'{title} runs out in {count} days.','Look at the shelf',async()=>{await reach('supplies');window.SaathiSupplies?.show(item.id)}],
      settle:['{title}: {month} is over. The account is ready.','See the account',async()=>{await reach('daily');window.SaathiComers?.show(item.id)}],
      ache:['You wrote “{title}”. It has been {count} days. Has it stopped?','Yes, it stopped',async()=>{await state.api('/api/body/aches/'+item.id,{method:'PUT',body:JSON.stringify({ended:true})});state.notify(t('Good. The day it stopped is written down.'),'success');hush();await window.SaathiSky.reload('body')}],
      theirs:[item.count<0?'{title} should have run out by now for {name}.':item.count===0?'{title} runs out today for {name}.':item.count===1?'{title} runs out tomorrow for {name}.':'{title} runs out in {count} days for {name}.','See their home',async()=>{await reach('family');window.SaathiFamily?.show(item.contact)}],
      turned:['A new year has begun. The last one left a lot of light.','See the whole year',()=>year()],
      full:['Tomorrow already holds {count} things. One of them may be able to wait.','Look at tomorrow',()=>state.openView('tasks')],
      heap:['{count} things have no day yet, or their day has passed. Shall I lay them over your week?','Lay out my week',()=>window.SaathiHub.layWeek()],
      late:['{count} nights this week ran past midnight. Tonight can end a little earlier.','Rest for a minute',()=>state.openView('healer')],
      short:['Three short nights in a row. Tonight can begin a little earlier.','See your nights',()=>state.openView('sleep')],
      measure:['You usually write down your {what}. The last time was {count} days ago.','Write it',()=>state.openView('body')],
      waiting:['{title} has waited {count} days. It is all right to let it go.','Decide now',()=>openItem({kind:'task',id:item.id})],
      keys:['It is a year since you looked at {title}. Is it still true?','Look at it',async()=>{await reach('keys');window.SaathiKeys?.show(item.key)}],
      away:['The internet went away for a while. Your week can stay on this phone for next time.','Keep it here',async()=>{const kept=await window.SaathiAway.keep(true,state.user.id);state.notify(t(kept?'Your week now opens without the internet too.':'This phone could not keep it.'),kept?'success':'error');box.hidden=true;awaySwitch()}]
    },way=ways[item.kind];if(!way){box.hidden=true;return}
    const words=node('p',null,'noticed-words');window.SaathiSky.say(words,way[0],{count:String(item.count??''),what:document.createTextNode(t(names[item.what]||'').toLocaleLowerCase()),title:item.key?t({call:'Who to call first',papers:'Where the papers are',bank:'Bank and savings',cover:'Insurance and pension',owed:'What is owed',runs:'What runs by itself',accounts:'Photos and accounts',letter:'Words for them'}[item.key]):item.title||'',name:item.name||'',month:item.month?window.SaathiClock.say(item.month+'-01T00:00Z',{month:'long'},'UTC'):''});
    const light=item.kind==='ache'?[button('It is still there',async()=>{hush();await reach('body');window.SaathiBody?.hurting(item.id)},'sky-link')]:item.kind==='ready'&&item.about==='doctor'?[button('Show the doctor',async()=>{await reach('body');window.SaathiBody?.ready()},'sky-link')]:item.light?[button('Read something good you kept',async()=>{await reach('moments');await window.SaathiMoments?.another()},'sky-link')]:[];
    box.replaceChildren(words,button(way[1],way[2],'sky-link noticed-way'),...light,button('Not now',()=>{if(item.kind==='ache')hushed[key(item)]=today;hush();document.getElementById('captureText')?.focus({preventScroll:true})},'sky-link'));
  }
  function awaySwitch(){
    const box=document.getElementById('keepWeek'),away=window.SaathiAway;if(!box||!away)return;box.checked=away.keeping();
    box.onchange=async()=>{const kept=await away.keep(box.checked,state.user.id);if(box.checked)state.notify(t(kept?'Your week now opens without the internet too.':'This phone could not keep it.'),kept?'success':'error');if(!kept&&box.checked){box.checked=false;away.keep(false)}};
  }
  function renderToday(data){
    latestToday=data;renderPlain(data);renderNoticed(data);awaySwitch();window.SaathiAway?.refresh(state.user?.id);window.SaathiCapture?.waiting?.();
    renderStars();renderDay(data.day);renderAreas(data);
    renderTasks(data);
    const revision=document.getElementById('todayRevision'),resume=document.getElementById('todayResume'),recent=data.recent_chat;
    if(revision){revision.hidden=!(data.revision_due>0);revision.replaceChildren(document.createTextNode(t('Revision ready')+': '+data.revision_due))}
    if(resume){resume.hidden=!recent;if(recent){const title=node('b',recent.title);title.setAttribute('data-user-content','');resume.href='/chat?conversation='+recent.id;resume.replaceChildren(document.createTextNode(t('Continue a conversation')+':\u00a0'),title)}}
  }
  function viewChanged(id){
    window.SwasthiPlaces?.visited(id);
    document.querySelectorAll('.workspace-bottom-nav [data-open]').forEach(button=>{
      const active=button.dataset.open===id;
      button.classList.toggle('active',active);
      if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
  }
  function connect(options){Object.assign(state,options);document.querySelectorAll('[data-workspace-search]').forEach(el=>el.onclick=search);document.querySelectorAll('[data-focus-session]').forEach(el=>el.onclick=()=>focus());document.querySelectorAll('[data-life-reminder]').forEach(el=>el.onclick=()=>{state.openView('reminders');window.openWorkspaceEditor?.('reminderEditor','reminderTitle');const title=document.getElementById('reminderTitle');if(title)title.placeholder=t(el.dataset.lifeReminder)});}
  document.addEventListener('keydown',event=>{if(!document.getElementById('chatInput')&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){event.preventDefault();search()}});
  window.SaathiHub={voice:dayVoice,year,layWeek:async()=>{try{await window.SaathiTools.load('arrange');await window.SwasthiWeek.show()}catch(error){state.notify(t(error.message),'error')}},connect,arrive,search,focus,renderToday,relabel,shortTime,viewChanged,plainNight:renderPlainNight};
})();

