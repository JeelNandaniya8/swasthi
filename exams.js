/* An exam is a journey by night train. Each topic is a station; its lamp comes on behind you, and the town ahead is the day of the exam. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload,calm}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,open=false,clientId=null,laid=null,moving=null,place=null,frame=0;
  const DAY=864e5,today=()=>window.SaathiClock.date(),lang=()=>document.documentElement.lang||'en';
  const number=value=>new Intl.NumberFormat(lang()).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const left=plan=>Math.round((Date.parse(plan.exam_date)-Date.parse(today()))/DAY),ahead=()=>data.plans.filter(plan=>left(plan)>=0),find=id=>data.plans.find(plan=>plan.id===id);
  const dayOf=stop=>stop.due_at?window.SaathiClock.date(new Date(stop.due_at)):null,late=plan=>plan.stops.filter(stop=>!stop.completed&&dayOf(stop)&&dayOf(stop)<today());
  const date=(day,options={day:'numeric',month:'long'})=>window.SaathiClock.say(day+'T00:00Z',options,'UTC');
  const near=day=>{const away=Math.round((Date.parse(day)-Date.parse(today()))/DAY);return away===0?t('Today'):away===1?t('Tomorrow'):away===-1?t('Yesterday'):date(day,{weekday:'short',day:'numeric',month:'short'})};
  // A stop was named in the language of the day it was planned. It is shown in the language of today, unless someone renamed it.
  const KINDS=[['Recall','યાદ કરો','याद करें'],['Practice','પ્રેક્ટિસ','अभ्यास'],['Revision','પુનરાવર્તન','दोहराएँ']],stopName=title=>{const at=title.indexOf(': '),kind=at>0&&KINDS.find(words=>words.includes(title.slice(0,at)));return kind?kind[['en','gu','hi'].indexOf(lang())]+title.slice(at):title};
  const days=plan=>{const n=left(plan);return n===0?t('Today'):n===1?t('Tomorrow'):fill('{count} days',{count:number(n)})};
  const again=()=>reload('exams','tasks','calendar','study');

  async function done(stop,completed){
    await api('/api/tasks/'+stop.id,{method:'PATCH',body:JSON.stringify({completed})});await again();
  }
  /** Stops that were not reached move to the free days ahead. What is done stays where it was. */
  async function move(plan,exam_date=plan.exam_date){
    const ask={confirmed:true,exam_date},{plan:next}=await api('/api/exam-plans/'+plan.id+'/replan/preview',{method:'POST',body:JSON.stringify(ask)});
    if(!next.items.length&&!next.date_changed)throw Error('There is no free day left before the exam. Keep the stops that matter most and let the others go.');
    await api('/api/exam-plans/'+plan.id+'/replan/apply',{method:'POST',body:JSON.stringify({...ask,preview_token:next.preview_token})});
    open=false;await again();
    toast(next.unscheduled?fill('{moved} stops moved. {count} did not fit before the exam.',{moved:number(next.items.length),count:number(next.unscheduled)}):next.items.length===1?t('1 stop moved to a day ahead.'):next.items.length?fill('{count} stops moved to the days ahead.',{count:number(next.items.length)}):t('The day of the exam is changed.'),'success');$('examsTitle').focus();
  }
  async function remove(plan){
    if(!await confirmAction({title:t('End this journey?'),message:t('The plan goes. Its stops stay in your Planner, because some of them may be done.'),confirmLabel:t('End it')}))return;
    await api('/api/exam-plans/'+plan.id,{method:'DELETE'});chosen=null;open=false;await again();$('examsTitle').focus();
  }
  function pick(id){chosen=Number(id);open=false;render();focus($('examsTitle'),$('examsSky'))}

  function words(plan){
    const title=$('examsTitle'),line=$('examsSay'),acts=$('examsActs');acts.replaceChildren();title.textContent=line.textContent='';line.removeAttribute('data-user-content');
    if(!plan){
      title.textContent=t('Every exam is a journey.');line.textContent=t('Say where you are going and what lies on the way. Swasthi puts the stops on the days you have.');
      acts.append(action('Plan a journey',()=>write(),'sky-primary'));return;
    }
    const n=left(plan),behind=late(plan),next=plan.stops.find(stop=>!stop.completed),finished=plan.stops.filter(stop=>stop.completed).length;
    say(title,n===0?'{name} is today.':n===1?'{name} is tomorrow.':'{name} is {count} days away.',{name:plan.title,count:document.createTextNode(number(n))});
    const change=()=>{moving=plan.id;$('examMoveError').textContent='';when.value=plan.exam_date;when.min=new Date(Date.parse(today())+2*DAY).toISOString().slice(0,10);phrase();$('examMoveSheet').showModal();when.focus()};
    const rare=more('examsMore',plan.title,open,()=>{open=!open;render()},[...(n>1?[action('The date changed',change)]:[]),action('End this journey',()=>remove(plan))]);
    if(!next){line.textContent=t(n===0?'You have come all the way. Breathe, and begin with what you know.':plan.stops.length?'Every stop is behind you. Rest until the day.':'The stops of this journey are gone from your Planner.');acts.append(...rare);return}
    if(n===0){line.textContent=t('What you know is already with you. Breathe, and begin with that.');acts.append(...rare);return}
    if(n===1){line.textContent=t('No new topics today. Sleep early, and keep what you will carry in one place.');acts.append(...rare);return}
    if(behind.length){
      line.textContent=behind.length===1?t('1 stop was not reached on its day. It can move to the days ahead.'):fill('{count} stops were not reached on their days. They can move to the days ahead.',{count:number(behind.length)});
      acts.append(action('Move them ahead',()=>move(plan),'sky-primary'));
    }else line.textContent=(dayOf(next)?fill('The next stop is for {day}.',{day:inside(dayOf(next))}):t('The next stop has no day.'))+' '+fill('{done} of {all} are behind you.',{done:number(finished),all:number(plan.stops.length)});
    acts.append(action('This stop is done',async()=>{await done(next,true);$('examsTitle').focus()},behind.length?'sky-secondary':'sky-primary'),...rare);
  }
  const inside=day=>day===today()?t('today'):Date.parse(day)-Date.parse(today())===DAY?t('tomorrow'):date(day,{weekday:'long',day:'numeric',month:'long'});

  /* The line runs from your feet to the town. Far things are small and close together, as they are at night from a train. */
  function line(width,height,town){
    const horizon=height*(small()?.36:.4),base=height+(small()?70:110),start=width*(small()?.64:.34),swing=width*(small()?.25:.23),points=[];
    for(let n=0;n<=240;n++){const u=n/240,s=(1-u)**1.75;points.push({u,x:town+(start-town)*s+Math.sin(u*6.1+.5)*swing*s**.62*(1-u*.35),y:horizon+(base-horizon)*s,k:.05+.95*s})}
    let length=0;points.forEach((point,n)=>{if(n)length+=Math.hypot(point.x-points[n-1].x,point.y-points[n-1].y);point.l=length});
    return {points,horizon,at:u=>{const n=Math.min(239.999,Math.max(0,u*240)),a=points[Math.floor(n)],b=points[Math.floor(n)+1],f=n%1;return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,k:a.k+(b.k-a.k)*f,l:a.l+(b.l-a.l)*f,dx:b.x-a.x,dy:b.y-a.y}},from:l=>{let n=points.findIndex(point=>point.l>=l);if(n<1)n=n<0?240:1;const a=points[n-1],b=points[n];return (n-1+(l-a.l)/(b.l-a.l||1))/240}};
  }
  const spot=(index,all)=>{const first=small()?.25:.16;return first+(.87-first)*(index+.5)/all};
  /** Four carriages, each a lit box that stands on the rails and shrinks with the distance. */
  function train(track,u){
    const head=track.at(u),parts=[],put=(x,y)=>x.toFixed(1)+' '+y.toFixed(1),face=points=>'M'+points.join('L')+'Z';let l=head.l;
    for(let n=0;n<4&&l>0;n++){
      const long=(n?104:84)*track.at(track.from(l)).k+5,a=track.from(l),b=track.from(Math.max(0,l-long)),steps=Array.from({length:6},(_,i)=>track.at(a+(b-a)*i/5)),side=steps[0].x>=steps[5].x?1:-1,end=steps[5],k=end.k;
      const row=(across,up)=>steps.map(p=>put(p.x+across*19*p.k,p.y-up*p.k-1)),shut=(one,two)=>face([...one,...two.reverse()]);
      parts.unshift(`<path class="roof" d="${shut(row(-1,50),row(1,50))}"/><path class="car" d="${shut(row(side,50),row(side,6))}"/><path class="windows" stroke-width="${(15*k+1).toFixed(1)}" stroke-dasharray="${(11*k+1).toFixed(1)} ${(6*k+.8).toFixed(1)}" d="M${row(side,32).join('L')}"/><path class="back" d="${face([put(end.x-19*k,end.y-51*k),put(end.x+19*k,end.y-51*k),put(end.x+19*k,end.y-5*k),put(end.x-19*k,end.y-5*k)])}"/><path class="pane" d="${face([put(end.x-11*k,end.y-41*k),put(end.x+11*k,end.y-41*k),put(end.x+11*k,end.y-25*k),put(end.x-11*k,end.y-25*k)])}"/>`);
      l-=long+6*k+1;
    }
    const turn=Math.atan2(head.dy,head.dx)*180/Math.PI,reach=270*head.k+18;
    return `<g transform="translate(${put(head.x,head.y-12*head.k).replace(' ',',')}) rotate(${turn.toFixed(1)})"><path class="beam" d="M0 0 L${reach.toFixed(0)} ${(-52*head.k-3).toFixed(1)} V${(52*head.k+3).toFixed(1)} Z"/></g>${parts.join('')}`;
  }
  function draw(){
    const stage=$('examsStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;cancelAnimationFrame(frame);
    const plans=ahead().slice(0,small()?4:6),plan=find(chosen);if(plan&&left(plan)>=0&&!plans.includes(plan))plans[plans.length-1]=plan;
    plans.sort((a,b)=>a.exam_date.localeCompare(b.exam_date)||a.id-b.id);
    const w=small()?Math.min(112,width/Math.max(1,plans.length)-4):150,townAt=index=>plans.length<2?width*(small()?.7:.62):w/2+(width-w)*index/(plans.length-1),town=plans.length?townAt(Math.max(0,plans.indexOf(plan))):width*.62,track=line(width,height,town),sky=$('examsLines'),far=height+260;
    let fields='';for(let n=1;n<26;n++){const a=Math.sin(n*41.7)*9973,b=Math.sin(n*17.3)*7919,down=(b-Math.floor(b))**2*.55,x=(a-Math.floor(a))*(width+900)-700;fields+=`<circle cx="${x.toFixed(0)}" cy="${(track.horizon+12+down*height*.6).toFixed(0)}" r="${(.8+down*1.9).toFixed(1)}"/>`}
    const deep=track.horizon+8,hills=(lift,seed)=>{let path=`M-1700 ${deep} V${track.horizon}`;for(let x=-1700,n=0;x<width+1700;x+=70,n++)path+=` L${x} ${(track.horizon-lift*(.45+.55*Math.sin(n*.61+seed)*Math.sin(n*.23+seed*2))).toFixed(1)}`;return path+` V${deep} Z`};
    const edge=side=>track.points.map((p,n)=>`${n?'L':'M'}${(p.x+side*19*p.k).toFixed(1)} ${p.y.toFixed(1)}`).join('');
    let ties='';for(let l=track.points[240].l-4,n=0;l>0&&n<150;n++){const p=track.at(track.from(l));ties+=`M${(p.x-30*p.k).toFixed(1)} ${p.y.toFixed(1)}h${(60*p.k).toFixed(1)}`;l-=17*p.k+2}
    const stops=plan?.stops||[],passed=stops.filter(stop=>stop.completed).length,order=[...stops].sort((a,b)=>Number(b.completed)-Number(a.completed)),next=stops.find(stop=>!stop.completed);
    const posts=order.map((stop,index)=>{const p=track.at(spot(index,stops.length)),x=p.x+(index%2?-1:1)*(44*p.k+4),tall=70*p.k+5;return {p,x,tall,svg:`<path class="post" stroke-width="${(3.4*p.k+.6).toFixed(1)}" d="M${x.toFixed(1)} ${p.y.toFixed(1)}v${(-tall).toFixed(1)}"/><circle class="station${stop.completed?' lit':''}" cx="${x.toFixed(1)}" cy="${(p.y-tall).toFixed(1)}" r="${(8*p.k+1.8).toFixed(1)}"/>`}});
    const windows=plans.map((one,index)=>{const x=townAt(index),mine=one===plan;let lit='';for(let n=0;n<(mine?26:9);n++){const s=Math.sin((one.id+1)*12.9898+n*78.233)*43758.5453,r=s-Math.floor(s);lit+=`<rect x="${(x-(mine?44:22)+r*(mine?88:44)).toFixed(1)}" y="${(track.horizon-3-(n*37%(mine?19:9))).toFixed(1)}" width="2.2" height="3"/>`}return `<ellipse class="glow${mine?' mine':''}" cx="${x.toFixed(1)}" cy="${track.horizon.toFixed(1)}" rx="${mine?150:60}" ry="${mine?74:26}"/><g class="homes${mine?' mine':''}">${lit}</g>`}).join('');
    sky.setAttribute('viewBox',`0 0 ${width} ${height}`);
    sky.innerHTML=`<defs><radialGradient id="examTown"><stop stop-color="#ffd58a" stop-opacity=".62"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient><linearGradient id="examBeam"><stop stop-color="#fff0c4" stop-opacity=".58"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></linearGradient><linearGradient id="examGround" x2="0" y2="1"><stop stop-color="#182034"/><stop offset=".6" stop-color="#0b121b"/><stop offset="1" stop-color="#080d14"/></linearGradient><clipPath id="examAir"><rect x="-1700" y="-900" width="${width+3400}" height="${(track.horizon+902).toFixed(1)}"/></clipPath></defs><path class="hills far" d="${hills(small()?40:64,1.3)}"/><g clip-path="url(#examAir)">${windows}</g><path class="hills" d="${hills(5,4)}"/><rect x="-1700" y="${(track.horizon+6).toFixed(1)}" width="${width+3400}" height="${far}" fill="url(#examGround)"/><g class="homes">${fields}</g><path class="ties" d="${ties}"/><path class="rail" d="${edge(-1)}"/><path class="rail" d="${edge(1)}"/>${posts.map(post=>post.svg).reverse().join('')}<g id="examTrain"></g>`;
    lights($('examsList'),plans.map((one,index)=>({key:one.id,x:townAt(index),y:track.horizon-(small()?92:112),w,name:one.title,line:days(one),chosen:one===plan,cls:'town'})),pick);
    // The train stands just before the next station. It rolls there when a stop is done.
    const goal=!plan?.06:next?spot(passed,stops.length)-.045:.9,key=plan?.id??0,from=place?.key===key?place.u:goal,moved=from!==goal&&!calm.matches,began=performance.now();place={key,u:goal};
    const put=u=>{$('examTrain').innerHTML=train(track,u)};
    const roll=now=>{const f=Math.min(1,(now-began)/1700);put(from+(goal-from)*(1-(1-f)**3));if(f<1)frame=requestAnimationFrame(roll)};if(moved)frame=requestAnimationFrame(roll);else put(goal);
    // The yellow board of a railway station, with the name of the next stop.
    const board=$('examBoard');board.hidden=!next||left(plan)<2;if(board.hidden)return;
    $('examBoardName').textContent=stopName(next.title);const post=posts[passed],wide=board.offsetWidth,side=post.x<post.p.x?-1:1,x=Math.max(wide/2,Math.min(width-wide/2,post.x+side*(wide/2+(small()?4:22)))),y=Math.min(height-board.offsetHeight-(small()?30:40),Math.max(track.horizon+14,post.p.y-board.offsetHeight-26));board.style.transform=`translate(${(x-wide/2).toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  /** The timetable: every stop on its day, and one press when it is done. */
  function table(plan){
    const box=$('examsTable'),below=$('examsBelow'),parts=[];
    if(plan?.stops.length){
      const list=el('ol',null,'exam-stops');let last=null;
      for(const stop of plan.stops){
        const row=el('li'),label=el('label'),tick=el('input'),day=dayOf(stop);tick.type='checkbox';tick.checked=stop.completed;
        tick.onchange=async()=>{tick.disabled=true;try{await done(stop,tick.checked);$('examsTable').querySelector(`[data-stop="${stop.id}"]`)?.focus()}catch(error){tick.checked=!tick.checked;tick.disabled=false;toast(t(error.message),'error')}};tick.dataset.stop=stop.id;
        label.append(own(el('time',day===last?'':day?near(day):t('No date'))),tick,own(el('span',stopName(stop.title))));row.className=(day===last?'same':'')+(!stop.completed&&day&&day<today()?' late':'');last=day;row.append(label);list.append(row);
      }
      const end=el('li',null,'exam-end');end.append(own(el('time',near(plan.exam_date))),own(el('strong',plan.title)));list.append(end);parts.push(list);
    }
    const head=$('examsTableTitle');head.hidden=!parts.length;
    const past=data.plans.filter(one=>left(one)<0);
    if(past.length){const part=el('section'),list=el('ul',null,'exam-past');part.append(el('h3',t('Journeys behind you')),list);for(const one of past.reverse()){const row=el('li');row.append(own(el('span',one.title)),own(el('span',date(one.exam_date,{day:'numeric',month:'long',year:'numeric'}))));const end=action('Remove',()=>remove(one));end.setAttribute('aria-label',t('Remove')+': '+one.title);row.append(end);list.append(row)}parts.push(part)}
    if(data.noted.length){
      const part=el('section',null,'exam-noted'),list=el('div',null,'sky-acts');part.append(el('h3',t('Exams you already wrote down')),list);
      for(const note of data.noted){const day=window.SaathiClock.date(new Date(note.at)),button=action('',()=>write(note.title,day),'sky-secondary');button.replaceChildren(own(el('span',note.title+', '+date(day))));list.append(button)}
      parts.push(part);
    }
    box.replaceChildren(...parts);below.hidden=!parts.length;
  }
  function render(value){
    if(value?.plans)data={plans:value.plans,noted:value.noted||[]};if(!data)return;
    const coming=ahead();if(!coming.some(plan=>plan.id===chosen))chosen=coming[0]?.id??null;
    const plan=find(chosen)||null;$('examsAdd').hidden=!coming.length;words(plan);draw();table(plan);phrase();
  }

  const name=field('input','examName',{maxLength:80,required:true,autocomplete:'off'}),on=field('input','examDate',{type:'date',required:true}),daily=field('select','examMinutes'),when=field('input','examNewDate',{type:'date',required:true});
  function phrase(){
    name.placeholder=t('Physics');choices(daily,[25,30,55,85,115,175,235],value=>fill({25:'25 minutes',30:'half an hour',55:'an hour',85:'an hour and a half',115:'2 hours',175:'3 hours',235:'4 hours'}[value],{}));
    for(const [node,label] of [[name,'The exam'],[on,'The day of the exam'],[daily,'Time each day'],[when,'The day of the exam']])node.setAttribute('aria-label',t(label));
    sentence($('examSentence'),'{name} is on {date}. I can give it {time} a day.',{name,date:on,time:daily});sentence($('examMoveSentence'),'The exam is now on {date}.',{date:when});$('examTopics').placeholder=t('Laws of motion')+'\n'+t('Heat')+'\n'+t('Light');
    $('examSave').textContent=t(laid?'Start the journey':'Lay the track');
  }
  function unlay(){laid=null;$('examLaid').replaceChildren();phrase()}
  function write(title='',day=''){
    clientId=null;$('examError').textContent='';$('examTopics').value='';unlay();name.value=title;on.value=day;on.min=new Date(Date.parse(today())+2*DAY).toISOString().slice(0,10);daily.value=55;$('examSheet').showModal();(title?$('examTopics'):name).focus();
  }
  $('examForm').addEventListener('input',unlay);$('examForm').addEventListener('change',unlay);
  $('examsAdd').onclick=()=>write();
  sheet({dialog:$('examSheet'),form:$('examForm'),error:$('examError'),close:$('examClose'),back:$('examsAdd'),save:async()=>{
    // The same topic written twice is one stop.
    const seen=new Set(),topics=$('examTopics').value.split('\n').map(line=>line.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s*/u,'').trim()).filter(line=>line&&!seen.has(line.toLocaleLowerCase())&&seen.add(line.toLocaleLowerCase()));
    if(!topics.length){$('examTopics').focus();throw Error('Write at least one topic.')}
    const body={title:name.value.trim(),exam_date:on.value,topics,daily_minutes:Number(daily.value),timezone:window.SaathiClock.zone(),confirmed:true};
    if(!laid){
      const {plan}=await api('/api/exam-plans/preview',{method:'POST',body:JSON.stringify(body)});laid=plan;phrase();
      const box=$('examLaid'),first=plan.items[0],last=plan.items.at(-1),met=new Set(plan.items.filter(item=>item.phase!=='recall').map(item=>item.topic)).size;
      box.replaceChildren(own(el('p',plan.items.length===1?fill('1 stop, on {first}.',{first:date(first.date)}):fill('{count} stops, from {first} to {last}. The day before the exam stays free.',{count:number(plan.items.length),first:date(first.date),last:date(last.date)}))),el('p',t(plan.coverage_limited?met?'There is time to meet every topic once, and some of them again.':'There is time to meet every topic once, but not to come back to it.':'You meet every topic three times: first to recall, then to practise, then to revise.')));
      $('examSave').focus();return;
    }
    clientId??=crypto.randomUUID();const saved=await api('/api/exam-plans',{method:'POST',body:JSON.stringify({...body,preview_token:laid.preview_token,client_id:clientId})});
    chosen=saved.id;open=false;place={key:saved.id,u:.02};$('examSheet').close();await again();$('examsTitle').focus();
  }});
  sheet({dialog:$('examMoveSheet'),form:$('examMoveForm'),error:$('examMoveError'),close:$('examMoveClose'),back:$('examsAdd'),save:async()=>{const plan=find(moving);if(when.value===plan.exam_date){$('examMoveSheet').close();return}await move(plan,when.value);$('examMoveSheet').close()}});
  watch($('examsSky'),$('examsStage'),()=>requestAnimationFrame(()=>{if(data)draw()}));
  window.SaathiExams={render,begin:(title,day)=>write(title,day),show:id=>{if(find(Number(id)))pick(id)}};
})();
