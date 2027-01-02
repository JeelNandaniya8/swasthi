/* The notebook of gifts between homes, hung over the door as a toran. Every leaf is a home.
   The flower is lit when something came from them, and the leaf is green when something went to them. Nobody owes anybody. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,choices,sheet,focus}=window.SaathiSky,$=id=>document.getElementById(id),FIRST=18,DAYS=['Wedding','Reception','Engagement','Birthday','New home','Janoi','Baby shower'];
  let data=null,chosen=null,gifts=[],open=null,all=false,asked='',editing=null,clientId=null,turn=0;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),rupees=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=(day,year)=>window.SaathiClock.say(day+'T00:00Z',year?{month:'long',year:'numeric'}:{day:'numeric',month:'long',year:'numeric'},'UTC'),same=(a,b)=>a.toLocaleLowerCase()===b.toLocaleLowerCase(),find=name=>name&&data?.homes.find(item=>same(item.name,name))||null;
  const plainDay=words=>DAYS.find(one=>same(t(one),words.trim()))||words;
  const what=item=>[item.amount&&rupees(item.amount),item.thing].filter(Boolean).join(', '),forWhat=item=>item.occasion?t(item.occasion):'',send=(path,method,body)=>api('/api/gifts'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  async function pick(name,move=true){chosen=name;open=null;gifts=[];render();if(move)focus($('giftsTitle'),$('giftsSky'));const mine=++turn;if(!name)return;const got=await send('/home?name='+encodeURIComponent(name),'GET');if(mine===turn){gifts=got.gifts;words()}}
  const again=async name=>{data=await send('','GET');await pick(find(name)?.name||null,false);$('giftsTitle').focus({preventScroll:true})};

  function words(){
    const title=$('giftsTitle'),line=$('giftsSay'),acts=$('giftsActs'),list=$('giftsPast'),home=find(chosen);acts.replaceChildren();line.replaceChildren();list.replaceChildren();list.hidden=!home;
    if(!home){const many=data.homes.length;title.textContent=many?fill(many===1?'1 home is on your toran':'{count} homes are on your toran',{count:number(many)}):t('The gifts between homes');
      line.textContent=t(many?'Before you go to a wedding, touch their leaf and see what came from them.':'The notebook of weddings and birthdays: who came, and what they gave. Swasthi remembers it for the day you go to theirs.');
      acts.append(action('Write a gift',()=>write(),'sky-primary'),action('Write a whole wedding',()=>many2(),'sky-secondary'));return}
    title.replaceChildren(own(el('span',home.name)));
    const parts=[];for(const way of ['got','gave'])if(home[way])parts.push(way==='got'?['They gave you {gift}{occasion}, {day}.',home.got]:['You gave them {gift}{occasion}, {day}.',home.gave]);
    for(const [text,item] of parts){const row=el('span');say(row,text,{gift:own(el('b',what(item),'gift-sum')),occasion:item.occasion?' ('+forWhat(item)+')':'',day:date(item.day,true)});line.append(row,el('br'))}
    if(!home.got||!home.gave)line.append(t(home.got?'Nothing is written yet of what went to them.':'Nothing is written yet of what came from them.'));
    acts.append(action('I gave them',()=>write(null,home.name,'gave'),'sky-primary'),action('They gave us',()=>write(null,home.name,'got'),'sky-secondary'),action('All homes',()=>pick(null),'sky-link'));
    list.append(...gifts.map(item=>{const row=el('li'),text=el('div');text.append(own(el('b',what(item))),own(el('span',[t(item.way==='gave'?'You gave':'They gave'),forWhat(item),date(item.day)].filter(Boolean).join(', '))));
      row.append(text,...more('gift'+item.id,what(item),open===item.id,()=>{open=open===item.id?null:item.id;words()},[action('Change it',()=>write(item)),action('Remove',()=>remove(item))]));return row}));
  }
  async function remove(item){if(!await confirmAction({title:t('Remove this gift?'),message:item.name+', '+what(item),confirmLabel:t('Remove')}))return;await send('/'+item.id,'DELETE');await again(item.name)}

  function leaf(home){
    const box=document.createElementNS('http://www.w3.org/2000/svg','svg');box.setAttribute('viewBox','0 0 60 128');box.setAttribute('aria-hidden','true');
    const put=(tag,values)=>{const node=document.createElementNS(box.namespaceURI,tag);for(const [name,value] of Object.entries(values))node.setAttribute(name,value);box.append(node)};
    put('path',{d:'M30 0V36',stroke:'#e8b04a','stroke-width':2});put('path',{d:'M30 34C54 52 54 88 30 126C6 88 6 52 30 34Z',class:'leaf'+(home.gave?' green':'')});put('path',{d:'M30 40V118M30 62 42 54M30 62 18 54M30 80 44 70M30 80 16 70M30 97 40 88M30 97 20 88',class:'vein'});
    for(let i=0;i<10;i++)put('ellipse',{cx:30,cy:11,rx:5,ry:9,transform:`rotate(${i*36} 30 22)`,class:'petal'+(home.got?' lit':'')});put('circle',{cx:30,cy:22,r:6,class:'petal heart'+(home.got?' lit':'')});return box;
  }
  function toran(){
    const box=$('giftsLeaves'),search=$('giftsFind'),plain=asked.trim().toLocaleLowerCase(),list=data.homes.filter(home=>!plain||home.name.toLocaleLowerCase().includes(plain)),shown=all||plain?list.slice(0,200):list.slice(0,FIRST);
    search.hidden=data.homes.length<7;$('giftsNone').hidden=!plain||!!list.length;
    box.classList.toggle('unfilled',!data.homes.length);
    box.replaceChildren(...(data.homes.length?shown.map(home=>{
      const row=el('li'),button=el('button',null,'toran-leaf'),last=home.got||home.gave;button.type='button';button.append(leaf(home),own(el('b',home.name)),own(el('span',what(last))));button.setAttribute('aria-pressed',String(!!chosen&&same(home.name,chosen)));button.onclick=()=>pick(home.name);row.append(button);return row}):[1,2,3,4].map(()=>{const row=el('li');row.setAttribute('aria-hidden','true');row.append(leaf({}));return row})));
    $('giftsAll').replaceChildren(...(!all&&!plain&&list.length>FIRST?[action('Show every home',()=>{all=true;toran()},'sky-secondary')]:[]));
  }
  function below(){
    $('giftsBelow').hidden=!data.days.length;
    $('giftsDays').replaceChildren(...data.days.map(item=>{const row=el('li');row.append(own(el('b',t(item.occasion)+', '+date(item.day))),own(el('span',fill('{count} homes, {amount}',{count:number(item.homes),amount:rupees(item.total)}))));return row}));
  }
  function render(value){if(value?.homes)data=value;if(!data)return;if(chosen&&!find(chosen)){chosen=null;gifts=[]}words();toran();below();phrase()}

  const name=field('input','giftsName',{maxLength:80,required:true,autocomplete:'off'}),amount=field('input','giftsAmount',{type:'number',min:'1',step:'0.01',inputMode:'decimal'}),thing=field('input','giftsThing',{maxLength:80,autocomplete:'off'}),occasion=field('input','giftsOccasion',{maxLength:80,autocomplete:'off'}),day=field('input','giftsDay',{type:'date',required:true}),way=field('select','giftsWay');
  const whole=field('input','giftsWholeOccasion',{maxLength:80,required:true,autocomplete:'off'}),wholeDay=field('input','giftsWholeDay',{type:'date',required:true});
  name.setAttribute('list','giftsNames');for(const input of [occasion,whole])input.setAttribute('list','giftsOccasions');
  function phrase(){
    name.placeholder=t('Ramesh kaka');amount.placeholder='1100';thing.placeholder=t('a saree, a clock');occasion.placeholder=whole.placeholder=t('Wedding');choices(way,['got','gave'],value=>t(value==='got'?'came from them':'went to them'));
    for(const [node,label] of [[name,'Their name'],[way,'Which way it went'],[amount,'How much, in rupees'],[thing,'What it was, if it was not money'],[occasion,'For what'],[day,'The day'],[whole,'For what'],[wholeDay,'The day']])node.setAttribute('aria-label',t(label));
    sentence($('giftsSentence'),'{name}: ₹{amount} {way}.',{name,amount,way});sentence($('giftsMore'),'For {occasion}, on {day}.',{occasion,day});sentence($('giftsThingLine'),'Or a thing: {thing}.',{thing});sentence($('giftsWholeSentence'),'These came to us for {occasion}, on {day}.',{occasion:whole,day:wholeDay});
    $('giftsLines').placeholder=t('Ramesh kaka 1100')+'\n'+t('Meera masi 501')+'\n'+t('Sharma family: clock');
    $('giftsNames').replaceChildren(...(data?.homes||[]).slice(0,300).map(home=>Object.assign(el('option'),{value:home.name})));$('giftsOccasions').replaceChildren(...DAYS.map(one=>Object.assign(el('option'),{value:t(one)})));
  }
  function write(item,person,which){
    editing=item||null;clientId=crypto.randomUUID();$('giftsError').textContent='';phrase();name.value=item?.name||person||'';way.value=item?.way||which||'got';amount.value=item?.amount?String(Number(item.amount)):'';thing.value=item?.thing||'';occasion.value=item?forWhat(item):'';day.max=data.today;day.value=item?.day||data.today;
    $('giftsSheet').showModal();(name.value?amount:name).focus();
  }
  sheet({dialog:$('giftsSheet'),form:$('giftsForm'),error:$('giftsError'),close:$('giftsClose'),back:$('giftsTitle'),save:async()=>{
    const body={name:name.value,way:way.value,amount:amount.value||null,thing:thing.value,occasion:plainDay(occasion.value),day:day.value},back=await send(editing?'/'+editing.id:'',editing?'PUT':'POST',editing?body:{...body,client_id:clientId});
    $('giftsSheet').close();await again(back.gift.name);
  }});
  /** The notebook of one day, a home on each line. The last number is the money; a thing stands after a colon, so a surname is never taken for a gift. */
  function lines(text){
    return text.split('\n').map(line=>line.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/^\s*\d{1,3}[.)]\s+/,'').replace(/(\d),(?=\d{2,3})/g,'$1').replace(/\s+/g,' ').trim()).filter(Boolean).map(line=>{
      const hit=/^(.*?)[\s:=,.-]*(?:₹|rs\.?)?\s*(\d{1,8}(?:\.\d{1,2})?)\s*(?:\/-|rs\.?|₹|રૂપિયા|रुपये)?$/iu.exec(line);if(hit&&/\p{L}/u.test(hit[1]))return {name:hit[1].trim(),amount:hit[2],thing:''};
      const parts=line.split(/\s*[:,=]\s*|\s+[-–]\s+/);if(parts.length>1&&parts[0]&&!/\d/.test(parts[0]))return {name:parts[0],amount:null,thing:parts.slice(1).join(', ')};
      return {name:line,amount:null,thing:'',unsure:true}});
  }
  function count(){const list=lines($('giftsLines').value),sum=list.reduce((total,item)=>total+Number(item.amount||0),0);$('giftsCount').textContent=list.length?fill(list.length===1?'1 home, {amount}':'{count} homes, {amount}',{count:number(list.length),amount:rupees(sum)}):''}
  $('giftsLines').oninput=count;
  function many2(){clientId=crypto.randomUUID();$('giftsWholeError').textContent='';phrase();whole.value=t('Wedding');wholeDay.max=wholeDay.value=data.today;$('giftsLines').value='';count();$('giftsWholeSheet').showModal();whole.focus()}
  sheet({dialog:$('giftsWholeSheet'),form:$('giftsWholeForm'),error:$('giftsWholeError'),close:$('giftsWholeClose'),back:$('giftsTitle'),save:async()=>{
    const list=lines($('giftsLines').value),bad=list.find(item=>item.unsure);if(!list.length)throw new Error('Write one home on each line.');if(bad)throw new Error(fill('What came from {name}? Write it as “{name}: clock”.',{name:bad.name}));
    await send('','POST',{client_id:clientId,items:list.map(item=>({name:item.name,amount:item.amount,thing:item.thing,way:'got',occasion:plainDay(whole.value),day:wholeDay.value}))});$('giftsWholeSheet').close();await again(null);
  }});
  $('giftsFind').oninput=event=>{asked=event.target.value;toran()};
  window.SaathiGifts={render,show:id=>{const home=find(String(id));if(home)return pick(home.name);return send('','GET').then(got=>render(got))}};
})();
