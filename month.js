/* A month of real moons. Each day wears the moon it will have that evening, and turns gold when something is waiting there. */
(function(){
  'use strict';
  const {t,el,own,action,sentence,field,choices,sheet,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  const WORDS={task:'To do',meeting:'Meeting',reminder:'Reminder',bill:'Bill',birthday:'Birthday',home:'Home',exam:'Exam',trip:'Journey',chance:'They meet you',closing:'Last day to apply',supply:'Runs out',class:'Class',off:'Day off'};
  const kept=new Map();let data=null,chosen=null,open=false,clientId=null,asking=0;
  const lang=()=>document.documentElement.lang||'en',pad=value=>String(value).padStart(2,'0');
  const say=(day,options)=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',...options}).format(new Date(day+'T00:00:00Z'));
  const clock=value=>window.SaathiClock.say('2024-01-01T'+value+':00Z',{hour:'numeric',minute:'2-digit'},'UTC');
  const moved=(month,by)=>{const at=new Date(month+'-01T00:00:00Z');at.setUTCMonth(at.getUTCMonth()+by);return at.toISOString().slice(0,7)};
  const length=month=>new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
  const feasts=day=>(window.SwasthiFestivals?.on(day)||[]).map(item=>window.SwasthiFestivals.named(item,lang()));
  const of=day=>data.items.filter(item=>item.day===day);

  /** How far the moon is from the sun, in degrees: 0 is new, 180 is full. The largest terms of Meeus, good to well under an hour of phase. */
  function moon(time){
    const T=(time/864e5+2440587.5-2451545)/36525,rad=Math.PI/180,D=(297.8501921+445267.1114034*T)*rad,M=(357.5291092+35999.0502909*T)*rad,N=(134.9633964+477198.8675055*T)*rad;
    const angle=D/rad+6.289*Math.sin(N)-2.1*Math.sin(M)+1.274*Math.sin(2*D-N)+.658*Math.sin(2*D)+.214*Math.sin(2*N)+.11*Math.sin(D);
    return (angle%360+360)%360;
  }
  const midnight=day=>{try{return Date.parse(window.SaathiClock.fromInput(day+'T00:00'))}catch{return Date.parse(day+'T00:00:00Z')}};
  function sky(day){
    // The name follows the calendars at home: the day whose sunrise falls in that tithi.
    const F=window.SwasthiFestivals,kept=F?.moonOn(day);return {angle:moon(midnight(day)+72e6),name:kept?F.named(kept,lang()):''};
  }
  function face(angle){
    const waning=angle>180,turn=waning?360-angle:angle,wide=(10*Math.abs(Math.cos(turn*Math.PI/180))).toFixed(2);
    return `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10"/><path${waning?' transform="scale(-1,1)"':''} d="M0 -10A10 10 0 0 1 0 10A${wide} 10 0 0 ${turn<90?0:1} 0 -10Z"/></svg>`;
  }

  function weekdays(){$('monthWeek').replaceChildren(...Array.from({length:7},(_,n)=>el('span',say('2024-09-0'+(n+1),{weekday:lang()==='en'?'narrow':'short'}))))}
  function draw(){
    const month=data.month,first=new Date(month+'-01T00:00:00Z').getUTCDay(),list=$('monthDays');weekdays();
    $('monthName').textContent=say(month+'-01',{month:'long',year:'numeric'});
    list.replaceChildren(...Array.from({length:length(month)},(_,index)=>{
      const day=month+'-'+pad(index+1),seen=sky(day),things=of(day),loud=things.filter(item=>!item.quiet).length,item=el('li'),button=el('button',null,'moon'+(loud?' full-day':'')+(day===data.today?' today':'')+(day<data.today?' gone':'')+(feasts(day).length?' feast':'')+(things.some(item=>item.kind==='off')?' rest':''));
      if(!index)item.style.gridColumnStart=first+1;
      button.type='button';button.dataset.date=day;if(day===data.today)button.setAttribute('aria-current','date');
      button.innerHTML=face(seen.angle);button.append(own(el('b',new Intl.NumberFormat(lang()+'-IN',{numberingSystem:'latn'}).format(index+1))));
      button.setAttribute('aria-label',[say(day,{weekday:'long',day:'numeric',month:'long'}),things.length?t(things.length===1?'One thing':'{count} things').replace('{count}',things.length):t('Nothing waiting'),...feasts(day),seen.name].filter(Boolean).join(', '));button.setAttribute('data-user-content','');
      button.onclick=()=>{chosen=day;open=false;mark();words()};item.append(button);return item;
    }));
  }
  // Choosing a day only moves the mark, so the moon grows in place and keeps the focus.
  function mark(){for(const button of $('monthDays').querySelectorAll('.moon')){const on=button.dataset.date===chosen;button.classList.toggle('chosen',on);button.tabIndex=on?0:-1;button.setAttribute('aria-pressed',String(on))}}
  function words(){
    const things=of(chosen),seen=sky(chosen),title=$('monthTitle'),line=$('monthSay'),acts=$('monthActs');acts.replaceChildren();
    own(title).textContent=say(chosen,{weekday:'long',day:'numeric',month:'long'});
    own(line).textContent=[...feasts(chosen).map(name=>name+'.'),seen.name&&seen.name+'.',things.length?'':t(chosen<data.today?'Nothing is left here.':'Nothing is waiting. The day is yours.')].filter(Boolean).join(' ');line.hidden=!line.textContent;
    const rest=things.find(item=>item.kind==='off');if(rest){title.append(' ',own(el('small',rest.title||t('Day off'))))}
    const shown=things.filter(item=>item.kind!=='off'),rows=(open||shown.length<7?shown:shown.slice(0,5)).map(item=>{const row=el('button',null,'month-row');row.type='button';row.append(own(el('span',item.time?clock(item.time):t(WORDS[item.kind]))),own(el('b',item.title)));row.setAttribute('aria-label',[item.time&&clock(item.time),!item.time&&t(WORDS[item.kind]),item.title,item.time&&t(WORDS[item.kind])].filter(Boolean).join(', '));row.setAttribute('data-user-content','');row.onclick=()=>openView(item.view);return row});
    if(rows.length<shown.length)rows.push(action(t('And {count} more').replace('{count}',shown.length-rows.length),()=>{open=true;words()}));
    $('monthList').replaceChildren(...rows);
    if(chosen>=data.today)acts.append(action('Add to this day',()=>write(),things.length?'sky-secondary':'sky-primary'));
    if(rest)acts.append(action('This is not a day off',()=>closed('/'+rest.id,'DELETE')));
    else if(chosen>=data.today)acts.append(action('Make it a day off',()=>closed('','POST',{client_id:crypto.randomUUID(),from:chosen,until:chosen,words:''})));
    if(chosen!==data.today)acts.append(action('Back to today',()=>go(data.today.slice(0,7),data.today)));
    else if(data.items.length)acts.append(action('Put it in my phone’s calendar',()=>$('phoneSheet').showModal()));
  }
  async function closed(path,method,body){await api('/api/days-off'+path,{method,...(body?{body:JSON.stringify(body)}:{})});kept.clear();state.loadedSections?.delete('classes');await reload('calendar');$('monthTitle').focus({preventScroll:true})}
  async function go(month,day){
    const mine=++asking;if(!kept.has(month))try{const found=await api('/api/calendar?month='+month);if(mine!==asking)return;kept.set(month,found)}catch(error){if(mine===asking)toast(t(error.message),'error');return}
    data=kept.get(month);chosen=day||(data.today.startsWith(month)?data.today:month+'-01');open=false;render();
  }
  function render(value){
    if(value?.items){kept.clear();kept.set(value.month,value);const stay=chosen&&!chosen.startsWith(value.month)?chosen:null;data=value;if(!chosen)chosen=value.today;if(stay){go(stay.slice(0,7),stay);return}}
    if(!data)return;draw();mark();words();phrase();$('monthBack').setAttribute('aria-label',t('The month before'));$('monthNext').setAttribute('aria-label',t('The month after'));
  }
  $('phoneClose').onclick=()=>$('phoneSheet').close();$('phoneTake').onclick=()=>setTimeout(()=>{$('phoneSheet').close();$('monthTitle').focus()},300);
  $('monthBack').onclick=()=>go(moved(data.month,-1));$('monthNext').onclick=()=>go(moved(data.month,1));
  $('monthDays').onkeydown=event=>{
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key];if(!step)return;event.preventDefault();
    const next=new Date(Date.parse(chosen)+step*864e5).toISOString().slice(0,10);go(next.slice(0,7),next).then(()=>$('monthDays').querySelector('.chosen')?.focus({preventScroll:true}));
  };

  const title=field('input','monthWhat',{maxLength:120,required:true,autocomplete:'off'}),at=field('input','monthAt',{type:'time',required:true}),kind=field('select','monthKind');
  function phrase(){
    title.placeholder=t('Doctor');choices(kind,['task','meeting'],value=>t(value==='task'?'something to do':'a meeting'));
    for(const [node,label] of [[title,'What it is'],[at,'Time'],[kind,'Kind']])node.setAttribute('aria-label',t(label));
    sentence($('monthSentence'),'{title} at {at}. It is {kind}.',{title,at,kind});
  }
  function write(){clientId=null;$('monthError').textContent='';$('monthForm').reset();phrase();at.value='10:00';own($('monthSheetTitle')).textContent=say(chosen,{weekday:'long',day:'numeric',month:'long'});$('monthSheet').showModal();title.focus()}
  sheet({dialog:$('monthSheet'),form:$('monthForm'),error:$('monthError'),close:$('monthClose'),back:$('monthTitle'),save:async()=>{
    clientId??=crypto.randomUUID();const when=window.SaathiClock.fromInput(chosen+'T'+at.value),meeting=kind.value==='meeting';
    await api(meeting?'/api/meetings':'/api/tasks',{method:'POST',body:JSON.stringify(meeting?{title:title.value,place:'',starts_at:when,minutes:60,repeats:'once',remind_minutes:60,client_id:clientId}:{title:title.value,details:'',due_at:when,priority:'medium',client_id:clientId})});
    $('monthSheet').close();await reload('calendar',meeting?'meetings':'tasks');$('monthTitle').focus();
  }});
  window.SaathiMonth={render,moon,show:day=>go(day.slice(0,7),day)};
})();
