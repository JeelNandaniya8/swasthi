/* The house at dusk. Every thing is a window: it lights as its day comes near, and stays dim while nothing is needed. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,text,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,settled=null,editing=null,clientId=null,open=false;
  const lang=()=>document.documentElement.lang||'en';
  const away=item=>item.next_on?Math.round((Date.parse(item.next_on)-Date.parse(data.today))/864e5):null;
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long',...(value.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})}).format(new Date(value));
  // "d7" is seven days and "3" is three months, so one list holds both.
  const cycle=item=>item.every_days?'d'+item.every_days:item.every_months??'';
  const every=value=>{const days=/^d(\d+)$/.exec(value??''),n=days?+days[1]:Number(value);return n?t(days?{1:'every day',7:'every week',14:'every 2 weeks'}[n]||'every {count} days':{1:'every month',2:'every 2 months',3:'every 3 months',6:'every 6 months',12:'every year'}[n]||'every {count} months').replace('{count}',n):t('only once')};
  const remind=value=>t({'':'not at all',0:'on that day',1:'1 day before',7:'a week before',30:'a month before'}[value??'']);
  function when(item){const days=away(item);return days===null?'':days<0?t('Waiting since {date}').replace('{date}',day(item.next_on)):days===0?t('Today'):days===1?t('Tomorrow'):days<=14?t('In {count} days').replace('{count}',days):day(item.next_on)}
  async function done(item){
    await api('/api/home/'+item.id+'/done',{method:'POST',body:JSON.stringify({next_on:item.next_on})});
    settled=item;chosen=null;open=false;await reload('home');$('homeTitle').focus();
  }
  async function back(item){await api('/api/home/'+item.id,{method:'PATCH',body:JSON.stringify({next_on:item.next_on,every_months:item.every_months,every_days:item.every_days,remind_days:item.remind_days,done_on:item.done_on})});settled=null;chosen=item.id;await reload('home');$('homeTitle').focus()}
  async function remove(item){
    if(!await confirmAction({title:t('Forget this?'),message:t('Swasthi will no longer know where it is or when it is due.'),confirmLabel:t('Delete')}))return;
    await api('/api/home/'+item.id,{method:'DELETE'});chosen=null;await reload('home');$('homeTitle').focus();
  }
  // An empty house shows what people most often look for. A dark window is a place to begin.
  const IDEAS=[['Passport'],['Gas cylinder',1],['Water tank',3],['Vehicle insurance',12],['Spare keys'],['Warranty papers']].map(([title,every_months],n)=>({id:'idea'+n,title,place:'',next_on:null,every_months,idea:true}));
  const pick=id=>{chosen=id;settled=null;open=false;render();focus($('homeTitle'),$('homeSky'))};

  function draw(shown,item){
    const stage=$('homeStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,across=shown.length>4?3:shown.length>1?2:1,rows=Math.max(1,Math.ceil(shown.length/across)),wide=Math.min(width-(phone?8:60),phone?430:600),cell=wide/3,house=phone?wide:Math.max(cell*across+40,360),ground=height-8,tall=Math.min(ground-(phone?96:130),rows*(phone?146:150)*text()+40),left=(width-house)/2,roof=ground-tall;
    const step=(house-(phone?0:24))/across;
    lights($('homeList'),shown.map((thing,index)=>{const days=away(thing),near=days===null?.12:days<=0?1:Math.max(.2,1-Math.sqrt(Math.min(days,90)/90)*.85);
      return {key:thing.id,x:left+(phone?0:12)+step*(index%across+.5),y:roof+46+Math.floor(index/across)*(tall-24)/rows,w:Math.min(step-6,phone?132:180),name:thing.idea?t(thing.title):thing.title,line:when(thing)||thing.place,chosen:thing.id===item?.id,cls:'window'+(days!==null&&days<=0?' waiting':''),vars:{'--near':near.toFixed(2)}}}),key=>{const idea=IDEAS.find(one=>one.id===key);if(idea)write({...idea,id:null,title:t(idea.title)});else pick(Number(key))});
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
    const facts=[];if(item.place)facts.push(t('Kept: {place}').replace('{place}',item.place));if(item.next_on)facts.push(when(item)+(cycle(item)?', '+every(cycle(item)):''));if(item.done_on)facts.push(t('Last done on {date}').replace('{date}',day(item.done_on)));
    own(line).textContent=facts.join('. ');
    if(item.next_on)acts.append(action('Taken care of',()=>done(item),'sky-primary'));
    const edit=action('Edit',()=>write(item),item.next_on?'sky-link':'sky-primary'),drop=action('Delete',()=>remove(item));
    if(item.next_on)acts.append(...more('homeMore',item.title,open,()=>{open=!open;render()},[edit,drop]));else acts.append(edit,drop);
  }
  function list(){
    const wanted=$('homeFind').value.trim().toLocaleLowerCase(),found=data.things.filter(item=>!wanted||(item.title+' '+item.place).toLocaleLowerCase().includes(wanted));
    $('homeRows').replaceChildren(...found.map(item=>{const row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.title)),own(el('span',[item.place,when(item)].filter(Boolean).join(', '))));row.onclick=()=>pick(item.id);return row}));
    $('homeNone').hidden=found.length>0;
  }
  function render(value){
    if(value?.things)data=value;if(!data)return;
    if(chosen!==null&&!data.things.some(item=>item.id===chosen))chosen=null;
    const item=settled?null:data.things.find(thing=>chosen!==null?thing.id===chosen:thing.next_on&&away(thing)<=0)||null;
    let shown=data.things.slice(0,small()?6:9);if(item&&!shown.includes(item))shown=[...shown.slice(0,-1),item];
    if(!data.things.length)shown=IDEAS;
    $('homeAdd').hidden=!data.things.length;$('homeAllSection').hidden=!data.things.length;words(item);draw(shown,item);list();phrase();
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
  watch($('homeSky'),$('homeStage'),()=>render());
  window.SaathiHome={show:pick,render};
})();
