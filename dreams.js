/* Dreams are trees on a hill. Each one grows with what was put aside for it, and lights up when it is ready. Nothing wilts. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,sheet,watch,small,text,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,editing=null,clientId=null,moving=null,way='in',open=false,last=null;
  const lang=()=>document.documentElement.lang||'en';
  const money=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(value));
  const fill=(text,values)=>Object.entries(values).reduce((said,[name,value])=>said.replaceAll('{'+name+'}',value),t(text));
  const find=id=>data.dreams.find(item=>item.id===id),growing=()=>data.dreams.filter(item=>!item.came_true),part=item=>Math.min(1,Number(item.saved)/Number(item.amount)),ready=item=>Number(item.saved)>=Number(item.amount);
  const again=async()=>{await reload('dreams','money');$('dreamsTitle').focus()};

  async function undo(){
    const {id,move,truth}=last;
    try{if(truth)await api('/api/dreams/'+id,{method:'PUT',body:JSON.stringify({came_true:false})});else await api(`/api/dreams/${id}/moves/${move}`,{method:'DELETE'})}catch(error){last=null;await again();throw error}
    last=null;chosen=id;await again();
  }
  async function truth(item){await api('/api/dreams/'+item.id,{method:'PUT',body:JSON.stringify({came_true:true})});last={id:item.id,name:item.name,truth:true};chosen=null;open=false;await again()}
  async function remove(item){
    if(!await confirmAction({title:t('Let this one go?'),message:fill(Number(item.saved)?'{amount} that you put aside will no longer be counted here. The money itself stays where you keep it.':'It will be taken off the hill.',{amount:money(item.saved)}),confirmLabel:t('Delete')}))return;
    await api('/api/dreams/'+item.id,{method:'DELETE'});chosen=null;last=null;await again();
  }
  const pick=id=>{chosen=id;open=false;last=null;render();focus($('dreamsTitle'),$('dreamsSky'))};
  function words(item){
    const title=$('dreamsTitle'),line=$('dreamsSay'),acts=$('dreamsActs');acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(last){
      if(last.truth){say(title,'{name} came true.',{name:last.name});line.textContent=t('You did this, a little at a time.')}
      else{title.textContent=t(last.way==='in'?ready(find(last.id))?'It is ready.':'It grew.':'Taken out. It can grow again.');say(line,'{name} now has {amount}.',{name:last.name,amount:money(find(last.id).saved)})}
      acts.append(action('Done',()=>{last=null;render();title.focus()},'sky-primary'),action('Undo',undo));return;
    }
    if(!data.dreams.length){title.textContent=t('Plant something you want.');line.textContent=t('A laptop, a journey, a wedding in the family. Put a little aside when you can, and watch it grow.');acts.append(action('Plant it',()=>write(null),'sky-primary'));return}
    if(item){
      own(title).textContent=item.name;const values={saved:money(item.saved),amount:money(item.amount),monthly:item.monthly&&money(item.monthly),month:item.hoped_by&&day(item.hoped_by)};
      if(item.came_true){own(line).textContent=fill('It came true in {month}.',{month:day(item.came_true)});acts.append(action('Delete',()=>remove(item)));return}
      const parts=[fill(Number(item.saved)?'{saved} of {amount} is here.':'It needs {amount}. Any small amount is a beginning.',values)];
      if(ready(item))parts.push(t('It is ready when you are.'));
      else if(item.monthly)parts.push(fill('{monthly} a month brings it by {month}.',values));
      else if(item.hoped_by)parts.push(t('The day you hoped for has passed, and that is all right. Trees do not know dates.'));
      own(line).textContent=parts.join(' ');
      const rest=[...(ready(item)?[action('Put some aside',()=>step(item,'in'))]:[]),...(Number(item.saved)?[action('Take some out',()=>step(item,'out'))]:[]),action('Edit',()=>write(item)),action('Delete',()=>remove(item))];
      acts.append(ready(item)?action('It came true',()=>truth(item),'sky-primary'):action('Put some aside',()=>step(item,'in'),'sky-primary'),...more('dreamsMore',item.name,open,()=>{open=!open;render()},rest));return;
    }
    const live=growing(),all=live.reduce((sum,one)=>sum+Math.round(Number(one.saved)*100),0)/100;
    if(!live.length){title.textContent=t('Every tree here has given its fruit.');line.textContent=t('What would you like to grow next?');return}
    title.textContent=all?fill('{amount} is growing.',{amount:money(all)}):t('The seed is in the ground.');line.textContent=t(live.length===1?'Press the tree to give it something.':'Press a tree to give it something.');
  }

  /** One tree, always the same for the same dream. It has more branches and more light the closer it is. */
  function tree(x,ground,grown,size,seed,done){
    let state=seed*7919+13;const chance=()=>{state=(state*16807)%2147483647;return state/2147483647};
    if(!grown)return `<path class="sprout" d="M${x} ${ground} q-1 -7 1 -13"/><path class="leaf-shape" d="M${x+1} ${ground-12} q9 -9 15 -3 q-6 8 -15 3Z"/><path class="leaf-shape" d="M${x} ${ground-9} q-8 -7 -13 -2 q5 7 13 2Z"/>`;
    const tips=[],wood=[],depth=2+Math.round(grown*4),tall=size*(.24+.76*grown**.6);
    const grow=(px,py,angle,length,width,level)=>{
      const bend=(chance()-.5)*.24,qx=px+Math.sin(angle+bend)*length,qy=py-Math.cos(angle+bend)*length,mx=(px+qx)/2+Math.cos(angle)*length*(chance()-.5)*.22,my=(py+qy)/2;
      wood.push(`<path d="M${px.toFixed(1)} ${py.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${qx.toFixed(1)} ${qy.toFixed(1)}" stroke-width="${width.toFixed(1)}"/>`);
      if(level>=3||level===depth)tips.push([qx,qy]);if(level===depth)return;
      const arms=level===1?3:2;for(let n=0;n<arms;n++){const spread=(n-(arms-1)/2)*(.62+chance()*.26);grow(qx,qy,angle*.86+spread+(chance()-.5)*.16,length*(.66+chance()*.14),Math.max(1,width*.62),level+1)}
    };
    grow(x,ground+4,0,tall*.3,2.5+7*grown*size/200,1);
    const lit=tips.flatMap(([a,b])=>Array.from({length:3},()=>[a+(chance()-.5)*size*.13,b+(chance()-.5)*size*.11,1.6+chance()*2.6]));
    return `<g class="wood">${wood.join('')}</g><g class="leaves${done?' ready':''}">${lit.map(([a,b,r],n)=>`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${(done&&n%5===0?r+2.4:r).toFixed(1)}"/>`).join('')}</g>`;
  }
  function draw(){
    if(!data)return;const stage=$('dreamsStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,room=phone?3:5,live=growing();let shown=live.slice(-room);const mine=find(chosen);if(mine&&!mine.came_true&&!shown.includes(mine))shown=[mine,...shown.slice(1)];
    const count=Math.max(1,shown.length),slot=width/count,w=Math.min(slot-6,phone?122:190),size=Math.min(height-(phone?142:150)*text(),slot*(width<900?.94:1.1),phone?240:330);
    const hill=x=>height-(phone?104:112)*text()-Math.sin(Math.PI*Math.min(1,Math.max(0,x/width)))*(phone?16:34);
    let art='';const spots=shown.map((item,index)=>{const x=slot*(index+.5),ground=hill(x);art+=`<g class="dream-tree${item.id===chosen?' chosen':''}">${tree(x,ground,part(item),size,item.id,ready(item))}</g>`;return {key:item.id,w,x,y:ground+30,name:item.name,line:money(item.saved),chosen:item.id===chosen,cls:'dream'}});
    if(!data.dreams.length)art=tree(width/2,hill(width/2),0,size,1,false);
    let ridge='';for(let x=-1600;x<=width+1600;x+=24)ridge+=` L${x} ${(hill(x)+2).toFixed(1)}`;
    const svg=$('dreamsHill');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.innerHTML=`<path class="dream-hill" d="M-1600 ${height+300}${ridge} L${width+1600} ${height+300} Z"/>${art}`;
    lights($('dreamsList'),spots,key=>pick(Number(key)));
  }
  function list(){
    const rows=(items,label,line)=>{if(!items.length)return [];const box=el('section'),all=el('ul');box.append(el('h2',t(label)),all);for(const item of items){const entry=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.name)),own(el('span',line(item))));row.onclick=()=>pick(item.id);entry.append(row);all.append(entry)}return [box]};
    const parts=[...rows(growing(),'Growing',item=>fill('{saved} of {amount}',{saved:money(item.saved),amount:money(item.amount)})),...rows(data.dreams.filter(item=>item.came_true).reverse(),'Came true',item=>money(item.amount)+', '+day(item.came_true))];
    $('dreamsRows').replaceChildren(...parts);$('dreamsBelow').hidden=!parts.length;
  }
  function render(value){
    if(value?.dreams)data=value;if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;if(last&&!find(last.id))last=null;
    $('dreamsAdd').hidden=!data.dreams.length;words(chosen===null?null:find(chosen));draw();list();phrase();
  }

  const number=id=>field('input',id,{type:'number',min:.01,max:9999999999,step:.01,required:true,inputMode:'decimal'}),name=field('input','dreamName',{maxLength:80,required:true,autocomplete:'off'}),amount=number('dreamAmount'),hoped=field('input','dreamBy',{type:'date'}),some=number('dreamSome');
  function phrase(){
    name.placeholder=t('a laptop');amount.placeholder='45000';some.placeholder='200';
    for(const [node,label] of [[name,'What you want'],[amount,'How much, in rupees'],[hoped,'By when, if you know'],[some,'How much, in rupees']])node.setAttribute('aria-label',t(label));
    sentence($('dreamSentence'),'I want {name}. It needs about ₹{amount}. I hope for it by {by}.',{name,amount,by:hoped});
  }
  function write(item){
    editing=item?.id??null;clientId=null;$('dreamError').textContent='';phrase();name.value=item?.name||'';amount.value=item?Number(item.amount):'';hoped.value=item?.hoped_by||'';
    $('dreamSheetTitle').textContent=t(item?'Change it as you like':'A seed');$('dreamSheet').showModal();name.focus();
  }
  function step(item,next){
    moving=item;way=next;clientId=null;$('dreamStepError').textContent='';phrase();const line=$('dreamStepLine');delete line.dataset.said;
    sentence(line,way==='in'?'I put ₹{some} aside for {name}.':'I took ₹{some} out of {name}.',{some,name:item.name});some.value='';some.max=way==='out'?Number(item.saved):9999999999;
    $('dreamStepTitle').textContent=t(way==='in'?'A little water':'You may need it now');$('dreamStep').showModal();some.focus();
  }
  $('dreamsAdd').onclick=()=>write(null);
  sheet({dialog:$('dreamSheet'),form:$('dreamForm'),error:$('dreamError'),close:$('dreamClose'),back:$('dreamsAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const body={name:name.value,amount:amount.value,hoped_by:hoped.value||null};
    const saved=await api(editing?'/api/dreams/'+editing:'/api/dreams',{method:editing?'PUT':'POST',body:JSON.stringify(editing?body:{...body,client_id:clientId})});
    chosen=saved.dream?.id??null;last=null;open=false;$('dreamSheet').close();await again();
  }});
  sheet({dialog:$('dreamStep'),form:$('dreamStepForm'),error:$('dreamStepError'),close:$('dreamStepClose'),back:$('dreamsTitle'),save:async()=>{
    clientId??=crypto.randomUUID();const saved=await api(`/api/dreams/${moving.id}/moves`,{method:'POST',body:JSON.stringify({amount:some.value,way,client_id:clientId})});
    last={id:moving.id,name:moving.name,move:saved.move,way};chosen=moving.id;open=false;$('dreamStep').close();await again();
  }});
  watch($('dreamsSky'),$('dreamsStage'),()=>requestAnimationFrame(draw));
  window.SaathiDreams={show:pick,render,plant(words){write(null);if(words){name.value=words.slice(0,80);amount.focus()}}};
})();
