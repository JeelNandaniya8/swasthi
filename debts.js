/* Money between two people is a lamp-boat on a river. The near bank is yours, the far one is theirs, and the boat is wherever the money is:
   what you lent comes towards you as it returns, what you borrowed goes back to them. There is no due date and no interest. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,open=false,last=null,editing=null,parting=null,clientId=null;
  const lang=()=>document.documentElement.lang||'en',find=id=>data.debts.find(item=>item.id===id),live=()=>data.debts.filter(item=>!item.closed);
  const money=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long',...(value.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})}).format(new Date(value));
  // Whole paise, so that nothing is lost in adding.
  const paise=value=>Math.round(Number(value)*100),left=item=>(paise(item.amount)-paise(item.returned))/100,total=list=>list.reduce((sum,item)=>sum+paise(left(item)),0)/100;
  const fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  async function again(){await reload('debts');$('debtsTitle').focus()}

  async function back(item,sum,gift=false){
    const saved=await api('/api/debts/'+item.id+'/returned',{method:'PUT',body:JSON.stringify({total:String(sum),seen:item.returned,closed:item.closed,gift})});
    last={before:item,after:saved.debt};chosen=null;open=false;await again();
  }
  async function undo(){
    const {before,after}=last;await api('/api/debts/'+after.id+'/returned',{method:'PUT',body:JSON.stringify({total:before.returned,seen:after.returned,closed:after.closed,gift:before.closed==='gift'})});
    last=null;chosen=before.id;await again();
  }
  async function ask(item){
    const text=fill('Hi {name}, no hurry at all. When it is easy for you, could you send back the {amount}?',{name:item.name,amount:money(left(item))});
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it.'),'error')}
  }
  async function remove(item){
    if(!await confirmAction({title:t('Delete this?'),message:t('Swasthi will no longer remember this money.'),confirmLabel:t('Delete')}))return;
    await api('/api/debts/'+item.id,{method:'DELETE'});chosen=null;last=null;await again();
  }
  const pick=id=>{chosen=id;open=false;last=null;render();focus($('debtsTitle'),$('debtsSky'))};
  function words(item){
    const title=$('debtsTitle'),line=$('debtsSay'),acts=$('debtsActs');acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(last){
      const now=last.after,rest=money(left(now));
      if(now.closed==='gift'){title.textContent=t('Let go. It was a gift.');say(line,'Nothing waits between you and {name}.',{name:now.name})}
      else if(now.closed){say(title,'You and {name} are even.',{name:now.name});line.textContent=t('The boat has reached its bank.')}
      else{say(title,now.way==='lent'?'{amount} more will come from {name}.':'{amount} more will go to {name}.',{amount:rest,name:now.name});line.textContent=t('Written down. The boat moved.')}
      acts.append(action('Done',()=>{last=null;render();title.focus()},'sky-primary'),action('Undo',undo));return;
    }
    if(!data.debts.length){title.textContent=t('Money between friends.');line.textContent=t('Write it once, with the name beside it. Only you can see it, and nobody is reminded for you.');acts.append(action('Write it down',()=>write(null),'sky-primary'));return}
    if(item){
      own(title).textContent=item.name;const values={amount:money(item.amount),day:day(item.since),back:money(item.returned),left:money(left(item))};
      const parts=[fill(item.way==='lent'?'You lent {amount} on {day}.':'You borrowed {amount} on {day}.',values)];if(item.note)parts.push(fill('It was for {note}.',{note:item.note}));
      if(item.closed)parts.push(fill(item.closed==='gift'?'You let it go.':'It is settled.',values));
      else if(paise(item.returned))parts.push(fill(item.way==='lent'?'{back} came back, {left} is still with them.':'{back} went back, {left} is still with you.',values));
      own(line).textContent=parts.join(' ');
      if(item.closed){acts.append(action('Delete',()=>remove(item)));return}
      const mine=item.way==='took',rest=[action(mine?'I returned a part':'A part came back',()=>part(item)),...(mine?[]:[action('Let it go',()=>back(item,item.returned,true))]),action('Edit',()=>write(item)),action('Delete',()=>remove(item))];
      acts.append(action(mine?'I returned it':'It came back',()=>back(item,item.amount),'sky-primary'),...(mine?[]:[action('Ask gently',()=>ask(item),'sky-secondary')]),...more('debtsMore',item.name,open,()=>{open=!open;render()},rest));return;
    }
    const lent=total(live().filter(one=>one.way==='lent')),took=total(live().filter(one=>one.way==='took'));
    if(!lent&&!took){title.textContent=t('Every boat is home.');line.textContent=t('Nothing waits between you and anyone.');return}
    title.textContent=lent?fill('{amount} is with others.',{amount:money(lent)}):fill('{amount} is with you, for others.',{amount:money(took)});
    line.textContent=lent&&took?fill('And {amount} with you belongs to others. Press a boat to see whose it is.',{amount:money(took)}):t('Press a boat to see whose it is.');
  }
  function draw(){
    if(!data)return;const stage=$('debtsStage');stage.style.minHeight='';const width=stage.clientWidth;let height=stage.clientHeight;if(!width)return;
    const phone=width<560,w=phone?104:140,tall=phone?92:106,lanes=Math.max(1,Math.floor(width/w));
    let shown=[...live()].sort((a,b)=>left(b)-left(a)).slice(0,phone?6:10);const mine=find(chosen);if(mine&&!mine.closed&&!shown.includes(mine))shown[shown.length-1]=mine;
    shown.sort((a,b)=>a.id-b.id);let far,near,spots;
    const place=()=>{
    far=Math.round(height*(phone?.17:.2));near=height-(phone?74:96);const top=far+20,low=near-tall+16;
    spots=shown.map((item,index)=>{
      const gone=paise(item.returned)/paise(item.amount),at=item.way==='lent'?gone:1-gone,lane=index%lanes,count=Math.min(lanes,shown.length);
      return {item,key:item.id,w,x:Math.max(w/2,Math.min(width-w/2,(lane+.5)/count*width)),y:top+(low-top)*at,name:item.name,line:money(left(item)),chosen:item.id===chosen,cls:'boat '+item.way,vars:{'--near':'1'}};
    });
    // Two boats never cover each other: one that came later waits a little further out on the water.
    const settled=[];for(const spot of [...spots].sort((a,b)=>a.y-b.y)){const free=y=>!settled.some(other=>Math.abs(other.x-spot.x)<w-6&&Math.abs(other.y-y)<tall),from=spot.y;for(let out=0;out<80;out++){const y=[from+out*12,from-out*12].find(y=>y>=top&&free(y));if(y!==undefined){spot.y=y;break}}settled.push(spot)}
    return Math.max(0,...spots.map(spot=>spot.y-low));
    };
    // The river is made longer until the last boat is on water, measured from its natural length every time.
    for(let turn=0;turn<12;turn++){const under=place();if(under<=1)break;height=Math.ceil(height+under*1.3+8)}
    if(height>stage.clientHeight)stage.style.minHeight=height+'px';
    lights($('debtsList'),spots,key=>pick(Number(key)));
    const river=$('debtsRiver');river.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const edge=(y,size,turn)=>{let line='';for(let x=-1600;x<=width+1600;x+=40)line+=` L${x} ${(y+Math.sin(x/210+turn)*size).toFixed(1)}`;return line};
    let ripples='';for(let n=0;n<16;n++){const deep=(n+.5)/16,y=far+(near-far)*deep**1.3,long=18+70*deep,x=((n*137.5)%100)/100*(width+300)-150;ripples+=`<path class="ripple" d="M${x.toFixed(0)} ${y.toFixed(0)} q${long/4} -3 ${long/2} 0 t${long/2} 0"/>`}
    let homes='';for(let n=0;n<11;n++){const x=-200+(n*.618%1)*(width+400),y=far-9-(n*7)%14;homes+=`<circle class="far-lamp" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${n%3?1.6:2.3}"/>`}
    river.innerHTML=`<path class="far-bank" d="M-1600 ${far+12}${edge(far-26,9,.4)} L${width+1600} ${far+12} Z"/><path class="water" d="M-1600 ${height+200}${edge(far+2,1.5,0)} L${width+1600} ${height+200} Z"/>${ripples}${homes}<path class="near-bank" d="M-1600 ${height+300}${edge(near+18,8,2)} L${width+1600} ${height+300} Z"/>${data.debts.length?'':`<g class="hint-of" transform="translate(${width/2} ${(far+near)/2})"><path d="M-34 0 H34 L22 18 H-22 Z"/><path d="M0 0 V-12 M-5 -18 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0"/></g>`}`;
  }
  function list(){
    const rows=(items,label)=>{if(!items.length)return [];const part=el('section'),all=el('ul');part.append(el('h3',t(label)),all);for(const item of items){const line=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.name)),own(el('span',[money(item.closed?item.amount:left(item)),item.note].filter(Boolean).join(', '))));row.onclick=()=>pick(item.id);line.append(row);all.append(line)}return [part]};
    const parts=[...rows(live().filter(item=>item.way==='lent'),'With others'),...rows(live().filter(item=>item.way==='took'),'With you, for others'),...rows(data.debts.filter(item=>item.closed).reverse(),'Settled')];
    $('debtsRows').replaceChildren(...parts);$('debtsBelow').hidden=!parts.length;
  }
  function render(value){
    if(value?.debts){data=value}if(!data)return;
    if(chosen!==null&&!find(chosen))chosen=null;
    $('debtsAdd').hidden=!data.debts.length;words(chosen===null?null:find(chosen));draw();list();phrase();
  }

  const number=id=>field('input',id,{type:'number',min:.01,max:9999999999,step:.01,required:true,inputMode:'decimal'}),way=field('select','debtWay'),name=field('input','debtName',{maxLength:80,required:true,autocomplete:'off'}),amount=number('debtAmount'),since=field('input','debtSince',{type:'date',required:true}),note=field('input','debtNote',{maxLength:80,autocomplete:'off'}),some=number('debtPart');
  function phrase(){
    name.placeholder=t('Ravi');amount.placeholder='500';note.placeholder=t('cinema tickets');some.placeholder='200';choices(way,['lent','took'],value=>t(value==='lent'?'I lent to':'I borrowed from'));
    for(const [node,label] of [[way,'Lent or borrowed'],[name,'Their name'],[amount,'How much, in rupees'],[since,'Since'],[note,'What it was for'],[some,'How much, in rupees']])node.setAttribute('aria-label',t(label));
    sentence($('debtSentence'),'{way} {name} ₹{amount} on {since}. It was for {note}.',{way,name,amount,since,note});
  }
  function part(item){parting=item;$('debtPartError').textContent='';phrase();const line=$('debtPartLine');delete line.dataset.said;sentence(line,item.way==='lent'?'₹{some} came back from {name}.':'I gave ₹{some} back to {name}.',{some,name:item.name});some.value='';some.max=left(item);$('debtPartSheet').showModal();some.focus()}
  function write(item){
    editing=item?.id??null;clientId=null;$('debtError').textContent='';phrase();way.value=item?.way||'lent';name.value=item?.name||'';amount.value=item?Number(item.amount):'';since.max=data.today;since.value=item?.since||data.today;note.value=item?.note||'';
    $('debtSheet').showModal();name.focus();
  }
  $('debtsAdd').onclick=()=>write(null);
  sheet({dialog:$('debtSheet'),form:$('debtForm'),error:$('debtError'),close:$('debtClose'),back:$('debtsAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const body={way:way.value,name:name.value,amount:amount.value,since:since.value,note:note.value};
    const saved=await api(editing?'/api/debts/'+editing:'/api/debts',{method:editing?'PUT':'POST',body:JSON.stringify(editing?body:{...body,client_id:clientId})});
    chosen=saved.debt?.id??null;last=null;open=false;$('debtSheet').close();await again();
  }});
  sheet({dialog:$('debtPartSheet'),form:$('debtPartForm'),error:$('debtPartError'),close:$('debtPartClose'),back:$('debtsAdd'),save:async()=>{await back(parting,(paise(parting.returned)+paise(some.value))/100);$('debtPartSheet').close();$('debtsTitle').focus()}});
  watch($('debtsSky'),$('debtsStage'),()=>requestAnimationFrame(draw));
  window.SaathiDebts={show:pick,render};
})();
