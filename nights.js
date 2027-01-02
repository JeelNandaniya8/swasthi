/* Study time: a hostel across the road at night. Every floor is a week and every window a day. A window glows for the time
   spent with books, and a dark one is only a window where somebody sleeps. */
(function(){
  'use strict';
  const {t,el,own,action,more,sentence,field,sheet,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,open=null,editing=null,clientId=null;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=(day,options={weekday:'long',day:'numeric',month:'long'})=>window.SaathiClock.say(day+'T00:00Z',options,'UTC'),shift=(day,count)=>new Date(Date.parse(day)+count*864e5).toISOString().slice(0,10);
  const long=minutes=>{const h=Math.floor(minutes/60),m=minutes%60;return [h&&fill(h===1?'1 hour':'{count} hours',{count:number(h)}),m&&fill('{count} min',{count:number(m)})].filter(Boolean).join(' ')};
  const monday=()=>shift(data.today,-((new Date(data.today+'T00:00Z').getUTCDay()+6)%7)),named=item=>item.subject||t(item.timed?'With the focus timer':'With books');
  const pick=day=>{chosen=day===chosen?null:day;open=null;render();focus($('nightsTitle'),$('nightsSky'))},again=async()=>{await reload('nights','week');$('nightsTitle').focus({preventScroll:true})};
  async function remove(item){if(!await confirmAction({title:t('Take this one away?'),message:named(item)+', '+long(item.minutes),confirmLabel:t('Remove')}))return;await api('/api/nights/'+item.id,{method:'DELETE'});open=null;await again()}

  function words(){
    const head=$('nightsTitle'),line=$('nightsSay'),acts=$('nightsActs'),rows=$('nightsDay');acts.replaceChildren();rows.replaceChildren();rows.hidden=!chosen;
    if(chosen){
      const all=data.entries.filter(item=>item.day===chosen),sum=data.days[chosen]||0;head.textContent=date(chosen);line.textContent=sum?fill('{time} with the light on.',{time:long(sum)}):t('The light was off. Nobody has to answer for that.');
      rows.append(...all.map(item=>{
        const row=el('li'),name=named(item),words=item.subject?own(el('b',name)):el('b',name),key=(item.timed?'t':'w')+item.id;row.append(words,el('span',long(item.minutes)));
        if(!item.timed)row.append(action('Change it',()=>write(item)),...more('nightsMore'+item.id,name,open===key,()=>{open=open===key?null:key;render()},[action('Remove',()=>remove(item))]));return row}));
      acts.append(action('Write for this day',()=>write(null,chosen),'sky-primary'),action('The whole building',()=>pick(null)));return;
    }
    const first=monday(),week=Object.entries(data.days).reduce((sum,[day,minutes])=>day>=first?sum+minutes:sum,0),any=Object.keys(data.days).length;
    head.textContent=week?fill('{time} this week',{time:long(week)}):t(any?'A new week, and every light still to come':'Whose light is on so late?');
    const top=data.subjects[0];line.replaceChildren();
    if(!any)line.textContent=t('Say “I studied physics for 2 hours”, and a window lights up. There is no goal here, and a dark window is not a mistake.');
    else if(top){const [before,after]=fill('Most of your light in these four weeks fell on {name}.',{}).split('{name}');line.append(before,own(el('b',top.name)),after||'')}
    else line.textContent=t('Each window is a day. Touch one to open it.');
    acts.append(action('Write one',()=>write(),'sky-primary'),action('Start the focus timer',()=>{openView('tasks')}));
  }
  function build(){
    const box=$('nightsFloors'),start=monday(),week=new Intl.DateTimeFormat(lang()+'-IN',{weekday:'narrow',timeZone:'UTC'}),held=document.activeElement?.dataset?.day;
    box.replaceChildren(...Array.from({length:data.weeks},(_,index)=>{
      const from=shift(start,-7*(data.weeks-1-index)),floor=el('li',null,'hostel-floor'),row=el('div',null,'hostel-row'),last=index===data.weeks-1;
      floor.append(el('span',last?t('This week'):date(from,{day:'numeric',month:'short'}),'hostel-label'),row);
      for(let day=0;day<7;day++){
        const at=shift(from,day),minutes=data.days[at]||0,pane=el('button',null,'pane'),ahead=at>data.today;pane.type='button';pane.disabled=ahead;pane.dataset.day=at;
        // The first hour lights a room most. After that the glow grows slowly, so that a long night never outshines rest.
        pane.style.setProperty('--lit',minutes?(.34+.66*Math.min(1,Math.sqrt(minutes/360))).toFixed(2):'0');pane.classList.toggle('on',!!minutes);pane.classList.toggle('now',at===data.today);pane.setAttribute('aria-pressed',String(at===chosen));
        pane.setAttribute('aria-label',date(at)+(ahead?'':': '+(minutes?long(minutes):t('light off'))));pane.onclick=()=>pick(at);row.append(pane);
      }
      return floor}));
    $('nightsDays').replaceChildren(...Array.from({length:7},(_,day)=>el('i',week.format(new Date(Date.parse(start)+day*864e5)))));
    if(held)box.querySelector(`[data-day="${held}"]`)?.focus({preventScroll:true});
  }
  function below(){
    const most=Math.max(1,...data.subjects.map(one=>one.minutes));$('nightsBelow').hidden=!data.subjects.length;
    $('nightsSubjects').replaceChildren(...data.subjects.map(one=>{const row=el('li'),bar=el('i');bar.style.width=Math.max(3,one.minutes/most*100)+'%';row.append(own(el('b',one.name)),el('span',long(one.minutes)),bar);return row}));
    $('nightsNames').replaceChildren(...data.subjects.map(one=>{const option=el('option');option.value=one.name;return option}));
  }
  function render(value){if(value?.days)data=value;if(!data)return;words();build();below();phrase()}

  const subject=field('input','nightsSubject',{maxLength:60,autocomplete:'off'}),hours=field('input','nightsHours',{type:'number',inputMode:'numeric',min:'0',max:'24',step:'1'}),minutes=field('input','nightsMinutes',{type:'number',inputMode:'numeric',min:'0',max:'59',step:'1'}),day=field('input','nightsDate',{type:'date',required:true});subject.setAttribute('list','nightsNames');
  function phrase(){for(const [node,label] of [[subject,'Subject'],[hours,'Hours'],[minutes,'Minutes'],[day,'On which day']])node.setAttribute('aria-label',t(label));subject.placeholder=t('physics');hours.placeholder=minutes.placeholder='0';sentence($('nightsSentence'),'{subject}, for {hours} hours {minutes} minutes, on {day}',{subject,hours,minutes,day})}
  function write(item,on){editing=item?.id??null;clientId=crypto.randomUUID();$('nightsError').textContent='';phrase();subject.value=item?.subject||'';hours.value=item?Math.floor(item.minutes/60)||'':'';minutes.value=item?item.minutes%60||'':'';day.max=window.SaathiClock.date();day.value=item?.day||on||day.max;$('nightsSheetTitle').textContent=t(item?'Change it':'What did you study?');$('nightsSheet').showModal();subject.focus()}
  sheet({dialog:$('nightsSheet'),form:$('nightsForm'),error:$('nightsError'),close:$('nightsClose'),back:$('nightsTitle'),save:async()=>{
    const all=Number(hours.value||0)*60+Number(minutes.value||0);if(!all){hours.focus();throw new Error(t('Say how long it was, in minutes.'))}
    await api('/api/nights'+(editing?'/'+editing:''),{method:editing?'PUT':'POST',body:JSON.stringify({client_id:clientId,subject:subject.value,minutes:all,day:day.value})});chosen=chosen?day.value:null;open=null;$('nightsSheet').close();await again();
  }});
  window.SaathiNights={render,show:id=>{const item=data?.entries.find(one=>!one.timed&&one.id===Number(id));chosen=item?item.day:null;render();focus($('nightsTitle'),$('nightsSky'))}};
})();
