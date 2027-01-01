/* The house at dusk. Every thing is a window: it lights as its day comes near, and stays dim while nothing is needed. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,text,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,settled=null,editing=null,clientId=null,open=false,past=[],about=null,openLine=null,whole=false,turn=0;
  const DRIVEN=/(?<![\p{L}\p{M}])(?:car|gadi|gaadi|bike|motorcycle|scooter|scooty|activa|rickshaw|riksha|tractor|truck|van|jeep|કાર|ગાડી|બાઇક|બાઈક|સ્કૂટર|એક્ટિવા|રિક્ષા|ટ્રેક્ટર|कार|गाड़ी|गाडी|बाइक|स्कूटर|एक्टिवा|रिक्शा|ट्रैक्टर)(?![\p{L}\p{M}])/iu,COVER=/warranty|guarantee|વોરંટી|ગેરંટી|वारंटी|गारंटी/iu,runs=item=>item.km||item.km_next||DRIVEN.test(item.title)&&!COVER.test(item.title);
  const number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),rupees=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value),put=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const lang=()=>document.documentElement.lang||'en';
  const away=item=>item.next_on?Math.round((Date.parse(item.next_on)-Date.parse(data.today))/864e5):null;
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long',...(value.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})}).format(new Date(value));
  // "d7" is seven days and "3" is three months, so one list holds both.
  const cycle=item=>item.every_days?'d'+item.every_days:item.every_months??'';
  const every=value=>{const days=/^d(\d+)$/.exec(value??''),n=days?+days[1]:Number(value);return n?t(days?{1:'every day',7:'every week',14:'every 2 weeks'}[n]||'every {count} days':{1:'every month',2:'every 2 months',3:'every 3 months',6:'every 6 months',12:'every year'}[n]||'every {count} months').replace('{count}',n):t('only once')};
  const remind=value=>t({'':'not at all',0:'on that day',1:'1 day before',7:'a week before',30:'a month before'}[value??'']);
  function when(item){const days=away(item);return days===null?'':days<0?t('Waiting since {date}').replace('{date}',day(item.next_on)):days===0?t('Today'):days===1?t('Tomorrow'):days<=14?t('In {count} days').replace('{count}',days):day(item.next_on)}
  async function done(item){
    const kept=await api('/api/home/events',{method:'POST',body:JSON.stringify({client_id:crypto.randomUUID(),thing_id:item.id,kind:'done',next_on:item.next_on})});
    settled={...item,event:kept.id};chosen=null;open=false;await reload('home');$('homeTitle').focus();
  }
  async function back(item){await api('/api/home/events/'+item.event,{method:'DELETE'});settled=null;chosen=item.id;await reload('home');$('homeTitle').focus()}
  async function remove(item){
    if(!await confirmAction({title:t('Forget this?'),message:t('Swasthi will no longer know where it is or when it is due.'),confirmLabel:t('Delete')}))return;
    await api('/api/home/'+item.id,{method:'DELETE'});chosen=null;await reload('home');$('homeTitle').focus();
  }
  // An empty house shows what people most often look for. A dark window is a place to begin.
  const IDEAS=[['Passport'],['Gas cylinder',1],['Water tank',3],['Vehicle insurance',12],['Spare keys'],['Warranty papers']].map(([title,every_months],n)=>({id:'idea'+n,title,place:'',next_on:null,every_months,idea:true}));
  /** The life of the thing in front: what was done, what broke, how far it has run. */
  async function recall(){
    const item=data.things.find(thing=>thing.id===chosen),mine=++turn;past=[];if(!item||!(item.times||item.km||item.broke_on))return life();
    try{const got=await api('/api/home/'+item.id+'/events');if(mine===turn){past=got.events;life()}}catch(_){}
  }
  const pick=id=>{whole=false;chosen=id;settled=null;open=false;openLine=null;render();focus($('homeTitle'),$('homeSky'))};
  const SAID={done:'Looked after',broke:'Stopped working',fixed:'Works again',km:'On the meter'};
  function life(){
    const list=$('homePast'),item=!settled&&data.things.find(thing=>thing.id===chosen);list.hidden=!item||!past.length;
    const seen=item?whole?past:past.slice(0,3):[];
    list.replaceChildren(...seen.map(one=>{const row=el('li'),text=el('div');text.append(own(el('b',one.words||t(SAID[one.kind]))),own(el('span',[one.words&&one.kind!=='done'&&t(SAID[one.kind]),one.cost&&rupees(one.cost),one.km&&put('{km} km',{km:number(one.km)}),day(one.day)].filter(Boolean).join(', '))));
      row.append(text,...more('homeLine'+one.id,one.words||t(SAID[one.kind]),openLine===one.id,()=>{openLine=openLine===one.id?null:one.id;life()},[action('Remove',()=>forget(one))]));return row}),...(item&&past.length>seen.length?[el('li')].map(row=>{row.append(action('Show all {count}',()=>{whole=true;life();list.querySelectorAll('button')[3]?.focus()},'sky-link'));row.firstChild.textContent=put('Show all {count}',{count:number(past.length)});return row}):[]));
  }
  async function forget(one){if(!await confirmAction({title:t('Remove this line?'),message:t('What it changed in Money and in the next date goes back too.'),confirmLabel:t('Remove')}))return;await api('/api/home/events/'+one.id,{method:'DELETE'});openLine=null;await reload('home');$('homeTitle').focus()}

  function draw(shown,item){
    const stage=$('homeStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,across=shown.length>4?3:shown.length>1?2:1,rows=Math.max(1,Math.ceil(shown.length/across)),wide=Math.min(width-(phone?8:60),phone?430:600),cell=wide/3,house=phone?wide:Math.max(cell*across+40,360),ground=height-8,tall=Math.min(ground-(phone?96:130),rows*(phone?146:150)*text()+40),left=(width-house)/2,roof=ground-tall;
    const step=(house-(phone?0:24))/across;
    lights($('homeList'),shown.map((thing,index)=>{const days=away(thing),near=days===null?.12:days<=0?1:Math.max(.2,1-Math.sqrt(Math.min(days,90)/90)*.85);
      return {key:thing.id,x:left+(phone?0:12)+step*(index%across+.5),y:roof+46+Math.floor(index/across)*(tall-24)/rows,w:Math.min(step-6,phone?132:180),name:thing.idea?t(thing.title):thing.title,line:thing.broke_on?t('Not working'):when(thing)||thing.place||(thing.km?put('{km} km',{km:number(thing.km)}):thing.last_on?day(thing.last_on):''),chosen:thing.id===item?.id,cls:'window'+(thing.broke_on?' broken':days!==null&&days<=0?' waiting':''),vars:{'--near':near.toFixed(2)}}}),key=>{const idea=IDEAS.find(one=>one.id===key);if(idea)write({...idea,id:null,title:t(idea.title)});else pick(Number(key))});
    const eave=phone?4:34,peak=Math.max(10,roof-(phone?74:104)),chimney=left+house*.74,walls=$('homeWalls');walls.setAttribute('viewBox',`0 0 ${width} ${height}`);
    walls.innerHTML=`<path class="chimney" d="M${chimney} ${(roof-8).toFixed(1)} V${(peak+10).toFixed(1)} h${phone?20:28} V${(roof-8).toFixed(1)} Z"/><path class="house" d="M${left} ${ground+20} V${roof} H${left-eave} L${width/2} ${peak} L${left+house+eave} ${roof} H${left+house} V${ground+20} Z"/>`;
  }
  function words(item){
    const title=$('homeTitle'),line=$('homeSay'),acts=$('homeActs');acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(settled){
      const now=data.things.find(thing=>thing.id===settled.id);say(title,'{title} is taken care of.',{title:settled.title});
      if(now?.next_on)own(line).textContent=t('Swasthi will bring it back on {date}.').replace('{date}',day(now.next_on));else line.textContent=t('Nothing more is needed.');
      acts.append(action('Undo',()=>back(settled)));return;
    }
    if(!data.things.length){title.textContent=t('Let the house remember for you.');line.textContent=t('Where the passport is. When to book the gas. When a warranty ends.');acts.append(action('Add something',()=>write(null),'sky-primary'));return}
    if(!item){
      const next=data.things.find(thing=>thing.next_on);title.textContent=t('The house is quiet.');
      if(next)say(line,'Next is {title}, {when}.',{title:next.title,when:when(next).toLocaleLowerCase(lang())});else line.textContent=t('Press a window to see where something is.');return;
    }
    own(title).textContent=item.title;
    const facts=[];if(item.place)facts.push(t('Kept: {place}').replace('{place}',item.place));if(item.next_on)facts.push(when(item)+(cycle(item)?', '+every(cycle(item)):''));const last=item.last_on&&(!item.done_on||item.last_on>=item.done_on)?item.last_on:item.done_on;if(last)facts.push(t('Last done on {date}').replace('{date}',day(last)));
    if(item.broke_on){facts.unshift(t('Not working since {date}').replace('{date}',day(item.broke_on)));const cover=data.things.find(one=>one!==item&&one.next_on>=data.today&&COVER.test(one.title)&&one.title.toLocaleLowerCase().includes(item.title.toLocaleLowerCase()));if(cover)facts.splice(1,0,t('Its warranty runs until {day}. The repair may cost nothing.').replace('{day}',day(cover.next_on)).replace(/[.।]$/,''))}
    if(item.km)facts.push(put('{km} km on the meter',{km:number(item.km)}));if(item.km_next)facts.push(put(item.km&&item.km>=item.km_next?'The service at {km} km is due now':'Next service at {km} km',{km:number(item.km_next)})+(item.km_near?', '+put('around {day}',{day:day(item.km_near)}):''));
    if(item.times>1&&Number(item.cost))facts.push(put('{amount} so far for its care',{amount:rupees(item.cost)}));
    own(line).textContent=facts.length?facts.join('. ')+'.':'';
    if(item.broke_on)acts.append(action('It works again',()=>happen(item,'fixed'),'sky-primary'));
    if(item.next_on)acts.append(action('Taken care of',()=>done(item),item.broke_on?'sky-secondary':'sky-primary'));
    if(!item.broke_on)acts.append(action('Write what happened',()=>happen(item,'done'),'sky-secondary'));
    const edit=action('Edit',()=>write(item),'sky-link'),drop=action('Delete',()=>remove(item));
    acts.append(...more('homeMore',item.title,open,()=>{open=!open;render()},[edit,drop]));
  }
  function list(){
    const wanted=$('homeFind').value.trim().toLocaleLowerCase(),found=data.things.filter(item=>!wanted||(item.title+' '+item.place).toLocaleLowerCase().includes(wanted));
    $('homeRows').replaceChildren(...found.map(item=>{const row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.title)),own(el('span',[item.broke_on&&t('Not working'),item.place,when(item)].filter(Boolean).join(', '))));row.onclick=()=>pick(item.id);return row}));
    $('homeNone').hidden=found.length>0;
  }
  function render(value){
    if(value?.things)data=value;if(!data)return;
    if(chosen!==null&&!data.things.some(item=>item.id===chosen))chosen=null;
    const item=settled?null:data.things.find(thing=>chosen!==null?thing.id===chosen:thing.broke_on||thing.next_on&&away(thing)<=0)||null;if(item&&chosen===null)chosen=item.id;
    let shown=[...data.things].sort((a,b)=>!!b.broke_on-!!a.broke_on).slice(0,small()?6:9);if(item&&!shown.includes(item))shown=[...shown.slice(0,-1),item];
    if(!data.things.length)shown=IDEAS;
    $('homeAdd').hidden=!data.things.length;$('homeAllSection').hidden=!data.things.length;words(item);draw(shown,item);list();phrase();life();if(value?.things||chosen!==about){about=chosen;recall()}
  }

  const title=field('input','homeName',{maxLength:120,required:true,autocomplete:'off'}),place=field('input','homePlace',{maxLength:120,autocomplete:'off'}),next=field('input','homeNext',{type:'date'}),again=field('select','homeEvery'),alert=field('select','homeRemind');
  function phrase(){
    title.placeholder=t('Passport');place.placeholder=t('blue cupboard, top shelf');choices(again,['','d7','d15',1,2,3,6,12],every);choices(alert,[7,30,1,0,''],remind);
    for(const [node,label] of [[title,'What it is'],[place,'Where it is kept'],[next,'The next date'],[again,'Repeat'],[alert,'Alert me']])node.setAttribute('aria-label',t(label));
    sentence($('homeSentence'),'{title} is kept in {place}. The next date is {next}, {every}. Remind me {remind}.',{title,place,next,every:again,remind:alert});
  }
  function write(item){
    editing=item?.id??null;clientId=null;$('homeError').textContent='';phrase();title.value=item?.title||'';place.value=item?.place||'';next.value=item?.next_on||'';if(item&&cycle(item))choices(again,[cycle(item)],every);again.value=item?cycle(item):'';alert.value=item?.next_on?item.remind_days??'':'7';
    $('homeSheet').showModal();title.focus();
  }
  $('homeAdd').onclick=()=>write(null);$('homeFind').oninput=list;
  sheet({dialog:$('homeSheet'),form:$('homeForm'),error:$('homeError'),close:$('homeClose'),back:$('homeAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const whole=value=>value===''?null:Number(value),thing={title:title.value,place:place.value,next_on:next.value||null,every_months:again.value[0]==='d'?null:whole(again.value),every_days:again.value[0]==='d'?Number(again.value.slice(1)):null,remind_days:whole(alert.value)};
    const saved=await api(editing?'/api/home/'+editing:'/api/home',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?thing:{...thing,client_id:clientId})});
    chosen=saved.thing?.id??null;settled=null;open=false;$('homeSheet').close();await reload('home');$('homeTitle').focus();
  }});
  const way=field('select','homeWay'),said=field('input','homeSaid',{maxLength:80,autocomplete:'off'}),cost=field('input','homeCost',{type:'number',min:'1',step:'0.01',inputMode:'decimal'}),km=field('input','homeKm',{type:'number',min:'1',max:'2000000',step:'1',inputMode:'numeric'}),on=field('input','homeOn',{type:'date',required:true});let lived=null,lineId=null;
  function happenings(){
    const kind=way.value,plan=kind==='plan',road=lived&&runs(lived);said.placeholder=t(road?'Oil change':'Service');cost.placeholder='800';km.placeholder='15200';
    for(const [node,label] of [[way,'What happened'],[said,'What was done'],[cost,'How much, in rupees'],[km,'Kilometres on the meter'],[on,'The day']])node.setAttribute('aria-label',t(label));
    sentence($('homeLifeDay'),plan?'It is {way}.':'It {way} on {day}.',{way,day:on});sentence($('homeLifeWords'),kind==='broke'?'What is wrong: {words}.':'What was done: {words}.',{words:said});sentence($('homeLifeCost'),'It cost ₹{cost}.',{cost});sentence($('homeLifeKm'),plan?'The next service is at {km} km.':'The meter says {km} km.',{km});
    $('homeLifeWords').hidden=['km','plan'].includes(kind);$('homeLifeCost').hidden=$('homeLifeMoney').hidden=!['done','fixed'].includes(kind);$('homeLifeKm').hidden=!road;km.required=['km','plan'].includes(kind);
  }
  function happen(item,kind){
    lived=item;lineId=crypto.randomUUID();$('homeLifeError').textContent='';$('homeLifeTitle').textContent=item.title;way.replaceChildren();choices(way,['done','broke','fixed',...(runs(item)?['km','plan']:[])],value=>t({done:'was looked after',broke:'stopped working',fixed:'works again',km:'has run this far',plan:'due for a service later'}[value]));
    way.value=kind;said.value=cost.value=km.value='';on.max=on.value=data.today;happenings();$('homeLifeSheet').showModal();(kind==='fixed'?said:way).focus();
  }
  way.onchange=()=>{happenings();way.focus()};
  sheet({dialog:$('homeLifeSheet'),form:$('homeLifeForm'),error:$('homeLifeError'),close:$('homeLifeClose'),back:$('homeTitle'),save:async()=>{
    const kind=way.value,paid=['done','fixed'].includes(kind);await api('/api/home/events',{method:'POST',body:JSON.stringify({client_id:lineId,thing_id:lived.id,kind,words:['km','plan'].includes(kind)?'':said.value,cost:paid&&cost.value?cost.value:null,km:runs(lived)&&km.value?Number(km.value):null,day:kind==='plan'?null:on.value})});
    chosen=lived.id;settled=null;open=false;$('homeLifeSheet').close();await reload('home');$('homeTitle').focus();
  }});
  watch($('homeSky'),$('homeStage'),()=>render());
  window.SaathiHome={show:pick,render};
})();
