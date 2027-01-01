/* What someone would like to do one day, as fireflies around a mango tree at night. Each one is free: nothing here has a date, nothing is late.
   When there is an evening for it, one of them can be called near. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id),KINDS=['watch','read','go','learn','do'];
  const NAME={watch:'To watch',read:'To read',go:'To go to',learn:'To learn',do:'To do or try'},ASK={watch:'watch',read:'read',go:'go to',learn:'learn',do:'do or try'},DONE={watch:'I watched it',read:'I read it',go:'I went there',learn:'I learned it',do:'I did it'},PLAN={watch:'Watch {title}',read:'Read {title}',go:'Go to {title}',learn:'Learn {title}',do:'{title}'};
  let data=null,chosen=null,near=false,open=false,editing=null,clientId=null,planned=null,last=null,only='',frame=0;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole),send=(path,method,body)=>api('/api/someday'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const find=id=>data?.wishes.find(item=>item.id===id),waiting=()=>data.wishes.filter(item=>!item.lived_on),date=day=>window.SaathiClock.say(day+'T00:00Z',{day:'numeric',month:'long',year:'numeric'},'UTC'),again=async()=>{await reload('someday');$('somedayTitle').focus({preventScroll:true})};
  const pick=(id,called=false)=>{chosen=id;near=called;open=false;last=null;render();focus($('somedayTitle'),$('somedaySky'))};
  /** One of them by chance, and never the same one twice in a row. */
  function call(){const list=waiting().filter(item=>!only||item.kind===only),rest=list.filter(item=>item.id!==chosen),from=rest.length?rest:list;if(from.length)pick(from[Math.floor(Math.random()*from.length)].id,true)}
  async function lived(item,on){const got=await send('/'+item.id+'/lived','POST',{lived:on});last=on?got.wish:null;chosen=on?null:item.id;near=open=false;await again()}
  async function remove(item){if(!await confirmAction({title:t('Let this one go?'),message:item.title,confirmLabel:t('Let it go')}))return;await send('/'+item.id,'DELETE');chosen=null;open=false;await again()}
  function words(){
    const title=$('somedayTitle'),line=$('somedaySay'),acts=$('somedayActs'),list=waiting(),item=find(chosen);acts.replaceChildren();line.replaceChildren();
    if(last){say(title,'{title}. You did it.',{title:last.title});line.textContent=t('Was it good? It can stay with your good moments.');
      acts.append(action('Keep it as a good moment',async()=>{await api('/api/moments',{method:'POST',body:JSON.stringify({client_id:crypto.randomUUID(),words:last.title,day:last.lived_on})});state.loadedSections?.delete('moments');last=null;toast(t('It is with your good moments.'),'success');render();title.focus({preventScroll:true})},'sky-primary'),action('Undo',()=>lived(last,false)),action('Close',()=>{last=null;render();title.focus({preventScroll:true})}));return}
    if(!item){title.textContent=list.length?fill(list.length===1?'1 thing waits for a free evening':'{count} things wait for a free evening',{count:number(list.length)}):t('What would you like to do one day?');
      line.textContent=t(list.length?'None of them is late. Call one near when you have the time.':'A film someone praised, a book, a place, a thing to learn. Put it here and it leaves your mind. It has no date, and you are never reminded.');
      if(list.length)acts.append(action('Pick one for me',call,'sky-primary'));acts.append(action('Write one',()=>write(),list.length?'sky-secondary':'sky-primary'));return}
    title.replaceChildren(own(el('span',item.title)));
    if(item.lived_on){line.textContent=date(item.lived_on);acts.append(action('It has not happened yet',()=>lived(item,false),'sky-secondary'),action('All of these',()=>pick(null)));return}
    const from=el('span');if(item.told_by)say(from,'{name} told you about it.',{name:item.told_by});line.append(t(near?'How about this one?':NAME[item.kind]+'.'),...(item.told_by?[' ',from]:[]));
    acts.append(action(DONE[item.kind],()=>lived(item,true),'sky-primary'),action('Give it a day',()=>plan(item),'sky-secondary'),...(list.length>1?[action('Show me another',call)]:[]),...more('somedayMore',item.title,open,()=>{open=!open;render()},[action('Change it',()=>write(item)),action('Let it go',()=>remove(item)),action('All of these',()=>pick(null))]));
  }
  // Each one keeps its own place in the air, whatever is added later.
  const chance=seed=>{const x=Math.sin(seed*127.1)*43758.5453;return x-Math.floor(x)};
  function draw(){
    if(!data)return;const stage=$('somedayStage'),width=stage.clientWidth;if(!width)return;
    const phone=width<560,columns=phone?2:width<820?3:4,room=phone?8:12,list=waiting().filter(item=>!only||item.kind===only);let shown=list.slice(0,room);const mine=find(chosen);if(mine&&!mine.lived_on&&!shown.includes(mine))shown=[...shown.slice(0,room-1),mine];
    const rows=Math.max(phone?3:3,Math.ceil(shown.length/columns)),cell=width/columns,tall=phone?126:innerWidth<=780?128:Math.max(128,Math.min(165,(innerHeight-350)/3)),height=Math.max(phone?380:innerWidth<=780?480:Math.min(innerHeight-150,760),rows*tall+(phone?120:150)),ground=height-(phone?56:66);stage.style.minHeight=height+'px';
    const svg=$('somedayTree'),x=width*(phone?.5:.56),crown=(cx,cy,r,n)=>`<ellipse cx="${(x+cx*width).toFixed(0)}" cy="${(height*cy).toFixed(0)}" rx="${(r*width).toFixed(0)}" ry="${(r*height*.72).toFixed(0)}" class="leaf${n}"/>`;svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.style.height=height+'px';
    const grass=Array.from({length:Math.ceil((width+900)/11)},(_,n)=>{const gx=n*11-700,h=14+chance(n+3)*22;return `M${gx} ${ground+14}q${(chance(n)*8-4).toFixed(1)} ${(-h*.6).toFixed(1)} ${(chance(n+9)*16-8).toFixed(1)} ${(-h).toFixed(1)}`}).join('');
    svg.innerHTML=`<path class="mango-wood" d="M${x-20} ${ground+16}C${x-8} ${height*.72} ${x-16} ${height*.6} ${x-width*.17} ${height*.42}M${x+18} ${ground+16}C${x+6} ${height*.7} ${x+14} ${height*.58} ${x+width*.18} ${height*.4}M${x} ${ground+16}C${x-4} ${height*.7} ${x+4} ${height*.5} ${x} ${height*.3}"/>${[[-.24,.36,.19,1],[.24,.35,.2,1],[0,.23,.24,2],[-.13,.45,.17,2],[.14,.46,.17,1],[0,.37,.22,3]].map(one=>crown(...one)).join('')}<path class="meadow" d="M-1600 ${ground+12}H${width+1600}V${height+300}H-1600Z"/><path class="grass" d="${grass}"/>`;
    lights($('somedayList'),shown.map((item,index)=>{const row=Math.floor(index/columns),x=cell*(index%columns+.5)+(chance(item.id)-.5)*cell*.16,y=44+row*tall+(index%columns%2?tall*.36:0)+(chance(item.id+5)-.5)*16;return {key:item.id,name:item.title,line:t(NAME[item.kind]),chosen:item.id===chosen,w:Math.min(cell-10,190),x,y,cls:'firefly'+(near&&item.id===chosen?' near':''),vars:{'--near':item.id===chosen?1:.62,'--beat':(2.6+chance(item.id+2)*2.4).toFixed(2)+'s'}}}),key=>pick(Number(key)));
  }
  function below(){
    const list=waiting(),kinds=KINDS.filter(kind=>list.some(item=>item.kind===kind)),box=$('somedayKinds');if(only&&!kinds.includes(only))only='';
    box.hidden=kinds.length<2;box.replaceChildren(...['',...kinds].map(kind=>{const chip=action(kind?NAME[kind]:'All of these',()=>{only=kind;chosen=null;render()},'food-chip');chip.setAttribute('aria-pressed',String(only===kind));return chip}));
    const part=(label,items,line)=>{if(!items.length)return [];const section=el('section'),all=el('ul');section.append(el('h2',t(label)),all);for(const item of items){const entry=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.title)),own(el('span',line(item))));row.onclick=()=>pick(item.id);entry.append(row);all.append(entry)}return [section]},told=item=>item.told_by?fill('From {name}',{name:item.told_by}):'';
    const done=data.wishes.filter(item=>item.lived_on);$('somedayRows').replaceChildren(...(list.length>6?kinds.flatMap(kind=>part(NAME[kind],list.filter(item=>item.kind===kind),told)):[]),...part('What you have lived',done,item=>date(item.lived_on)));$('somedayBelow').hidden=!$('somedayRows').childElementCount;
  }
  function render(value){if(value?.wishes)data=value;if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;if(last&&!find(last.id))last=null;below();words();phrase();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}

  const title=field('input','somedayName',{maxLength:120,required:true,autocomplete:'off'}),told=field('input','somedayTold',{maxLength:80,autocomplete:'off'}),kind=field('select','somedayKind'),day=field('input','somedayDay',{type:'date',required:true}),hour=field('input','somedayHour',{type:'time',required:true});
  function phrase(){
    title.placeholder=t('a film, a place');told.placeholder=t('a friend');for(const [node,label] of [[title,'What it is'],[told,'Who told you about it'],[kind,'What you want to do'],[day,'On which day'],[hour,'At what time']])node.setAttribute('aria-label',t(label));
    choices(kind,KINDS,value=>t(ASK[value]));sentence($('somedaySentence'),'One day I want to {kind} {title}.',{kind,title});sentence($('somedayMoreLine'),'I heard of it from {told}.',{told});sentence($('somedayPlanLine'),'On {day} at {time}',{day,time:hour});
  }
  function write(item){editing=item?.id??null;clientId=crypto.randomUUID();$('somedayError').textContent='';phrase();title.value=item?.title||'';told.value=item?.told_by||'';kind.value=item?.kind||only||'watch';$('somedaySheet').showModal();title.focus()}
  function plan(item){planned=item;clientId=crypto.randomUUID();$('somedayPlanError').textContent='';phrase();const at=new Date(window.SaathiClock.date()+'T00:00:00Z');at.setUTCDate(at.getUTCDate()+((7-at.getUTCDay())%7||7));day.value=at.toISOString().slice(0,10);day.min=window.SaathiClock.date();hour.value='17:00';$('somedayPlanTitle').textContent=item.title;$('somedayPlanSheet').showModal();day.focus()}
  sheet({dialog:$('somedaySheet'),form:$('somedayForm'),error:$('somedayError'),close:$('somedayClose'),back:$('somedayTitle'),save:async()=>{
    const body={kind:kind.value,title:title.value,told_by:told.value},got=await send(editing?'/'+editing:'',editing?'PUT':'POST',editing?body:{...body,client_id:clientId});chosen=editing?got.wish.id:null;near=open=false;last=null;if(only&&only!==got.wish.kind)only='';$('somedaySheet').close();await again();
  }});
  // A day makes it a plan in the Planner. The wish itself stays here until it has happened.
  sheet({dialog:$('somedayPlanSheet'),form:$('somedayPlanForm'),error:$('somedayPlanError'),close:$('somedayPlanClose'),back:$('somedayTitle'),save:async()=>{
    await api('/api/tasks',{method:'POST',body:JSON.stringify({client_id:clientId,title:fill(PLAN[planned.kind],{title:planned.title}).slice(0,180),due_at:window.SaathiClock.fromInput(day.value+'T'+hour.value),priority:'medium'})});for(const view of ['tasks','today','calendar'])state.loadedSections?.delete(view);toast(t('It is in your Planner.'),'success');$('somedayPlanSheet').close();$('somedayTitle').focus({preventScroll:true});
  }});
  watch($('somedaySky'),$('somedayStage'),()=>requestAnimationFrame(draw));
  window.SaathiSomeday={render,show:id=>pick(Number(id),true)};
})();
