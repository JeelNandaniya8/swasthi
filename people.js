/* Your people, as lights in your own sky. A light is near when you have talked recently and drifts away with the days.
   Swasthi says only what the person has noted. It never claims to know whether they talked. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,text,focus,reload,beginning}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,chosen=null,calling=null,returned=null,editing=null,clientId=null,open=false;
  const rhythm=days=>t({3:'every 3 days',7:'every week',14:'every 2 weeks',30:'every month',90:'every 3 months'}[days]||'every {count} days').replace('{count}',days);
  const lastTalk=person=>person.days<1?t('You talked today'):person.days===1?t('Last talk yesterday'):t('Last talk {count} days ago').replace('{count}',person.days);
  const born=person=>person.birthday_in===0&&!person.paused,soon=person=>person.paused||!(person.birthday_in>0&&person.birthday_in<8)?'':person.birthday_in===1?t('Birthday tomorrow'):t('Birthday in {count} days').replace('{count}',person.birthday_in);
  const find=id=>data.people.find(person=>person.id===id);
  async function answer(person,value){
    await api('/api/people/'+person.id+'/talk',{method:'POST',body:JSON.stringify({answer:value})});
    calling=null;returned=value==='talked'?person.id:null;chosen=value==='later'?null:person.id;await reload('people');
    if(value==='later')toast(t('All right. Swasthi will ask again in two days.'));$('peopleTitle').focus();
  }
  async function change(person,values){await api('/api/people/'+person.id,{method:'PATCH',body:JSON.stringify(values)});await reload('people');$('peopleTitle').focus()}
  async function remove(person){
    if(!await confirmAction({title:t('Remove this person?'),message:t('Their name, number and talks will be deleted from Swasthi. Stories they told you stay until you delete them.'),confirmLabel:t('Remove')}))return;
    await api('/api/people/'+person.id,{method:'DELETE'});chosen=null;await reload('people');$('peopleTitle').focus();
  }

  /* How far a light sits: just talked is near, time to talk is well out, and it never leaves the sky. */
  function distance(person){if(person.paused)return 1;const wait=person.days/person.every_days;return wait<=1?.3+.42*wait:Math.min(1,.72+.2*(wait-1))}
  function places(width,height){
    const people=[...data.people].sort((a,b)=>a.id-b.id),you={x:width/2,y:height-14},reachX=width/2-48,reachY=height-52,low=height-(width<500?142:176);
    const boxes=people.map((person,index)=>{
      const angle=people.length===1?1.25:Math.PI*(.93-.86*index/(people.length-1)),far=distance(person),w=Math.max(74,Math.min((width<340?92:width<500?112:150)*text(),person.name.length*(text()>1?16:11)));
      return {id:person.id,x:you.x+Math.cos(angle)*reachX*Math.min(1,.42+.62*far),y:you.y-Math.max(.34,Math.sin(angle))*reachY*far,w,far};
    });
    // Names must never cover each other or the person at the centre, so close lights step aside.
    const hold=box=>{box.x=Math.max(box.w/2+4,Math.min(width-box.w/2-4,box.x));box.y=Math.max(22,Math.min(low,box.y))};
    boxes.forEach(hold);
    for(let round=0;round<200;round++){
      let moved=false;
      for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
        const one=boxes[a],two=boxes[b],dx=two.x-one.x,dy=two.y-one.y,overX=(one.w+two.w)/2+8-Math.abs(dx),overY=78*text()-Math.abs(dy);if(overX<=0||overY<=0)continue;moved=true;
        if(overX<overY||round%3===2){const step=(overX/2+.5)*(dx<0?-1:1);one.x-=step;two.x+=step}else{const step=(overY/2+.5)*(dy<0?-1:1);one.y-=step;two.y+=step}
        hold(one);hold(two);
      }
      if(!moved)break;
    }
    // On a small screen a light that still touches another takes the nearest free place.
    const free=(box,x,y,others)=>others.every(other=>Math.abs(other.x-x)>=(other.w+box.w)/2+2||Math.abs(other.y-y)>=76*text());
    boxes.forEach((box,index)=>{
      const others=boxes.filter((_,place)=>place!==index);if(free(box,box.x,box.y,others))return;let best=null;
      for(let y=22;y<=low;y+=8)for(let x=box.w/2+4;x<=width-box.w/2-4;x+=8){const away=(x-box.x)**2+(y-box.y)**2;if((!best||away<best.away)&&free(box,x,y,others))best={x,y,away}}
      if(best){box.x=best.x;box.y=best.y}
    });
    return {you,spots:new Map(boxes.map(box=>[box.id,box]))};
  }
  function show(id){chosen=Number(id);returned=null;calling=null;open=false;render();focus($('peopleTitle'),$('peopleSky'))}
  function draw(selected){
    const stage=$('peopleStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const {you,spots}=places(width,height);
    lights($('peopleList'),data.people.map(person=>{
      const spot=spots.get(person.id),near=person.paused?0:born(person)?1:Math.max(0,1-(spot.far-.3)/.6);
      return {...spot,key:person.id,name:person.name,line:person.paused?t('Not asking'):born(person)?t('Birthday'):person.days<1?t('Today'):t(person.days===1?'1 day':'{count} days').replace('{count}',person.days),chosen:person.id===selected?.id,cls:(person.paused?'resting':'')+(person.due?' waiting':''),vars:{'--near':near.toFixed(2)}};
    }),show);
    const sky=$('peopleSky'),edge=sky.getBoundingClientRect(),box=stage.getBoundingClientRect();sky.style.setProperty('--you',(box.left-edge.left+you.x).toFixed(1)+'px');
    // One thread joins you to the person in question.
    const thread=$('peopleThread'),spot=selected&&spots.get(selected.id);thread.setAttribute('viewBox',`0 0 ${width} ${height}`);
    thread.innerHTML=spot?`<path class="thread" pathLength="1" d="M${you.x} ${you.y-30} Q${(you.x+(spot.x-you.x)*.1-26).toFixed(1)} ${(spot.y+(you.y-spot.y)*.5).toFixed(1)} ${spot.x.toFixed(1)} ${(spot.y+64).toFixed(1)}"/>`:'';
  }
  function words(person){
    const title=$('peopleTitle'),line=$('peopleSay'),acts=$('peopleActs');acts.replaceChildren();$('peopleAsk').replaceChildren();line.removeAttribute('data-user-content');
    if(!data.people.length){title.textContent=t('Who do you want to keep close?');line.textContent=t('Add one person. Their light comes closer each time you talk.');acts.append(action('Add someone',()=>write(null),'sky-primary'));return}
    if(!person){title.textContent=t('Everyone you chose is close.');line.textContent=t('The closer the light, the more recently you talked.');return}
    const name=person.name;
    if(calling===person.id){
      say(title,'Did you talk to {name}?',{name});line.textContent=t('Only you know. Swasthi just remembers.');
      acts.append(action('Yes, we talked',()=>answer(person,'talked'),'sky-primary'),action('Not yet',()=>{calling=null;render()},'sky-secondary'));return;
    }
    if(returned===person.id)say(title,'{name} is close again.',{name});else if(born(person))say(title,'It is {name}’s birthday today.',{name});else if(person.due)say(title,'Hear {name}’s voice today?',{name});else title.replaceChildren(own(el('span',name)));
    own(line).textContent=person.paused?t('Not asking about them'):[soon(person),lastTalk(person),rhythm(person.every_days)].filter(Boolean).join(', ');
    // The hardest part of a call is how to begin, so one question waits beside the name.
    if(person.due&&!person.paused)say($('peopleAsk'),'If you want a beginning, ask: {question}',{question:document.createTextNode(t(beginning(person)))});
    if(returned===person.id)acts.append(action('Keep what they told you',async()=>{openView('stories');await loadViewSections('stories');window.SaathiStories?.from(name)},'sky-primary'));
    if(person.phone&&returned!==person.id){const call=el('a',t('Call'),'sky-primary');call.href='tel:'+person.phone;call.setAttribute('aria-label',t('Call')+': '+name);call.onclick=()=>{calling=person.id;setTimeout(render,800)};acts.append(call)}
    // A message is made ready. Nothing leaves this phone until the person sends it from their own app.
    if(returned!==person.id)acts.append(action('Write to them',()=>letter(person),born(person)&&!person.phone?'sky-primary':'sky-secondary'));
    if(!person.talked_today)acts.append(action('We talked',()=>answer(person,'talked'),person.phone?'sky-secondary':'sky-primary'));else acts.append(action('Undo',()=>answer(person,'undo')));
    if(person.due)acts.append(action('Not today',()=>answer(person,'later')));
    acts.append(...more('peopleMore',name,open,()=>{open=!open;render()},[action('Edit',()=>write(person)),action(person.paused?'Ask again':'Stop asking',()=>change(person,{paused:!person.paused})),action('Remove',()=>remove(person))]));
  }
  const pen=$('letterWords'),number=phone=>{const plain=phone.replace(/[^\d+]/g,'').replace(/^00/,'+');return plain.startsWith('+')?plain.slice(1):/^0?[6-9]\d{9}$/.test(plain)?'91'+plain.slice(-10):''};
  function letter(person){
    const own=born(person),texts=own?['Happy birthday, {name}! May this year bring you good health and much joy.','{name}, happy birthday! I am thinking of you today.','Happy birthday, {name}! When shall we meet?']:['{name}, I was thinking of you. How are you?','{name}, we have not talked for many days. Is everything all right?','{name}, shall we talk this evening? I want to hear your voice.'];
    let turn=0;const fill=()=>{pen.value=t(texts[turn%texts.length]).replace('{name}',person.name)},ways=$('letterWays'),link=(label,href,cls)=>{const way=el('a',t(label),cls);way.onclick=()=>{way.href=href();setTimeout(()=>$('letterSheet').close(),600)};way.href=href();way.rel='noopener';return way},said=()=>encodeURIComponent(pen.value.trim()),to=person.phone&&number(person.phone);
    fill();$('letterTitle').textContent=t('A message for {name}').replace('{name}',person.name);ways.replaceChildren();
    if(to){const chat=link('Open WhatsApp',()=>'https://wa.me/'+to+'?text='+said(),'sky-primary');chat.target='_blank';ways.append(chat)}
    if(person.phone)ways.append(link('Text message',()=>'sms:'+person.phone.replace(/[^\d+]/g,'')+'?&body='+said(),to?'sky-secondary':'sky-primary'));
    ways.append(action(navigator.share?'Send another way':'Copy it',async()=>{const text=pen.value.trim();try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}$('letterSheet').close()}catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it.'),'error')}},person.phone?'sky-link':'sky-primary'),action('Other words',()=>{turn++;fill();pen.focus()}));
    $('letterSheet').showModal();pen.focus({preventScroll:true});
  }
  $('letterClose').onclick=()=>$('letterSheet').close();$('letterSheet').addEventListener('close',()=>$('peopleTitle').focus());
  function render(value){
    if(value?.people){data=value;state.loadedSections?.delete('stories')}if(!data)return;
    if(chosen!==null&&!find(chosen))chosen=null;
    const person=chosen!==null?find(chosen):data.people.find(item=>item.due)||null;
    $('peopleAdd').hidden=!data.people.length;$('peopleSky').style.setProperty('--crowd',data.people.length);words(person);draw(person);phrase();
  }

  /* Adding someone is one sentence, said the way a person would say it. */
  const name=field('input','personName',{maxLength:80,required:true,autocomplete:'off'}),every=field('select','personEvery'),since=field('input','personSince',{type:'date',required:true}),phone=field('input','personPhone',{type:'tel',maxLength:24,autocomplete:'off'}),month=field('select','personMonth'),date=field('select','personDay');
  const pad=value=>String(value).padStart(2,'0'),monthName=value=>new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{month:'long',timeZone:'UTC'}).format(Date.UTC(2024,value-1,1));
  // Only a day and a month. The day appears once there is a month to hold it.
  function calendar(value){
    const wanted=value===undefined?[month.value,date.value]:value?value.split('-'):['',''];
    month.replaceChildren(new Option(t('if you want'),''),...Array.from({length:12},(_,index)=>new Option(monthName(index+1),pad(index+1))));month.value=wanted[0];
    const last=month.value?new Date(Date.UTC(2024,Number(month.value),0)).getUTCDate():0;date.hidden=!last;
    date.replaceChildren(...Array.from({length:last},(_,index)=>new Option(index+1,pad(index+1))));if(last)date.value=pad(Math.min(Number(wanted[1])||1,last));
  }
  month.onchange=()=>calendar();
  function phrase(){
    name.placeholder=t('Grandmother');phone.placeholder=t('if you want');choices(every,[3,7,14,30,90],value=>rhythm(Number(value)));
    for(const [node,label] of [[name,'Name'],[every,'How often do you want to talk?'],[since,'When did you last talk?'],[phone,'Phone number'],[month,'Month of their birthday'],[date,'Day of their birthday']])node.setAttribute('aria-label',t(label));
    sentence($('personSentence'),'I want to talk to {name} {every}. We last talked on {since}. Their number is {phone}. Their birthday is {day} {month}.',{name,every,since,phone,day:date,month});if(!$('personSheet').open)calendar(null);else calendar();
  }
  function write(person){
    editing=person?.id??null;clientId=null;$('personError').textContent='';name.value=person?.name||'';phone.value=person?.phone||'';phrase();choices(every,[person?.every_days||7],value=>rhythm(Number(value)));
    every.value=person?.every_days||7;since.max=data.today;since.value=person?.since||data.today;calendar(person?.birthday||null);$('personSave').textContent=t(person?'Save changes':'Add to my sky');$('personSheet').showModal();name.focus();
  }
  $('peopleAdd').onclick=()=>write(null);
  sheet({dialog:$('personSheet'),form:$('personForm'),error:$('personError'),close:$('personClose'),back:$('peopleAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const person={name:name.value,phone:phone.value,every_days:Number(every.value),since:since.value,birthday:month.value?month.value+'-'+date.value:null};
    const saved=await api(editing?'/api/people/'+editing:'/api/people',{method:editing?'PATCH':'POST',body:JSON.stringify(editing?person:{...person,client_id:clientId})});
    chosen=saved.person?.id??null;returned=null;open=false;$('personSheet').close();await reload('people');$('peopleTitle').focus();
  }});
  // Choosing a contact is offered only where the phone's own picker exists, and only shares the one chosen.
  if('contacts'in navigator&&'ContactsManager'in window){const pick=$('personPick');pick.hidden=false;pick.onclick=async()=>{try{const [contact]=await navigator.contacts.select(['name','tel']);if(contact){name.value=contact.name?.[0]||'';phone.value=contact.tel?.[0]||''}}catch(error){$('personError').textContent=t('Could not open your contacts.')}}}
  watch($('peopleSky'),$('peopleStage'),()=>render());
  window.SaathiPeople={render,show};
})();
