/* Each night is a hammock, tied at the hour you lay down and at the hour you got up. Time runs from dusk on the left to dawn on the right.
   Swasthi counts the hours. It never says whether they are enough. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,sheet,watch,focus,reload}=window.SaathiSky,clock=window.SaathiClock,$=id=>document.getElementById(id),HOUR=36e5;
  let data=null,chosen=null,woken=null,editing=null,clientId=null,pressed=null,open=false;
  const hourOf=at=>clock.say(at,{hour:'numeric',minute:'2-digit'}),going=()=>data.nights.find(item=>!item.woke_at),find=id=>data.nights.find(item=>item.id===id),again=async()=>{await reload('sleep');$('sleepTitle').focus()};
  const local=at=>Date.parse(clock.input(at)+'Z'),evening=at=>new Date(local(at)-6*HOUR).toISOString().slice(0,10),tooLong=item=>Date.now()-Date.parse(item.slept_at)>16*HOUR;
  const named=(day,options)=>clock.say(day+'T00:00:00Z',options,'UTC');
  function length(item,brief){
    const all=Math.round((Date.parse(item.woke_at||new Date())-Date.parse(item.slept_at))/6e4),hours=Math.floor(all/60),minutes=all%60,part=(count,one,many)=>t(count===1?one:many).replace('{count}',count).replace(' ','\u00a0');
    if(brief)return t('{hours} h {minutes} min').replace('{hours}',hours).replace('{minutes}',minutes);
    return [hours&&part(hours,'1 hour','{count} hours'),(minutes||!hours)&&part(minutes,'1 minute','{count} minutes')].filter(Boolean).join(' ');
  }
  async function begin(){
    // The same press keeps one id, so a retry after a lost reply cannot begin two nights.
    pressed??={client_id:crypto.randomUUID(),slept_at:new Date().toISOString()};
    await api('/api/sleep',{method:'POST',body:JSON.stringify(pressed)});pressed=chosen=woken=null;await reload('sleep');
  }
  async function up(){
    if(!data)await reload('sleep');const item=going();if(!item)return;if(tooLong(item))return write(item);
    await api('/api/sleep/'+item.id,{method:'PUT',body:JSON.stringify({slept_at:item.slept_at,woke_at:new Date().toISOString()})});woken=chosen=item.id;await again();
  }
  async function remove(item){
    if(!await confirmAction({title:t('Remove this night?'),message:t('Only what was written here goes.'),confirmLabel:t('Remove')}))return;
    await api('/api/sleep/'+item.id,{method:'DELETE'});chosen=woken=null;await again();
  }
  const pick=id=>{chosen=Number(id);woken=null;open=false;render();focus($('sleepTitle'),$('sleepSky'))};
  function words(){
    const title=$('sleepTitle'),line=$('sleepSay'),acts=$('sleepActs'),now=going(),item=chosen===null?null:find(chosen);acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(item&&item.woke_at){
      say(title,woken===item.id?'You slept {length}.':'{length}.',{length:length(item)});
      say(line,'{night}, from {from} to {to}.',{night:named(evening(item.slept_at),{weekday:'long',day:'numeric',month:'long'}),from:hourOf(item.slept_at),to:hourOf(item.woke_at)});
      acts.append(action('Done',()=>{chosen=woken=null;render();title.focus()},'sky-primary'),...more('sleepMore',hourOf(item.slept_at),open,()=>{open=!open;render()},[action('Change',()=>write(item)),action('Remove',()=>remove(item))]));return;
    }
    if(now){
      const late=tooLong(now);title.textContent=t(late?'When did you get up?':'Sleep well.');say(line,'You said good night at {time}.',{time:hourOf(now.slept_at)});
      acts.append(action(late?'Write it':'I am up',up,'sky-primary'),action('Change',()=>write(now)),action('Remove',()=>remove(now)));return;
    }
    const night=clock.hour()>=19||clock.hour()<4,start=action('Good night',async()=>{await begin();title.focus()},night||!data.nights.length?'sky-primary':'sky-secondary'),past=action('Write a night',()=>write(null),night||!data.nights.length?'sky-link':'sky-primary');
    if(!data.nights.length){title.textContent=t('Where does your night begin?');line.textContent=t('Press once when you lie down and once when you get up. There is no right number here.');acts.append(start,past);return}
    const last=data.nights[0];say(title,Date.now()-Date.parse(last.woke_at)<20*HOUR?'You last slept {length}.':'How was the night?',{length:length(last)});
    const week=data.nights.slice(0,7).map(night=>({at:night.slept_at,from:local(night.slept_at)-Date.parse(evening(night.slept_at))})).sort((a,b)=>a.from-b.from);
    if(week.length>2)say(line,'Lately your nights begin between {first} and {last}.',{first:hourOf(week[0].at),last:hourOf(week.at(-1).at)});else line.textContent=t('Press a night to see it.');
    acts.append(...(night?[start,past]:[past,start]));
  }
  function draw(){
    const stage=$('sleepStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,shown=data.nights.slice(0,phone?5:6).reverse(),spans=shown.map(item=>{const noon=Date.parse(evening(item.slept_at))+12*HOUR,from=(local(item.slept_at)-noon)/HOUR;return {item,from,to:from+(Date.parse(item.woke_at||new Date())-Date.parse(item.slept_at))/HOUR}});
    const first=Math.floor(Math.min(9,...spans.map(span=>span.from-.4))),last=Math.ceil(Math.max(20,...spans.map(span=>span.to+.4))),pad=phone?10:24,x=hour=>pad+(hour-first)/(last-first)*(width-2*pad),top=phone?54:64,step=(height-top-(phone?56:70))/Math.max(1,shown.length);
    let art='';const every=last-first>14?6:3;for(let hour=Math.ceil((first+12)/every)*every-12;hour<last;hour+=every){const at=x(hour);if(at<24||at>width-24)continue;art+=`<path class="hour" d="M${at.toFixed(1)} 30 V${height}"/><text class="hour-name" x="${at.toFixed(1)}" y="18">${clock.say(Date.UTC(2027,0,1,(hour+12)%24),{hour:'numeric'},'UTC')}</text>`}
    const spots=spans.map(({item,from,to},index)=>{
      const a=x(from),b=Math.max(a+26,x(to)),y=top+step*index,sag=Math.min(step*.29,8+(b-a)*.11),mine=item.id===chosen||!item.woke_at,rope=Math.min(26,(b-a)*.14),at=u=>{const v=1-u;return [v*v*a+2*v*u*(a+b)/2+u*u*b,y+2*v*u*sag*2]},[l,lt]=at(rope/(b-a)),[r,rt]=at(1-rope/(b-a));
      art+=`<g class="hammock${mine?' chosen':''}${item.woke_at?'':' going'}" style="--near:${((index+1)/shown.length).toFixed(2)}"><path class="cloth" d="M${l.toFixed(1)} ${lt.toFixed(1)} Q${((a+b)/2).toFixed(1)} ${(y+sag*1.72).toFixed(1)} ${r.toFixed(1)} ${rt.toFixed(1)} Q${((a+b)/2).toFixed(1)} ${(y+sag*2.9).toFixed(1)} ${l.toFixed(1)} ${lt.toFixed(1)}Z"/><path class="rope" d="M${a.toFixed(1)} ${y} Q${((a+b)/2).toFixed(1)} ${(y+sag*2).toFixed(1)} ${b.toFixed(1)} ${y}"/><circle class="lay" cx="${a.toFixed(1)}" cy="${y}" r="3.4"/>${item.woke_at?`<circle class="rise" cx="${b.toFixed(1)}" cy="${y}" r="4.6"/>`:''}</g>`;
      const w=Math.max(phone?104:130,Math.min(170,b-a));return {key:item.id,w,x:Math.max(w/2,Math.min(width-w/2,(a+b)/2)),y:y+sag*1.95+15,name:named(evening(item.slept_at),{weekday:'long'}),line:item.woke_at?length(item,true):t('Asleep'),chosen:mine,cls:'night'};
    });
    if(!shown.length){const a=width*.16,b=width*.84,y=height*.42;art+=`<g class="hammock resting"><path class="rope" d="M${a} ${y} Q${width/2} ${y+120} ${b} ${y}"/><circle class="lay" cx="${a}" cy="${y}" r="3.4"/><circle class="rise" cx="${b}" cy="${y}" r="4.6"/></g>`}
    const svg=$('sleepHung');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.innerHTML=art;lights($('sleepList'),spots,pick);
  }
  function render(value){
    if(value?.nights)data=value;if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;words();draw();phrase();
    $('sleepBelow').hidden=!data.nights.length;
    $('sleepRows').replaceChildren(...data.nights.map(item=>{const row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',named(evening(item.slept_at),{weekday:'long',day:'numeric',month:'long'}))),own(el('span',item.woke_at?length(item)+', '+hourOf(item.slept_at)+' – '+hourOf(item.woke_at):t('Asleep'))));row.onclick=()=>pick(item.id);return row}));
  }
  const night=field('input','sleepNight',{type:'date',required:true}),from=field('input','sleepFrom',{type:'time',required:true}),to=field('input','sleepTo',{type:'time'});
  function phrase(){
    for(const [node,label] of [[night,'Which evening'],[from,'When you lay down'],[to,'When you got up']])node.setAttribute('aria-label',t(label));
    sentence($('sleepSentence'),'The evening of {night}. I lay down at {from} and got up at {to}.',{night,from,to});
  }
  function write(item){
    editing=item?.id??null;clientId=null;$('sleepError').textContent='';phrase();const now=clock.input(new Date());
    night.max=now.slice(0,10);night.value=item?evening(item.slept_at):new Date(Date.parse(now+'Z')-36*HOUR).toISOString().slice(0,10);if(!item&&!data.nights.some(one=>evening(one.slept_at)===evening(new Date())))night.value=new Date(Date.parse(now.slice(0,10))-(Number(now.slice(11,13))<19?24*HOUR:0)).toISOString().slice(0,10);
    from.value=item?clock.input(item.slept_at).slice(11):'';to.value=item?.woke_at?clock.input(item.woke_at).slice(11):'';to.required=!item||Boolean(item.woke_at)||tooLong(item);
    $('sleepSheetTitle').textContent=t('A night');$('sleepSheet').showModal();(item?to:from).focus();
  }
  sheet({dialog:$('sleepSheet'),form:$('sleepForm'),error:$('sleepError'),close:$('sleepClose'),back:$('sleepTitle'),save:async()=>{
    // An hour before six belongs to the morning after that evening. Getting up is the first such hour after lying down.
    const next=day=>new Date(Date.parse(day)+24*HOUR).toISOString().slice(0,10),lay=(from.value<'06:00'?next(night.value):night.value)+'T'+from.value,rise=to.value&&(to.value>from.value?lay.slice(0,10):next(lay.slice(0,10)))+'T'+to.value;
    clientId??=crypto.randomUUID();const body={slept_at:clock.fromInput(lay),woke_at:rise?clock.fromInput(rise):null};
    const saved=await api(editing?'/api/sleep/'+editing:'/api/sleep',{method:editing?'PUT':'POST',body:JSON.stringify(editing?body:{...body,client_id:clientId})});
    chosen=saved.night.id;woken=null;open=false;$('sleepSheet').close();await again();
  }});
  watch($('sleepSky'),$('sleepStage'),()=>requestAnimationFrame(()=>data&&draw()));
  window.SaathiSleep={render,begin,up};
})();
