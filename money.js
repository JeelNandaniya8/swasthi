/* Money is water. The land behind is what each day took; the water ahead is level, because every day left gets the same.
   The sun is today: it stands high while its share is whole and sinks as the share is spent. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,choices,sheet,watch,small,reload}=window.SaathiSky,$=id=>document.getElementById(id),DAY=864e5;
  let data=null,open=false,settled=null,brought=null,month=0,mode='begin',clientId=null,mending=null;
  const lang=()=>document.documentElement.lang||'en';
  const money=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(value));
  const near=value=>value===data.today?t('Today'):value===shift(-1)?t('Yesterday'):day(value);
  const shift=days=>new Date(Date.parse(data.today)+days*DAY).toISOString().slice(0,10);
  const gap=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/DAY);

  async function undo(id){await api('/api/money/entries/'+id,{method:'DELETE'});settled=null;await reload('money');$('moneyTitle').focus()}
  // Everything that came from one file goes back together, and so do the bills that were kept with it.
  async function unbring(){const {ids,bills}=brought;if(ids.length)await api('/api/money/statement/undo',{method:'POST',body:JSON.stringify({ids})});brought.ids=[];while(bills.length){await api('/api/bills/'+bills.at(-1),{method:'DELETE'});bills.pop()}brought=null;await reload('money','bills');$('moneyTitle').focus()}
  const bring=()=>window.SaathiTools.load('statement').then(()=>window.SaathiStatement.open()).catch(error=>toast(t(error.message),'error'));
  function words(now){
    const title=$('moneyTitle'),line=$('moneySay'),acts=$('moneyActs'),foot=$('moneyFoot');
    for(const node of [title,line,foot]){node.removeAttribute('data-user-content');node.textContent=''}acts.replaceChildren();
    const back=()=>{if(brought)acts.prepend(action('Undo',unbring,'sky-secondary'))},begin=label=>action(label,()=>write('begin'),'sky-primary');
    if(!now){
      title.textContent=t('Know what today can hold.');line.textContent=t('Say how much you have and how long it must last. Swasthi keeps your bills aside and tells you one number a day.');
      acts.append(begin('Begin'),action('I spent something',()=>write('spent')),action('Bring a statement',bring));back();return;
    }
    if(now.over){
      title.textContent=t('Those days are complete.');
      if(Number(now.left)>0)own(line).textContent=t('{amount} was still with you at the end.').replace('{amount}',money(now.left));else line.textContent=t('Begin again whenever new money comes.');
      acts.append(begin('Begin again'),action('Bring a statement',bring));back();return;
    }
    const left=Number(now.today_left),spent=Number(now.spent_today),share=Number(now.share),later=Number(now.later);
    if(Number(now.short)>0){
      own(title).textContent=t(Number(now.left)>0?'Bills need {amount} more.':'This money is finished.').replace('{amount}',money(now.short));
      own(line).textContent=Number(now.left)>0?t('{left} is with you, and {kept} of bills come before {date}. Paying one later, or asking someone you trust, is all right.').replace('{left}',money(now.left)).replace('{kept}',money(now.kept)).replace('{date}',day(now.ends_on)):t('When more comes, add it here and the days ahead will fill again.');
    }else if(share<=0){title.textContent=t('This money is finished.');line.textContent=t('When more comes, add it here and the days ahead will fill again.')}
    else if(left>0){
      own(title).textContent=t(spent?'{amount} more for today.':'{amount} for today.').replace('{amount}',money(left));
      own(line).textContent=now.days===1?t('This is the last day of this money.'):t('The same again each day, until {date}.').replace('{date}',day(now.ends_on));
    }else{
      title.textContent=t('Today’s share is used.');
      own(line).textContent=now.days===1?t('This was the last day of this money.'):t('From tomorrow it is {amount} a day. The days ahead have already made room.').replace('{amount}',money(later));
    }
    back();if(settled&&!brought)acts.append(action('Undo',()=>undo(settled),'sky-secondary'));
    acts.append(...(share>0||Number(now.left)>0?[action('I spent something',()=>write('spent'),'sky-primary')]:[action('Money came in',()=>write('came'),'sky-primary')]),
      ...more('moneyMore',t('Money'),open,()=>{open=!open;render()},[action(share>0||Number(now.left)>0?'Money came in':'I spent something',()=>write(share>0||Number(now.left)>0?'came':'spent')),action('Bring a statement',bring),action('Count again',()=>write('begin'))]));
    if(Number(now.short)<=0){
      const parts=[t('{amount} in all.').replace('{amount}',money(now.left))];
      if(Number(now.kept)>0)parts.push(t('{amount} of it is kept aside for bills.').replace('{amount}',money(now.kept)));
      if(Number(now.aside)>0)parts.push(t('{amount} went to your dreams.').replace('{amount}',money(now.aside)));
      if(now.unknown)parts.push(t('Some bills have no amount yet, so they are not counted.'));
      own(foot).textContent=parts.join(' ');
    }
  }

  function draw(now){
    const stage=$('moneyStage'),lake=$('moneyLake'),width=stage.clientWidth,height=stage.clientHeight;if(!width||!height)return;
    const phone=small(),base=height-(phone?46:64),live=now&&!now.over,total=live?gap(now.starts_on,now.ends_on)+1:10,past=live?gap(now.starts_on,data.today):0;
    // Today always has some land behind it and some water ahead, however long the money must last.
    const shore=width*(phone?.2:.16),end=width*(phone?.94:.95),here=live&&total>1?shore+(end-shore)*Math.min(.72,past/(total-1)*.8):shore,step=live&&total-past>1?(end-here)/(total-past-1):0;
    const share=live?Number(now.share):1,later=live?(now.later===null?share:Number(now.later)):1,full=live?Math.max(Number(now.amount)/total,share,1):1,room=base-(phone?64:96),rise=value=>base-room*Math.min(1,value/full*.62);
    const level=rise(live?later:.55),spent=live?Number(now.spent_today):0,used=share>0?Math.min(1,spent/share):live?1:0,radius=phone?30:44,sun=level-radius*1.25+radius*2.1*used;
    // The land: one point for each day that has passed, as high as what it took. A day without spending is low ground.
    // Where days would stand too close together, neighbours share one hill at their average.
    const from=shore*.35,hills=Math.min(past,Math.max(1,Math.floor((here-from)/(phone?24:34)))),each=Array.from({length:past},(_,n)=>Number(data.days[new Date(Date.parse(now.starts_on)+n*DAY).toISOString().slice(0,10)]||0));
    const land=[[-20,base-18],...Array.from({length:hills},(_,n)=>{const group=each.slice(Math.floor(n*past/hills),Math.floor((n+1)*past/hills));return [from+(here-from)*(n/hills),Math.min(base-14,rise(group.reduce((all,value)=>all+value,0)/group.length))]}),[here-radius*.4,Math.max(level+10,base-room*.3)],[here+radius*1.6,height+4]];
    let hill=`M-20 ${height+4} L${land[0].join(' ')}`;for(let n=1;n<land.length;n++){const [x,y]=land[n],[px,py]=land[n-1],middle=(px+x)/2;hill+=` C${middle.toFixed(1)} ${py.toFixed(1)} ${middle.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`}hill+=' Z';
    const wave=(y,size,shiftX)=>{let line=`M-20 ${height+4} L-20 ${y.toFixed(1)}`;const span=phone?90:150;for(let x=-20-shiftX;x<width+40;x+=span)line+=` q${span/4} ${-size} ${span/2} 0 t${span/2} 0`;return line+` L${width+60} ${height+4} Z`};
    const ink=(tag,values,words)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [name,value] of Object.entries(values))node.setAttribute(name,value);if(words)node.textContent=words;return node};
    const parts=[ink('circle',{class:'money-sun',cx:here.toFixed(1),cy:sun.toFixed(1),r:radius}),ink('path',{class:'money-water',d:wave(level,phone?3:5,0)}),ink('path',{class:'money-water deep',d:wave(level+(height-level)*.42,phone?3:5,40)}),
      ink('path',{class:'money-glow',d:`M${(here-radius*.7).toFixed(1)} ${level.toFixed(1)} h${(radius*1.4).toFixed(1)} L${(here+radius*.25).toFixed(1)} ${height} h${(-radius*.5).toFixed(1)} Z`})];
    if(past)parts.push(ink('path',{class:'money-land',d:hill}));
    if(live){
      // A bill on the way is a lantern standing on the day it falls due.
      for(const bill of now.bills){const after=Math.max(0,gap(data.today,bill.due_date)),x=Math.min(end,Math.max(here+radius*1.5,here+step*after));parts.push(ink('path',{class:'money-stem',d:`M${x.toFixed(1)} ${(level-24).toFixed(1)} V${(level+3).toFixed(1)}`}),ink('circle',{class:'money-lamp',cx:x.toFixed(1),cy:(level-30).toFixed(1),r:6}))}
      const label=(x,y,text,anchor,cls='')=>parts.push(ink('text',{class:'money-word '+cls,x:x.toFixed(1),y:y.toFixed(1),'text-anchor':anchor},text));
      if(now.days>1){
        label(end,height-(phone?14:22),day(now.ends_on),'end');
        const middle=(here+radius*1.4+end)/2;if(later>0&&end-here>(phone?130:200))label(middle,Math.min(height-(phone?44:60),level+(phone?40:58)),t('{amount} a day').replace('{amount}',money(later)),'middle','strong');
      }
      label(here,height-(phone?14:22),t('Today'),here<60?'start':'middle');
    }
    lake.setAttribute('viewBox',`0 0 ${width} ${height}`);lake.replaceChildren(...parts);
  }

  function render(value){
    if(value?.entries)data=value;if(!data)return;
    if(settled!==null&&!data.entries.some(item=>item.id===settled))settled=null;
    const now=data.period;words(now);draw(now);phrase();
    const kept=now&&!now.over?now.bills:[];$('moneyKeptSection').hidden=!kept.length;
    $('moneyKept').replaceChildren(...kept.map(bill=>{const row=el('div',null,'sky-row');row.append(own(el('b',bill.title)),own(el('span',money(bill.amount)+', '+day(bill.due_date))));return row}));
    went();
    $('moneyEntriesSection').hidden=!data.entries.length;
    $('moneyEntries').replaceChildren(...data.entries.map(item=>{
      const row=el('div',null,'sky-row'),name=item.note||t(item.kind==='came'?'Money came in':'Spent'),remove=action('Remove',async()=>{if(!await confirmAction({title:t('Take this one away?'),message:name+', '+money(item.amount),confirmLabel:t('Remove')}))return;await undo(item.id)});remove.setAttribute('aria-label',t('Remove')+': '+name+', '+money(item.amount));
      const both=el('div',null,'row-two'),mend=action('Change',()=>write(item.kind,item));mend.dataset.of=item.id;mend.setAttribute('aria-label',t('Change')+': '+name+', '+money(item.amount));
      row.append(own(el('b',name)),own(el('span',(item.kind==='came'?'+':'')+money(item.amount)+', '+near(item.day))),both);both.append(mend,remove);return row;
    }));
  }

  /** A month of spending as streams that left the lake, each as long as it was large. */
  function went(){
    const months=data.where||[],now=months[month=Math.min(month,Math.max(0,months.length-1))];$('moneyWhereSection').hidden=!now;if(!now)return;
    const name=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',month:'long'}).format(new Date(value)),most=Number(now.names[0].amount),rest=Number(now.whole)-now.names.reduce((all,item)=>all+Number(item.amount),0);
    const row=(title,sum,many)=>{const line=el('div',null,'stream spent'),words=el('span'),water=el('i');words.append(own(el('b',title)));if(many>1)words.append(el('small',t('{count} times').replace('{count}',new Intl.NumberFormat(lang()+'-IN').format(many))));water.style.setProperty('--long',Math.max(2,Math.min(100,sum/most*100)).toFixed(1)+'%');water.setAttribute('aria-hidden','true');line.append(words,own(el('span',money(sum),'stream-sum')),water);return line};
    const tabs=el('div',null,'stream-months');if(months.length>1)tabs.append(...months.map((item,place)=>{const button=action('',()=>{month=place;went();$('moneyWhere').querySelector('[aria-pressed=true]').focus()});own(button).textContent=name(item.month);button.setAttribute('aria-pressed',String(place===month));return button}));
    $('moneyWhere').replaceChildren(tabs,own(el('p',t('{amount} went out in {month}.').replace('{amount}',money(now.whole)).replace('{month}',name(now.month)))),...now.names.map(item=>row(item.note||t('Spent'),Number(item.amount),item.many)),...(rest>=1?[row(t('Everything else'),rest,0)]:[]));
  }

  const amount=field('input','moneyAmount',{type:'number',inputMode:'decimal',min:'0.01',max:'9999999999',step:'0.01',required:true}),until=field('input','moneyUntil',{type:'date',required:true}),note=field('input','moneyNote',{maxLength:80,autocomplete:'off'}),when=field('select','moneyWhen');
  function phrase(){
    if(!data)return;
    note.placeholder=t(mode==='came'?'home':'chai');choices(when,['0','-1','-2','-3','-4','-5','-6'],value=>value==='0'||value==='-1'?t(value==='0'?'today':'yesterday'):new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}).format(new Date(shift(Number(value)))));
    for(const [node,label] of [[amount,'Amount in rupees'],[until,'Until when'],[note,mode==='came'?'Where it came from':'What it was for'],[when,'Which day']])node.setAttribute('aria-label',t(label));
    $('moneySheetTitle').textContent=t({begin:'Money for the days ahead',spent:'Something you spent',came:'Money that came in'}[mode]);
    $('moneyPromise').textContent=t(mode==='begin'?'Count everything you can use, with bill money in it. Swasthi cannot enter your bank and never moves money.':mode==='spent'?'If it was a bill, mark it paid in Bills instead, so it is not counted twice.':'It is shared equally by today and the days ahead.');
    sentence($('moneySentence'),{begin:'I have ₹{amount}, and it must last until {until}.',spent:'I spent ₹{amount} on {note} {when}.',came:'₹{amount} came from {note} {when}.'}[mode],{amount,until,note,when});
  }
  function write(next,item=null){
    mode=next;clientId=null;mending=item;$('moneyError').textContent='';[...when.options].slice(7).forEach(one=>one.remove());$('moneyForm').reset();phrase();
    if(mode==='begin'){
      const at=new Date(data.today),end=Date.UTC(at.getUTCFullYear(),at.getUTCMonth()+(at.getUTCDate()>24?2:1),0);
      until.min=data.today;until.max=shift(366);until.value=data.period&&!data.period.over?data.period.ends_on:new Date(end).toISOString().slice(0,10);
      if(data.period&&Number(data.period.left)>0)amount.value=data.period.left;
    }
    if(item){const back=String(-gap(item.day,data.today));if(![...when.options].some(one=>one.value===back))when.append(Object.assign(el('option'),{value:back}));phrase();amount.value=Number(item.amount);note.value=item.note;when.value=back==='-0'?'0':back}
    $('moneySheet').showModal();amount.focus();amount.select();
  }
  sheet({dialog:$('moneySheet'),form:$('moneyForm'),error:$('moneyError'),close:$('moneyClose'),back:$('moneyTitle'),save:async()=>{
    if(mending){const id=mending.id;await api('/api/money/entries/'+id,{method:'PUT',body:JSON.stringify({amount:amount.value,note:note.value,day:shift(Number(when.value))})});mending=null;$('moneySheet').close();await reload('money');[...$('moneyEntries').querySelectorAll('button')].find(one=>one.dataset.of===String(id))?.focus();return}
    clientId??=crypto.randomUUID();const begin=mode==='begin';
    const saved=await api(begin?'/api/money/period':'/api/money/entries',{method:'POST',body:JSON.stringify(begin?{amount:amount.value,ends_on:until.value,client_id:clientId}:{kind:mode,amount:amount.value,note:note.value,day:shift(Number(when.value)),client_id:clientId})});
    settled=begin?null:saved.id??null;open=false;$('moneySheet').close();await reload('money');$('moneyTitle').focus();
  }});
  watch($('moneySky'),$('moneyStage'),()=>render());
  window.SaathiMoney={render,brought:async(ids,bills)=>{
    brought={ids,bills};settled=null;open=false;month=0;await reload('money','bills');$('moneyWhereSection').open=true;$('moneyTitle').focus();
    toast(t(ids.length===1?'1 payment is kept.':'{count} payments are kept.').replace('{count}',new Intl.NumberFormat(lang()+'-IN').format(ids.length)),'success');
  }};
})();
