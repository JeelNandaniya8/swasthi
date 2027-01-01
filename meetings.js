/* Meetings are lamps along the road ahead. The next one stands closest. Afterwards, what was decided is kept, and a next step becomes a task. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id),clock=window.SaathiClock;
  let data=null,chosen=null,writing=null,editing=null,clientId=null,open=false,told=null,wanted=null,old=null,draft='',sending=false;
  const lang=()=>document.documentElement.lang||'en';
  const format=(at,options)=>clock.say(at,options);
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
  // What to ask, say or carry. It fills up in the days before, and waits in the pocket when the moment comes.
  const offers={doctor:['What is this medicine for, and how long do I take it?','What should I eat or avoid?','What should make me call you?','When do I come back?'],interview:['What would my first month look like?','Who would I work with?','When will I hear from you?'],exam:['Hall ticket','ID card','Two pens','Water bottle']};
  function askList(item){
    const exam=item.kind==='exam',box=el('section',null,'meeting-asks'),line=el('form',null,'meeting-ask-add'),input=own(el('input')),add=el('button',t('Add'),'sky-link');
    const settle=selector=>{render();($('meetingsNote').querySelector(selector)||$('meetingsTitle')).focus({preventScroll:true})};
    const put=async words=>{if(sending)return;sending=true;try{const {ask}=await api('/api/meetings/'+item.id+'/asks',{method:'POST',body:JSON.stringify({words})});item.asks=[...item.asks.filter(one=>one.id!==ask.id),ask].sort((a,b)=>a.id-b.id);state.loadedSections?.delete('today')}finally{sending=false}};
    box.append(el('h2',t(exam?'To carry':'To ask or say')));
    if(item.asks.length){const list=el('ul');for(const ask of item.asks){
      const row=el('li'),tick=own(el('button',ask.words,'meeting-ask')),drop=el('button','×','meeting-ask-drop');tick.type=drop.type='button';tick.dataset.ask=ask.id;tick.setAttribute('role','checkbox');tick.setAttribute('aria-checked',ask.done);drop.setAttribute('aria-label',t('Remove')+': '+ask.words);
      tick.onclick=async()=>{tick.disabled=true;try{Object.assign(ask,(await api('/api/meetings/'+item.id+'/asks/'+ask.id,{method:'PUT',body:JSON.stringify({done:!ask.done})})).ask)}catch(error){toast(t(error.message),'error')}settle(`[data-ask="${ask.id}"]`)};
      drop.onclick=async()=>{drop.disabled=true;try{await api('/api/meetings/'+item.id+'/asks/'+ask.id,{method:'DELETE'});item.asks=item.asks.filter(one=>one!==ask)}catch(error){toast(t(error.message),'error')}settle('.meeting-ask-add input')};
      row.append(tick,drop);list.append(row)}box.append(list)}
    input.maxLength=200;input.autocomplete='off';input.enterKeyHint='done';input.value=draft;input.placeholder=t(exam?'Something to take with you':'Before you forget it');input.setAttribute('aria-label',t(exam?'To carry':'To ask or say'));input.oninput=()=>{draft=input.value};add.type='submit';
    line.onsubmit=async event=>{event.preventDefault();const words=input.value.trim();if(!words){input.focus();return}try{await put(words);draft=''}catch(error){toast(t(error.message),'error');return}settle('.meeting-ask-add input')};
    line.append(input,add);box.append(line);
    if(!item.asks.length&&offers[item.kind]){const ideas=el('div',null,'meeting-ask-ideas');ideas.append(...offers[item.kind].map(idea=>action(idea,async()=>{await put(t(idea));settle('.meeting-ask-add input')})));box.append(ideas)}
    return box;
  }
  function noteForm(item){
    const form=el('form',null,'meeting-note'),noteLabel=el('label',t('What was decided?')),note=own(el('textarea')),stepLabel=el('label',t('Your next step')),step=own(el('input')),help=el('small',t('It becomes a task in your planner.')),buttons=el('div',null,'sky-acts'),submit=el('button',t('Keep it'),'sky-primary');
    note.maxLength=4000;note.rows=2;note.value=note.defaultValue=item.note;step.maxLength=200;step.value=step.defaultValue=item.next_step;help.id='stepHelp';step.setAttribute('aria-describedby',help.id);submit.type='submit';
    noteLabel.append(note);stepLabel.append(step);buttons.append(submit,item.open?action('Nothing to note',()=>keep(item,'','')):action('Cancel',()=>{writing=null;render()}));
    form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await keep(item,note.value,step.value)}catch(error){toast(t(error.message),'error');submit.disabled=false}};
    form.append(noteLabel,stepLabel,help,buttons);return form;
  }
  function draw(shown,selected){
    const stage=$('meetingStage');stage.style.minHeight='';const width=stage.clientWidth;let height=stage.clientHeight;if(!width)return;
    const phone=width<500,tall=phone?132:106;let far,near,tops;
    // On a wide screen the words stand beside the road. The horizon stays above them, never through them.
    const words=phone?Infinity:$('meetingsTitle').getBoundingClientRect().top-stage.getBoundingClientRect().top-26;
    // Each side of the road keeps its lamps apart. The road grows longer when it has to.
    for(let turn=0;turn<8;turn++){
      far=phone?34:Math.max(40,Math.min(height*.16,words));near=height-(phone?112:104);tops=[];
      shown.forEach((item,index)=>{const y=far+(near-far)/(1+.42*index);tops.push(index<2?y:Math.min(y,tops[index-2]-tall))});
      const over=far-26-Math.min(...tops,far);if(over<=1)break;height=Math.ceil(height+over*1.25+4);
    }
    if(height>stage.clientHeight)stage.style.minHeight=height+'px';
    const centre=width/2,at=scale=>centre+Math.sin(scale*4.1)*width*.07*scale,half=scale=>width*(phone?.13:.15)*scale;
    const left=[],right=[];for(let i=0;i<=28;i++){const scale=1.32-(1.32-.06)*i/28,y=far+(near-far)*scale;left.push(`${(at(scale)-half(scale)).toFixed(1)} ${y.toFixed(1)}`);right.unshift(`${(at(scale)+half(scale)).toFixed(1)} ${y.toFixed(1)}`)}
    const road=$('meetingRoad');road.setAttribute('viewBox',`0 0 ${width} ${height}`);road.innerHTML=`<path class="road" d="M${left.concat(right).join(' L')}Z"/><path class="road-edge" d="M${left.join(' L')}"/><path class="road-edge" d="M${right.join(' L')}"/>`;
    const sky=$('meetingsSky');sky.style.setProperty('--plane',(sky.getBoundingClientRect().bottom-stage.getBoundingClientRect().top-far).toFixed(0)+'px');
    lights($('meetingList'),shown.map((item,index)=>{
      const y=tops[index],scale=Math.max(.06,(y-far)/(near-far)),side=index%2?1:-1,w=phone?Math.max(112,132-index*5):Math.max(130,210-index*22),x=Math.max(w/2+2,Math.min(width-w/2-2,at(scale)+side*(half(scale)+w/2+(phone?2:10))));
      return {key:item.id,x,y,w,name:item.title,line:day(item.starts_at,true)+', '+time(item.starts_at).replace(/\s/g,'\u00a0'),chosen:item.id===selected?.id,cls:'lamp'+(away(item.starts_at)<1?' waiting':''),vars:{'--near':(1/(1+.42*index)).toFixed(2)}};
    }),id=>{chosen=Number(id);writing=null;told=null;open=false;draft='';render();focus($('meetingsTitle'),$('meetingsSky'))});
  }
  function words(item,note){
    const title=$('meetingsTitle'),line=$('meetingsSay'),acts=$('meetingsActs'),clashLine=$('meetingsClash'),slot=$('meetingsNote');acts.replaceChildren();slot.replaceChildren();clashLine.replaceChildren();line.removeAttribute('data-user-content');
    if(note){say(title,'How did {title} go?',{title:note.title});own(line).textContent=day(note.held_at)+', '+time(note.held_at);const left=(note.asks||[]).filter(ask=>!ask.done);if(left.length)slot.append(own(el('p',t('You also meant to ask:')+' '+left.map(ask=>ask.words).join(', '),'meeting-left')));slot.append(noteForm(note));return}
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
    const waiting=data.past.find(past=>past.open);if(waiting){const ask=action('Note down',()=>{writing=key(waiting);render();$('meetingsNote').querySelector('textarea').focus()},'sky-secondary');window.SaathiSky.say(ask,'Note down {title}',{title:waiting.title});acts.append(ask)}
    slot.append(askList(item));
    acts.append(...more('meetingsMore',item.title,open,()=>{open=!open;render()},[action('Edit',()=>write(item)),action('Delete',()=>remove(item))]));
  }
  function render(value){
    if(value?.meetings)data=value;if(!data)return;
    if(wanted!==null&&value){const past=data.past.find(item=>item.meeting_id===wanted&&item.open);if(past)writing=key(past);else if(data.meetings.some(item=>item.id===wanted))chosen=wanted;else old=wanted;wanted=null}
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
      const row=el('div',null,'sky-row tall');row.dataset.meeting=past.meeting_id;const change=action(past.note||past.next_step?'Edit note':'Add a note',()=>{writing=key(past);told=null;render();focus($('meetingsTitle'),$('meetingsSky'))});change.setAttribute('aria-label',change.textContent+': '+past.title);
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
  watch($('meetingsSky'),$('meetingStage'),()=>requestAnimationFrame(()=>{if(!$('meetingsNote').contains(document.activeElement))render()}));
  // Today asks "how did it go?" or "what do you want to ask?", and the answer is written here.
  async function show(id){wanted=id;writing=chosen=told=null;draft='';old=null;await reload('meetings');
    // A meeting that is over is read where it was kept.
    const kept=old!==null&&$('meetingPast').querySelector(`[data-meeting="${old}"]`);if(kept){$('meetingPastSection').open=true;kept.scrollIntoView({block:'center'});kept.querySelector('button').focus({preventScroll:true});return}
    const input=$('meetingsNote').querySelector('textarea,input');(input||$('meetingsTitle')).focus()}
  window.SaathiMeetings={render,show};
})();
