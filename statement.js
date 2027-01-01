/* A whole month from one file. The person chooses a statement; what went out is shown as streams that left the lake,
   each as long as it was large. Nothing is kept until they say so, and one press takes all of it back. */
(function(){
  'use strict';
  const {t,el,own,action}=window.SaathiSky,$=id=>document.getElementById(id),lang=()=>document.documentElement.lang||'en';
  const money=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value),count=value=>new Intl.NumberFormat(lang()+'-IN').format(value);
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(value)),fill=(text,values)=>Object.entries(values).reduce((line,[key,value])=>line.replaceAll('{'+key+'}',value),t(text));
  let file=null,found=null,groups=[],batch=null,turn=0;
  const dialog=$('statementSheet');
  const wrong=text=>{$('statementError').textContent=text||''};

  function begin(){
    file=found=null;groups=[];turn++;wrong('');$('statementForm').reset();$('statementTitle').textContent=t('A whole month from one file');
    $('statementAsk').hidden=false;$('statementLock').hidden=$('statementFound').hidden=$('statementKeep').hidden=true;busy(false);
  }
  function busy(on){$('statementForm').setAttribute('aria-busy',String(on));$('statementReading').textContent=on?t('Reading your file…'):'';$('statementPick').classList.toggle('waits',on);$('statementFile').disabled=on}
  function open(given){begin();dialog.showModal();$('statementTitle').focus();if(given)void read(given)}

  async function read(given,password=''){
    const mine=++turn;file=given;wrong('');
    if(given.size>6*1024*1024)return wrong(t('This file is too large. Choose one month at a time.'));
    busy(true);
    try{
      const form=new FormData();form.append('file',given);if(password)form.append('password',password);
      const got=await api('/api/money/statement',{method:'POST',body:form});if(mine!==turn||!dialog.open)return;
      found=got;batch=crypto.randomUUID();show();
    }catch(error){
      if(mine!==turn)return;
      // Banks lock the file they send. Only then is a password asked for, and it is used once.
      if(error.code==='statement_locked'){$('statementLock').hidden=false;$('statementAsk').hidden=true;$('statementPassword').value='';$('statementPassword').focus();wrong(password?t('That password did not open the file.'):'')}
      else wrong(t(error.message));
    }finally{if(mine===turn)busy(false)}
  }

  /** One name and the water that went there. */
  function stream(group,most){
    const row=el('label',null,'stream '+group.kind),box=el('input'),words=el('span'),line=el('i');box.type='checkbox';box.checked=group.on;box.onchange=()=>{group.on=box.checked;total()};
    const name=own(el('b',group.name||t(group.kind==='came'?'Money came in':'Spent')));words.append(name);if(group.rows.length>1)words.append(el('small',fill('{count} times',{count:count(group.rows.length)})));
    line.style.setProperty('--long',Math.max(2,group.sum/most*100).toFixed(1)+'%');line.setAttribute('aria-hidden','true');
    row.append(box,words,own(el('span',(group.kind==='came'?'+':'')+money(group.sum),'stream-sum')),line);return row;
  }
  const chosen=()=>groups.filter(group=>group.on).flatMap(group=>group.rows);
  function total(){const rows=chosen(),button=$('statementKeep');button.disabled=!rows.length;button.textContent=rows.length===1?t('Keep this one'):fill('Keep these {count}',{count:count(rows.length)})}
  function show(){
    const fresh=found.rows.filter(row=>!row.here),by=new Map();
    for(const row of fresh){const key=row.kind+' '+row.note.toLowerCase();if(!by.has(key))by.set(key,{name:row.note,kind:row.kind,rows:[],sum:0,on:true});const group=by.get(key);group.rows.push(row);group.sum=Math.round((group.sum+Number(row.amount))*100)/100}
    groups=[...by.values()].sort((a,b)=>b.sum-a.sum);
    const sum=kind=>groups.filter(group=>group.kind===kind).reduce((all,group)=>all+group.sum,0),out=groups.filter(group=>group.kind==='spent'),came=groups.filter(group=>group.kind==='came');
    $('statementAsk').hidden=$('statementLock').hidden=true;$('statementFound').hidden=false;$('statementKeep').hidden=!fresh.length;
    const first=found.rows[0].day,last=found.rows.at(-1).day;
    own($('statementTitle')).textContent=fresh.length?(first===last?day(first):fill('{from} to {to}',{from:day(first),to:day(last)})):t('All of this is already written here.');
    own($('statementSum')).textContent=!fresh.length?'':[out.length?fill('{amount} went out.',{amount:money(sum('spent'))}):'',came.length?fill('{amount} came in.',{amount:money(sum('came'))}):''].filter(Boolean).join(' ');
    const list=(title,all)=>{
      if(!all.length)return [];const most=all[0].sum,box=el('div',null,'streams'),rest=all.slice(7);box.append(el('h3',t(title)),...all.slice(0,7).map(group=>stream(group,most)));
      if(rest.length){const others=el('details'),head=el('summary');own(head).textContent=fill('{count} more, {amount}',{count:count(rest.length),amount:money(rest.reduce((all,group)=>all+group.sum,0))});others.append(head,...rest.map(group=>stream(group,most)));box.append(others)}
      return [box];
    };
    const again=el('div',null,'streams again');
    if(found.again.length){again.append(el('h3',t('These seem to come every month')),el('p',t('Choose one, and Swasthi keeps it in Bills and tells you the day before.')),...found.again.map(item=>{
      const row=el('label',null,'stream'),box=el('input'),words=el('span');box.type='checkbox';box.onchange=()=>{item.on=box.checked};words.append(own(el('b',item.title)),own(el('small',fill('next on {day}',{day:day(item.due_date)}))));row.append(box,words,own(el('span',money(item.amount),'stream-sum')));return row}))}
    const here=found.rows.length-fresh.length,notes=[here&&fresh.length?fill(here===1?'1 payment was already written, so it is left out.':'{count} payments were already written, so they are left out.',{count:count(here)}):'',found.unsure?fill(found.unsure===1?'1 line was not clear, so it is left out.':'{count} lines were not clear, so they are left out.',{count:count(found.unsure)}):'',found.cut?t('The file was long, so only its newest part is here.'):''].filter(Boolean);
    $('statementParts').replaceChildren(...list('Where it went',out),...list('What came in',came),...(found.again.length&&fresh.length?[again]:[]),...notes.map(line=>own(el('p',line,'statement-note'))));
    total();dialog.scrollTo({top:0});$('statementTitle').focus();
  }

  async function keep(){
    const rows=chosen();if(!rows.length)return;
    const saved=await api('/api/money/statement/keep',{method:'POST',body:JSON.stringify({client_id:batch,rows:rows.map(({day,kind,amount,note})=>({day,kind,amount,note}))})}),bills=[];
    for(const item of found.again.filter(one=>one.on)){item.id??=crypto.randomUUID();bills.push((await api('/api/bills',{method:'POST',body:JSON.stringify({client_id:item.id,title:item.title,amount:item.amount,due_date:item.due_date,repeats:'monthly',remind_days:1})})).bill.id)}
    dialog.close();begin();await window.SaathiMoney.brought(saved.ids,bills);
  }
  $('statementFile').onchange=event=>{const given=event.target.files[0];event.target.value='';if(given)void read(given)};
  $('statementClose').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{turn++;file=null;$('statementPassword').value=''});
  $('statementForm').onsubmit=async event=>{
    event.preventDefault();if(!$('statementLock').hidden){const word=$('statementPassword').value;if(word&&file)await read(file,word);return}
    const button=$('statementKeep');if(!found||button.disabled)return;button.disabled=true;wrong('');
    try{await keep()}catch(error){button.disabled=false;wrong(t(error.message))}
  };
  window.SaathiStatement={open};
})();
