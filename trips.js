/* A journey is a night train. Every thing to take is one window, dark until it is in the bag. When the last one is lit, the train can go.
   Where someone is right now is never asked and never kept. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,sheet,focus}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,open=false,editing=null,clientId=null,pressing=false;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=(day,short)=>window.SaathiClock.say(day+'T00:00Z',{...(short?{}:{weekday:'long'}),day:'numeric',month:'long',...(day.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})},'UTC'),clock=at=>window.SaathiClock.say('2026-01-01T'+at+'Z',{hour:'numeric',minute:'2-digit'},'UTC');
  const find=id=>data?.trips.find(item=>item.id===id),days=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/864e5),send=(path,method,body)=>api('/api/trips'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const stale=()=>{for(const name of ['today','calendar','reminders'])state.loadedSections?.delete(name)},again=async()=>{stale();render(await send('','GET'));$('tripsTitle').focus({preventScroll:true})};
  const pick=id=>{chosen=Number(id);open=false;render();focus($('tripsTitle'),$('tripsSky'))},left=item=>item.things.filter(thing=>!thing.done).length;

  function words(){
    const title=$('tripsTitle'),line=$('tripsSay'),acts=$('tripsActs'),item=find(chosen);acts.replaceChildren();line.replaceChildren();
    if(!item){title.textContent=t('Where are you going?');line.textContent=t('Name the place and the days. Swasthi helps you pack, and shows what falls due behind your back.');acts.append(action('Add a journey',()=>write(),'sky-primary'));return}
    const away=days(data.today,item.leaves_on),back=days(data.today,item.back_on),place=item.place;
    say(title,away>1?'{place} in {count} days':away===1?'{place}, tomorrow':away===0?'{place}, today':back?'You are in {place}':'Home today from {place}',{place,count:own(el('span',number(away)))});
    const length=days(item.leaves_on,item.back_on)+1,parts=[item.leaves_on===item.back_on?date(item.leaves_on):fill('{from} to {until}, {count} days',{from:date(item.leaves_on,true),until:date(item.back_on,true),count:number(length)})];
    if(item.leaves_at)parts.push(fill('leaving at {time}',{time:clock(item.leaves_at)}));
    line.append(own(el('span',parts.join(', ')+'.')));if(item.ticket)line.append(el('br'),own(el('span',item.ticket,'trip-ticket')));
    acts.append(action('Add a journey',()=>write(),'sky-secondary'),...more('tripsMore3',place,open,()=>{open=!open;render()},[action('Change it',()=>write(item)),action('Remove',()=>remove(item))]));
  }
  async function remove(item){if(!await confirmAction({title:t('Remove this journey?'),message:item.place+', '+date(item.leaves_on),confirmLabel:t('Remove')}))return;await send('/'+item.id,'DELETE');chosen=null;open=false;await again()}

  async function light(item,thing,button){
    if(pressing)return;pressing=true;const done=!thing.done;
    try{await send('/things/'+thing.id,'PUT',{done});thing.done=done;stale();button.setAttribute('aria-pressed',String(done));hint(item)}
    catch(error){toast(t(error.message),'error')}finally{pressing=false}
  }
  function hint(item){
    const rest=left(item),all=item.things.length,train=$('tripsTrain');train.classList.toggle('ready',!!all&&!rest);
    $('tripsHint').textContent=!all?t('What must come along? Each thing becomes a window of the train.'):!rest?t('Every window is lit. Go without worry.'):fill('{done} of {all} are in the bag. Touch a window when a thing is packed.',{done:number(all-rest),all:number(all)});
  }
  function train(){
    const item=find(chosen),box=$('tripsWindows'),shown=item?.things||[];$('tripsTrain').classList.toggle('unfilled',!shown.length);$('tripsAdd').hidden=$('tripsHint').hidden=!item;
    box.replaceChildren(...(shown.length?shown.map(thing=>{
      const row=el('li'),pane=el('button',null,'pane'),gone=el('button','×','pane-off');pane.type=gone.type='button';pane.append(own(el('span',thing.name)));pane.setAttribute('aria-pressed',String(thing.done));pane.onclick=()=>light(item,thing,pane);
      gone.setAttribute('aria-label',t('Take off the list')+': '+thing.name);gone.onclick=async()=>{const at=shown.indexOf(thing);try{await send('/things/'+thing.id,'DELETE');item.things.splice(at,1);stale();render();(box.querySelectorAll('.pane')[Math.min(at,item.things.length-1)]||$('tripsThing')).focus()}catch(error){toast(t(error.message),'error')}};
      row.append(pane,gone);return row}):[1,2,3,4].map(()=>{const row=el('li');row.setAttribute('aria-hidden','true');row.append(el('i',null,'pane'));return row})));
    if(item)hint(item);
  }
  /** What is often forgotten, for these days and this home. What was taken before comes first. */
  function ideas(item){
    const has=new Set(item.things.map(thing=>thing.name.toLowerCase())),length=days(item.leaves_on,item.back_on)+1,month=Number(item.leaves_on.slice(5,7)),count=number(length);
    return [...data.usual,t('Ticket'),t('ID card'),data.medicines&&fill(length===1?'Medicines':'Medicines for {count} days',{count}),t('Phone charger'),fill(length===1?'Clothes':'Clothes for {count} days',{count}),t('Money'),[11,12,1,2].includes(month)&&t('Something warm'),[6,7,8,9].includes(month)&&t('Umbrella'),t('Toothbrush'),t('Water bottle'),t('Turn off the gas'),t('Lock the doors and windows'),...data.comers.map(name=>fill('Tell them not to come: {name}',{name}))]
      .filter(Boolean).map(name=>name.slice(0,80)).filter((name,index,list)=>!has.has(name.toLowerCase())&&list.findIndex(other=>other.toLowerCase()===name.toLowerCase())===index).slice(0,9);
  }
  async function put(names){const item=find(chosen),got=await send('/'+item.id+'/things','POST',{names});item.things=got.trip.things;stale();render()}
  function offers(){
    const box=$('tripsIdeas'),item=find(chosen),list=item?ideas(item):[];box.hidden=!list.length;
    box.replaceChildren(...list.map(name=>{const button=action(name,async()=>{await put([name]);(box.querySelector('button')||$('tripsThing')).focus({preventScroll:true})},'trip-idea');button.textContent=name;own(button);return button}),...(list.length>1?[action('Take all of these',async()=>{await put(list);$('tripsHint').scrollIntoView({block:'center'})},'sky-link')]:[]));
  }
  const WORDS={task:'To do',meeting:'Meeting',reminder:'Reminder',bill:'Bill',birthday:'Birthday',home:'Home',exam:'Exam',chance:'They meet you',closing:'Last day to apply',supply:'Runs out'};
  function ground(){
    const item=find(chosen),due=item?.meanwhile||[];$('tripsMeanwhile').hidden=!due.length;
    $('tripsBehind').replaceChildren(...due.map(one=>{const row=el('li'),go=el('button');go.type='button';go.onclick=()=>openView(one.view);go.append(own(el('b',one.title)),el('span',t(WORDS[one.kind]||'To do')+', '+date(one.day)));row.append(go);return row}));
    const others=(data?.trips||[]).filter(one=>one.id!==chosen);$('tripsOthers').hidden=!others.length;
    $('tripsNext').replaceChildren(...others.map(one=>{const go=action(one.place,()=>pick(one.id),'sky-secondary');go.replaceChildren(own(el('span',one.place+', '+date(one.leaves_on,true))));return go}));
    const been=data?.been||[];$('tripsBelow').hidden=!been.length;$('tripsBeen').replaceChildren(...been.map(one=>{const row=el('li');row.append(own(el('b',one.place)),el('span',date(one.leaves_on,true)));return row}));
  }
  function render(value){
    if(value?.trips)data=value;if(!data)return;if(!find(chosen))chosen=data.trips[0]?.id??null;
    words();train();offers();ground();phrase();
  }

  const place=field('input','tripsPlace',{maxLength:80,required:true,autocomplete:'off'}),from=field('input','tripsFrom',{type:'date',required:true}),until=field('input','tripsUntil',{type:'date',required:true}),at=field('input','tripsAt',{type:'time'}),ticket=field('input','tripsTicket',{maxLength:120,autocomplete:'off'});
  from.onchange=()=>{until.min=from.value;if(until.value<from.value)until.value=from.value};
  function phrase(){
    place.placeholder=t('Goa');ticket.placeholder=t('Train, seat or PNR');$('tripsThing').placeholder=t('Something to take');$('tripsThing').setAttribute('aria-label',t('Something to take'));
    for(const [node,label] of [[place,'Where are you going?'],[from,'The day you leave'],[until,'The day you come back'],[at,'The time you leave, if you know it'],[ticket,'The ticket, if you have it']])node.setAttribute('aria-label',t(label));
    sentence($('tripsSentence'),'I go to {place} on {from} and come back on {until}.',{place,from,until});sentence($('tripsMore'),'I leave at {time}. Ticket: {ticket}.',{time:at,ticket});
  }
  function write(item){
    editing=item||null;clientId=crypto.randomUUID();$('tripsError').textContent='';phrase();place.value=item?.place||'';from.value=item?.leaves_on||data.today;until.value=item?.back_on||data.today;from.min=item?'':data.today;until.min=from.value;at.value=item?.leaves_at||'';ticket.value=item?.ticket||'';$('tripsRemind').checked=item?.remind??true;
    $('tripsSheet').showModal();place.focus();
  }
  sheet({dialog:$('tripsSheet'),form:$('tripsForm'),error:$('tripsError'),close:$('tripsClose'),back:$('tripsTitle'),save:async()=>{
    const body={place:place.value,leaves_on:from.value,back_on:until.value,leaves_at:at.value||null,ticket:ticket.value,remind:$('tripsRemind').checked},back=await send(editing?'/'+editing.id:'',editing?'PUT':'POST',editing?body:{...body,client_id:clientId});
    chosen=back.trip.id;open=false;$('tripsSheet').close();await again();
  }});
  $('tripsAdd').onsubmit=async event=>{event.preventDefault();const box=$('tripsThing'),names=box.value.split(/[,\n]| (?:ane|aur|and|અને|और) /u).map(name=>name.trim()).filter(Boolean);if(!names.length)return box.focus();try{await put(names);box.value='';box.focus()}catch(error){toast(t(error.message),'error')}};
  window.SaathiTrips={render,show:pick};
})();
