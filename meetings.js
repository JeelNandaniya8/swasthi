/* Meetings are lamps along the road ahead. The next one stands closest. Afterwards, what was decided is kept, and a next step becomes a task. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id),clock=window.SaathiClock;
  let data=null,chosen=null,writing=null,editing=null,clientId=null,open=false,told=null;
  const lang=()=>document.documentElement.lang||'en';
  const format=(at,options)=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:clock.zone(),...options}).format(new Date(at));
  const time=at=>format(at,{hour:'numeric',minute:'2-digit'});
  const away=at=>Math.round((Date.parse(clock.date(at))-Date.parse(clock.date()))/864e5);
  const day=(at,brief)=>{const days=away(at);return days===0?t('Today'):days===1?t('Tomorrow'):days===-1?t('Yesterday'):format(at,brief?{weekday:'short',day:'numeric',month:'short'}:{weekday:'long',day:'numeric',month:'long'})};
  const ends=item=>Date.parse(item.starts_at)+item.minutes*60000;
  const length=value=>{const minutes=Number(value);return minutes%60?t('{count} minutes').replace('{count}',minutes):minutes===60?t('1 hour'):t('{count} hours').replace('{count}',minutes/60)};
  const repeat=value=>t({once:'once',weekly:'every week'}[value]),remind=value=>t({'':'not at all',60:'1 hour before',180:'3 hours before',1440:'1 day before'}[value]);
  const link=place=>{try{const url=new URL(place);return url.protocol==='https:'?url:null}catch(_){return null}};
  const key=item=>item.meeting_id+'@'+item.held_at;
  async function remove(item){
    if(!await confirmAction({title:t('Delete this meeting?'),message:t(item.repeats==='weekly'?'Every week of it and its notes will be deleted.':'Its note will be deleted too.'),confirmLabel:t('Delete')}))return;
    await api('/api/meetings/'+item.id,{method:'DELETE'});chosen=null;await reload('meetings');$('meetingsTitle').focus();
  }
  async function keep(item,note,step){
    const result=await api('/api/meetings/'+item.meeting_id+'/note',{method:'PUT',body:JSON.stringify({held_at:item.held_at,note,next_step:step})});
    writing=null;told=note||step?(result.task_added?'Kept. Your next step is in the planner.':'Kept.'):null;await reload('meetings','tasks');$('meetingsTitle').focus();
  }
  function noteForm(item){
    const form=el('form',null,'meeting-note'),noteLabel=el('label',t('What was decided?')),note=own(el('textarea')),stepLabel=el('label',t('Your next step')),step=own(el('input')),help=el('small',t('It becomes a task in your planner.')),buttons=el('div',null,'sky-acts'),submit=el('button',t('Keep it'),'sky-primary');
    note.maxLength=4000;note.rows=2;note.value=note.defaultValue=item.note;step.maxLength=200;step.value=step.defaultValue=item.next_step;help.id='stepHelp';step.setAttribute('aria-describedby',help.id);submit.type='submit';
    noteLabel.append(note);stepLabel.append(step);buttons.append(submit,item.open?action('Nothing to note',()=>keep(item,'','')):action('Cancel',()=>{writing=null;render()}));
    form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await keep(item,note.value,step.value)}catch(error){toast(t(error.message),'error');submit.disabled=false}};
    form.append(noteLabel,stepLabel,help,buttons);return form;
  }
  function draw(shown,selected){
    const stage=$('meetingStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<500,far=phone?34:height*.16,near=height-(phone?112:104),centre=width/2,at=scale=>centre+Math.sin(scale*4.1)*width*.07*scale,half=scale=>width*(phone?.13:.15)*scale;
    const left=[],right=[];for(let i=0;i<=28;i++){const scale=1.32-(1.32-.06)*i/28,y=far+(near-far)*scale;left.push(`${(at(scale)-half(scale)).toFixed(1)} ${y.toFixed(1)}`);right.unshift(`${(at(scale)+half(scale)).toFixed(1)} ${y.toFixed(1)}`)}
    const road=$('meetingRoad');road.setAttribute('viewBox',`0 0 ${width} ${height}`);road.innerHTML=`<path class="road" d="M${left.concat(right).join(' L')}Z"/><path class="road-edge" d="M${left.join(' L')}"/><path class="road-edge" d="M${right.join(' L')}"/>`;
    const sky=$('meetingsSky');sky.style.setProperty('--plane',(sky.getBoundingClientRect().bottom-stage.getBoundingClientRect().top-far).toFixed(0)+'px');
    lights($('meetingList'),shown.map((item,index)=>{
      const scale=1/(1+.42*index),side=index%2?1:-1,w=phone?Math.max(112,132-index*5):Math.max(130,210-index*22),y=far+(near-far)*scale,x=Math.max(w/2+2,Math.min(width-w/2-2,at(scale)+side*(half(scale)+w/2+(phone?2:10))));
      return {key:item.id,x,y,w,name:item.title,line:day(item.starts_at,true)+', '+time(item.starts_at),chosen:item.id===selected?.id,cls:'lamp'+(away(item.starts_at)<1?' waiting':''),vars:{'--near':scale.toFixed(2)}};
    }),id=>{chosen=Number(id);writing=null;told=null;open=false;render();focus($('meetingsTitle'),$('meetingsSky'))});
  }
  function words(item,note){
    const title=$('meetingsTitle'),line=$('meetingsSay'),acts=$('meetingsActs'),clashLine=$('meetingsClash'),slot=$('meetingsNote');acts.replaceChildren();slot.replaceChildren();clashLine.replaceChildren();line.removeAttribute('data-user-content');
    if(note){say(title,'How did {title} go?',{title:note.title});own(line).textContent=day(note.held_at)+', '+time(note.held_at);slot.append(noteForm(note));return}
    if(!item){
      const next=data.meetings[0];title.textContent=t(told||(next?'No meetings today.':'Let Swasthi remember the time.'));
      if(next)say(line,'Next is {title}, {when}.',{title:next.title,when:day(next.starts_at)+', '+time(next.starts_at)});
      else{line.textContent=t('A class, a doctor, an interview, tea with a friend.');acts.append(action('Add meeting',()=>write(null),'sky-primary'))}
      return;
    }
    const url=link(item.place),now=Date.parse(item.starts_at)<=Date.now();
    say(title,now?'{title} is on now.':'{title} at {time}.',{title:item.title,time:time(item.starts_at)});
    own(line).textContent=[day(item.starts_at),length(item.minutes),item.repeats==='weekly'&&repeat('weekly'),url?url.hostname:item.place].filter(Boolean).join(', ');
    const clash=data.meetings.find(other=>other!==item&&Date.parse(other.starts_at)<ends(item)&&Date.parse(item.starts_at)<ends(other));if(clash)say(clashLine,'At the same time as {title}',{title:clash.title});
    if(url){const join=el('a',t('Join'),'sky-primary');join.href=url.href;join.target='_blank';join.rel='noopener noreferrer';join.setAttribute('aria-label',t('Join')+': '+item.title);acts.append(join)}
    const waiting=data.past.find(past=>past.open);if(waiting){const ask=action('Note down',()=>{writing=key(waiting);render();$('meetingsNote').querySelector('textarea').focus()},'sky-secondary');ask.append(own(el('span',waiting.title)));acts.append(ask)}
    acts.append(...more('meetingsMore',item.title,open,()=>{open=!open;render()},[action('Edit',()=>write(item)),action('Delete',()=>remove(item))]));
  }
  function render(value){
    if(value?.meetings)data=value;if(!data)return;
    // A half-written note survives a refresh or a language change.
    if(!value&&[...document.querySelectorAll('.meeting-note :is(textarea,input)')].some(node=>node.value!==node.defaultValue)&&writing!==null)return;
    if(!value&&writing===null&&[...document.querySelectorAll('.meeting-note :is(textarea,input)')].some(node=>node.value!==node.defaultValue))return;
    if(chosen!==null&&!data.meetings.some(item=>item.id===chosen))chosen=null;
    const today=data.meetings.find(item=>chosen!==null?item.id===chosen:away(item.starts_at)<=0),note=writing?data.past.find(past=>key(past)===writing):!today&&!told?data.past.find(past=>past.open):null,item=note||told?null:today||null;
    let shown=data.meetings.slice(0,6);if(item&&!shown.includes(item))shown=[...shown.slice(0,-1),item];
    $('meetingAdd').hidden=!data.meetings.length&&!data.past.length;words(item,note);draw(shown,item);phrase();
    const later=data.meetings.filter(meeting=>!shown.includes(meeting));$('meetingLaterSection').hidden=!later.length;
    $('meetingLater').replaceChildren(...later.map(meeting=>{const row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',meeting.title)),own(el('span',day(meeting.starts_at)+', '+time(meeting.starts_at))));row.onclick=()=>{chosen=meeting.id;writing=null;told=null;render();focus($('meetingsTitle'),$('meetingsSky'))};return row}));
    $('meetingPastSection').hidden=!data.past.length;
    $('meetingPast').replaceChildren(...data.past.map(past=>{
      const row=el('div',null,'sky-row tall'),change=action(past.note||past.next_step?'Edit note':'Add a note',()=>{writing=key(past);told=null;render();focus($('meetingsTitle'),$('meetingsSky'))});change.setAttribute('aria-label',change.textContent+': '+past.title);
      row.append(own(el('b',past.title)),own(el('span',day(past.held_at)+', '+time(past.held_at))),change);if(past.note)row.append(own(el('p',past.note)));if(past.next_step){const step=el('p',t('Next step')+': ');step.append(own(el('span',past.next_step)));row.append(step)}return row;
    }));
  }

  const title=field('input','meetingTitle',{maxLength:120,required:true,autocomplete:'off'}),start=field('input','meetingStart',{type:'datetime-local',required:true}),minutes=field('select','meetingMinutes'),place=field('input','meetingPlace',{maxLength:500,autocomplete:'off'}),repeats=field('select','meetingRepeats'),alert=field('select','meetingRemind');
  function phrase(){
    title.placeholder=t('Doctor');place.placeholder=t('a place or link');choices(minutes,[15,30,60,120],length);choices(repeats,['once','weekly'],repeat);choices(alert,[60,180,1440,''],remind);
    for(const [node,label] of [[title,'Meeting name'],[start,'Date and time'],[minutes,'How long'],[place,'Place or link'],[repeats,'Repeat'],[alert,'Alert me']])node.setAttribute('aria-label',t(label));
    sentence($('meetingSentence'),'I have {title} on {start}, for {minutes}, {repeats}. It is at {place}. Remind me {remind}.',{title,start,minutes,repeats,place,remind:alert});
  }
  function write(item){
    editing=item?.id??null;clientId=null;$('meetingError').textContent='';phrase();title.value=item?.title||'';place.value=item?.place||'';start.value=item?clock.input(item.starts_at):'';choices(minutes,[item?.minutes||30],length);minutes.value=item?.minutes||30;repeats.value=item?.repeats||'once';alert.value=item?item.remind_minutes??'':'60';
    $('meetingSave').textContent=t(item?'Save changes':'Save meeting');$('meetingSheet').showModal();title.focus();
  }
  $('meetingAdd').onclick=()=>write(null);
  sheet({dialog:$('meetingSheet'),form:$('meetingForm'),error:$('meetingError'),close:$('meetingClose'),back:$('meetingAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const meeting={title:title.value,place:place.value,starts_at:clock.fromInput(start.value),minutes:Number(minutes.value),repeats:repeats.value,remind_minutes:alert.value===''?null:Number(alert.value)};
    const saved=await api(editing?'/api/meetings/'+editing:'/api/meetings',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?meeting:{...meeting,client_id:clientId})});
    chosen=saved.meeting?.id??null;writing=null;told=null;open=false;$('meetingSheet').close();await reload('meetings');$('meetingsTitle').focus();
  }});
  watch($('meetingsSky'),$('meetingStage'),()=>{if(!$('meetingsNote').contains(document.activeElement))render()});
  window.SaathiMeetings={render};
})();
