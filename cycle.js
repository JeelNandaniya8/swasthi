/* The menstrual cycle, as a gajra. One bud of mogra for each day, a red jasud for each day of the period, and today is the one in bloom.
   It is only for the person who writes it: nothing here goes to Today, to an alert, to the family or to the AI. */
(function(){
  'use strict';
  const {t,el,own,action,say,sentence,field,sheet,watch,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,editing=null,clientId=null,undo=null,frame=0;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole),send=(path,method,body)=>api('/api/cycles'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const date=(day,year)=>window.SaathiClock.say(day+'T00:00Z',{day:'numeric',month:'long',...(year?{year:'numeric'}:{})},'UTC'),apart=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/864e5),shift=(day,by)=>new Date(Date.parse(day+'T00:00Z')+by*864e5).toISOString().slice(0,10),days=count=>fill(count===1?'1 day':'{count} days',{count:number(count)});
  const again=async()=>{await reload('cycle');focus($('cycleTitle'),$('cycleSky'))};
  /** Told here, and taken back with one press until something else is told. */
  async function began(){const key=crypto.randomUUID(),got=await send('','POST',{client_id:key,began_on:data.today});undo=got.known?null:got.before?()=>send('/'+got.cycle.id,'PUT',got.before):()=>send('/'+got.cycle.id,'DELETE');await again()}
  async function ended(){const got=await send('/ended','POST',{day:data.today});undo=()=>send('/'+got.cycle.id,'PUT',got.before);await again()}
  async function remove(item){if(!await confirmAction({title:t('Remove this one?'),message:date(item.began_on,true),confirmLabel:t('Remove')}))return;$('cycleSheet').close();await send('/'+item.id,'DELETE');undo=null;await again()}
  const SIGN={gone:'No period has been written down for three months. If you could be pregnant, take a test. If not, a doctor should know.',long:'It has gone on for more than 7 days. That is a good reason to talk to a doctor.',short:'They have been coming less than 21 days apart. That is a good reason to talk to a doctor.',far:'They have been more than 45 days apart. That is a good reason to talk to a doctor.'};
  function words(){
    const title=$('cycleTitle'),line=$('cycleSay'),now=data.now,last=data.cycles[0],acts=$('cycleActs'),other=action('It was another day',()=>write(),'sky-secondary');acts.replaceChildren();line.textContent='';
    $('cycleSign').hidden=!now?.signs.length;$('cycleSign').textContent=(now?.signs||[]).map(sign=>t(SIGN[sign])).join(' ');
    if(!now){title.textContent=t('When did your last period begin?');line.textContent=t('Tell me the day and I will keep the count. This stays between you and this page.');acts.append(action('It began today',began,'sky-primary'),other);return}
    const since=fill('It began on {day}.',{day:date(last.began_on)});
    if(now.open){title.textContent=fill('Day {day} of your period',{day:number(now.day)});line.textContent=[since,now.bleeds&&fill('It usually lasts {days}.',{days:days(now.bleeds)})].filter(Boolean).join(' ');acts.append(action('It ended today',ended,'sky-primary'),action('Change it',()=>write(last),'sky-secondary'))}
    else{
      if(!now.from){title.textContent=fill(now.day>1?'{days} since it last began':'It began today',{days:days(now.day-1)});line.textContent=since+' '+t('When the next one begins, I can start to say when to expect it.')}
      else if(now.late){title.textContent=fill('{days} later than it has been',{days:days(now.late)});line.textContent=since+' '+t('Stress, illness, a change in weight and pregnancy can all do this.')}
      else if(data.today>=now.from){title.textContent=t('It may begin any day now');line.textContent=fill('From what you wrote, it should come by {day}.',{day:date(now.to)})}
      else{title.textContent=fill('The next one may begin between {from} and {to}',{from:now.from.slice(0,7)===now.to.slice(0,7)?number(Number(now.from.slice(8))):date(now.from),to:date(now.to)});line.textContent=fill(now.counted===1?'This comes from the only two you have written, so it is a first guess.':'This comes from your own last {count}.',{count:number(now.counted+1)})}
      acts.append(action('It began today',began,'sky-primary'),other);
    }
    if(undo)acts.append(action('Undo',async()=>{const back=undo;undo=null;await back();await again()}));
  }
  const JASUD='<g class="jasud">'+[0,72,144,216,288].map(turn=>`<path d="M0 1C-7 -3 -7.5 -12 0 -14C7.5 -12 7 -3 0 1Z" transform="rotate(${turn})"/>`).join('')+'<path class="stamen" d="M0 0L5 -11"/><circle class="pollen" cx="5.4" cy="-12" r="1.7"/></g>',
    BLOOM='<g class="mogra">'+[0,60,120,180,240,300].map(turn=>`<ellipse cx="0" cy="-6" rx="3.6" ry="6" transform="rotate(${turn})"/>`).join('')+'<circle class="heart" r="2.4"/></g>',
    BUD='<g class="bud"><path class="stem" d="M0 7V3"/><path d="M0 -8C4.6 -3 4.4 4 0 4.5C-4.4 4 -4.6 -3 0 -8Z"/></g>';
  /** One cycle as flowers on a thread: how many days, how many of them red, where today is. */
  const flower=(n,red,today,maybe)=>n<=red?JASUD:today&&n>today?`<g class="${maybe&&n>=maybe?'maybe':''}">${BUD}</g>`:BLOOM;
  function draw(){
    if(!data)return;const stage=$('cycleStage'),width=stage.clientWidth;if(!width)return;
    const size=Math.min(width-8,Math.max(300,innerWidth<=780?400:Math.min(innerHeight-190,620))),now=data.now,last=data.cycles[0],low=now?.from?apart(last.began_on,now.from)+1:null,high=now?.to?apart(last.began_on,now.to):28,count=Math.min(70,Math.max(21,high,now?.day||0)),today=now?Math.min(now.day,count):0;
    const red=!now?0:last.ended_on?apart(last.began_on,last.ended_on)+1:now.open?now.day:1,step=Math.PI*2*size*.41/count,scale=Math.min(1.9,step/20),r=size*.41,c=size/2;
    const all=Array.from({length:count},(_,k)=>{const n=k+1,turn=k/count*360,angle=(turn-90)*Math.PI/180,mine=n===today;return `<g transform="translate(${(c+r*Math.cos(angle)).toFixed(1)} ${(c+r*Math.sin(angle)).toFixed(1)}) rotate(${(turn+(n%3-1)*9).toFixed(1)}) scale(${(scale*(mine?1.55:1)).toFixed(2)})"${mine?' class="this"':''}>${mine?'<circle class="halo" r="26" fill="url(#cycleGlow)"/>':''}${now?flower(n,red,today,low):BUD}</g>`});
    const svg=$('cycleRing');svg.setAttribute('viewBox',`0 0 ${size} ${size}`);svg.style.width=svg.style.height=size+'px';svg.innerHTML=`<defs><radialGradient id="cycleGlow"><stop offset="0" stop-color="#ffe8b0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe8b0" stop-opacity="0"/></radialGradient></defs><circle class="thread" cx="${c}" cy="${c}" r="${r.toFixed(1)}"/>`+all.filter((_,k)=>k+1!==today).join('')+(today?all[today-1]:'');
    $('cycleMiddle').hidden=!now;if(now){$('cycleDay').textContent=number(now.day);$('cycleOf').textContent=now.usual?fill('usually {count}',{count:number(now.usual)}):''}
  }
  function below(){
    const list=$('cycleRows');list.replaceChildren(...data.cycles.slice(0,24).map((item,index)=>{
      const row=el('li'),press=el('button',null,'cycle-strand'),next=data.cycles[index-1],length=next?apart(item.began_on,next.began_on):null,red=item.ended_on?apart(item.began_on,item.ended_on)+1:1,total=length&&length<90?length:Math.min(data.now.day,60);press.type='button';
      const svg=`<svg viewBox="-8 0 ${total*20+14} 30" aria-hidden="true" style="--long:${total}"><path class="thread" d="M0 16H${total*20}"/>${Array.from({length:total},(_,k)=>`<g transform="translate(${k*20+10} 16) scale(.95)">${k<red?JASUD:BLOOM}</g>`).join('')}</svg>`;
      const head=el('b',date(item.began_on,true)),line=el('span',[item.ended_on&&fill('It lasted {days}.',{days:days(red)}),length&&fill('The next one came after {days}.',{days:days(length)})].filter(Boolean).join(' '));press.append(own(head),own(line));press.insertAdjacentHTML('beforeend',svg);if(item.note)press.append(own(el('p',item.note)));press.onclick=()=>write(item);row.append(press);return row}));
    $('cyclePast').hidden=!data.cycles.length;
  }
  function render(value){if(value?.cycles)data=value;if(!data)return;words();phrase();below();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}

  const from=field('input','cycleBegan',{type:'date',required:true}),to=field('input','cycleEnded',{type:'date'}),note=field('input','cycleNote',{maxLength:200,autocomplete:'off'});
  function phrase(){
    note.placeholder=t('pain, tiredness, anything');for(const [node,label] of [[from,'The day it began'],[to,'The day it ended'],[note,'Something to remember']])node.setAttribute('aria-label',t(label));
    sentence($('cycleSentence'),'It began on {began} and ended on {ended}.',{began:from,ended:to});sentence($('cycleNoteLine'),'I want to remember {note}.',{note});
  }
  function write(item){editing=item||null;clientId=crypto.randomUUID();$('cycleError').textContent='';phrase();from.max=to.max=data.today;from.value=item?.began_on||'';to.value=item?.ended_on||'';note.value=item?.note||'';$('cycleRemove').hidden=!item;$('cycleSheet').showModal();from.focus()}
  $('cycleRemove').onclick=()=>void remove(editing).catch(error=>toast(t(error.message),'error'));
  sheet({dialog:$('cycleSheet'),form:$('cycleForm'),error:$('cycleError'),close:$('cycleClose'),back:$('cycleTitle'),save:async()=>{
    const body={began_on:from.value,ended_on:to.value||null,note:note.value};await send(editing?'/'+editing.id:'',editing?'PUT':'POST',editing?body:{...body,client_id:clientId});undo=null;$('cycleSheet').close();await again();
  }});
  watch($('cycleSky'),$('cycleStage'),()=>requestAnimationFrame(draw));
  window.SaathiCycle={render};
})();
