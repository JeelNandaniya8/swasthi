/* The body is a constellation in the shape of a person. A star lights when Swasthi knows its answer: what a doctor would ask, kept ready.
   Numbers are kept as they are. Nothing here says whether one is good or bad. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  const FACTS=['blood','allergies','conditions','medicines'],GROUPS=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
  const NAMES={temperature:'Temperature',allergies:'Allergies',pressure:'Blood pressure',blood:'Blood group',medicines:'Medicines',conditions:'Conditions',sugar:'Blood sugar',weight:'Weight',oxygen:'Oxygen'};
  // Where each star stands on the figure, and which stars are joined.
  const PLACES={temperature:[.5,0],allergies:[.18,.24],pressure:[.5,.31],blood:[.82,.24],medicines:[.13,.6],conditions:[.5,.62],sugar:[.87,.6],weight:[.3,1],oxygen:[.7,1]};
  const LINES=[['temperature','pressure'],['pressure','allergies'],['pressure','blood'],['allergies','medicines'],['blood','sugar'],['pressure','conditions'],['conditions','weight'],['conditions','oxygen']];
  let data=null,chosen=null,open=false,settled=null,kind='pressure',clientId=null;
  const lang=()=>document.documentElement.lang||'en';
  const all=name=>data.readings.filter(item=>item.kind===name),last=name=>all(name)[0],known=name=>FACTS.includes(name)?Boolean(data.facts[name]):Boolean(last(name));
  const count=value=>new Intl.NumberFormat(lang()+'-IN',{maximumFractionDigits:2,useGrouping:false}).format(value);
  const when=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:window.SaathiClock.zone?.()||undefined,day:'numeric',month:'long'}).format(new Date(value));
  function shown(item){
    const value=count(item.value);
    if(item.kind==='pressure')return value+'/'+count(item.second);
    return value+{sugar:' mg/dL',weight:' kg',temperature:Number(item.value)>50?' °F':' °C',oxygen:'%'}[item.kind];
  }
  const meal=item=>item.meal?t(item.meal==='fasting'?'before food':'after food'):'';
  const answer=name=>FACTS.includes(name)?data.facts[name]||'':last(name)?shown(last(name)):'';

  function draw(){
    const stage=$('bodyStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,w=Math.min(phone?112:170,width*.32),wide=Math.min(width,620),left=(width-wide)/2,top=phone?26:44,room=height-top-(phone?118:120),at={};
    for(const [name,[x,y]] of Object.entries(PLACES))at[name]=[Math.max(w/2,Math.min(width-w/2,left+wide*x)),top+room*y];
    lights($('bodyList'),Object.keys(PLACES).map(name=>({key:name,x:at[name][0],y:at[name][1],w,name:t(NAMES[name]),line:answer(name),chosen:name===chosen,cls:'star'+(known(name)?'':' resting'),vars:{'--near':known(name)?.8:.25}})),name=>{chosen=name;settled=null;open=false;render();focus($('bodyTitle'),$('bodySky'))});
    const lines=$('bodyLines');lines.setAttribute('viewBox',`0 0 ${width} ${height}`);
    lines.innerHTML=LINES.map(([a,b])=>{const [x1,y1]=at[a],[x2,y2]=at[b],long=Math.hypot(x2-x1,y2-y1),cut=20/long,down=y2-y1,from=down>60?Math.min(.75,(phone?80:76)/down):cut;return `<path class="bone${known(a)&&known(b)?' lit':''}" d="M${(x1+(x2-x1)*from).toFixed(1)} ${(y1+(y2-y1)*from).toFixed(1)} L${(x2-(x2-x1)*cut).toFixed(1)} ${(y2-(y2-y1)*cut).toFixed(1)}"/>`}).join('');
  }
  async function drop(item){await api('/api/body/readings/'+item.id,{method:'DELETE'});settled=null;await reload('body');$('bodyTitle').focus()}
  function words(){
    const title=$('bodyTitle'),line=$('bodySay'),acts=$('bodyActs'),foot=$('bodyFoot'),any=Object.keys(PLACES).some(known);acts.replaceChildren();
    for(const node of [title,line,foot]){node.removeAttribute('data-user-content');node.textContent=''}
    const show=cls=>action('Show the doctor',()=>present(),cls);
    if(!chosen){
      title.textContent=t(any?'Ready for the doctor.':'Keep what a doctor will ask.');
      line.textContent=t(any?'Press a star to add to it or change it.':'Press a star and answer it once. At the clinic, everything is on one screen.');
      if(any)acts.append(show('sky-primary'));else acts.append(action('Begin with blood group',()=>write('blood'),'sky-primary'));
      return;
    }
    const isFact=FACTS.includes(chosen),item=last(chosen);
    if(isFact){
      const value=data.facts[chosen];
      title.textContent=t(NAMES[chosen]);if(value)own(line).textContent=value;else line.textContent=t({blood:'It is on an old report or a blood donor card.',allergies:'Food or medicine that has harmed you before.',conditions:'Something you live with, such as asthma.',medicines:'The names and doses, as they are written on the strip.'}[chosen]);
      acts.append(action(value?'Change':'Add',()=>write(chosen),'sky-primary'));
    }else if(!item){title.textContent=t(NAMES[chosen]);line.textContent=t('Write the number when you measure it. Swasthi keeps every one.');acts.append(action('Write it',()=>write(chosen),'sky-primary'))}
    else{
      title.append(t(NAMES[chosen])+' ');const number=own(el('span',shown(item),'bill-amount'));title.append(number);
      own(line).textContent=[meal(item),when(item.taken_at)].filter(Boolean).join(', ');
      acts.append(action('Write a new one',()=>write(chosen),'sky-primary'));if(settled===item.id)acts.append(action('Undo',()=>drop(item),'sky-secondary'));
      const before=all(chosen).slice(1,4);if(before.length)own(foot).textContent=t('Before that')+': '+before.map(past=>shown(past)+' ('+when(past.taken_at)+')').join(', ');
    }
    if(any)acts.append(show('sky-link'));
  }
  function render(value){
    if(value?.facts)data=value;if(!data)return;
    words();draw();phrase();if($('bodyCard').open)card();
    const old=data.readings;$('bodyPastSection').hidden=!old.length;
    $('bodyPast').replaceChildren(...old.map(item=>{const row=el('div',null,'sky-row'),remove=action('Remove',()=>drop(item));remove.setAttribute('aria-label',t('Remove')+': '+t(NAMES[item.kind])+', '+shown(item));row.append(el('b',t(NAMES[item.kind])),own(el('span',[shown(item),meal(item),when(item.taken_at)].filter(Boolean).join(', '))),remove);return row}));
  }

  // One screen to hand over: large, plain and without the rest of Swasthi around it.
  function card(){
    const list=$('bodyCardList');list.replaceChildren();
    for(const name of ['blood','allergies','conditions','medicines','pressure','sugar','temperature','oxygen','weight']){
      if(!known(name))continue;const value=el('dd');
      if(FACTS.includes(name))own(value).textContent=data.facts[name];
      else for(const item of all(name).slice(0,5))value.append(own(el('span',[shown(item),meal(item),when(item.taken_at)].filter(Boolean).join(', '))));
      list.append(el('dt',t(NAMES[name])),value);
    }
  }
  const asText=()=>[...$('bodyCardList').querySelectorAll('dt')].map(name=>name.textContent+': '+[...name.nextElementSibling.childNodes].map(node=>node.textContent).join('; ')).join('\n');
  function present(){card();$('bodyCard').showModal();$('bodyCardTitle').focus()}
  $('bodyCardClose').onclick=()=>$('bodyCard').close();$('bodyCard').addEventListener('close',()=>$('bodyTitle').focus());
  $('bodyCardSend').onclick=async()=>{
    const text=asText();
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it. You can show the screen instead.'),'error')}
  };

  const value=field('input','bodyValue',{type:'number',inputMode:'decimal',step:'0.01',required:true}),second=field('input','bodySecond',{type:'number',inputMode:'numeric',step:'1',required:true}),food=field('select','bodyMeal'),group=field('select','bodyGroup'),text=field('input','bodyText',{maxLength:400,autocomplete:'off'});
  function phrase(){
    choices(food,['','fasting','after'],name=>t({'':'at any time',fasting:'before food',after:'after food'}[name]));choices(group,['',...GROUPS],name=>name||t('not known'));group.setAttribute('data-user-content','');
    text.placeholder=t({allergies:'penicillin, peanuts',conditions:'asthma',medicines:'names and doses'}[kind]||'');
    for(const [node,label] of [[value,NAMES[kind]],[second,'The second number'],[food,'When it was measured'],[group,'Blood group'],[text,NAMES[kind]]])node.setAttribute('aria-label',t(label));
    $('bodySheetTitle').textContent=t(NAMES[kind]);
    $('bodyPromise').textContent=t(FACTS.includes(kind)?'Leave it empty to remove it. This is not given to the AI.':'Swasthi keeps the number and does not judge it. Ask your doctor what it means for you.');
    sentence($('bodySentence'),{blood:'My blood group is {group}.',allergies:'My body does not accept {text}.',conditions:'I live with {text}.',medicines:'I take {text}.',pressure:'My blood pressure is {value} over {second}.',sugar:'My sugar is {value}, {food}.',weight:'I weigh {value} kg.',temperature:'My temperature is {value} degrees.',oxygen:'My oxygen is {value} percent.'}[kind],{value,second,food,group,text});
  }
  function write(name){
    kind=name;clientId=null;$('bodyError').textContent='';$('bodyForm').reset();phrase();
    if(kind==='blood')group.value=data.facts.blood||'';else if(FACTS.includes(kind))text.value=data.facts[kind]||'';
    $('bodySheet').showModal();($('bodySentence').querySelector('input')||group).focus();
  }
  sheet({dialog:$('bodySheet'),form:$('bodyForm'),error:$('bodyError'),close:$('bodyClose'),back:$('bodyTitle'),save:async()=>{
    clientId??=crypto.randomUUID();let saved={};
    if(FACTS.includes(kind))await api('/api/body/facts/'+kind,{method:'PUT',body:JSON.stringify({value:kind==='blood'?group.value:text.value})});
    else saved=await api('/api/body/readings',{method:'POST',body:JSON.stringify({kind,value:value.value,second:kind==='pressure'?second.value:null,meal:kind==='sugar'?food.value:'',client_id:clientId})});
    chosen=kind;settled=saved.id??null;$('bodySheet').close();await reload('body');$('bodyTitle').focus();
  }});
  watch($('bodySky'),$('bodyStage'),()=>render());
  window.SaathiBody={render};
})();
