/* Meetings: when, where, and what was decided. A next step becomes a task, so nothing stays in the head. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),t=value=>window.SaathiI18n?.t(value)||value,clock=window.SaathiClock;
  let data=null,editing=null,clientId=null,writing=null;
  const lang=()=>document.documentElement.lang||'en';
  function el(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
  function own(node){node.setAttribute('data-user-content','');return node}
  function action(label,run,cls='bill-link'){const node=el('button',t(label),cls);node.type='button';node.onclick=async()=>{node.disabled=true;try{await run()}catch(error){toast(t(error.message),'error')}finally{node.disabled=false}};return node}
  const format=(at,options)=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:clock.zone(),...options}).format(new Date(at));
  const time=at=>format(at,{hour:'numeric',minute:'2-digit'});
  const away=at=>Math.round((Date.parse(clock.date(at))-Date.parse(clock.date()))/864e5);
  const day=at=>{const days=away(at);return days===0?t('Today'):days===1?t('Tomorrow'):days===-1?t('Yesterday'):format(at,{weekday:'long',day:'numeric',month:'long'})};
  const ends=item=>Date.parse(item.starts_at)+item.minutes*60000;
  const length=minutes=>minutes%60?t('{count} minutes').replace('{count}',minutes):minutes===60?t('1 hour'):t('{count} hours').replace('{count}',minutes/60);
  const link=place=>{try{const url=new URL(place);return url.protocol==='https:'?url:null}catch(_){return null}};
  const key=item=>item.meeting_id+'@'+item.held_at;
  async function reload(){state.loadedSections?.delete('today');state.loadedSections?.delete('tasks');await loadWorkspaceSections(workspaceSections.filter(item=>item.key==='meetings'))}
  function row(item){
    const line=el('article',null,'person-row'+(away(item.starts_at)===0?' due':'')),copy=el('div',null,'bill-copy'),links=el('div',null,'bill-links'),actions=el('div',null,'person-actions'),url=link(item.place);
    copy.append(own(el('b',item.title)),own(el('span',day(item.starts_at)+', '+time(item.starts_at)+', '+length(item.minutes)+(item.repeats==='weekly'?', '+t('every week'):''))));
    if(item.place)copy.append(own(el('span',url?url.hostname:item.place)));
    const clash=data.meetings.find(other=>other!==item&&Date.parse(other.starts_at)<ends(item)&&Date.parse(item.starts_at)<ends(other));
    if(clash){const [before,after]=t('At the same time as {title}').split('{title}'),note=el('span',null,'bill-late');note.append(before,own(document.createElement('i')),after);note.querySelector('i').textContent=clash.title;copy.append(note)}
    if(url){const join=el('a',t('Join'),'primary');join.href=url.href;join.target='_blank';join.rel='noopener noreferrer';join.setAttribute('aria-label',t('Join')+': '+item.title);actions.append(join)}
    links.append(action('Edit',()=>edit(item)),action('Delete',async()=>{if(await confirmAction({title:t('Delete this meeting?'),message:t(item.repeats==='weekly'?'Every week of it and its notes will be deleted.':'Its note will be deleted too.'),confirmLabel:t('Delete')})){await api('/api/meetings/'+item.id,{method:'DELETE'});if(editing===item.id)reset();await reload()}}));
    copy.append(links);line.append(copy,actions);return line;
  }
  async function save(item,note,step){
    const result=await api('/api/meetings/'+item.meeting_id+'/note',{method:'PUT',body:JSON.stringify({held_at:item.held_at,note,next_step:step})});
    writing=null;await reload();toast(t(result.task_added?'Saved. Your next step is in the planner.':'Saved.'));$('meetingsTitle').focus();
  }
  function noteForm(item){
    const form=el('form',null,'meeting-note'),noteLabel=el('label',t('What was decided?'),'field'),note=own(el('textarea')),stepLabel=el('label',t('Your next step'),'field'),step=own(el('input')),help=el('small',t('It becomes a task in your planner.')),buttons=el('div',null,'form-actions'),submit=el('button',t('Save'),'primary');
    note.maxLength=4000;note.rows=3;note.value=item.note;step.maxLength=200;step.value=item.next_step;help.id='step-help-'+item.meeting_id;step.setAttribute('aria-describedby',help.id);submit.type='submit';
    noteLabel.append(note);stepLabel.append(step,help);buttons.append(submit,item.open?action('Nothing to note',()=>save(item,'',''),'secondary'):action('Cancel',()=>{writing=null;render()},'secondary'));
    form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await save(item,note.value,step.value)}catch(error){toast(t(error.message),'error');submit.disabled=false}};
    form.append(noteLabel,stepLabel,buttons);return form;
  }
  function past(item){
    const line=el('article',null,'meeting-past'),show=item.open||writing===key(item);
    line.append(own(el('b',item.title)),own(el('span',day(item.held_at)+', '+time(item.held_at))));
    if(show){line.append(noteForm(item));return line}
    if(item.note)line.append(own(el('p',item.note)));
    if(item.next_step){const step=el('p');step.append(t('Next step')+': ',own(el('span',item.next_step)));line.append(step)}
    const change=action(item.note||item.next_step?'Edit note':'Add a note',()=>{writing=key(item);render();document.querySelector('.meeting-note textarea')?.focus()});
    change.setAttribute('aria-label',change.textContent+': '+item.title);line.append(change);return line;
  }
  function render(value){
    if(value)data=value;if(!data)return;
    // A half-written note survives a refresh or a language change.
    const typed=[...document.querySelectorAll('.meeting-note :is(textarea,input)')];if(!value&&writing===null&&typed.some(field=>field.value!==field.defaultValue&&field.value))return;
    const next=data.meetings[0],title=$('meetingsTitle');title.replaceChildren();
    if(next&&away(next.starts_at)<=0){const [before,after]=t(Date.parse(next.starts_at)<=Date.now()?'{title} is on now.':'{title} at {time}.').replace('{time}',time(next.starts_at)).split('{title}');title.append(before,own(el('span',next.title)),after)}
    else title.textContent=t(data.meetings.length?'No meetings today.':'Let Swasthi remember the time.');
    $('meetingList').replaceChildren(...(data.meetings.length?data.meetings.map(row):[el('p',t('A class, a doctor, an interview, tea with a friend. Add the time and the place.'),'helper')]));
    $('meetingPastSection').hidden=!data.past.length;$('meetingPast').replaceChildren(...data.past.map(past));
  }
  function edit(item){
    editing=item.id;$('meetingTitle').value=item.title;$('meetingPlace').value=item.place;$('meetingStart').value=clock.input(item.starts_at);
    const minutes=$('meetingMinutes');if(![...minutes.options].some(option=>Number(option.value)===item.minutes)){const extra=el('option',length(item.minutes));extra.value=item.minutes;minutes.append(extra)}
    minutes.value=item.minutes;$('meetingRepeats').value=item.repeats;$('meetingRemind').value=item.remind_minutes??'';$('meetingSave').textContent=t('Save changes');$('meetingCancel').hidden=false;openWorkspaceEditor('meetingEditor','meetingTitle');
  }
  function reset(){editing=null;clientId=null;$('meetingForm').reset();$('meetingSave').textContent=t('Save meeting');$('meetingCancel').hidden=true;$('meetingEditor').open=false}
  $('meetingCancel').onclick=reset;
  $('meetingForm').onsubmit=async event=>{
    event.preventDefault();const button=$('meetingSave');if(button.disabled)return;button.disabled=true;clientId??=crypto.randomUUID();
    try{
      const meeting={title:$('meetingTitle').value,place:$('meetingPlace').value,starts_at:clock.fromInput($('meetingStart').value),minutes:Number($('meetingMinutes').value),repeats:$('meetingRepeats').value,remind_minutes:$('meetingRemind').value===''?null:Number($('meetingRemind').value)};
      await api(editing?'/api/meetings/'+editing:'/api/meetings',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?meeting:{...meeting,client_id:clientId})});reset();await reload();toast(t('Saved.'));$('meetingsTitle').focus();
    }catch(error){toast(t(error.message),'error')}finally{button.disabled=false}
  };
  window.SaathiMeetings={render};
})();
