/* Two homes on dark hills. A window is lit only by the person inside, and a dark one never means that something is wrong. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload,health}=window.SaathiSky,$=id=>document.getElementById(id);
  const SHARES=['light','bills','home','supplies','bring','health'];
  let data=null,chosen=null,open=false,editing=null,shared=null,asking=0;const brought=new Set();
  const lang=()=>document.documentElement.lang||'en',zone=()=>window.SaathiClock.zone?.()||undefined;
  const format=(value,options)=>window.SaathiClock.say(value,options,zone());
  const find=id=>data.people.find(person=>person.id===id),close=()=>data.people.filter(person=>person.state==='close'),called=person=>person.name||person.email;
  const watching=()=>close().filter(person=>person.mine.light).length;
  const lit=light=>Boolean(light&&light.days===0);
  function when(light){return light.days===0?format(light.at,{hour:'numeric',minute:'2-digit'}):light.days===1?t('yesterday'):format(light.at,{day:'numeric',month:'long'})}
  const pick=id=>{chosen=id;open=false;render();focus($('familyTitle'),$('familySky'))};
  async function again(){await reload('family');$('familyTitle').focus()}

  function draw(){
    const stage=$('familyStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,people=data.people.slice(0,12),across=phone?3:4,rows=Math.ceil(people.length/across),front=height-(phone?96:104),top=phone?84:120,step=rows>1?Math.min((front-top-(phone?104:120))/(rows-1),150):0,w=phone?108:150,tall=phone?48:62;
    // The land is one soft wave for each row, so a house always stands on the ground beneath it.
    const crest=(row,x)=>Math.sin(x/width*2.4+row*2.2)*(phone?9:18),base=row=>row===rows?front:rows>1?top+step*row:Math.max(top,front*.46),spots=[];
    people.forEach((person,n)=>{
      const row=Math.floor(n/across),line=Math.min(across,people.length-row*across),index=n%across,x=Math.max(w/2,Math.min(width-w/2,(index+.5+(line===1&&!phone?-.2:0))/line*width));
      const state=person.state==='asked'?t('Would like to join'):person.state==='invited'?t('Not here yet'):person.thought?t('Is thinking of you'):person.light?(lit(person.light)?t('Well today'):when(person.light)):'';
      spots.push({key:person.id,x,y:base(row)+crest(row,x)+25-tall,w:Math.min(w,width/line-6),name:called(person),line:state,chosen:person.id===chosen,cls:'hearth'+(person.state==='invited'?' away':'')+(person.thought||person.state==='asked'?' waiting':''),vars:{'--near':(person.thought||lit(person.light)?1:person.light?.days===1?.45:.08).toFixed(2)}});
    });
    spots.push({key:'me',x:width/2,y:front+crest(rows,width/2)+25-(phone?66:84),w:phone?150:200,name:t('Your home'),line:lit(data.light)?t('Your light is on'):'',chosen:chosen===null,cls:'hearth mine',vars:{'--near':lit(data.light)?'1':'.08'}});
    lights($('familyList'),spots,key=>pick(key==='me'?null:Number(key)));
    const svg=$('familyHills');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    svg.innerHTML=Array.from({length:rows+1},(_,row)=>{let edge='';for(let x=-1600;x<=width+1600;x+=20)edge+=`L${x} ${(base(row)+crest(row,x)).toFixed(1)}`;return `<path style="--depth:${((row+1)/(rows+1)).toFixed(2)}" d="M-1600 ${height+400} ${edge} V${height+400} Z"/>`}).join('');
  }
  async function light(words=''){await api('/api/family/light',{method:'PUT',body:JSON.stringify({words})});chosen=null;await again()}
  async function remove(person){
    if(!await confirmAction({title:t(person.state==='close'?'Stop sharing with them?':'Take back the invitation?'),message:t(person.state==='close'?'You will no longer see each other here. They are not told.':'They will no longer find it here.'),confirmLabel:t('Remove')}))return;
    await api('/api/family/'+person.id,{method:'DELETE'});chosen=null;await again();
  }
  /* The invitation speaks the language of the person who will read it, whatever language is used here. */
  const ASK={
    en: "I would like us to keep a light on for each other. Join me on Swasthi with this email: {email}",
    gu: "ચાલો, એકબીજા માટે એક દીવો ચાલુ રાખીએ. આ ઈમેલથી Swasthi પર મારી સાથે જોડાઓ: {email}",
    hi: "चलिए, एक-दूसरे के लिए एक दीया जलता रखें। इस ईमेल से Swasthi पर मेरे साथ जुड़ें: {email}"
  };
  const tongue=field('select','familyTongue'),opens=field('select','familyOpens');let asked=null;
  choices(tongue,['en','gu','hi'],value=>({en:'English',gu:'ગુજરાતી',hi:'हिन्दी'})[value]);tongue.setAttribute('data-user-content','');
  const invitation=()=>ASK[tongue.value].replace('{email}',asked.email);
  const doorway=()=>location.origin+'/account?'+new URLSearchParams({tab:'signup',lang:tongue.value,...(opens.value==='simple'&&{view:'simple'}),next:'/dashboard#family'});
  function read(){const note=$('familyTellWords');note.lang=tongue.value;note.textContent=invitation()}
  function tell(person){
    asked=person;tongue.value=lang();opens.setAttribute('aria-label',t('How Swasthi opens for them'));tongue.setAttribute('aria-label',t('Their language'));
    choices(opens,['simple','full'],value=>t(value==='simple'?'large, calm letters':'everything at once'));opens.value='simple';
    sentence($('familyTellLine'),'Write to them in {language}. For them, Swasthi opens with {view}.',{language:tongue,view:opens});$('familyTellError').textContent='';read();$('familyTellSheet').showModal();tongue.focus();
  }
  tongue.onchange=read;
  function words(person){
    const title=$('familyTitle'),line=$('familySay'),acts=$('familyActs');acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    const see=()=>action('What they see',()=>write(person)),drop=()=>action('Remove',()=>remove(person));
    if(!person){
      if(!data.people.length){title.textContent=t('A light for the people at home.');line.textContent=t('Each of you chooses what the other can see, and can stop at any time.');acts.append(action('Ask someone',()=>write(null),'sky-primary'));return}
      const seen=watching(),who=t(seen===0?'Nobody can see it yet. Press a home to choose.':seen===1?'One person can see it.':'{count} people can see it.').replace('{count}',seen);
      if(lit(data.light)){
        title.textContent=t('Your light is on.');if(data.light.words)own(line).textContent='“'+data.light.words+'” '+who;else line.textContent=who;
        acts.append(action(data.light.words?'Change the words':'Add a few words',()=>speak(),'sky-secondary'),action('Put it out',async()=>{await api('/api/family/light',{method:'DELETE'});await again()}));
      }else{title.textContent=t('Are you well today?');line.textContent=seen?t('One press lights your window, so nobody has to wonder.'):who;acts.append(action('I am well',()=>light(),'sky-primary'))}
      return;
    }
    const name=called(person);
    if(person.state==='asked'){
      say(title,'{name} would like to keep a light on with you.',{name});own(line).textContent=person.email;
      acts.append(action('Choose what they see',()=>write(person),'sky-primary'),action('Not now',async()=>{await api('/api/family/'+person.id,{method:'DELETE'});chosen=null;await again()}));return;
    }
    if(person.state==='invited'){
      say(title,'{name} is not here yet.',{name});line.textContent=t('Swasthi does not write to them. Tell them yourself, in your own way.');
      acts.append(action('Tell them',()=>tell(person),'sky-primary'),see(),drop());return;
    }
    if(person.thought)say(title,'{name} is thinking of you.',{name});else own(title).textContent=name;
    if(person.light)own(line).textContent=lit(person.light)?t('Well today, {time}.').replace('{time}',when(person.light))+(person.light.words?' “'+person.light.words+'”':''):t('Their light was last on {day}. A dark window only means it was not pressed.').replace('{day}',when(person.light));
    else line.textContent=t(person.sent_today?'They will see that you thought of them.':Object.values(person.theirs).some(Boolean)?'What they chose to share is below.':'They have not shared anything yet, and that is fine.');
    if(person.sent_today)acts.append(action('What they see',()=>write(person),'sky-secondary'));else acts.append(action('Thinking of you',async()=>{await api('/api/family/'+person.id+'/thought',{method:'POST'});toast(t('They will see that you thought of them.'),'success');await again()},'sky-primary'));
    acts.append(...more('familyMore',name,open,()=>{open=!open;render()},person.sent_today?[drop()]:[see(),drop()]));
  }
  /* What the other person has switched on, read fresh each time their home is opened. */
  async function look(person){
    const box=$('familyShared'),key=person?.state==='close'&&SHARES.slice(1).some(name=>person.theirs[name])?person.id:null;
    if(key===null){shared=null;box.hidden=true;return}
    if(shared?.id===key){show();return}
    box.hidden=true;const mine=++asking;try{const found=await api('/api/family/'+key+'/shared');if(mine!==asking)return;shared={id:key,found};show()}catch(error){if(mine===asking)toast(t(error.message),'error')}
  }
  function show(){
    const {bills=[],home=[],supplies=[],bring=[],health:body}=shared.found,box=$('familyShared'),near=(days,day)=>days===null?'':days<0?t('Waiting since {date}').replace('{date}',plain(day)):days===0?t('Today'):days===1?t('Tomorrow'):plain(day),rows=[];
    const plain=day=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(day)),part=(label,items)=>{if(items.length)rows.push(el('h3',t(label)),...items)},row=(name,...facts)=>{const line=el('div',null,'sky-row');line.append(name,own(el('span',facts.filter(Boolean).join(', '))));return line};
    part('Bills that are coming',bills.map(item=>row(own(el('b',item.title)),near(item.days,item.day))));
    part('Things at home',home.map(item=>row(own(el('b',item.title)),item.place,near(item.days,item.day))));
    part('What is running out',supplies.map(item=>{
      const name=called(find(shared.id)),line=row(own(el('b',item.title)),item.days<0?t('Should have run out by now'):item.days===0?t('Runs out today'):item.days===1?t('Runs out tomorrow'):t('Enough until {day}').replace('{day}',plain(item.day)));
      // Whoever lives near can take it on. It goes into their own Planner, and the other home is not told.
      if(item.days<=7)line.append(action('I will bring it',async()=>{const due=new Date(Math.max(Date.now()+36e5,Date.parse(item.day+'T12:00:00Z'))).toISOString();await api('/api/tasks',{method:'POST',body:JSON.stringify({title:t('Bring {title} for {name}').replace('{title}',()=>item.title).replace('{name}',()=>name).slice(0,180),due_at:due,priority:'medium'})});state.loadedSections?.delete('tasks');state.loadedSections?.delete('today');brought.add(item.id);toast(t('It is in your Planner.'),'success');show()}));
      if(brought.has(item.id))line.lastChild.replaceWith(el('span',t('It is in your Planner.')));return line;
    }));
    // What is needed from the market. Whoever is at the shop marks it, and it goes off the list at home too.
    part('What to bring',bring.map(item=>{
      const line=row(own(el('b',item.name)),item.amount),turn=on=>async()=>{await api('/api/bring/'+item.id+'/brought',{method:'POST',body:JSON.stringify({brought:on})});item.done=on;show()};
      if(item.done)line.append(el('span',t('Brought')),action('Undo',turn(false)));else line.append(action('I have brought it',turn(true)));return line;
    }));
    if(body)part('Health card',Object.keys(health.names).flatMap(name=>{const reading=body.readings.find(item=>item.kind===name),value=body.facts[name]||(reading&&[health.shown(reading),health.meal(reading),format(reading.taken_at,{day:'numeric',month:'long'})].filter(Boolean).join(', '));return value?[row(el('b',t(health.names[name])),value)]:[]}));
    if(!rows.length)rows.push(el('p',t('Nothing here yet.'),'family-quiet'));
    $('familyRows').replaceChildren(...rows);box.hidden=false;
  }
  function render(value){
    if(value?.people){data=value;shared=null;if(chosen===null&&!open){const first=data.people.find(person=>person.thought)||data.people.find(person=>person.state==='asked');if(first&&!$('familySheet').open)chosen=first.id}}
    if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;
    const person=chosen===null?null:find(chosen);$('familyAdd').hidden=!data.people.length||data.people.length>=12;words(person);draw();look(person);phrase();
    if(person?.thought&&!person.seen&&$('familyStage').clientWidth){person.seen=true;api('/api/family/'+person.id+'/seen',{method:'POST'}).then(()=>state.loadedSections?.delete('today')).catch(()=>{person.seen=false})}
  }

  const email=field('input','familyEmail',{type:'email',maxLength:200,required:true,autocomplete:'off'}),words_=field('input','familyWords',{maxLength:120,autocomplete:'off'});
  function phrase(){
    email.placeholder='name@example.com';email.setAttribute('aria-label',t('Their email'));words_.placeholder=t('Exam went fine, eating now');words_.setAttribute('aria-label',t('A few words'));
    sentence($('familyWordsLine'),'I am well. {words}',{words:words_});
  }
  function write(person){
    editing=person?.id??null;$('familyError').textContent='';$('familyForm').reset();const line=$('familySentence');delete line.dataset.said;
    if(person)say(line,'{name} can see',{name:called(person)});else say(line,'I would like {email} to join me. They can see',{email});
    email.disabled=Boolean(person);for(const name of SHARES)$('share-'+name).checked=Boolean(person?.mine[name]);
    $('familySave').textContent=t(person?.state==='asked'?'Join and share this':person?'Save':'Ask them');$('familySheet').showModal();(person?$('share-light'):email).focus();
  }
  function speak(){$('familyWordsError').textContent='';phrase();words_.value=data.light?.words||'';$('familyWordsSheet').showModal();words_.focus()}
  sheet({dialog:$('familySheet'),form:$('familyForm'),error:$('familyError'),close:$('familyClose'),back:$('familyAdd'),save:async()=>{
    const share=Object.fromEntries(SHARES.map(name=>[name,$('share-'+name).checked]));
    if(editing)await api('/api/family/'+editing,{method:'PUT',body:JSON.stringify({share})});
    else{const saved=await api('/api/family',{method:'POST',body:JSON.stringify({email:email.value,share})});editing=saved.id??null;if(saved.waiting)toast(t('They had already asked you. You only need to answer.'))}
    chosen=editing;open=false;$('familySheet').close();await again();
  }});
  sheet({dialog:$('familyWordsSheet'),form:$('familyWordsForm'),error:$('familyWordsError'),close:$('familyWordsClose'),back:$('familyAdd'),save:async()=>{
    await api('/api/family/light',{method:'PUT',body:JSON.stringify({words:words_.value})});chosen=null;$('familyWordsSheet').close();await again();
  }});
  sheet({dialog:$('familyTellSheet'),form:$('familyTellForm'),error:$('familyTellError'),close:$('familyTellClose'),back:$('familyAdd'),save:async()=>{
    const text=invitation()+'\n'+doorway();
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){throw new Error(error.name==='AbortError'?'':'This phone could not share it.')}
    $('familyTellSheet').close();$('familyTitle').focus({preventScroll:true});
  }});
  $('familyAdd').onclick=()=>write(null);
  watch($('familySky'),$('familyStage'),()=>render());
  window.SaathiFamily={render,show:id=>{if(data&&find(id))pick(id);else chosen=id}};
})();
