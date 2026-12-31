/* Study: a path up a night mountain. Each subject is a lamp on it, and what is slipping away comes back one question at a time. */
(function(){
  'use strict';
  const {t,el,own,action,more,lights,sentence,field,choices,sheet,watch,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  const KINDS={note:'Note',conversation:'Chat',attachment:'Photo or PDF',test:'Mock test',mindmap:'Mindmap'};
  let data=null,chosen=null,open=false,card=null,shown=false,things=null,asking=0,editing=null;
  const lang=()=>document.documentElement.lang||'en',zone=()=>window.SaathiClock.zone?.()||undefined;
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:zone(),weekday:'long',day:'numeric',month:'long'}).format(new Date(value));
  const find=id=>data.spaces.find(space=>space.id===id),send=(path,method,body)=>api(path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const kept=count=>!count?t('Empty for now'):t(count===1?'One thing kept':'{count} things kept').replace('{count}',count);
  async function again(){await reload('study');$('studyTitle').focus()}

  function draw(){
    const stage=$('studyStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,foot=height-(phone?104:112),top=phone?92:128,w=Math.min(phone?132:176,width/2-8);
    // The fuller a subject, the higher its lamp stands on the path.
    let spaces=[...data.spaces].sort((a,b)=>a.item_count-b.item_count||a.id-b.id);const most=Math.max(1,Math.floor((foot-top-20)/94)+1);
    if(spaces.length>most){const mine=find(chosen);spaces=spaces.slice(-most);if(mine&&!spaces.includes(mine))spaces[0]=mine}
    const step=Math.min(130,(foot-top-20)/Math.max(1,spaces.length-1)),side=n=>width/2+(n%2?1:-1)*(width/2-w/2-4)*(1-.66*n/Math.max(3,spaces.length)),spots=spaces.map((space,n)=>({space,x:side(n),y:foot-20-step*n}));
    lights($('studyList'),spots.map(({space,x,y})=>({key:space.id,x,y,w,name:space.name,line:kept(space.item_count),chosen:space.id===chosen,cls:'beacon',vars:{'--near':Math.min(1,.35+space.item_count/12).toFixed(2)}})),pick);
    const turns=spots.length?spots:[0,1,2,3].map(n=>({x:side(n),y:foot-20-(foot-top)/4*n})),peak={x:width*.54,y:Math.min(28,top-64)};
    let path=`M${width*.5} ${height+60}`,last={x:width*.5,y:height+60};for(const next of [...turns,peak]){const middle=(last.y+next.y)/2;path+=` C${last.x.toFixed(0)} ${middle.toFixed(0)} ${next.x.toFixed(0)} ${middle.toFixed(0)} ${next.x.toFixed(0)} ${next.y.toFixed(0)}`;last=next}
    const slope=height-peak.y,ridge=(x,y,wide,rough)=>{const left=[],right=[];for(let n=0;n<=14;n++){const down=n/14,jag=n?((Math.sin(n*12.9+rough)*43758.5)%1)*26:0;left.unshift(`${(x-wide*down+jag).toFixed(0)} ${(y+(height+80-y)*down).toFixed(0)}`);right.push(`${(x+wide*down**1.06-jag).toFixed(0)} ${(y+(height+80-y)*down).toFixed(0)}`)}return 'M'+left.concat(right).join(' L')+'Z'};
    const lines=$('studyMountain');lines.setAttribute('viewBox',`0 0 ${width} ${height}`);lines.innerHTML=`<path class="far" d="${ridge(width*.02,peak.y+slope*.3,slope*.95,3)}"/><path class="far" d="${ridge(width*1.12,peak.y+slope*.22,slope*1.05,7)}"/><path class="near" d="${ridge(peak.x,peak.y,Math.max(width*.86,slope*.98),1)}"/><path class="trail" d="${path}"/>`;
  }
  const pick=async id=>{chosen=id;open=false;card=null;things=null;render();focus($('studyTitle'),$('studySky'));if(id!==null)await inside()};
  async function inside(){
    const mine=++asking,id=chosen,box=$('studyThings');
    try{const found=await api('/api/subject-spaces/'+id+'/items');if(mine===asking&&chosen===id){things=found.items;list()}}
    catch(error){if(mine===asking&&chosen===id){box.hidden=false;box.replaceChildren(el('p',t(error.message)),action('Try again',inside))}}
  }
  function visit(item){
    if(item.kind==='note')return window.SaathiWorkspace.openNote(item.resource_id);if(item.kind==='conversation'){location.href='/chat?conversation='+item.resource_id;return}
    if(item.kind==='attachment'){window.open('/api/attachments/'+item.resource_id,'_blank','noopener,noreferrer');return}
    if(item.kind==='test'){openView('mocktests');return quickStartFromHistory({id:item.resource_id,title:item.title,topic:item.title})}
    openView('mindmaps');return loadSavedMindmap(item.resource_id);
  }
  function list(){
    const box=$('studyThings'),space=find(chosen);box.hidden=!space||!things;if(box.hidden)return;
    box.replaceChildren(own(el('h2',space.name)),...(things.length?things.map(item=>{
      const row=el('div',null,'sky-row'),name=el('button',null,'sky-link study-thing');name.type='button';name.append(own(el('b',item.title||t('Untitled'))));name.onclick=()=>visit(item);
      const drop=action('Take out',async()=>{await send('/api/subject-spaces/'+space.id+'/items/'+item.id,'DELETE');await again();await inside()});drop.setAttribute('aria-label',t('Take out')+': '+(item.title||t('Untitled')));row.append(name,el('span',t(KINDS[item.kind])),drop);return row;
    }):[el('p',t('Nothing is kept here yet. Add a note, a chat, a photo, a PDF, a test or a map you already saved.'))]));
  }
  async function answer(body){await send('/api/revision/'+card.id,'PATCH',{version:card.version,...body});shown=false;await reload('study');card=data.items[0]||null;words();$('studyTitle').focus()}
  function words(){
    const title=$('studyTitle'),line=$('studySay'),acts=$('studyActs'),space=find(chosen);acts.replaceChildren();title.classList.toggle('study-question',Boolean(card));for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(card){
      own(title).textContent=card.front;own(line).textContent=shown?card.back:card.topic;line.classList.toggle('study-answer',shown);
      if(!shown)acts.append(action('Show the answer',()=>{shown=true;words();line.focus()},'sky-primary'),action('Enough for now',()=>pick(null)));
      else acts.append(action('I knew it',()=>answer({rating:'good'}),'sky-primary'),action('It was hard',()=>answer({rating:'hard'}),'sky-secondary'),action('Not yet',()=>answer({rating:'again'}),'sky-secondary'),action('Stop asking this',()=>answer({pause:true})));
      return;
    }
    line.classList.remove('study-answer');
    if(space){
      own(title).textContent=space.name;line.textContent=space.item_count?kept(space.item_count)+'.':t('Its lamp is lit. Nothing is kept here yet.');
      acts.append(action('Keep something here',()=>gather(),'sky-primary'),...more('studyMore',space.name,open,()=>{open=!open;words()},[action('Rename',()=>name(space)),action('Remove',()=>remove(space)),action('The whole path',()=>pick(null))]));return;
    }
    title.textContent=t('What do you want to understand?');
    if(data.due){line.textContent=t(data.due===1?'One thing is slipping away. A minute brings it back.':'{count} things are slipping away. Bring them back one at a time.').replace('{count}',data.due);acts.append(action('Bring one back',()=>{card=data.items[0];shown=false;words();focus($('studyTitle'),$('studySky'))},'sky-primary'))}
    else{line.textContent=data.next_at?t('Nothing is slipping away. The next look is on {day}.').replace('{day}',day(data.next_at)):t('Test yourself, and whatever you miss will come back here when it is time.');acts.append(action('Test yourself',()=>openView('mocktests'),'sky-primary'))}
    acts.append(action('New subject',()=>name(null)));
  }
  async function remove(space){
    if(!await confirmAction({title:t('Remove this subject?'),message:t('Only the lamp goes. Your chats, notes, files and tests stay saved.'),confirmLabel:t('Remove')}))return;
    await send('/api/subject-spaces/'+space.id,'DELETE');chosen=null;things=null;await again();
  }
  function render(value){if(value?.items){data=value;if(chosen!==null&&!find(chosen)){chosen=null;things=null}}if(!data)return;words();draw();list();phrase()}

  const called=field('input','studyName',{maxLength:80,required:true,autocomplete:'off'}),kind=field('select','studyKind'),search=field('input','studySearch',{maxLength:100,type:'search',autocomplete:'off'});
  function phrase(){
    called.placeholder=t('Biology');called.setAttribute('aria-label',t('Subject'));sentence($('studyNameSentence'),'I am learning {subject}.',{subject:called});
    choices(kind,Object.keys(KINDS),value=>t({note:'a note',conversation:'a chat',attachment:'a photo or PDF',test:'a mock test',mindmap:'a mindmap'}[value]));kind.setAttribute('aria-label',t('What to look for'));search.placeholder=t('any name');search.setAttribute('aria-label',t('Name'));
    sentence($('studyFindSentence'),'Find {kind} called {name}.',{kind,name:search});
  }
  function name(space){editing=space;$('studyNameError').textContent='';called.value=space?.name||'';$('studyNameSheet').showModal();called.focus()}
  sheet({dialog:$('studyNameSheet'),form:$('studyNameForm'),error:$('studyNameError'),close:$('studyNameClose'),back:$('studyTitle'),save:async()=>{
    const made=await send('/api/subject-spaces'+(editing?'/'+editing.id:''),editing?'PATCH':'POST',{name:called.value.trim()});$('studyNameSheet').close();if(!editing){chosen=made.space.id;things=[]}await again();
  }});
  let turn=0;
  async function look(start=0){
    const mine=++turn,box=$('studyFound'),wanted=kind.value;box.replaceChildren(el('p',t('Looking…')));
    try{
      const found=await api('/api/subject-resources?kind='+wanted+'&q='+encodeURIComponent(search.value.trim())+'&offset='+start);if(mine!==turn)return;
      box.replaceChildren(...(found.resources.length?found.resources.map(item=>{const row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.title||t('Untitled'))),el('span',t('Keep')));row.onclick=async()=>{row.disabled=true;try{await send('/api/subject-spaces/'+chosen+'/items','POST',{kind:wanted,resource_id:item.id});row.lastChild.textContent=t('Kept')}catch(error){row.disabled=false;$('studyFindError').textContent=t(error.message)}};return row}):[el('p',t('Nothing saved by that name.'))]));
      const turns=el('div',null,'sky-acts');if(start)turns.append(action('Go back',()=>look(Math.max(0,start-50))));if(found.has_more)turns.append(action('Show more',()=>look(start+50)));box.append(turns);
    }catch(error){if(mine===turn)box.replaceChildren(el('p',t(error.message)),action('Try again',()=>look(start)))}
  }
  function gather(){$('studyFindError').textContent='';search.value='';$('studyFindSheet').showModal();search.focus();look()}
  $('studyFindForm').onsubmit=event=>{event.preventDefault();look()};kind.onchange=()=>look();$('studyFindClose').onclick=()=>$('studyFindSheet').close();
  $('studyFindSheet').addEventListener('close',()=>again().then(inside).catch(error=>toast(t(error.message),'error')));
  $('studyImport').onclick=async event=>{const button=event.currentTarget;button.disabled=true;try{await send('/api/revision/import','POST',{});await again();toast(t('Your past tests and flashcards were checked.'),'success')}catch(error){toast(t(error.message),'error')}finally{button.disabled=false}};
  watch($('studySky'),$('studyStage'),()=>{if(data)draw()});
  window.SaathiStudy={render};
})();
