/* What the home needs from the market. Every line is a large place to touch, because it is read while walking, with one hand.
   The cloth bag fills with light as things are brought. A mark made where there is no internet is kept and sent later. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,sheet,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id),M=window.SwasthiMarket,KEEP='swasthi-brought';
  const SHELF={fresh:'Vegetables and fruit',kitchen:'For the kitchen and the house',medicine:'Medicine',other:'Other things'};
  let data=null,open=null,editing=null,sending=false,timer=0;
  const number=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole),send=(path,method,body)=>api('/api/bring'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const again=()=>reload('bring','family'),whole=item=>[item.name,item.amount].filter(Boolean).join(', ');
  // Only numbers stand here, never what was bought.
  const later=new Map();try{for(const [id,on] of JSON.parse(localStorage.getItem(KEEP)||'[]'))if(Number.isInteger(id)&&typeof on==='boolean')later.set(id,on)}catch(_){}
  const hold=()=>{try{later.size?localStorage.setItem(KEEP,JSON.stringify([...later])):localStorage.removeItem(KEEP)}catch(_){}};
  /** What the server said, with the marks that have not reached it yet laid over it. */
  function lay(){
    for(const [id,on] of later)move(id,on);
  }
  function move(id,on){
    const from=on?data.items:data.brought,to=on?data.brought:data.items,at=from.findIndex(item=>item.id===id);
    if(at>=0){const [item]=from.splice(at,1);if(on){item.by=null;item.jar=null;to.unshift(item)}else if(!to.some(one=>one.name.toLocaleLowerCase()===item.name.toLocaleLowerCase())){to.push(item);to.sort((a,b)=>a.id-b.id)}return}
    for(const list of data.shared)for(const item of list.items)if(item.id===id)item.done=on;
  }
  async function flush(){
    if(sending||!later.size)return;sending=true;let sent=false;
    try{while(later.size){
      const [id,on]=later.entries().next().value;
      try{await send('/'+id+'/brought','POST',{brought:on})}catch(error){if(navigator.onLine===false||error.unsent){clearTimeout(timer);timer=setTimeout(()=>void flush(),20000);return}toast(t(error.message),'error')}
      sent=true;if(later.get(id)===on)later.delete(id);hold();
    }}finally{sending=false;$('bringAway').hidden=!later.size;if(sent){clearTimeout(timer);timer=setTimeout(()=>{if(later.size)void flush();else reload('bring','family','supplies').catch(()=>{})},1200)}}
  }
  function mark(id,on){
    const rows=[...document.querySelectorAll('#bringSky .bring-tick')],now=rows.findIndex(row=>row.dataset.id===String(id)),next=(rows[now+1]||rows[now-1])?.dataset.id;
    later.set(id,on);hold();move(id,on);open=null;render();(next&&document.querySelector('#bringSky .bring-tick[data-id="'+next+'"]')||$('bringTitle')).focus({preventScroll:true});
    void flush();
  }
  function row(item,on,mine){
    const line=el('li',null,on?'here':null),tick=el('button',null,'bring-tick');tick.type='button';tick.dataset.id=item.id;tick.setAttribute('aria-pressed',String(on));tick.append(el('i'),own(el('b',item.name)),own(el('span',[item.amount,item.by&&fill('{name} brought it',{name:item.by})].filter(Boolean).join(', '))));
    tick.onclick=()=>mark(item.id,!on);line.append(tick);
    if(mine&&!on)line.append(...more('bring'+item.id,item.name,open===item.id,()=>{open=open===item.id?null:item.id;render()},[action('Change it',()=>write(item)),action('Take it off the list',async()=>{await send('/'+item.id,'DELETE');open=null;await again();$('bringTitle').focus({preventScroll:true})})]));
    if(item.jar)line.append(action(fill('Fill its jar: {amount} more',{amount:[number(item.jar.bought),item.jar.unit].filter(Boolean).join(' ')}),async()=>{const got=await api('/api/supplies/'+item.jar.id+'/more',{method:'POST',body:JSON.stringify({amount:item.jar.bought,ends_on:item.jar.ends_on})});toast(fill('Enough until {day}.',{day:window.SaathiClock.say(got.supply.ends_on+'T00:00Z',{day:'numeric',month:'long'},'UTC')}),'success');await reload('bring','supplies')},'sky-link bring-jar'));
    return line;
  }
  function part(label,rows,user){const box=el('section',null,'bring-part'),list=el('ul');const head=el('h2',label);if(user)own(head);list.append(...rows);box.append(head,list);return box}
  /** By the shop it comes from, so that nobody walks the market twice. */
  const STAPLES=['Milk','Vegetables','Bread','Rice','Flour','Cooking oil','Tea','Soap'];
  const shelves=(items,mine)=>M.ORDER.map(key=>[key,items.filter(item=>(M.shelf(item.name)||'other')===key)]).filter(([,list])=>list.length).map(([key,list])=>part(t(SHELF[key]),list.map(item=>row(item,!!item.done,mine))));
  function bag(part){
    // The light stands as high in the cloth as what has been brought.
    const top=92,foot=288,level=foot-(foot-top)*part,cloth='M52 96C44 160 30 214 34 262C36 286 56 292 130 292C204 292 224 286 226 262C230 214 216 160 208 96Z',stitch=[...Array(7)].map((_,i)=>`<path d="M${66+i*21} 128l10 12-10 12-10-12z"/>`).join('');
    $('bringBag').innerHTML=`<defs><linearGradient id="bagFire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffedb5"/><stop offset=".55" stop-color="#f5b64a"/><stop offset="1" stop-color="#cf6f2c"/></linearGradient><clipPath id="bagShape"><path d="${cloth}"/></clipPath></defs><ellipse class="bag-glow" cx="130" cy="200" rx="128" ry="104" style="opacity:${(.5*part).toFixed(2)}"/><path class="bag-strap back" d="M84 98C80 8 180 8 176 98"/><path class="bag-cloth" d="${cloth}"/><g clip-path="url(#bagShape)">${part?`<rect class="bag-light" x="20" y="${level}" width="220" height="${foot-level+10}"/>`:''}<g class="bag-stitch"><path d="M30 118H230M30 162H230"/>${stitch}</g><path class="bag-fold" d="M84 176C78 220 82 260 74 292M176 176C182 220 178 260 186 292"/></g><path class="bag-edge" d="${cloth}"/><path class="bag-strap" d="M72 100C66 -14 194 -14 188 100"/>`;
  }
  function words(){
    const many=data.items.length,title=$('bringTitle'),line=$('bringSay'),chips=$('bringUsual'),acts=$('bringActs');
    title.textContent=many?fill(many===1?'1 thing to bring':'{count} things to bring',{count:number(many)}):t(data.brought.length?'Everything is here':'What does the home need?');
    line.textContent=t(many?'Touch each one as it goes into the bag.':data.brought.length?'The bag is full. Write here whenever something else comes to mind.':'Write it the way you would tell someone: milk, 5 kg rice, soap. Swasthi sorts it by shop.');
    // Nothing is known of this home yet, so what most homes bring can be touched, one after another.
    const here=new Set(data.items.map(item=>item.name.toLocaleLowerCase())),fresh=!data.brought.length&&!data.low.length&&!data.usual.length,quick=[...data.low.map(item=>[item.name,item.days<=0?t('Run out'):item.days===1?t('1 day'):fill('{count} days',{count:number(item.days)})]),...(fresh?STAPLES.map(name=>[t(name),'']).filter(([name])=>!here.has(name.toLocaleLowerCase())):[]),...data.usual.filter(name=>!data.low.some(item=>item.name.toLocaleLowerCase()===name.toLocaleLowerCase())).map(name=>[name,''])];
    chips.replaceChildren(...quick.slice(0,10).map(([name,left])=>{const chip=action('',()=>add([{name,amount:''}]),'food-chip');own(chip);chip.replaceChildren(name);if(left)chip.append(el('small',' '+left));return chip}));chips.hidden=!quick.length;$('bringUsualSay').hidden=!quick.length;$('bringUsualSay').textContent=t(fresh?'Touch what you need':'Running low, or often bought');
    acts.replaceChildren(...(many?[action('Send the list to someone',tell,'sky-secondary'),action('Let family see it',()=>openView('family'),'sky-link')]:[]));
  }
  async function tell(){
    const text=t('To bring')+':\n'+M.ORDER.flatMap(key=>data.items.filter(item=>(M.shelf(item.name)||'other')===key)).map(item=>'• '+whole(item)).join('\n');
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}catch(error){if(error.name!=='AbortError')toast(t('It could not be copied.'),'error')}
  }
  async function add(items){await send('','POST',{client_id:crypto.randomUUID(),items});await again()}
  function render(value){
    if(value?.items){data=value;lay()}if(!data)return;
    const all=data.items.length+data.brought.length;words();bag(all?data.brought.length/all:0);$('bringInput').placeholder=t('Milk, 5 kg rice, soap');
    $('bringList').replaceChildren(...shelves(data.items,true),...data.shared.flatMap(list=>{const box=el('div',null,'bring-other'),head=el('h2');say(head,'{name} needs these',{name:list.name});box.append(head,...shelves(list.items,false));return [box]}),...(data.brought.length?[part(t('Brought today'),data.brought.map(item=>row(item,true,true)))]:[]));
    $('bringAway').hidden=!later.size||sending||navigator.onLine!==false;phrase();
  }
  const name=field('input','bringName',{maxLength:80,required:true,autocomplete:'off'}),amount=field('input','bringAmount',{maxLength:40,autocomplete:'off'});
  function phrase(){name.setAttribute('aria-label',t('What it is'));amount.setAttribute('aria-label',t('How much to bring'));amount.placeholder=t('2 kg');sentence($('bringSentence'),'{name}, this much: {amount}',{name,amount})}
  function write(item){editing=item.id;$('bringError').textContent='';name.value=item.name;amount.value=item.amount;$('bringSheet').showModal();amount.focus()}
  sheet({dialog:$('bringSheet'),form:$('bringEdit'),error:$('bringError'),close:$('bringClose'),back:$('bringInput'),save:async()=>{await send('/'+editing,'PUT',{name:name.value,amount:amount.value});open=null;$('bringSheet').close();await again();$('bringTitle').focus({preventScroll:true})}});
  $('bringForm').onsubmit=async event=>{
    event.preventDefault();const box=$('bringInput'),said=box.value.trim(),button=$('bringAdd');if(!said||button.disabled)return;const items=(M.wanted(said)||M.split(said)).slice(0,60);if(!items.length)return;
    button.disabled=true;try{await add(items);if(box.value.trim()===said)box.value=''}catch(error){toast(t(error.message),'error')}finally{button.disabled=false;box.focus({preventScroll:true})}
  };
  addEventListener('online',()=>void flush());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data&&$('bringSky').offsetParent){if(later.size)void flush();else reload('bring').catch(()=>{})}});
  window.SaathiBring={render:value=>{render(value);if(value&&later.size)void flush()},show(id){open=null;render();const line=document.querySelector('#bringSky .bring-tick[data-id="'+Number(id)+'"]');if(line){line.scrollIntoView({block:'center'});line.focus({preventScroll:true})}else focus($('bringTitle'),$('bringSky'))}};
})();
