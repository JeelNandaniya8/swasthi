/* Planner, Reminders and Habits. The planner is a stepwell: a day to each storey, a lamp in each niche, and what is done
   floats on the water. Reminders are bells on one long string: a due one is bright and sways, and a touch rings it.
   Habits are seven moons. A missed day stays an empty ring and is never counted against anyone. */
(function(){
  'use strict';
  const {t,el,own,action,sentence,choices,field,sheet}=window.SaathiSky,$=id=>document.getElementById(id);
  const lang=()=>document.documentElement.lang||'en',today=()=>window.SaathiClock.date(),dayOf=at=>window.SaathiClock.date(at);
  const format=(at,options)=>window.SaathiClock.say(at,options);
  const away=at=>Math.round((Date.parse(dayOf(at))-Date.parse(today()))/864e5),time=at=>format(at,{hour:'numeric',minute:'2-digit'});
  const when=at=>{const days=away(at);return days===0||days===1?time(at):(days>1&&days<7?format(at,{weekday:'long'}):format(at,{day:'numeric',month:'long'}))+', '+time(at)};
  const count=(one,many,number)=>number===1?t(one):t(many).replace('{count}',number);

  function row({kind,id,title,lines,check,pressed,onCheck,onOpen,openLabel,actions,strong}){
    const item=el('article',null,'plan-row'+(pressed?' done':'')+(strong?' strong':''));item.dataset.recordKind=kind;item.dataset.recordId=String(id);
    const mark=el('button',null,'plan-check');mark.type='button';mark.setAttribute('aria-label',t(check)+': '+title);mark.onclick=async()=>{mark.disabled=true;if(!pressed){mark.classList.add('lit');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(done=>setTimeout(done,600))}await onCheck();mark.classList.remove('lit');mark.disabled=false};
    const name=own(el('button',title,'plan-name'));name.type='button';name.title=t(openLabel);name.onclick=onOpen;
    const copy=el('div',null,'plan-copy');copy.append(name);for(const line of lines.filter(Boolean))copy.append(own(el('small',line)));
    const rest=el('details',null,'plan-more'),dots=el('summary','···');dots.setAttribute('aria-label',t('More')+': '+title);const box=el('div');box.append(...actions.filter(Boolean));rest.append(dots,box);
    rest.onkeydown=event=>{if(event.key==='Escape'&&rest.open){event.stopPropagation();rest.open=false;dots.focus()}};rest.addEventListener('focusout',event=>{if(event.relatedTarget&&!rest.contains(event.relatedTarget))rest.open=false});
    item.append(mark,copy,rest);return item;
  }
  function band(tone,word,note,rows,closed){
    const box=el(closed?'details':'section',null,'band '+tone),head=el(closed?'summary':'h2',word);if(note)head.append(own(el('small',note)));
    const list=el('div',null,'band-rows');list.append(...rows);box.append(head,list);return box;
  }
  function split(items,at){const groups={past:[],0:[],1:[],week:[],later:[],none:[]};for(const item of items){const value=at(item);if(!value)groups.none.push(item);else{const days=away(value);groups[Date.parse(value)<Date.now()?'past':days<2?days:days<7?'week':'later'].push(item)}}return groups}
  const date=offset=>format(Date.now()+offset*864e5,{weekday:'long',day:'numeric',month:'long'});
  const order=(items,at)=>items.sort((a,b)=>Date.parse(at(a))-Date.parse(at(b)));
  function bands(groups,draw,past){
    return [groups.past.length&&band('ember',t(past),'',groups.past.map(draw)),groups[0].length&&band('dawn',t('Today'),date(0),groups[0].map(draw)),groups[1].length&&band('rose',t('Tomorrow'),date(1),groups[1].map(draw)),
      groups.week.length&&band('dusk',t('This week'),'',groups.week.map(draw)),groups.later.length&&band('blue',t('Later'),'',groups.later.map(draw)),groups.none.length&&band('deep',t('No date yet'),t('When it suits you'),groups.none.map(draw))].filter(Boolean);
  }

  /** One small light on the water for each thing done, up to forty. They always float in the same places. */
  const lights=number=>Array.from({length:Math.min(40,number)},(_,index)=>{const light=el('i',null,'well-light');light.style.left=3+(index*61.8)%94+'%';light.style.top=46+(index*37.3)%46+'%';return light});
  function taskItem(task){
    const late=task.due_at&&Date.parse(task.due_at)<Date.now(),move=days=>async()=>{
      const base=new Date(Math.max(Date.parse(today()+'T00:00Z'),0)+days*864e5).toISOString().slice(0,10),clock=task.due_at?window.SaathiClock.input(task.due_at).slice(10):'T18:00';
      const data=await api('/api/tasks/'+task.id,{method:'PATCH',body:JSON.stringify({due_at:window.SaathiClock.fromInput(base+clock)})});state.tasks=state.tasks.map(item=>item.id===task.id?data.task:item);renderTasks();
    };
    return row({kind:'task',id:task.id,title:task.title,strong:task.priority==='high'&&!task.completed,lines:[task.due_at&&(late&&!task.completed?window.SaathiClock.due(task.due_at,{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}):window.SaathiClock.allDay(task.due_at)?away(task.due_at)>1?when(task.due_at).split(', ').slice(0,-1).join(', '):'':when(task.due_at)),task.priority==='high'&&!task.completed&&t('Important'),task.details],
      check:task.completed?'Mark task open':'Mark task complete',pressed:task.completed,onCheck:()=>toggleTask(task),openLabel:'Edit',onOpen:()=>editTask(task),
      actions:[!task.completed&&action('Move to tomorrow',move(1)),action('Edit',()=>editTask(task)),action('Delete',()=>deleteTask(task.id))]});
  }
  function renderTasks(){
    const box=$('taskList');if(!box)return;const open=state.tasks.filter(task=>!task.completed),done=state.tasks.filter(task=>task.completed),groups=split(open,task=>task.due_at),at=task=>task.due_at;
    for(const key of ['past',0,1,'week','later'])order(groups[key],at);const now=groups.past.length+groups[0].length;
    $('tasksTitle').textContent=!state.tasks.length?t('Put it down here, and let your mind rest.'):!open.length?t('Everything is done.'):!now?t('Nothing has to happen today.'):count('One thing for today.','{count} things for today.',now);
    const list=bands(groups,taskItem,'Still open');
    if(done.length)list.push(band('done',t('Done'),String(done.length),done.slice(0,50).map(taskItem),true));if(done.length)list.at(-1).firstChild.append(...lights(done.length));if(state.taskFilter==='done'&&done.length)list.at(-1).open=true;
    box.replaceChildren(...list);box.parentElement.classList.toggle('bare',!list.length);taskWords();
    // A planner with things that have no day, or whose day has passed, can be laid over the week.
    const lay=$('weekLayOpen');lay.hidden=groups.past.length+groups.none.length<2;lay.onclick=()=>window.SaathiHub.layWeek();
  }
  const repeats=value=>t({once:'once',daily:'every day',weekly:'every week'}[value]||value);
  function reminderItem(reminder){
    const due=Date.parse(reminder.next_run_at)<=Date.now();
    return row({kind:'reminder',id:reminder.id,title:reminder.title,lines:[(due&&away(reminder.next_run_at)<0?format(reminder.next_run_at,{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}):when(reminder.next_run_at))+(reminder.recurrence==='once'?'':', '+repeats(reminder.recurrence)),reminder.email_enabled&&t('Also by email'),reminder.note],
      check:'Done',onCheck:()=>reminderAction(reminder.id,'complete'),openLabel:'Reschedule',onOpen:()=>editReminder(reminder),
      actions:[reminder.active&&due&&action('Snooze 30 min',()=>reminderAction(reminder.id,'snooze')),action('Reschedule',()=>editReminder(reminder)),action(reminder.active?'Pause':'Resume',()=>reminderAction(reminder.id,'toggle')),action('Delete',()=>deleteReminder(reminder.id))]});
  }
  function renderReminders(){
    const box=$('reminderList');if(!box)return;const on=state.reminders.filter(item=>item.active),off=state.reminders.filter(item=>!item.active),groups=split(on,item=>item.next_run_at),next=order([...on].filter(item=>Date.parse(item.next_run_at)>Date.now()),item=>item.next_run_at)[0],title=$('remindersTitle');
    for(const key of ['past',0,1,'week','later'])order(groups[key],item=>item.next_run_at);
    if(groups.past.length)title.textContent=count('One reminder is waiting.','{count} reminders are waiting.',groups.past.length);else if(next&&away(next.next_run_at)<2)window.SaathiSky.say(title,away(next.next_run_at)?'{title} tomorrow at {time}.':'{title} at {time}.',{title:next.title,time:time(next.next_run_at)});else title.textContent=t(on.length?'Nothing to remember today.':'You do not have to remember it.');
    const list=bands(groups,reminderItem,'Waiting for you');if(off.length)list.push(band('done',t('Paused'),String(off.length),off.map(reminderItem),true));
    box.replaceChildren(...list);box.parentElement.classList.toggle('bare',!list.length);reminderWords();
  }

  /* The forms are sentences around the fields that were already there. */
  function taskWords(){
    if(!$('taskSentence'))return;const parts={title:$('taskTitle'),due:$('taskDue'),priority:$('taskPriority'),details:$('taskDetails')};parts.title.placeholder=t('Return the library book');parts.details.placeholder=t('Anything worth remembering about it');
    choices(parts.priority,[],value=>t({low:'can wait',medium:'normal',high:'important'}[value]));for(const [node,label] of [[parts.title,'Task title'],[parts.due,'Due date and time'],[parts.priority,'Priority'],[parts.details,'Details, optional']])node.setAttribute('aria-label',t(label));
    sentence($('taskSentence'),'I want to {title} by {due}. It is {priority}. {details}',parts);
  }
  function reminderWords(){
    if(!$('reminderSentence'))return;const parts={title:$('reminderTitle'),time:$('reminderTime'),repeats:$('reminderRecurrence'),delivery:$('reminderDelivery'),note:$('reminderNote')};parts.title.placeholder||=t('Evening medicine');parts.note.placeholder=t('Only include details you are comfortable saving.');
    choices(parts.repeats,[],repeats);choices(parts.delivery,[],value=>t({browser:'on this device',email:'by email and on this device'}[value]));for(const [node,label] of [[parts.title,'Reminder title'],[parts.time,'Date and time'],[parts.repeats,'Repeat'],[parts.delivery,'Delivery'],[parts.note,'Note, optional']])node.setAttribute('aria-label',t(label));
    sentence($('reminderSentence'),'Remind me about {title} on {time}, {repeats}, {delivery}. {note}',parts);
  }

  let editing=null;
  const rhythm=value=>t({daily:'every day',weekdays:'on weekdays',weekly:'once a week'}[value]);
  function habitItem(habit){
    const item=el('li',null,'moon-row'+(habit.active?'':' resting')),copy=el('div',null,'moon-copy'),moons=el('div',null,'moons'),done=new Set(habit.recent_dates),base=Date.parse(localDate()+'T00:00Z');
    copy.append(own(el('b',habit.name)),el('span',!habit.active?t('Paused'):habit.completed_today&&habit.times_today>1?t('{count} times today').replace('{count}',new Intl.NumberFormat(lang()+'-IN').format(habit.times_today)):rhythm(habit.frequency)));
    for(let back=6;back>0;back--){const day=new Date(base-back*864e5),moon=el('i',null,done.has(day.toISOString().slice(0,10))?'moon full':'moon');moon.dataset.day=new Intl.DateTimeFormat(lang(),{timeZone:'UTC',weekday:'narrow'}).format(day);moons.append(moon)}
    const now=el('button',null,'moon now'+(habit.completed_today?' full':''));now.type='button';now.dataset.day=t('Today');now.setAttribute('aria-pressed',String(habit.completed_today));now.setAttribute('aria-label',t('Done today')+': '+habit.name);now.disabled=!habit.active;now.onclick=()=>toggleHabitToday(habit);
    const seen=[...moons.children].filter(node=>node.classList.contains('full')).length+(habit.completed_today?1:0);moons.setAttribute('role','group');moons.setAttribute('aria-label',t('{count} of the last 7 days').replace('{count}',seen));moons.append(now);
    const rest=el('details',null,'plan-more'),dots=el('summary','···'),box=el('div');dots.setAttribute('aria-label',t('More')+': '+habit.name);box.append(action('Edit',()=>editHabit(habit)),action(habit.active?'Pause':'Resume',()=>updateHabit(habit,{active:!habit.active})),action('Delete',()=>deleteHabit(habit.id)));rest.append(dots,box);
    item.append(copy,moons,rest);return item;
  }
  function renderHabits(){
    openLinkedRecord('habit',state.habits);const box=$('habitList');if(!box)return;const on=state.habits.filter(habit=>habit.active),left=on.filter(habit=>!habit.completed_today).length,empty=!state.habits.length;
    $('habitsTitle').textContent=empty?t('Small things, done often, become you.'):!on.length?t('Your habits are resting.'):left?count('One small thing left today.','{count} small things left today.',left):t('Today is full.');
    $('habitsSay').textContent=t(empty?'Begin with something that takes two minutes.':'Each circle is a day. Touch today’s when it is done.');
    $('habitAdd').className=empty?'sky-primary':'sky-secondary';box.replaceChildren(...[...on,...state.habits.filter(habit=>!habit.active)].map(habitItem));habitWords();
  }
  const name=field('input','habitEditName',{maxLength:100,required:true,autocomplete:'off'}),often=field('select','habitEditFrequency');
  function habitWords(){name.placeholder=t('read two pages');choices(often,['daily','weekdays','weekly'],rhythm);name.setAttribute('aria-label',t('Habit name'));often.setAttribute('aria-label',t('Schedule'));sentence($('habitSentence'),'I want to {name} {often}.',{name,often})}
  function editHabit(habit){editing=habit?.id??null;habitWords();$('habitError').textContent='';name.value=habit?.name||'';often.value=habit?.frequency||'daily';$('habitSave').textContent=t(habit?'Save changes':'Add habit');$('habitDialog').showModal();name.focus()}
  $('habitAdd').onclick=()=>editHabit(null);
  sheet({dialog:$('habitDialog'),form:$('habitEditForm'),error:$('habitError'),close:$('habitEditCancel'),back:$('habitAdd'),save:async()=>{
    const body={name:name.value.trim(),frequency:often.value},habit=state.habits.find(item=>item.id===editing);
    if(habit)await updateHabit(habit,body);else{const data=await api('/api/habits',{method:'POST',body:JSON.stringify(body)});state.habits.unshift(data.habit);renderHabits()}
    $('habitDialog').close();$('habitAdd').focus();
  }});
  for(const kind of ['task','reminder']){const dialog=$(kind+'Editor');$(kind+'Close').onclick=()=>dialog.close();$(kind+'Cancel').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{const id=state[kind+'EditingId'];if(id)window[kind==='task'?'cancelTaskEdit':'cancelReminderEdit']()})}
  /* A check-in is where the sun stood that day. There is no average and no verdict. */
  const moods=['Very low','A bit low','Okay','Good','Great'];
  const powers=['Almost none','A little','Some','A good amount','Plenty'];let chosenDay=null;
  /** How much energy there is shows in the light of the sun, and in a word. Never as a mark out of five. */
  function energy(){const value=Number($('energyInput').value);$('energyValue').textContent=t(powers[value-1]);$('energyInput').setAttribute('aria-valuetext',t(powers[value-1]));$('checkinSky').style.setProperty('--energy',value)}
  function renderCheckins(){
    queueMicrotask(()=>openLinkedRecord('checkin',state.checkins));const recent=state.checkins.filter((item,index)=>index<30||item.id===chosenDay).reverse(),shown=recent.find(item=>item.id===chosenDay)||recent.at(-1),row=$('checkinTrend');$('trendTitle').hidden=row.hidden=$('checkinList').hidden=!recent.length;
    const when=item=>format(item.created_at,{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}),add=row.childElementCount!==recent.length;
    row.replaceChildren(...recent.map(item=>{const entry=el('li'),sun=el('button',null,'mood-day');sun.type='button';sun.dataset.recordKind='checkin';sun.dataset.recordId=String(item.id);sun.setAttribute('aria-pressed',String(item===shown));sun.setAttribute('aria-label',format(item.created_at,{day:'numeric',month:'short'})+', '+t(moods[item.mood-1])+', '+time(item.created_at));sun.style.setProperty('--mood',item.mood);sun.style.setProperty('--energy',item.energy);
      sun.append(el('i'),own(el('small',format(item.created_at,{day:'numeric',month:'short'}))));sun.onclick=()=>{chosenDay=item.id;const at=row.scrollLeft;renderCheckins();row.scrollLeft=at;row.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};entry.append(sun);return entry}));
    if(add)row.scrollLeft=row.scrollWidth;if(!shown){$('checkinList').replaceChildren();return}
    const read=[el('b',t(moods[shown.mood-1])),own(el('small',when(shown)+'. '+t('Energy')+': '+t(powers[shown.energy-1]).toLocaleLowerCase()))];if(shown.note)read.push(own(el('p',shown.note)));
    $('checkinList').replaceChildren(...read,action('Delete',()=>deleteCheckin(shown.id)));
  }
  /** A link to one check-in opens that day, even when it is older than the days in the sky. */
  function showCheckin(record){
    if(!state.checkins.some(item=>item.id===record.id))state.checkins=[...state.checkins,record].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    chosenDay=record.id;renderCheckins();requestAnimationFrame(()=>{const sun=$('checkinTrend').querySelector('[aria-pressed=true]');sun?.scrollIntoView({block:'center',inline:'center'});sun?.focus({preventScroll:true})});
  }
  taskWords();reminderWords();habitWords();
  Object.assign(window,{taskItem,renderTasks,reminderItem,renderReminders,habitItem,renderHabits,editHabit,renderCheckins,showCheckin});
  energy();
  window.SaathiPlans={energy,relabel(){energy();const seen=(key,items)=>items.length||state.loadedSections?.has(key);if(seen('tasks',state.tasks)||$('taskList').childElementCount)renderTasks();if(seen('reminders',state.reminders))renderReminders();if(seen('habits',state.habits))renderHabits();if(seen('checkins',state.checkins))renderCheckins();taskWords();reminderWords();habitWords()}};
})();
