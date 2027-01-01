/* The journal is a walk along the sea. Each page someone wrote is a footprint, the newest nearest, and the water never takes one.
   There is no streak: a gap between two pages is only a longer step. */
(function(){
  'use strict';
  const {t,el,own,action,lights,more,watch,small,focus}=window.SaathiSky,$=id=>document.getElementById(id);
  let reading=null,open=false,fresh=null,busy=false;
  const day=value=>new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(value));
  const fields=['journalTitle','journalDate','journalContent'],values=()=>({title:$('journalTitle').value,entry_date:$('journalDate').value,content:$('journalContent').value}),draftKey=()=>$('journalId').value||'new';
  const fill=item=>{$('journalTitle').value=item.title||'';$('journalDate').value=item.entry_date||localDate();$('journalContent').value=item.content||'';care()};

  /** A page is for today and has no name, until someone asks for more. What they chose is never hidden. */
  let asked=false;
  function when(){const now=values(),more=asked||!!$('journalId').value||!!now.title||!!now.entry_date&&now.entry_date!==localDate();$('journalFoot').hidden=!more;$('journalWhenLine').hidden=more;$('journalToday').textContent=day(now.entry_date||localDate())}

  function read(entry){if(!reading&&!$('journalId').value)keep();reading=entry;open=false;fresh=null;words();draw();focus($('journalName'),$('journalSky'))}
  function write(entry){reading=null;$('journalId').value=entry?.id||'';const draft=window.SaathiRecovery?.getDraft('journal',draftKey());fill(draft||entry||{});words();draw();$('journalContent').focus()}
  /** What is typed stays on this device for a day, so a closed page or a lost line cannot take it. */
  function keep(){const now=values();if(now.content.trim())window.SaathiRecovery?.saveDraft('journal',draftKey(),now);else window.SaathiRecovery?.removeDraft('journal',draftKey())}
  function words(){
    const form=$('journalForm'),page=$('journalRead'),editing=!!$('journalId').value,acts=$('journalActs');form.hidden=!!reading;page.hidden=!reading;$('journalNew').hidden=!reading;
    $('journalHead').textContent=t(editing?'The same page, in better words':'What stayed with you today?');$('journalSave').textContent=t(editing?'Save changes':'Keep this page');$('journalCancel').hidden=!editing;
    $('journalDate').max=localDate();when();$('journalSaid').textContent=fresh?t('It is kept. One more step along the shore.'):'';
    if(!reading)return;
    own($('journalName')).textContent=reading.title;own($('journalDay')).textContent=day(reading.entry_date);own($('journalWords')).textContent=reading.content.startsWith(reading.title)&&!/\n/.test(reading.content.trim())&&reading.content.trim()===reading.title?'':reading.content;
    acts.replaceChildren(action('Edit',()=>write(reading),'sky-secondary'),...more('journalMore',reading.title,open,()=>{open=!open;words()},[action('Delete',async()=>{const gone=reading;await deleteJournal(gone.id);if(!state.journal.some(item=>item.id===gone.id)){reading=null;words();draw();$('journalHead').focus()}})]));
  }

  /** One bare foot, pressed into wet sand. */
  const foot='<path class="sole" d="M-9 30 C-15 20 -11 8 -12 -6 C-13 -20 -6 -28 3 -27 C13 -26 16 -14 12 -3 C9 7 11 15 9 26 C7 37 -4 39 -9 30Z"/><ellipse class="sole" cx="-9" cy="-35" rx="5.4" ry="7"/><ellipse class="sole" cx="0.6" cy="-37" rx="4" ry="5.4"/><ellipse class="sole" cx="7.8" cy="-34.4" rx="3.4" ry="4.6"/><ellipse class="sole" cx="13.2" cy="-29.6" rx="3" ry="4"/><ellipse class="sole" cx="16.8" cy="-23.6" rx="2.5" ry="3.4"/>';
  function draw(){
    const stage=$('journalStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=small(),cx=width/2,sea=height*(phone?.2:.3),count=phone?5:6,near=height-(phone?46:96),top=sea+(phone?52:66),far=3000,items=state.journal.slice(0,count);
    if(reading&&!items.some(item=>item.id===reading.id)){if(items.length>=count)items.pop();items.push(reading)}
    // Steps come closer together as they go away, the way a real path does.
    const spot=n=>{const part=Math.pow(.79,n),depth=(1-part)/(1-Math.pow(.79,count)),size=1-.5*depth,side=n%2?-1:1;return {x:cx+side*(phone?21:27)*size+Math.sin(depth*3.4)*(phone?10:26),y:near+(top-near)*depth,size:size*(phone?.72:.95),side}};
    // The edge of the water bends towards the walk and away again.
    const edge=y=>`M${-far} ${y+16} L${cx-width*.9} ${y+16} C${cx-width*.5} ${y+20} ${cx-width*.3} ${y-9} ${cx} ${y} S${cx+width*.45} ${y+30} ${cx+width*.9} ${y+12} L${width+far} ${y+12}`,wave=(y,cls)=>`<path class="${cls}" d="${edge(y)}"/>`;
    const prints=[...Array(count+5)].map((_,n)=>{
      const item=items[n],ahead=!item;if(ahead&&state.journal.length<=count)return '';
      const at=spot(n),lean=at.side*7;if(ahead&&at.y<sea+(phone?50:62))return '';const cls=item?(item.id===reading?.id?' chosen':'')+(item.id===fresh?' fresh':''):' old';
      return `<g class="print${cls}" transform="translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${lean}) scale(${(at.size*at.side).toFixed(3)} ${(at.size*.62).toFixed(3)})"><g>${foot}</g></g>`;
    }).join('');
    const svg=$('journalShore');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    svg.innerHTML=`<defs><linearGradient id="shoreSea" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#3c5f70"/><stop offset="1" stop-color="#1c3b4a"/></linearGradient><linearGradient id="shoreSand" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${sea+20}" y2="${height}"><stop stop-color="#6d6260"/><stop offset=".35" stop-color="#544a48"/><stop offset="1" stop-color="#352f31"/></linearGradient><radialGradient id="shoreGlow"><stop stop-color="#ffcf8a" stop-opacity=".75"/><stop offset=".4" stop-color="#e39a63" stop-opacity=".3"/><stop offset="1" stop-color="#e39a63" stop-opacity="0"/></radialGradient></defs><ellipse fill="url(#shoreGlow)" cx="${cx+width*.16}" cy="${sea}" rx="${width*.8}" ry="${phone?90:150}"/><rect fill="url(#shoreSea)" x="${-far}" y="${sea}" width="${width+far*2}" height="${height}"/><path class="glint" d="M${cx+width*.16-70} ${sea+7} h140 M${cx+width*.16-46} ${sea+15} h80 M${cx+width*.16-18} ${sea+23} h52"/><path fill="url(#shoreSand)" d="${edge(sea+34)} V${height+500} H${-far}Z"/>${wave(sea+34,'foam')}${wave(sea+44,'foam thin')}${prints}`;
    const half=Math.min(width/2+(phone?16:10),330);
    lights($('journalSteps'),items.map((item,n)=>{const at=spot(n),w=Math.min(half,at.side>0?width-at.x+22:at.x+22);return {key:item.id,w,x:at.side>0?at.x-22+w/2:at.x+22-w/2,y:at.y,name:item.title,line:day(item.entry_date),chosen:item.id===reading?.id,cls:'step '+(at.side>0?'right':'left')}}),key=>read(items.find(item=>item.id===Number(key))));
    $('journalSteps').hidden=!items.length;
  }
  function list(){
    const search=$('journalSearch'),looking=search.value.trim(),months=new Map();$('journalBelow').hidden=!looking&&state.journal.length<4;
    for(const item of state.journal){const month=new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(item.entry_date));if(!months.has(month))months.set(month,[]);months.get(month).push(item)}
    $('journalList').replaceChildren(...(state.journal.length?[...months].map(([month,items])=>{const box=el('section'),all=el('ul');box.append(own(el('h3',month)),all);for(const item of items){const entry=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.title)),own(el('span',day(item.entry_date))));row.onclick=()=>{read(item);$('journalSky').scrollIntoView()};entry.append(row);all.append(entry)}return box}):looking?[el('p',t('Nothing found for that.'),'helper')]:[]));
  }
  let settled=false;
  const care=window.SwasthiCareWords.beside($('journalContent'),$('journalCare'));
  function renderJournal(){
    openLinkedRecord('journal',state.journal);if(reading)reading=state.journal.find(item=>item.id===reading.id)||reading;
    if(!settled){settled=true;const draft=!$('journalContent').value&&!$('journalId').value&&window.SaathiRecovery?.getDraft('journal','new');if(draft)fill(draft)}
    words();if(!$('journalSearch').value.trim())draw();list();
  }
  $('journalForm').addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;busy=true;const button=$('journalSave'),id=$('journalId').value,sent=values(),key=draftKey();button.disabled=true;
    try{
      const {entry}=await api(id?'/api/journal/'+id:'/api/journal',{method:id?'PATCH':'POST',body:JSON.stringify(sent)});
      state.journal=[entry,...state.journal.filter(item=>item.id!==entry.id)].sort((a,b)=>b.entry_date.localeCompare(a.entry_date)||b.id-a.id);window.SaathiRecovery?.removeDraft('journal',key);state.loadedSections?.delete('week');
      $('journalId').value='';asked=false;fill({});reading=id?entry:null;fresh=id?null:entry.id;renderJournal();focus(id?$('journalName'):$('journalHead'),$('journalSky'));
    }catch(error){toast(t(error.message),'error')}finally{busy=false;button.disabled=false}
  });
  for(const id of fields)$(id).addEventListener('input',()=>{$('journalSaid').textContent='';keep()});
  $('journalCancel').onclick=()=>{window.SaathiRecovery?.removeDraft('journal',draftKey());const was=state.journal.find(item=>item.id===Number($('journalId').value));$('journalId').value='';fill(window.SaathiRecovery?.getDraft('journal','new')||{});was?read(was):renderJournal()};
  $('journalWhen').onclick=()=>{asked=true;when();$('journalTitle').focus()};
  $('journalNew').onclick=()=>write(null);
  watch($('journalSky'),$('journalStage'),()=>requestAnimationFrame(draw));
  Object.assign(window,{renderJournal,editJournal:write});
  window.SaathiJournal={render:()=>{if(state.loadedSections?.has('journal')||state.journal.length)renderJournal()},show:async id=>{const entry=state.journal.find(item=>item.id===id)||(await api('/api/journal?id='+id)).entries[0];if(entry)read(entry)}};
})();
