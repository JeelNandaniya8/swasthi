/* The health of the people someone looks after, as a godhadi: the quilt a grandmother sews from the clothes of everyone at home.
   Each thing that was seen is one patch. Nothing says whether a number is good or bad, and nothing here goes to the AI or to Family. */
(function(){
  'use strict';
  const {t,el,own,action,sentence,field,choices,sheet,focus,reload,health}=window.SaathiSky,$=id=>document.getElementById(id);
  const {age}=health,MEASURED=['sugar','pressure','temperature','weight','oxygen'],FACTS=['blood','allergies','conditions','medicines'],GROUPS=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
  const NAMES={...health.names,ache:'What hurts',visit:'Went to the doctor',rasi:'Vaccines',word:'Something to remember'},FOLD=18;
  const STEPS={birth:['At birth','BCG, polio drops (OPV), hepatitis B'],'6w':['6 weeks','Polio drops (OPV), pentavalent, rotavirus, polio injection (fIPV), PCV'],'10w':['10 weeks','Polio drops (OPV), pentavalent, rotavirus'],'14w':['14 weeks','Polio drops (OPV), pentavalent, rotavirus, polio injection (fIPV), PCV'],'9m':['9 months','Measles and rubella (MR), PCV, polio injection (fIPV), vitamin A. In some districts also Japanese encephalitis (JE)'],'16m':['16 months','Measles and rubella (MR), DPT, polio drops (OPV), vitamin A. In some districts also Japanese encephalitis (JE)'],'5y':['5 years','DPT'],'10y':['10 years','Td'],'16y':['16 years','Td']};
  let data=null,who=null,patch=null,wide=false,undo=null,kind='sugar',editing=null,clientId=null;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole),send=(path,method,body)=>api('/api/kin'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const date=(day,year=day.slice(0,4)!==data.today.slice(0,4))=>window.SaathiClock.say(day+'T00:00Z',{day:'numeric',month:'long',...(year?{year:'numeric'}:{})},'UTC'),person=()=>data.people.find(one=>one.id===who)||data.people[0];
  const again=async()=>{await reload('kin');focus($('kinTitle'),$('kinSky'))};
  const said=note=>note.kind==='rasi'?t(STEPS[note.words][0]):MEASURED.includes(note.kind)?health.shown(note):note.words,meal=note=>MEASURED.includes(note.kind)&&note.words?t(note.words):'';
  async function drop(note){await send('/notes/'+note.id,'DELETE');patch=null;const one=person();undo=()=>send('/notes','POST',{client_id:crypto.randomUUID(),name:one.name,kind:note.kind,value:note.value,second:note.second,words:note.words,day:note.day});await again()}

  function asText(one){
    const lines=[one.name+(one.born_on?', '+age(one.born_on):'')],notes=name=>one.notes.filter(note=>note.kind===name);
    for(const name of [...FACTS,'ache',...MEASURED,'visit']){const some=notes(name).slice(0,FACTS.includes(name)?20:5);if(some.length)lines.push(t(NAMES[name])+': '+some.map(note=>said(note)+(FACTS.includes(name)?'':' ('+[meal(note),date(note.day)].filter(Boolean).join(', ')+')')).join('; '))}
    const given=one.rasi.filter(step=>step.given);if(given.length)lines.push(t('Vaccines')+': '+given.map(step=>t(STEPS[step.step][0])+' ('+date(step.given)+')').join('; '));
    return lines.join('\n');
  }
  async function hand(){
    const text=asText(person());
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it. You can show the screen instead.'),'error')}
  }
  function words(){
    const title=$('kinTitle'),line=$('kinSay'),acts=$('kinActs'),one=person(),note=one?.notes.find(item=>item.id===patch);acts.replaceChildren();line.textContent='';
    if(!one){title.textContent=t('Whose health do you keep an eye on?');line.textContent=t('A grandmother, a father, a small child. Tell me what you see, and the doctor’s questions will have answers.');acts.append(action('Add someone',()=>about(),'sky-primary'));return}
    if(note){
      own(title).textContent=said(note);const before=one.notes.filter(item=>item.kind===note.kind&&item.id!==note.id&&item.day<=note.day&&MEASURED.includes(item.kind)).slice(0,4);
      own(line).textContent=[one.name,t(NAMES[note.kind]),meal(note),date(note.day)].filter(Boolean).join(', ')+'.'+(before.length?' '+t('Before that')+': '+before.map(item=>said(item)+' ('+date(item.day)+')').join(', ')+'.':'');
      acts.append(action('Back',()=>{patch=null;render();focus(title,$('kinSky'))},'sky-primary'),action('Remove',()=>drop(note),'sky-link'));return;
    }
    own(title).textContent=one.name;const next=one.next,last=one.notes.find(item=>MEASURED.includes(item.kind)||['ache','visit'].includes(item.kind));
    own(line).textContent=[one.born_on&&age(one.born_on)+'.',next?fill(next.day>data.today?'The next vaccines are at {step}, from {day}.':'The vaccines of {step} are due since {day}.',{step:t(STEPS[next.step][0]),day:date(next.day)}):last?fill('The last thing you wrote: {what}, {day}.',{what:t(NAMES[last.kind])+' '+said(last),day:date(last.day)}):!one.notes.length&&t('Nothing is written yet.')].filter(Boolean).join(' ');
    acts.append(action('Write what you saw',()=>write(),'sky-primary'));if(one.notes.length)acts.append(action('Send to the doctor',hand,'sky-secondary'));
    if(undo)acts.append(action('Undo',async()=>{const back=undo;undo=null;await back();await again()}));
    acts.append(action('Change {name}',()=>about(one),'sky-link'));const change=acts.lastChild;own(change).textContent=fill('Change {name}',{name:one.name});
  }
  function names(){
    const list=$('kinNames');list.hidden=!data.people.length;
    list.replaceChildren(...data.people.map(one=>{const item=el('li'),press=el('button',one.name);own(press).type='button';press.setAttribute('aria-pressed',String(one===person()));press.onclick=()=>{who=one.id;patch=undo=null;wide=false;render();focus($('kinTitle'),$('kinSky'))};item.append(press);return item}));
    if(data.people.length){const item=el('li'),press=el('button',t('Someone else'),'kin-new');press.type='button';press.onclick=()=>about();item.append(press);list.append(item)}
  }
  function quilt(){
    const list=$('kinQuilt'),one=person(),notes=one?[...one.notes.filter(note=>FACTS.includes(note.kind)),...one.notes.filter(note=>!FACTS.includes(note.kind))]:[],shown=wide?notes:notes.slice(0,FOLD);
    list.classList.toggle('bare',!notes.length);
    const patches=shown.map(note=>{const item=el('li'),press=el('button',null,'kin-patch'),long=said(note).length;press.type='button';item.dataset.cloth=note.kind;if(long>16)item.className=long>60?'longer':'long';press.append(el('span',t(NAMES[note.kind])),own(el(long>16?'i':'b',said(note))));if(!FACTS.includes(note.kind))press.append(el('small',date(note.day)));press.setAttribute('aria-pressed',String(note.id===patch));press.onclick=()=>{patch=note.id;words();quilt();focus($('kinTitle'),$('kinSky'))};item.append(press);return item});
    // An empty quilt is still cloth, waiting to be sewn.
    if(!patches.length)for(const cloth of ['sugar','visit','word','weight','pressure','medicines','ache','rasi','oxygen']){const item=el('li');item.dataset.cloth=cloth;item.setAttribute('aria-hidden','true');patches.push(item)}
    list.replaceChildren(...patches);
    const more=$('kinMore');more.hidden=notes.length<=FOLD;more.textContent=t(wide?'Show less':'Show more');more.onclick=()=>{wide=!wide;quilt()};
  }
  function vaccines(){
    const one=person(),box=$('kinRasi'),steps=one?.rasi||[];box.hidden=!steps.length;if(!steps.length)return;
    $('kinSteps').replaceChildren(...steps.map(step=>{
      const item=el('li',null,step.given?'given':step===steps.find(other=>other.step===one.next?.step)?'next':''),head=el('b',t(STEPS[step.step][0])),line=el('p',t(STEPS[step.step][1])),note=one.notes.find(other=>other.kind==='rasi'&&other.words===step.step);
      item.append(head,el('span',step.given?fill('Given on {day}',{day:date(step.given)}):fill('From {day}',{day:date(step.day)})),line);
      if(step.given)item.append(action('Undo',()=>drop(note),'sky-link'));else if(step.day<=data.today||step.step===one.next?.step)item.append(action('Given',()=>write('rasi',step.step),'sky-secondary'));
      return item}));
  }
  function render(value){if(value?.people)data=value;if(!data)return;if(!data.people.some(one=>one.id===who))who=data.people[0]?.id??null;words();names();quilt();vaccines()}

  const what=field('select','kinKind'),value=field('input','kinValue',{type:'number',inputMode:'decimal',step:'0.01',required:true}),second=field('input','kinSecond',{type:'number',inputMode:'numeric',step:'1',required:true}),food=field('select','kinMeal'),group=field('select','kinGroup',{required:true}),step=field('select','kinStep'),text=field('input','kinText',{maxLength:280,autocomplete:'off',required:true}),day=field('input','kinOn',{type:'date',required:true});
  const name=field('input','kinName',{maxLength:60,autocomplete:'off',required:true}),born=field('input','kinBorn',{type:'date'});
  function phrase(){
    const one=person();choices(what,[...MEASURED,'ache','visit','rasi','word',...FACTS],name=>t(NAMES[name]));what.querySelector('[value=rasi]').hidden=!one?.rasi.length;choices(food,['','before food','after food'],name=>t(name||'at any time'));choices(group,['',...GROUPS],name=>name);group.setAttribute('data-user-content','');choices(step,Object.keys(STEPS),name=>t(STEPS[name][0]));what.value=kind;
    text.placeholder=t({allergies:'penicillin, peanuts',conditions:'asthma',medicines:'names and doses',ache:'the knee hurts',visit:'what the doctor said',word:'the first step'}[kind]||'');
    for(const [node,label] of [[what,'What you saw'],[value,NAMES[kind]],[second,'The second number'],[food,'When it was measured'],[group,'Blood group'],[step,'Which vaccines'],[text,NAMES[kind]],[day,'Day'],[name,'Name'],[born,'The day of birth']])node.setAttribute('aria-label',t(label));
    own($('kinSheetTitle')).textContent=one?.name||'';
    sentence($('kinSentence'),{sugar:'{what}: {value}, {food}.',pressure:'{what}: {value} over {second}.',blood:'{what}: {group}.',rasi:'{what}: {step}.'}[kind]||(MEASURED.includes(kind)?'{what}: {value}.':'{what}: {text}.'),{what,value,second,food,group,step,text});
    $('kinDayLine').hidden=FACTS.includes(kind);sentence($('kinDayLine'),'This is from {day}.',{day});
    sentence($('kinWhoLine'),'I look after {name}.',{name});sentence($('kinBornLine'),'The day of birth is {born}.',{born});name.placeholder=t('Grandmother');
  }
  what.onchange=()=>{kind=what.value;$('kinSentence').dataset.said='';phrase();what.focus()};
  function write(name,which){clientId=crypto.randomUUID();kind=name||(kind==='rasi'?'sugar':kind);$('kinError').textContent='';$('kinForm').reset();phrase();day.value=day.max=data.today;day.min='1900-01-01';if(which)step.value=which;$('kinSheet').showModal();(name?day:what).focus()}
  sheet({dialog:$('kinSheet'),form:$('kinForm'),error:$('kinError'),close:$('kinClose'),back:$('kinTitle'),save:async()=>{
    const number=MEASURED.includes(kind),{note}=await send('/notes','POST',{client_id:clientId,name:person().name,kind,value:number?value.value:null,second:kind==='pressure'?second.value:null,words:kind==='sugar'?food.value:number?'':kind==='blood'?group.value:kind==='rasi'?step.value:text.value,day:FACTS.includes(kind)?data.today:day.value});
    undo=()=>send('/notes/'+note.id,'DELETE');patch=null;$('kinSheet').close();await again();
  }});
  function about(one){editing=one||null;clientId=crypto.randomUUID();$('kinWhoError').textContent='';phrase();$('kinWhoTitle').textContent=t(one?'About this person':'Someone you look after');name.value=one?.name||'';born.value=one?.born_on||'';born.max=data.today;born.min='1900-01-01';$('kinRemove').hidden=!one;$('kinWho').showModal();name.focus()}
  $('kinRemove').onclick=async()=>{const one=editing;if(!await confirmAction({title:t('Remove everything about this person?'),message:one.name,confirmLabel:t('Remove')}))return;try{await send('/'+one.id,'DELETE');who=patch=undo=null;$('kinWho').close();await again()}catch(error){toast(t(error.message),'error')}};
  sheet({dialog:$('kinWho'),form:$('kinWhoForm'),error:$('kinWhoError'),close:$('kinWhoClose'),back:$('kinTitle'),save:async()=>{
    const body={name:name.value,born_on:born.value||null};if(editing)await send('/'+editing.id,'PUT',body);else who=(await send('','POST',{...body,client_id:clientId})).person.id;undo=patch=null;$('kinWho').close();await again();
  }});
  window.SaathiKin={render,show(id){who=id;patch=null;render();focus($('kinTitle'),$('kinSky'))}};
})();
