/* Your people: who you want to stay close to, and one easy way to call them. Swasthi asks; it never assumes. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),t=value=>window.SaathiI18n?.t(value)||value;
  let data=null,editing=null,clientId=null,calling=null;
  function el(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
  function own(node){node.setAttribute('data-user-content','');return node}
  function action(label,run,cls='bill-link'){const node=el('button',t(label),cls);node.type='button';node.onclick=async()=>{node.disabled=true;try{await run()}catch(error){toast(t(error.message),'error')}finally{node.disabled=false}};return node}
  const rhythm=days=>t({3:'every 3 days',7:'every week',14:'every 2 weeks',30:'every month',90:'every 3 months'}[days]||'every {count} days').replace('{count}',days);
  const lastTalk=person=>person.talked_today?t('You talked today'):person.days===1?t('Last talk yesterday'):t('Last talk {count} days ago').replace('{count}',person.days);
  async function reload(){state.loadedSections?.delete('today');await loadWorkspaceSections(workspaceSections.filter(item=>item.key==='people'))}
  async function answer(person,value){
    await api('/api/people/'+person.id+'/talk',{method:'POST',body:JSON.stringify({answer:value})});calling=null;await reload();
    toast(t({talked:'That is a star in your sky.',undo:'Taken back.',later:'All right. Swasthi will ask again in two days.'}[value]));$('peopleTitle').focus();
  }
  async function change(person,values){await api('/api/people/'+person.id,{method:'PATCH',body:JSON.stringify(values)});await reload();$('peopleTitle').focus()}
  function row(person){
    const line=el('article',null,'person-row'+(person.due?' due':'')),copy=el('div',null,'bill-copy'),actions=el('div',null,'person-actions'),links=el('div',null,'bill-links');
    copy.append(own(el('b',person.name)),own(el('span',person.paused?t('Not asking about them'):lastTalk(person)+', '+rhythm(person.every_days))));
    if(calling===person.id){
      const ask=el('p',null,'person-ask');const [before,after]=t('Did you talk to {name}?').split('{name}');ask.append(before,own(el('b',person.name)),after);copy.append(ask);
      actions.append(action('Yes, we talked',()=>answer(person,'talked'),'primary'),action('Not yet',()=>{calling=null;render()},'secondary'));
    }else if(!person.paused){
      if(person.phone){const call=el('a',t('Call'),'primary person-call');call.href='tel:'+person.phone;call.setAttribute('aria-label',t('Call')+': '+person.name);call.onclick=()=>{calling=person.id;setTimeout(()=>render(),800)};actions.append(call)}
      if(!person.talked_today){const talked=action('We talked',()=>answer(person,'talked'),'secondary');talked.setAttribute('aria-label',t('We talked')+': '+person.name);actions.append(talked)}
    }
    if(person.talked_today)links.append(action('Undo',()=>answer(person,'undo')));
    if(person.due&&calling!==person.id)links.append(action('Not today',()=>answer(person,'later')));
    links.append(action('Edit',()=>edit(person)),action(person.paused?'Ask again':'Stop asking',()=>change(person,{paused:!person.paused})),action('Remove',async()=>{if(await confirmAction({title:t('Remove this person?'),message:t('Their name, number and talks will be deleted from Swasthi.'),confirmLabel:t('Remove')})){await api('/api/people/'+person.id,{method:'DELETE'});if(editing===person.id)reset();await reload()}}));
    copy.append(links);line.append(copy,actions);return line;
  }
  function render(value){
    if(value)data=value;if(!data)return;
    const title=$('peopleTitle'),due=data.people.find(person=>person.due);title.replaceChildren();
    if(due){const [before,after]=t('Talk to {name} today?').split('{name}');title.append(before,own(el('span',due.name)),after)}
    else title.textContent=t(data.people.length?'Your people':'Who do you want to stay close to?');
    $('peopleList').replaceChildren(...(data.people.length?data.people.map(row):[el('p',t('Start with one person. A parent, a grandparent, an old friend.'),'helper')]));
    if(!$('personSince').value)$('personSince').value=data.today;$('personSince').max=data.today;
  }
  function edit(person){editing=person.id;$('personName').value=person.name;$('personPhone').value=person.phone;const every=$('personEvery');if(![...every.options].some(option=>Number(option.value)===person.every_days)){const extra=el('option',rhythm(person.every_days));extra.value=person.every_days;every.append(extra)}every.value=person.every_days;$('personSince').value=person.since;$('personSave').textContent=t('Save changes');$('personCancel').hidden=false;openWorkspaceEditor('personEditor','personName')}
  function reset(){editing=null;clientId=null;$('personForm').reset();$('personSince').value=data?.today||'';$('personSave').textContent=t('Add person');$('personCancel').hidden=true;$('personEditor').open=false}
  $('personCancel').onclick=reset;
  $('personForm').onsubmit=async event=>{
    event.preventDefault();const save=$('personSave');if(save.disabled)return;save.disabled=true;clientId??=crypto.randomUUID();
    const person={name:$('personName').value,phone:$('personPhone').value,every_days:Number($('personEvery').value),since:$('personSince').value};
    try{await api(editing?'/api/people/'+editing:'/api/people',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?person:{...person,client_id:clientId})});reset();await reload();toast(t('Saved.'));$('peopleTitle').focus()}
    catch(error){toast(t(error.message),'error')}finally{save.disabled=false}
  };
  // Choosing a contact is offered only where the phone's own picker exists, and only shares the one chosen.
  if('contacts'in navigator&&'ContactsManager'in window){const pick=$('personPick');pick.hidden=false;pick.onclick=async()=>{try{const [contact]=await navigator.contacts.select(['name','tel']);if(contact){$('personName').value=contact.name?.[0]||'';$('personPhone').value=contact.tel?.[0]||''}}catch(error){toast(t('Could not open your contacts.'),'error')}}}
  window.SaathiPeople={render};
})();
