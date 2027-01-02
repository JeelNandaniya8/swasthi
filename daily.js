/* What comes to a home every day, on the calendar that hangs on the kitchen wall. Only the days that were different are marked, and the month adds itself up. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,choices,sheet,focus,reload,calm}=window.SaathiSky,$=id=>document.getElementById(id);
  let items=null,today='',month='',chosen=null,open=false,editing=null,marking=null,settling=null,clientId=crypto.randomUUID();
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN',{maximumFractionDigits:2}).format(value),rupees=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const clock=(day,parts)=>window.SaathiClock.say(day+'T00:00Z',parts,'UTC'),date=day=>clock(day,{weekday:'long',day:'numeric',month:'long'}),named=value=>clock(value+'-01',{month:'long'}),shift=(value,by)=>{const at=new Date(value+'-01T00:00:00Z');at.setUTCMonth(at.getUTCMonth()+by);return at.toISOString().slice(0,7)};
  const find=id=>items?.find(item=>item.id===id),send=(path,method,body)=>api('/api/daily'+path,{method,...(body?{body:JSON.stringify(body)}:{})}),plain=value=>value.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[,₹\s]/g,'');
  const much=(item,value)=>[number(value),item.unit].filter(Boolean).join(' '),stale=()=>{for(const key of ['today','money'])state.loadedSections?.delete(key)};
  async function look(to=month){const got=await send(to?'?month='+to:'','GET');items=got.comers;today=got.today;month=got.month;render()}
  const again=async()=>{stale();await look();$('dailyTitle').focus({preventScroll:true})};
  // What most homes have. Touching one opens the sentence with its usual words.
  const KNOWN=[['Milk','દૂધ','दूध','litre','લિટર','लीटर','1'],['Newspaper','છાપું','अख़बार',null,null,null,'1'],['House help','ઘરકામ','घर का काम'],['Cook','રસોઈ','खाना बनाने वाले'],['Tiffin','ટિફિન','टिफ़िन','','','','1'],['Water jar','પાણીનો જગ','पानी का जार','','','','1'],['Flowers','ફૂલ','फूल','','','','1'],['Tuition','ટ્યુશન','ट्यूशन']];
  const which=()=>({gu:1,hi:2}[lang()]||0);

  const pick=id=>{chosen=Number(id);open=false;render();focus($('dailyTitle'),$('dailySky'))};
  /** One day is marked, and can be taken back from the small line that says so. */
  async function mark(item,day,amount){
    const got=await send('/'+item.id+'/mark','POST',{day,amount}),place=items.findIndex(one=>one.id===item.id);if(got.comer?.month===month&&place>=0)items[place]=got.comer;stale();render();
    const line=amount==='0'?fill('{title}: did not come. {day} is marked.',{title:item.name,day:date(day)}):amount===null?fill('{day} is a usual day again.',{day:date(day)}):fill('{title}: {amount} is written for {day}.',{title:item.name,amount:much(item,amount),day:date(day)});
    $('dailySaid').replaceChildren(own(el('span',line)),action('Undo',async()=>{const back=await send('/'+item.id+'/mark','POST',{day,amount:got.was}),at=items.findIndex(one=>one.id===item.id);if(back.comer?.month===month&&at>=0)items[at]=back.comer;stale();$('dailySaid').replaceChildren(el('span',t('It is as it was before.')));render()}));
  }
  function touch(item,day){
    if(item.paid)return toast(t('This month is already settled.'),'info');
    if(item.monthly)return mark(item,day.day,day.rests?(day.marked?null:'1'):Number(day.amount)?'0':null);
    marking={item,day};$('dailyDayError').textContent='';$('dailyDayTitle').textContent=item.name+', '+date(day.day);sentence($('dailyDaySentence'),'{amount} came on this day.',{amount:came});came.setAttribute('aria-label',t('How much came'));came.value=Number(day.amount)?day.amount:item.usual;
    $('dailyDayNone').hidden=!Number(day.amount);$('dailyDayUsual').hidden=!day.marked;$('dailyDaySheet').showModal();came.focus();came.select();
  }
  async function account(item){
    const lines=[fill('{name}, {month}',{name:item.name,month:clock(item.month+'-01',{month:'long',year:'numeric'})}),item.monthly?fill('{count} days came.',{count:number(item.came)}):fill('{amount} in all.',{amount:much(item,item.count)})];
    for(const day of item.days)if(day.marked&&day.day<=today)lines.push(date(day.day)+': '+(Number(day.amount)?item.monthly?t('came'):much(item,day.amount):t('did not come')));
    lines.push(fill('Total: {amount}',{amount:rupees(item.total)}));const text=lines.join('\n');
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}catch(error){if(error.name!=='AbortError')toast(t('It could not be copied.'),'error')}
  }
  async function stop(item){await send('/'+item.id+'/stop',item.ended_on?'DELETE':'POST');open=false;await again()}
  async function remove(item){if(!await confirmAction({title:t('Take this calendar down?'),message:t('Every month and every mark of it will go. Money already written stays in Money.'),confirmLabel:t('Take it down')}))return;await send('/'+item.id,'DELETE');chosen=null;open=false;await again()}

  function words(){
    const title=$('dailyTitle'),about=$('dailySay'),acts=$('dailyActs');acts.replaceChildren();about.textContent='';
    if(!items.length){
      title.textContent=t('Who comes to your home every day?');about.textContent=t('Milk, the paper, someone who helps. You mark only the day that was different. Swasthi adds up the month.');
      const list=el('div',null,'food-known');for(const row of KNOWN)list.append(own(Object.assign(action('',()=>write(null,row),'food-chip'),{textContent:row[which()]})));acts.append(list,action('Write something else',()=>write(null),'sky-primary'));return;
    }
    const item=find(chosen)||items.find(one=>one.due)||items[0];chosen=item.id;const now=month===today.slice(0,7),day=now&&item.days.find(one=>one.day===today),due=item.due;
    if(due&&(due.month===month||now))say(title,'{name}: {amount} for {month}.',{name:item.name,amount:own(el('span',rupees(due.total))),month:own(el('span',named(due.month)))});
    else if(item.paid)say(title,'{name}: {month} is settled.',{name:item.name,month:own(el('span',named(month)))});
    else if(item.monthly)say(title,item.away===0?'{name} has not missed a day.':item.away===1?'{name} missed 1 day.':'{name} missed {count} days.',{name:item.name,count:number(item.away)});
    else if(!Number(item.rate)&&!Number(item.total))say(title,now?'{name}: {amount} so far.':'{name}: {amount}.',{name:item.name,amount:item.unit?much(item,item.count):own(el('span',number(item.count)))});
    else say(title,now?'{name}: {amount} so far.':'{name}: {amount}.',{name:item.name,amount:own(el('span',rupees(item.total)))});
    const shown=due&&(due.month===month||now)?due:item,lines=[];
    if(item.paid)lines.push(fill('{amount} was given on {day}.',{amount:rupees(item.paid.amount),day:date(item.paid.on)}));
    if(item.monthly){if(shown===due)lines.push(due.away?fill(due.away===1?'1 day was missed.':'{count} days were missed.',{count:number(due.away)}):t('No day was missed.'));if(Number(item.rate))lines.push(fill('The pay is {amount} a month. Swasthi never cuts it. That is between you.',{amount:rupees(item.rate)}))}
    else{if(Number(item.rate)||Number(item.total))lines.push(fill('{amount} in all.',{amount:much(item,shown.count)}));if(shown.away)lines.push(fill(shown.away===1?'It did not come on 1 day.':'It did not come on {count} days.',{count:number(shown.away)}))}
    if(item.ended_on)lines.push(fill('It stopped on {day}.',{day:date(item.ended_on)}));
    const free=!Number(item.rate)&&!Number(item.total);if(free&&!item.ended_on)lines.push(t('Write the price, and the month adds itself up.'));
    about.replaceChildren(own(el('span',lines.join(' '))));
    if(due)acts.append(action('Settle this month',()=>settle(item),'sky-primary'));
    if(day&&!item.paid&&!item.ended_on){const gone=!Number(day.amount)&&!day.rests;acts.append(gone?action('It came today after all',()=>mark(item,today,null),due?'sky-link':'sky-primary'):day.rests?action('It came today',()=>mark(item,today,item.monthly?'1':item.usual)):action('It did not come today',()=>mark(item,today,'0'),due?'sky-link':'sky-primary'));if(!item.monthly)acts.append(action('Another amount today',()=>touch(item,day)))}
    if(free&&!item.ended_on)acts.append(action('Write the price',()=>write(item)));
    acts.append(...more('dailyMore',item.name,open,()=>{open=!open;render()},[action('Show the account to them',()=>account(item)),...(item.paid?[action('It is not settled yet',async()=>{await send('/'+item.id+'/paid','DELETE',{month});await again()})]:[]),action('Change it',()=>write(item)),action(item.ended_on?'It comes again':'It no longer comes',()=>stop(item)),action('Take it down',()=>remove(item))]));
  }

  // A pencil never draws the same cross twice, and never a straight one.
  const cross=seed=>{const a=(seed*7)%5-2,b=(seed*11)%5-2;return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M${7+a} ${8+b}Q${19+b} ${17+a} ${33-b} ${32+a}M${33+b} ${7-a}Q${22+a} ${18-b} ${8-a} ${33+b}"/></svg>`};
  function calendar(){
    // An empty wall still has a calendar on it: this month, with nothing marked.
    const wall=$('dailyWall'),blank=!items.length,item=find(chosen)||(blank?{began_on:today,days:[],monthly:true,came:0}:null);wall.hidden=false;wall.classList.toggle('blank',blank);
    const names=$('dailyNames');names.hidden=items.length<2;names.replaceChildren(...items.map(one=>{const button=own(el('button',one.name,'daily-name'+(one.due?' due':'')));button.type='button';button.setAttribute('aria-pressed',String(one.id===chosen));button.onclick=()=>pick(one.id);const row=el('li');row.append(button);return row}));
    if(!item)return;
    $('dailyMonth').textContent=clock(month+'-01',{month:'long'});$('dailyYear').textContent=clock(month+'-01',{year:'numeric'});
    const now=today.slice(0,7),first=item.began_on.slice(0,7);$('dailyBefore').disabled=month<=first||month<=shift(now,-12);$('dailyAfter').disabled=month>=now;$('dailyBefore').hidden=$('dailyAfter').hidden=blank;
    $('dailyWeek').replaceChildren(...Array.from({length:7},(_,n)=>el('span',clock('2027-01-0'+(3+n),{weekday:lang()==='en'?'short':'short'}))));
    const grid=$('dailyGrid'),known=new Map(item.days.map(day=>[day.day,day])),start=new Date(month+'-01T00:00:00Z'),blanks=start.getUTCDay(),last=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
    grid.replaceChildren(...Array.from({length:last},(_,n)=>{
      const on=month+'-'+String(n+1).padStart(2,'0'),day=known.get(on),box=el('button',null,'daily-day');box.type='button';if(!n)box.style.gridColumnStart=blanks+1;if((blanks+n)%7===0)box.classList.add('sunday');
      box.append(el('b',number(n+1)));let told=date(on);
      if(!day){box.disabled=true;box.classList.add('outside')}else{
        const none=!Number(day.amount);box.classList.toggle('later',on>today);box.classList.toggle('today',on===today);if(on===today)box.setAttribute('aria-current','date');
        if(day.rests&&none){box.classList.add('rest');told+=', '+t('a free day')}
        else if(none){box.insertAdjacentHTML('beforeend',cross(n+1));box.classList.add('none');told+=', '+t('did not come')}
        else{if(!item.monthly)box.append(el('small',number(day.amount)));if(day.marked)box.classList.add('other');told+=', '+(item.monthly?t('came'):much(item,day.amount))}
        box.onclick=async()=>{box.disabled=true;try{await touch(item,day);document.querySelector(`#dailyGrid [data-day="${on}"]`)?.focus({preventScroll:true})}catch(error){toast(t(error.message),'error')}finally{box.disabled=false}};
      }
      box.dataset.day=on;box.setAttribute('aria-label',told);return box;
    }));
    $('dailyFoot').hidden=blank;$('dailyFoot').textContent=item.monthly?fill('{count} days came',{count:number(item.came)}):much(item,item.count)+(Number(item.rate)?' × '+rupees(item.rate)+' = '+rupees(item.total):'');
    // When the price changed inside the month, the sum is not one plain multiplication, so only the sum is shown.
    if(!item.monthly&&Math.abs(Number(item.count)*Number(item.rate)-Number(item.total))>.005)$('dailyFoot').textContent=much(item,item.count)+', '+rupees(item.total);
  }
  async function turn(by){const page=$('dailyPage');if(!calm.matches)page.animate([{transform:'rotateX(0)'},{transform:'rotateX('+(by<0?-24:24)+'deg)',opacity:.5},{transform:'rotateX(0)'}],{duration:340,easing:'ease-out'});open=false;$('dailySaid').replaceChildren();try{await look(shift(month,by))}catch(error){toast(t(error.message),'error')}}
  function render(value){if(value?.comers){items=value.comers;today=value.today;month=value.month}if(!items)return;if(chosen!==null&&!find(chosen))chosen=null;$('dailyAdd').hidden=!items.length;words();calendar();phrase()}

  const name=field('input','dailyName',{maxLength:60,required:true,autocomplete:'off'}),way=field('select','dailyWay'),usual=field('input','dailyUsual',{inputMode:'decimal',autocomplete:'off',maxLength:7}),unit=field('input','dailyUnit',{maxLength:20,autocomplete:'off'}),rate=field('input','dailyRate',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:9}),since=field('select','dailySince'),came=field('input','dailyCame',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:7}),paid=field('input','dailyPaid',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:10});
  const restBoxes=Array.from({length:7},(_,n)=>{const label=el('label',null,'daily-rest'),box=el('input');box.type='checkbox';box.value=n;label.append(box,el('span'));$('dailyRest').append(label);return box});
  function phrase(){
    const monthly=way.value==='month';name.placeholder=t('Milk');usual.placeholder='1';unit.placeholder=t('litre');rate.placeholder=monthly?'3000':'60';
    for(const [node,label] of [[name,'What or who it is'],[way,'How it is paid'],[usual,'How much comes each day'],[unit,'What you count it in'],[rate,'The price'],[since,'From when'],[paid,'How much you gave']])node.setAttribute('aria-label',t(label));
    choices(way,['one','month'],value=>t(value==='month'?'paid by the month':'paid by how much comes'));choices(since,['month','today'],value=>t(value==='month'?'the first of this month':'today'));
    restBoxes.forEach((box,n)=>{box.nextSibling.textContent=clock('2027-01-0'+(3+n),{weekday:'short'});box.setAttribute('aria-label',clock('2027-01-0'+(3+n),{weekday:'long'}))});
    sentence($('dailySentence'),monthly?'{name} comes every day, {way}: {rate} rupees. Count it from {since}.':'{name} comes every day, {way}: {usual} {unit}, {rate} rupees for one. Count it from {since}.',{name,way,usual,unit,rate,since});usual.required=!monthly;
  }
  way.onchange=()=>{phrase();way.focus()};
  function write(item,row){
    editing=item||null;clientId=crypto.randomUUID();$('dailyError').textContent='';phrase();way.value=item?item.monthly?'month':'one':row&&!row[6]?'month':'one';way.disabled=Boolean(item);phrase();
    name.value=item?.name||row?.[which()]||'';usual.value=item?item.usual:row?.[6]||'1';unit.value=item?item.unit:row?.[3+which()]||'';rate.value=Number(item?.rate)?String(Number(item.rate)):'';since.value=item&&Number(item.rate)?'today':'month';restBoxes.forEach((box,n)=>{box.checked=Boolean(item?.rest_days.includes(n))});
    $('dailySheetTitle').textContent=t(item?'What is different now?':'Hang a calendar for it');$('dailySheet').showModal();(row||item&&!Number(item.rate)?rate:name).focus();
  }
  function settle(item){settling=item;$('dailyPaidError').textContent='';$('dailyPaidTitle').textContent=item.name+', '+named(item.due.month);sentence($('dailyPaidSentence'),'I gave {amount} rupees.',{amount:paid});phrase();paid.value=String(Number(item.due.total));$('dailyPaidSheet').showModal();paid.focus();paid.select()}
  $('dailyAdd').onclick=()=>write(null);$('dailyBefore').onclick=()=>turn(-1);$('dailyAfter').onclick=()=>turn(1);
  sheet({dialog:$('dailySheet'),form:$('dailyForm'),error:$('dailyError'),close:$('dailyClose'),back:$('dailyAdd'),save:async()=>{
    const monthly=way.value==='month',body={name:name.value,unit:monthly?'':unit.value,monthly,usual:monthly?'1':plain(usual.value),rate:plain(rate.value),rest_days:restBoxes.filter(box=>box.checked).map(box=>Number(box.value)),since:since.value},got=await send(editing?'/'+editing.id:'',editing?'PUT':'POST',editing?body:{...body,client_id:clientId});
    if(got.comer)chosen=got.comer.id;open=false;month='';$('dailySheet').close();await again();
  }});
  sheet({dialog:$('dailyDaySheet'),form:$('dailyDayForm'),error:$('dailyDayError'),close:$('dailyDayClose'),back:$('dailyTitle'),save:async()=>{await mark(marking.item,marking.day.day,plain(came.value));$('dailyDaySheet').close();$('dailyTitle').focus({preventScroll:true})}});
  for(const [id,amount] of [['dailyDayNone','0'],['dailyDayUsual',null]])$(id).onclick=async()=>{try{await mark(marking.item,marking.day.day,amount);$('dailyDaySheet').close()}catch(error){$('dailyDayError').textContent=t(error.message)}};
  sheet({dialog:$('dailyPaidSheet'),form:$('dailyPaidForm'),error:$('dailyPaidError'),close:$('dailyPaidClose'),back:$('dailyAdd'),save:async()=>{await send('/'+settling.id+'/paid','POST',{month:settling.due.month,amount:plain(paid.value)});open=false;$('dailyPaidSheet').close();await again()}});
  window.SaathiComers={render,show:pick};
})();
