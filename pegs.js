/* Who has what: a row of brass pegs on the wall at home, in the evening. What is away leaves its outline on the peg,
   so the wall remembers it. What belongs to someone else hangs there whole, until it goes back. */
(function(){
  'use strict';
  const {t,el,own,action,more,sentence,field,choices,sheet,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  // A cloth bag for what people lend each other, a shirt for the laundry, a box of tools for repairs.
  const SHAPE={use:'<path class="peg-string" d="M50 0C34 18 27 32 24 50M50 0C66 18 73 32 76 50"/><path class="peg-body" d="M18 50H82L88 116Q50 126 12 116Z"/><path class="peg-seam" d="M19 66H81M17 104H83"/>',
    wash:'<path class="peg-string" d="M50 0V16M50 16L22 34M50 16L78 34"/><path class="peg-body" d="M36 30Q50 42 64 30L82 38L96 64L80 72L76 62V120H24V62L20 72L4 64L18 38Z"/><path class="peg-seam" d="M50 40V120"/>',
    fix:'<path class="peg-string" d="M50 0V26"/><path class="peg-body" d="M12 56H88V118H12ZM32 56V40Q32 28 50 28T68 40V56H59V41Q59 37 50 37T41 41V56Z"/><path class="peg-seam" d="M12 82H88M44 76H56V88H44Z"/>'};
  let data=null,chosen=null,open=false,editing=null,clientId=null;
  const fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole),number=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(value);
  const date=(day,options={day:'numeric',month:'long'})=>window.SaathiClock.say(day+'T00:00Z',day.slice(0,4)===data.today.slice(0,4)?options:{...options,year:'numeric'},'UTC');
  const find=id=>data?.away.find(item=>item.id===id),pick=id=>{chosen=id;open=false;render();focus($('pegsTitle'),$('pegsSky'))},again=async()=>{await reload('pegs','week','reminders');focus($('pegsTitle'),$('pegsSky'))};
  const place=item=>item.who||t(item.why==='fix'?'At the repair shop':'At the laundry');
  async function back(item,value){await api('/api/pegs/'+item.id+'/back',{method:'POST',body:JSON.stringify({back:value})});chosen=null;open=false;if(value)toast(t(item.way==='out'?'It is home again.':'It has gone back.'),'success');await again()}
  async function remove(item){if(!await confirmAction({title:t('Take this one away?'),message:item.name,confirmLabel:t('Remove')}))return;await api('/api/pegs/'+item.id,{method:'DELETE'});chosen=null;open=false;await again()}
  async function ask(item){
    const text=fill('{who}, when you are done with this, could I have it back? {name}',{who:item.who,name:item.name});
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it. You can show the screen instead.'),'error')}
  }
  function words(){
    const head=$('pegsTitle'),line=$('pegsSay'),acts=$('pegsActs'),item=find(chosen),out=data.away.filter(one=>one.way==='out').length,here=data.away.length-out;acts.replaceChildren();line.replaceChildren();
    if(item){
      head.replaceChildren(own(el('span',item.name)));
      const since=item.why==='use'?fill(item.way==='out'?'{who} has it since {day}.':'It is from {who}, since {day}.',{who:item.who,day:date(item.since)}):place(item)+', '+date(item.since)+'.',late=item.due_on&&item.due_on<data.today;
      own(line).textContent=since+(item.due_on?' '+fill(item.way==='out'?(late?'It was to come back on {day}.':'It comes back on {day}.'):late?'It was to go back on {day}.':'It goes back on {day}.',{day:date(item.due_on,{weekday:'long',day:'numeric',month:'long'})}):'');
      acts.append(action(item.way==='out'?'It is back':'I gave it back',()=>back(item,true),'sky-primary'));if(item.way==='out'&&item.why==='use')acts.append(action('Ask for it',()=>ask(item),'sky-secondary'));
      acts.append(...more('pegsMore',item.name,open,()=>{open=!open;render()},[action('Change it',()=>write(item)),action('Remove',()=>remove(item))]),action('The whole wall',()=>pick(null),'sky-link'));return;
    }
    head.textContent=!data.away.length?t(data.home.length?'Everything is in its place.':'Who has your umbrella?'):out?fill(out===1?'1 thing is away from home.':'{count} things are away from home.',{count:number(out)}):fill(here===1?'1 thing here is someone else’s.':'{count} things here are someone else’s.',{count:number(here)});
    line.textContent=!data.away.length?t('A book with a friend, a mixer at the repair shop, a ladder from next door. Write it when it leaves, and the empty peg will remember.'):out&&here?fill(here===1?'1 thing here is someone else’s.':'{count} things here are someone else’s.',{count:number(here)}):'';
    acts.append(action('Write one',()=>write(),'sky-primary'));
  }
  function wall(){
    const pegs=data.away.map(item=>{
      const li=el('li'),press=el('button',null,'wall-peg '+item.way),late=item.due_on&&item.due_on<=data.today,art=el('span');press.type='button';art.className='peg-art';art.setAttribute('aria-hidden','true');art.innerHTML='<svg viewBox="-4 0 108 128">'+SHAPE[item.why]+'</svg>';
      press.append(art,own(el('b',item.name)),own(el('small',item.why==='use'?fill(item.way==='out'?'with {who}':'from {who}',{who:item.who}):place(item))));if(item.due_on)press.append(el('small',date(item.due_on,{day:'numeric',month:'short'}),late?'peg-late':'peg-due'));
      press.setAttribute('aria-pressed',String(item.id===chosen));press.onclick=()=>pick(item.id);li.append(press);return li;
    });
    // A wall with nothing missing still has its pegs.
    while(pegs.length<4){const li=el('li',null,'bare');li.setAttribute('aria-hidden','true');pegs.push(li)}
    $('pegsWall').replaceChildren(...pegs);
    $('pegsBelow').hidden=!data.home.length;
    $('pegsHome').replaceChildren(...data.home.map(item=>{const li=el('li'),text=el('span');text.append(own(el('b',item.name)),own(el('small',[place(item),date(item.back_on)].join(', '))));const undo=action('Undo',()=>back(item,false),'sky-link');undo.setAttribute('aria-label',t('Undo')+', '+item.name);li.append(text,undo);return li}));
  }
  function render(value){if(value?.away)data=value;if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;words();wall();phrase()}

  const way=field('select','pegsWay'),name=field('input','pegsName',{maxLength:80,autocomplete:'off',required:true}),who=field('input','pegsWho',{maxLength:60,autocomplete:'off'}),since=field('input','pegsSince',{type:'date',required:true}),due=field('input','pegsDue',{type:'date'});
  const WAYS={out:'I gave it to',in:'I took it from',fix:'It is for repair at',wash:'It is for washing at'};
  const needs=()=>{who.required=['out','in'].includes(way.value);who.placeholder=t(way.value==='fix'?'the shop, if you like':way.value==='wash'?'the laundry, if you like':'Ravi')};way.onchange=needs;
  function phrase(){
    for(const [node,label] of [[way,'What happened to it'],[name,'What is it?'],[who,'Name'],[since,'Since which day'],[due,'The day it should be back']])node.setAttribute('aria-label',t(label));name.placeholder=t('the blue umbrella');
    choices(way,Object.keys(WAYS),value=>t(WAYS[value]));sentence($('pegsNameLine'),'It is {name}.',{name});sentence($('pegsSentence'),'{way} {who}.',{way,who});sentence($('pegsSinceLine'),'That was on {day}.',{day:since});sentence($('pegsDueLine'),'It should be back on {day}.',{day:due});needs();
  }
  function write(item){editing=item?.id??null;clientId=crypto.randomUUID();$('pegsError').textContent='';phrase();way.value=item?item.why==='use'?item.way:item.why:'out';name.value=item?.name||'';who.value=item?.who||'';since.max=window.SaathiClock.date();since.value=item?.since||since.max;due.value=item?.due_on||'';needs();$('pegsSheetTitle').textContent=t(item?'Change it':'What has left its place?');$('pegsSheet').showModal();name.focus()}
  sheet({dialog:$('pegsSheet'),form:$('pegsForm'),error:$('pegsError'),close:$('pegsClose'),back:$('pegsTitle'),save:async()=>{
    const own=['out','in'].includes(way.value),got=await api('/api/pegs'+(editing?'/'+editing:''),{method:editing?'PUT':'POST',body:JSON.stringify({client_id:clientId,way:own?way.value:'out',why:own?'use':way.value,name:name.value,who:who.value,since:since.value,due_on:due.value||null})});chosen=editing?got.peg.id:null;open=false;$('pegsSheet').close();await again();
  }});
  window.SaathiPegs={render,show:id=>pick(Number(id))};
})();
