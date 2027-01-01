/* Stories are told around a fire. Swasthi offers one question to ask someone you love; what they answer becomes an ember
   that rises and stays. Nothing here counts them, and nothing is ever missing: an unasked question is only a beginning. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,sheet,watch,small,focus,reload,beginning}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,reading=null,editing=null,open=false,shift=0,turn=0,fresh=null,clientId=null,draft=null,busy=false;
  const lang=()=>document.documentElement.lang||'en';
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(value));
  const spread=value=>{const x=Math.sin(value*12.9898)*43758.5453;return x-Math.floor(x)};
  const person=()=>data.people.length?data.people[turn%data.people.length]:null;
  const question=()=>beginning(person()||{id:0,asked:data.stories.map(item=>item.question)},shift);
  function read(item){reading=item;open=false;render();focus($('storiesTitle'),$('storiesSky'))}
  function ask(){reading=null;open=false;render();focus($('storiesTitle'),$('storiesSky'))}
  async function remove(item){
    if(!await confirmAction({title:t('Delete this story?'),message:t('It cannot be brought back. Share it first if someone else would want it.'),confirmLabel:t('Delete')}))return;
    await api('/api/stories/'+item.id,{method:'DELETE'});reading=null;await reload('stories');$('storiesTitle').focus();
  }
  async function share(item){
    const text=[item.question,item.words,item.who+', '+day(item.day)].filter(Boolean).join('\n\n');
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('Could not open sharing. Select the words and copy them instead.'),'error')}
  }
  function words(){
    const title=$('storiesTitle'),line=$('storiesSay'),told=$('storiesWords'),acts=$('storiesActs');acts.replaceChildren();title.removeAttribute('data-user-content');line.removeAttribute('data-user-content');
    $('storiesNew').hidden=told.hidden=!reading;title.classList.toggle('long',!!reading);
    if(reading){
      if(reading.question)own(title).textContent=reading.question;else say(title,'{name} told you this',{name:reading.who});
      own(line).textContent=reading.who+', '+day(reading.day);own(told).textContent=reading.words;
      acts.append(action('Share it',()=>share(reading),'sky-primary'),...more('storiesMore',reading.question||reading.who,open,()=>{open=!open;render()},[action('Edit',()=>write(reading)),action('Delete',()=>remove(reading))]));return;
    }
    const who=person(),now=question();title.textContent=t(now);
    if(fresh)line.textContent=t('It is kept. Here is another beginning, for another day.');else if(who)say(line,'A question for {name}, when you talk next.',{name:who.name});else line.textContent=t('Ask someone you love. Some things only they know.');
    if(who?.phone&&!fresh){const call=el('a',t('Call'),'sky-primary');call.href='tel:'+who.phone;call.setAttribute('aria-label',t('Call')+': '+who.name);acts.append(call)}
    acts.append(action('They told me',()=>write(null),who?.phone&&!fresh?'sky-secondary':'sky-primary'),action('Another question',()=>{shift++;fresh=null;words();draw()}));
    if(data.people.length>1)acts.append(action('Ask someone else',()=>{turn++;shift=0;fresh=null;words()}));
  }

  /** One flame: a leaf of fire that leans a little. */
  const flame=(x,y,wide,tall,lean)=>`M${x} ${y} C${x-wide*1.15} ${y-tall*.12} ${x-wide*.95} ${y-tall*.52} ${x-wide*.16+lean*.4} ${y-tall*.74} C${x-wide*.02+lean*.7} ${y-tall*.84} ${x+lean*.9} ${y-tall*.93} ${x+lean} ${y-tall} C${x+wide*.3+lean} ${y-tall*.74} ${x+wide*1.12} ${y-tall*.5} ${x+wide*.92} ${y-tall*.2} C${x+wide*.78} ${y-tall*.05} ${x+wide*.4} ${y} ${x} ${y}Z`;
  function scene(width,height){
    const phone=small(),cx=width/2,ground=height-(phone?40:54),size=phone?.86:1.15,reach=(phone?112:168),far=3000;
    // Two people sit close: one older, wrapped in a shawl, and one who listens. The fire lights the side that faces it.
    const elder=`<g transform="translate(${cx-reach} ${ground+8}) scale(${size})"><path fill="url(#fireLeft)" d="M-60 0 C-66 -34 -52 -74 -24 -90 C-27 -106 -19 -124 -1 -126 C17 -127 27 -113 25 -99 C24 -92 21 -88 17 -85 C38 -74 48 -50 51 -30 C62 -24 72 -14 70 -5 C69 0 62 0 55 0Z"/><path class="fold" d="M17 -85 C4 -76 -6 -56 -8 -30 M-24 -90 C-12 -88 4 -84 17 -85 M51 -30 C38 -26 24 -18 14 -6"/></g>`;
    const child=`<g transform="translate(${cx+reach*.94} ${ground+8}) scale(${-size*.78} ${size*.78})"><path fill="url(#fireLeft)" d="M-52 0 C-56 -30 -44 -62 -20 -76 C-31 -84 -33 -104 -19 -114 C-4 -124 20 -119 24 -101 C26 -90 20 -80 11 -76 C28 -68 36 -50 39 -34 C52 -34 62 -20 62 -6 C62 0 56 0 48 0Z"/><path class="fold" d="M39 -34 C26 -34 12 -26 4 -12"/></g>`;
    const logs=`<g transform="translate(${cx} ${ground+4}) scale(${size})"><path class="log" d="M-50 6 L38 -14 L42 -4 L-46 16Z"/><path class="log two" d="M50 6 L-38 -14 L-42 -4 L46 16Z"/><path class="coal" d="M-34 2 Q0 -12 34 2 Q0 10 -34 2Z"/></g>`;
    const fire=[[30,118,6,'outer'],[20,84,-4,'middle'],[10,50,3,'inner']].map(([w,h,lean,cls])=>`<path class="flame ${cls}" style="transform-origin:${cx}px ${ground}px" d="${flame(cx,ground,w*size,h*size,lean*size)}"/>`).join('');
    return {cx,top:ground-118*size,art:`<defs><radialGradient id="fireGlow"><stop stop-color="#ffb35c" stop-opacity=".58"/><stop offset=".4" stop-color="#e06a2a" stop-opacity=".2"/><stop offset="1" stop-color="#e06a2a" stop-opacity="0"/></radialGradient><linearGradient id="fireLeft"><stop offset=".3" stop-color="#1a1316"/><stop offset="1" stop-color="#8a4a2a"/></linearGradient></defs><path class="earth" d="M${-far} ${ground+4} Q${cx} ${ground-16} ${width+far} ${ground+4} V${height+400} H${-far}Z"/><circle class="glow" fill="url(#fireGlow)" cx="${cx}" cy="${ground-46*size}" r="${phone?230:360}"/>${elder}${child}${logs}${fire}`};
  }
  function draw(){
    if(!data)return;const stage=$('storiesStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const {cx,top,art}=scene(width,height),phone=small(),across=phone?3:Math.max(3,Math.min(4,Math.floor(width/140))),tall=phone?58:72,rows=Math.max(1,Math.floor((top-30)/tall)),room=rows*across,shown=data.stories.slice(0,room);
    if(reading&&!shown.some(item=>item.id===reading.id)){if(shown.length>=room)shown.pop();shown.push(reading)}
    const svg=$('storiesFire');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.innerHTML=art;
    // The newest ember has only just left the fire. Older ones have drifted higher and wider.
    lights($('storiesList'),shown.map((item,index)=>{
      const row=Math.floor(index/across),here=Math.min(across,shown.length-row*across),step=Math.min((width-20)/across,phone?118:128+row*10),w=step-8,x=cx+(index%across-(here-1)/2)*step+(spread(item.id)-.5)*Math.min(12,step*.1)+(row%2&&here<across?step*.18:0);
      return {key:item.id,w,x:Math.max(w/2+2,Math.min(width-w/2-2,x)),y:top-34-row*tall-14*spread(item.id*3.1),name:item.who,line:item.question||item.words.slice(0,80),chosen:item.id===reading?.id,cls:'ember'+(item.id===fresh?' rising':''),vars:{'--heat':Math.max(.45,1-row*.16).toFixed(2)}};
    }),key=>read(shown.find(item=>item.id===Number(key))));
  }
  function list(){
    const groups=new Map();for(const item of data.stories){if(!groups.has(item.who))groups.set(item.who,[]);groups.get(item.who).push(item)}
    $('storiesRows').replaceChildren(...[...groups].map(([name,items])=>{const box=el('section'),all=el('ul');box.append(own(el('h2',name)),all);for(const item of items){const entry=el('li'),row=el('button',null,'sky-row');row.type='button';row.dataset.story=item.id;row.append(own(el('b',item.question||item.words.slice(0,90))),el('span',day(item.day)));row.onclick=()=>{read(item);$('storiesSky').scrollIntoView()};entry.append(row);all.append(entry)}return box}));
    $('storiesBelow').hidden=!data.stories.length;$('storiesOlder').hidden=!data.more;
  }
  function render(value){if(value?.stories)data=value;if(!data)return;words();draw();list();phrase()}
  async function older(){const next=await api('/api/stories?after='+data.stories.at(-1).id);data={...data,stories:[...data.stories,...next.stories],more:next.more}}
  $('storiesOlder').onclick=async()=>{if(busy)return;busy=true;const count=data.stories.length;try{await older();list();draw();const last=data.stories[count];if(last)$('storiesRows').querySelector(`[data-story="${last.id}"]`)?.focus()}catch(error){toast(t(error.message),'error')}finally{busy=false}};
  /** The phone or computer makes the book itself, on paper or as a PDF, so nothing leaves this device. */
  $('storiesBook').onclick=async()=>{
    if(busy)return;busy=true;
    try{
      while(data.more)await older();list();document.querySelector('.story-book')?.remove();
      const book=own(el('article',null,'story-book')),groups=new Map();for(const item of [...data.stories].reverse()){if(!groups.has(item.who))groups.set(item.who,[]);groups.get(item.who).push(item)}
      book.append(el('h1',t('What they told me')));
      for(const [name,items] of groups){const part=el('section');part.append(el('h2',name));for(const item of items){const one=el('div');if(item.question)one.append(el('h3',item.question));one.append(el('p',item.words),el('small',day(item.day)));part.append(one)}book.append(part)}
      document.body.append(book);addEventListener('afterprint',()=>book.remove(),{once:true});print();
    }catch(error){toast(t(error.message),'error')}finally{busy=false}
  };

  const who=field('input','storyWho',{maxLength:80,required:true,autocomplete:'off'}),on=field('input','storyDay',{type:'date',required:true}),asked=field('textarea','storyAsked',{maxLength:200,rows:2}),told=field('textarea','storyTold',{maxLength:6000,rows:6,required:true}),names=field('datalist','storyNames');who.setAttribute('list','storyNames');
  function phrase(){
    who.placeholder=t('Grandmother');asked.placeholder=t('This can stay empty');told.placeholder=t('In their words, as you remember them');
    for(const [node,label] of [[who,'Who told you?'],[on,'When did they tell you?'],[asked,'What did you ask?'],[told,'What did they tell you?']])node.setAttribute('aria-label',t(label));
    sentence($('storySentence'),'{who} told me something on {day}. I had asked: {asked} They said: {told}',{day:on,who,asked,told});$('storySentence').append(names);names.replaceChildren(...data.people.map(item=>new Option(item.name,item.name)));
  }
  function write(item,name){
    editing=item?.id??null;clientId=null;$('storyError').textContent='';phrase();const today=window.SaathiClock.date();on.max=today;
    const start=item||(draft&&(!name||draft.who===name)?draft:{who:name||person()?.name||'',question:t(question()),words:'',day:today});
    who.value=start.who;asked.value=start.question;told.value=start.words;on.value=start.day;$('storySheet').showModal();(who.value?told:who).focus();
  }
  // Closing the sheet does not throw away a story that was half written.
  $('storySheet').addEventListener('close',()=>{draft=editing===null&&told.value.trim()?{who:who.value,question:asked.value,words:told.value,day:on.value}:null});
  sheet({dialog:$('storySheet'),form:$('storyForm'),error:$('storyError'),close:$('storyClose'),back:$('storiesTitle'),save:async()=>{
    clientId??=crypto.randomUUID();const values={who:who.value,question:asked.value,words:told.value,day:on.value},{story}=await api(editing?'/api/stories/'+editing:'/api/stories',{method:editing?'PUT':'POST',body:JSON.stringify(editing?values:{...values,client_id:clientId})});
    // A story heard today also means you talked today, so their light comes close without asking twice.
    if(!editing&&story.person_id&&story.day===window.SaathiClock.date())await api('/api/people/'+story.person_id+'/talk',{method:'POST',body:JSON.stringify({answer:'talked'})}).then(()=>state.loadedSections?.delete('people'),()=>{});
    reading=editing?story:null;fresh=editing?null:story.id;shift=0;told.value='';$('storySheet').close();await reload('stories');$('storiesTitle').focus();
  }});
  $('storiesNew').onclick=ask;
  watch($('storiesSky'),$('storiesStage'),()=>requestAnimationFrame(draw));
  window.SaathiStories={render,show:async id=>{read((await api('/api/stories/'+id)).story)},from:name=>{const index=data.people.findIndex(item=>item.name===name);if(index>=0)turn=index;reading=null;render();write(null,name)}};
})();
