/* Bills: what is due, what it costs, and one tap to record that it was paid. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),t=value=>window.SaathiI18n?.t(value)||value;
  let data=null,editing=null,clientId=null;
  const lang=()=>document.documentElement.lang||'en';
  const money=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long',...(value.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})}).format(new Date(value));
  const away=value=>Math.round((Date.parse(value)-Date.parse(data.today))/864e5);
  function el(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
  function own(node){node.setAttribute('data-user-content','');return node}
  function action(label,run,cls='bill-link'){const node=el('button',t(label),cls);node.type='button';node.onclick=async()=>{node.disabled=true;try{await run()}catch(error){toast(t(error.message),'error')}finally{node.disabled=false}};return node}
  function when(value){const days=away(value);return days<-1?t('{count} days late').replace('{count}',-days):days===-1?t('1 day late'):days===0?t('Due today'):days===1?t('Due tomorrow'):days<=14?t('In {count} days').replace('{count}',days):day(value)}
  const reload=async()=>{state.loadedSections?.delete('today');await loadWorkspaceSections(workspaceSections.filter(item=>item.key==='bills'))};
  async function record(item,paid){
    await api('/api/bills/'+(item.bill_id||item.id)+'/payment',{method:'POST',body:JSON.stringify({due_date:item.due_date,paid})});
    await reload();toast(t(paid?'Recorded as paid. It is a star in your sky.':'Payment undone.'));$('billsTotal').focus();
  }
  function row(item){
    const line=el('article',null,'bill-row'),copy=el('div',null,'bill-copy'),late=away(item.due_date)<0;
    const repeat={monthly:'Every month',yearly:'Every year'}[item.repeats];
    copy.append(own(el('b',item.title)),el('span',when(item.due_date)+(repeat?', '+t(repeat).toLocaleLowerCase(lang()):''),late?'bill-late':''));
    const pay=action('Mark paid',()=>record(item,true),'secondary bill-pay');pay.setAttribute('aria-label',t('Mark paid')+': '+item.title);
    const links=el('div',null,'bill-links');links.append(action('Edit',()=>edit(item)),action('Delete',async()=>{if(await confirmAction({title:t('Delete this bill?'),message:t('Its payment history will be deleted too.'),confirmLabel:t('Delete')})){await api('/api/bills/'+item.id,{method:'DELETE'});if(editing===item.id)reset();await reload()}}));
    copy.append(links);line.append(copy,own(el('strong',item.amount?money(item.amount):'')),pay);return line;
  }
  function render(value){
    if(value)data=value;if(!data)return;
    const total=$('billsTotal'),list=$('billList'),paid=$('billPaid'),month=data.today.slice(0,7),due=data.bills.filter(item=>item.due_date.slice(0,7)<=month),sum=due.reduce((all,item)=>all+Number(item.amount||0),0),unknown=due.some(item=>!item.amount);
    total.textContent=!data.bills.length?t('Never carry a due date in your head.'):!due.length?t('Nothing left to pay this month.'):sum?t(unknown?'At least {amount} to pay this month.':'{amount} to pay this month.').replace('{amount}',money(sum)):t('{count} to pay this month.').replace('{count}',due.length);
    total.toggleAttribute('data-user-content',due.length>0);
    list.replaceChildren(...(data.bills.length?data.bills.map(row):[el('p',t('Add your first bill. It will appear on Today when it is due.'),'helper')]));
    $('billPaidSection').hidden=!data.paid.length;
    paid.replaceChildren(...data.paid.map(item=>{const line=el('div',null,'bill-past'),copy=own(el('span',item.title+', '+day(item.due_date)));line.append(copy,own(el('span',item.amount?money(item.amount):'')));if(item.latest)line.append(action('Undo',()=>record(item,false)));return line}));
  }
  function edit(item){editing=item.id;$('billTitle').value=item.title;$('billAmount').value=item.amount||'';$('billDue').value=item.due_date;$('billRepeats').value=item.repeats;$('billRemind').value=item.remind_days??'';$('billSave').textContent=t('Save changes');$('billCancel').hidden=false;openWorkspaceEditor('billEditor','billTitle')}
  function reset(){editing=null;clientId=null;$('billForm').reset();$('billSave').textContent=t('Save bill');$('billCancel').hidden=true;$('billEditor').open=false}
  $('billCancel').onclick=reset;
  $('billForm').onsubmit=async event=>{
    event.preventDefault();const save=$('billSave');if(save.disabled)return;save.disabled=true;clientId??=crypto.randomUUID();
    const bill={title:$('billTitle').value,amount:$('billAmount').value||null,due_date:$('billDue').value,repeats:$('billRepeats').value,remind_days:$('billRemind').value===''?null:Number($('billRemind').value)};
    try{await api(editing?'/api/bills/'+editing:'/api/bills',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?bill:{...bill,client_id:clientId})});reset();await reload();toast(t('Bill saved.'));$('billsTotal').focus()}
    catch(error){toast(t(error.message),'error')}finally{save.disabled=false}
  };
  window.SaathiBills={render};
})();
