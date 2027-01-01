/* Bills are lanterns standing on the water. The nearer the date, the nearer they float to today. A paid one is let go into the sky. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,text,focus,reload,calm}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,settled=null,editing=null,clientId=null,open=false;
  const lang=()=>document.documentElement.lang||'en';
  const money=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long',...(value.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})}).format(new Date(value));
  const away=value=>Math.round((Date.parse(value)-Date.parse(data.today))/864e5);
  const repeat=value=>t({monthly:'every month',yearly:'every year',once:'once'}[value]);
  const remind=value=>t({'':'not at all',0:'on that day',1:'1 day before',3:'3 days before',7:'a week before'}[value]);
  function when(value){const days=away(value);return days<-1?t('{count} days late').replace('{count}',-days):days===-1?t('1 day late'):days===0?t('Due today'):days===1?t('Due tomorrow'):days<=14?t('In {count} days').replace('{count}',days):day(value)}
  async function record(item,paid){
    const lantern=[...$('billList').querySelectorAll('.light')].find(node=>node.dataset.key===String(item.id));
    await api('/api/bills/'+(item.bill_id||item.id)+'/payment',{method:'POST',body:JSON.stringify({due_date:item.due_date,paid})});
    if(paid&&lantern&&!calm.matches){lantern.classList.add('released');await new Promise(done=>setTimeout(done,900));lantern.closest('li').remove()}
    settled=paid?{...item,bill_id:item.id}:null;chosen=null;open=false;await reload('bills','money');$('billsTotal').focus();
  }
  async function remove(item){
    if(!await confirmAction({title:t('Delete this bill?'),message:t('Its payment history will be deleted too.'),confirmLabel:t('Delete')}))return;
    await api('/api/bills/'+item.id,{method:'DELETE'});chosen=null;await reload('bills','money');$('billsTotal').focus();
  }
  function total(){
    const month=data.today.slice(0,7),due=data.bills.filter(item=>item.due_date.slice(0,7)<=month),sum=due.reduce((all,item)=>all+Number(item.amount||0),0);
    return !due.length?t('Nothing left to pay this month.'):sum?t(due.some(item=>!item.amount)?'At least {amount} to pay this month.':'{amount} to pay this month.').replace('{amount}',money(sum)):t('{count} to pay this month.').replace('{count}',due.length);
  }
  function draw(shown,selected){
    const stage=$('billStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<500,w=phone?108:138,lanes=phone?3:4,floor=height-26,top=phone?26:40,ends=Array(lanes).fill(-1e9);
    const stems=[],spots=shown.map((item,index)=>{
      const days=Math.max(0,Math.min(31,away(item.due_date))),lane=index%lanes,want=w/2+4+(width-w-8)*Math.max(Math.sqrt(days/31),lane*.12),x=Math.min(width-w/2-4,Math.max(want,ends[lane]+w+6));ends[lane]=x;
      const y=top+(floor-top-(phone?112:150)*text())*((lane*2+1)%lanes)/(lanes-1||1),size=item.amount?Math.max(.15,Math.min(1,Math.log10(Number(item.amount))/4.6)):.35;
      stems.push(`<path class="stem" d="M${x.toFixed(1)} ${(y+(item.title.length*10>w?88:66)).toFixed(1)} V${floor}"/><path class="glint" d="M${x.toFixed(1)} ${floor+5} v${(18+26*size).toFixed(0)}"/>`);
      return {key:item.id,x,y,w,name:item.title,line:item.amount?money(item.amount):when(item.due_date),chosen:item.id===selected?.id,cls:'lantern'+(away(item.due_date)<0?' late':away(item.due_date)<1?' waiting':''),vars:{'--near':size.toFixed(2)}};
    });
    const water=$('billWater');water.setAttribute('viewBox',`0 0 ${width} ${height}`);water.innerHTML=stems.join('');
    const sky=$('billsSky');sky.style.setProperty('--you',(stage.getBoundingClientRect().left-sky.getBoundingClientRect().left+w/2+4).toFixed(1)+'px');
    lights($('billList'),spots,show);
  }
  function show(id){chosen=Number(id);settled=null;open=false;render();focus($('billsTotal'),$('billsSky'))}
  function words(item){
    const title=$('billsTotal'),line=$('billsSay'),acts=$('billsActs'),foot=$('billsFoot');acts.replaceChildren();line.removeAttribute('data-user-content');own(foot).textContent='';
    if(settled){say(title,'{title} is off your mind.',{title:settled.title});own(line).textContent=total();acts.append(action('Undo',()=>record(settled,false)));return}
    if(!data.bills.length){title.textContent=t('Never carry a due date in your head.');line.textContent=t('Add your first bill. You pay it yourself, wherever you usually pay.');acts.append(action('Add bill',()=>write(null),'sky-primary'));return}
    if(!item){const next=data.bills[0];own(title).textContent=total();say(line,'Next is {title}, {when}.',{title:next.title,when:when(next.due_date).toLocaleLowerCase(lang())});return}
    title.removeAttribute('data-user-content');title.replaceChildren(own(el('span',item.title)));if(item.amount)title.append(own(el('span',money(item.amount),'bill-amount')));
    own(line).textContent=when(item.due_date)+', '+repeat(item.repeats);foot.textContent=total();
    const pay=action('Mark paid',()=>record(item,true),'sky-primary');pay.setAttribute('aria-label',t('Mark paid')+': '+item.title);acts.append(pay);
    acts.append(...more('billsMore',item.title,open,()=>{open=!open;render()},[action('Edit',()=>write(item)),action('Delete',()=>remove(item))]));
  }
  function render(value){
    if(value?.bills)data=value;if(!data)return;
    if(chosen!==null&&!data.bills.some(item=>item.id===chosen))chosen=null;
    const item=settled?null:data.bills.find(bill=>chosen!==null?bill.id===chosen:away(bill.due_date)<=0)||null;
    let shown=data.bills.slice(0,small()?6:10);if(item&&!shown.includes(item))shown=[...shown.slice(0,-1),item];
    $('billAdd').hidden=!data.bills.length;words(item);draw(shown,item);phrase();
    const later=data.bills.filter(bill=>!shown.includes(bill));$('billLaterSection').hidden=!later.length;
    $('billLater').replaceChildren(...later.map(bill=>{const row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',bill.title)),own(el('span',[when(bill.due_date),bill.amount&&money(bill.amount)].filter(Boolean).join(', '))));row.onclick=()=>{chosen=bill.id;settled=null;render();focus($('billsTotal'),$('billsSky'))};return row}));
    $('billPaidSection').hidden=!data.paid.length;
    $('billPaid').replaceChildren(...data.paid.map(past=>{const row=el('div',null,'sky-row');row.append(own(el('b',past.title)),own(el('span',[day(past.due_date),past.amount&&money(past.amount)].filter(Boolean).join(', '))));if(past.latest){const undo=action('Undo',()=>record(past,false));undo.setAttribute('aria-label',t('Undo')+': '+past.title);row.append(undo)}return row}));
  }

  const title=field('input','billTitle',{maxLength:120,required:true,autocomplete:'off'}),amount=field('input','billAmount',{type:'number',inputMode:'decimal',min:'0.01',max:'9999999999',step:'0.01'}),due=field('input','billDue',{type:'date',required:true}),repeats=field('select','billRepeats'),alert=field('select','billRemind');
  function phrase(){
    title.placeholder=t('Electricity');amount.placeholder=t('any amount');choices(repeats,['monthly','yearly','once'],repeat);choices(alert,[1,0,3,7,''],remind);
    for(const [node,label] of [[title,'Bill name'],[amount,'Amount in rupees'],[due,'Due date'],[repeats,'Repeat'],[alert,'Alert me']])node.setAttribute('aria-label',t(label));
    sentence($('billSentence'),'I pay {title} {repeats}. The next one is ₹{amount}, by {due}. Remind me {remind}.',{title,repeats,amount,due,remind:alert});
  }
  function write(item){
    editing=item?.id??null;clientId=null;$('billError').textContent='';phrase();title.value=item?.title||'';amount.value=item?.amount||'';due.value=item?.due_date||'';repeats.value=item?.repeats||'monthly';alert.value=item?item.remind_days??'':'1';
    $('billSave').textContent=t(item?'Save changes':'Save bill');$('billSheet').showModal();title.focus();
  }
  $('billAdd').onclick=()=>write(null);
  sheet({dialog:$('billSheet'),form:$('billForm'),error:$('billError'),close:$('billClose'),back:$('billAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const bill={title:title.value,amount:amount.value||null,due_date:due.value,repeats:repeats.value,remind_days:alert.value===''?null:Number(alert.value)};
    const saved=await api(editing?'/api/bills/'+editing:'/api/bills',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?bill:{...bill,client_id:clientId})});
    chosen=saved.bill?.id??null;settled=null;open=false;$('billSheet').close();await reload('bills','money');$('billsTotal').focus();
  }});
  watch($('billsSky'),$('billStage'),()=>render());
  window.SaathiBills={render,show};
})();
