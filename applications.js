/* Everything someone has asked for is a kite. It waits on the roof, it is let go, it climbs, and some day it is held or it is cut.
   A cut kite is never counted. The sky belongs to whoever flies again. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,choices,sheet,watch,focus}=window.SaathiSky,$=id=>document.getElementById(id),ROWS=['yes','called','sent','ready'],QUIET=14;
  let data=null,chosen=null,open=false,editing=null,clientId=null;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=(day,short)=>window.SaathiClock.say(day+'T00:00Z',{...(short?{}:{weekday:'long'}),day:'numeric',month:'long',...(day.slice(0,4)===data.today.slice(0,4)?{}:{year:'numeric'})},'UTC'),clock=at=>window.SaathiClock.say('2026-01-01T'+at+'Z',{hour:'numeric',minute:'2-digit'},'UTC');
  const list=()=>data?.applications||[],find=id=>list().find(item=>item.id===id),days=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/864e5),send=(path,method,body)=>api('/api/applications'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  const again=async()=>{for(const name of ['today','calendar','reminders'])state.loadedSections?.delete(name);render(await send('','GET'));$('applicationsTitle').focus({preventScroll:true})};
  const pick=id=>{chosen=Number(id);open=false;render();focus($('applicationsTitle'),$('applicationsSky'))};
  const waited=item=>item.sent_on?days(item.sent_on,data.today):0;
  const count=(one,many,value)=>value===1?t(one):fill(many,{count:number(value)});
  /** The short line under a kite. */
  function line(item){
    if(item.stage==='yes')return t('They said yes');if(item.stage==='no')return t('Let go');
    if(item.stage==='ready')return !item.day?t('Not sent yet'):item.day<data.today?t('The last date has passed'):item.day===data.today?t('Last day is today'):fill('Last day: {day}',{day:date(item.day,true)});
    if(item.stage==='called')return !item.day?t('They called'):item.day<data.today?t('You have met them'):item.day===data.today?t('They meet you today'):fill('They meet you on {day}',{day:date(item.day,true)});
    const gone=waited(item);return gone?count('Sent yesterday','Sent {count} days ago',gone):t('Sent today');
  }
  const body=(item,change)=>({place:item.place,role:item.role,stage:item.stage,day:item.day,at:item.at,sent_on:item.sent_on,note:item.note,remind:item.remind,...change});
  async function turn(item,stage){const back=await send('/'+item.id,'PUT',body(item,{stage,day:null,at:null}));chosen=back.application.id;open=false;await again()}
  function words(){
    const title=$('applicationsTitle'),text=$('applicationsSay'),acts=$('applicationsActs'),item=find(chosen);acts.replaceChildren();text.replaceChildren();
    if(!item){const live=list().filter(one=>ROWS.includes(one.stage)&&one.stage!=='yes').length;
      if(live)say(title,live===1?'1 kite is in your sky':'{count} kites are in your sky',{count:own(el('span',number(live)))});else title.textContent=t('What are you asking for?');
      text.textContent=t(live?'Touch a kite to see how far it has come.':'A job, an internship, a college, a scholarship. Each one is a kite, and Swasthi keeps hold of the string.');acts.append(action('Let a kite go',()=>write(),'sky-primary'));return}
    title.replaceChildren(own(el('span',item.place)));const say2=[];
    if(item.role)text.append(own(el('b',item.role,'kite-role')),el('br'));
    if(item.stage==='ready')say2.push(!item.day?t('It waits on the roof until you send it.'):item.day<data.today?t('The last date has passed. Ask them if they still take one.'):item.day===data.today?t('Today is the last day to send it.'):fill(days(data.today,item.day)===1?'The last day to send it is tomorrow.':'The last day to send it is {day}. {count} days are left.',{day:date(item.day),count:number(days(data.today,item.day))}));
    if(item.stage==='sent'){say2.push(line(item)+'.');if(waited(item)>=QUIET)say2.push(t('It is quiet for long. Asking once, kindly, is normal and often helps.'))}
    if(item.stage==='called')say2.push(!item.day?t('They want to meet you. Write the day when you know it.'):item.day<data.today?t('You have met them. Now it is the wind’s turn.'):fill('They meet you on {day}.',{day:date(item.day)+(item.at?', '+clock(item.at):'')}));
    if(item.stage==='yes')say2.push(t('They said yes. You asked, you waited, and it came.'));
    if(item.stage==='no')say2.push(t('This string is cut. It says nothing about the one who flew it. The sky is still yours.'));
    text.append(el('span',say2.join(' ')));if(item.note)text.append(el('br'),own(el('span',item.note,'kite-note')));
    const yes=action('They said yes',()=>turn(item,'yes'),'sky-secondary'),no=action('They said no',()=>turn(item,'no'),'sky-secondary');
    if(item.stage==='ready')acts.append(action('I have sent it',()=>turn(item,'sent'),'sky-primary'));
    if(item.stage==='sent')acts.append(...(waited(item)>=QUIET?[action('Ask them kindly',()=>letter(item),'sky-primary')]:[]),action('They called me',()=>write(item,'called'),waited(item)>=QUIET?'sky-secondary':'sky-primary'),yes,no);
    if(item.stage==='called')acts.append(yes,no);
    if(item.stage==='no')acts.append(action('Fly again',()=>write(item,'ready'),'sky-primary'));
    acts.append(action('Another kite',()=>write(),'sky-link'),...more('applicationsDots',item.place,open,()=>{open=!open;render()},[action('Change it',()=>write(item)),action('Remove',()=>remove(item))]));
  }
  async function remove(item){if(!await confirmAction({title:t('Remove this application?'),message:item.place,confirmLabel:t('Remove')}))return;await send('/'+item.id,'DELETE');chosen=null;open=false;await again()}

  // Paper of two colours, the bow, the spine and the small tail: a kite as it is made in Gujarat.
  const PAPER=[['#f4c542','#d8402f'],['#38b6a5','#f7f0df'],['#ef6a3c','#3a3f8f'],['#f2a7bd','#a3264f'],['#8fd0f0','#1f5fa8'],['#b6d957','#2f7d4b']];
  function paper(item){
    const [one,two]=PAPER[item.id%PAPER.length],box=document.createElementNS('http://www.w3.org/2000/svg','svg');box.setAttribute('viewBox','0 0 120 138');box.setAttribute('aria-hidden','true');
    const put=(tag,values)=>{const node=document.createElementNS(box.namespaceURI,tag);for(const [name,value] of Object.entries(values))node.setAttribute(name,value);box.append(node)};
    put('path',{d:'M60 4 116 60 60 116 4 60Z',fill:one});if(item.id%2)put('path',{d:'M60 4 116 60 60 116Z',fill:two});else put('path',{d:'M60 4 88 32 32 88 4 60Z',fill:two});
    put('path',{d:'M60 112 74 136 46 136Z',fill:two});put('path',{d:'M60 4V116M6 60Q60 8 114 60',fill:'none',stroke:'#3b2a1e','stroke-opacity':'.55','stroke-width':'2'});
    if(item.stage==='yes')put('circle',{cx:60,cy:62,r:17,fill:'#fff3c4'});return box;
  }
  function kites(){
    const sky=$('applicationsRows');
    sky.replaceChildren(...ROWS.map(stage=>{const items=list().filter(item=>item.stage===stage);if(!items.length)return null;
      const row=el('ul',null,'kite-row '+stage);row.append(...items.map(item=>{const spot=el('li'),kite=el('button',null,'kite');kite.type='button';kite.dataset.id=item.id;kite.append(paper(item),own(el('b',item.place)),el('span',line(item)));kite.setAttribute('aria-pressed',String(item.id===chosen));kite.onclick=()=>pick(item.id);spot.append(kite);return spot}));return row}).filter(Boolean));
    // Before the first one, three kites wait for a string.
    if(!list().length){const row=el('ul',null,'kite-row ready waiting');row.setAttribute('aria-hidden','true');row.append(...[0,4,1].map(id=>{const spot=el('li'),kite=el('span',null,'kite');kite.append(paper({id}));spot.append(kite);return spot}));sky.append(row)}
    strings();
  }
  /** One string from every kite that is flying to the hand that holds it. */
  function strings(){
    const stage=$('applicationsStage'),air=$('applicationsStrings'),all=stage.getBoundingClientRect();if(!all.width)return;air.setAttribute('viewBox',`0 0 ${all.width} ${all.height}`);
    const x=all.width*.5,y=all.height-34;
    air.replaceChildren(...[...stage.querySelectorAll('.kite-row:not(.ready) .kite')].map(kite=>{const at=kite.querySelector('svg').getBoundingClientRect(),left=at.left-all.left+at.width/2,top=kite.getBoundingClientRect().bottom-all.top,path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',`M${left.toFixed(1)} ${top.toFixed(1)}Q${((left+x)/2+(left<x?-22:22)).toFixed(1)} ${(y-(y-top)*.28).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);if(Number(kite.dataset.id)===chosen)path.setAttribute('class','held');return path}));
  }
  /** Before they meet: small things that take the fear out of a day. Each becomes a task for the evening before. */
  function prepare(){
    const item=find(chosen),box=$('applicationsReady'),coming=item?.stage==='called'&&item.day&&item.day>=data.today;box.hidden=!coming;if(!coming)return;
    const eve=new Date(Date.parse(item.day)-864e5).toISOString().slice(0,10),on=eve<data.today?data.today:eve;
    $('applicationsSteps').replaceChildren(...['Read about {place} for ten minutes','Say aloud who you are, in one minute','Think of one hard thing you did, and how','Keep the papers and clothes ready','Look up the way, or open the call link once','Write two questions to ask them'].map(text=>{
      const words=fill(text,{place:item.place}),button=action(words,async()=>{await api('/api/tasks',{method:'POST',body:JSON.stringify({title:words.slice(0,120),details:'',due_at:window.SaathiClock.fromInput(on+'T23:59'),priority:'medium',client_id:crypto.randomUUID()})});state.loadedSections?.delete('tasks');state.loadedSections?.delete('today');button.classList.add('kept');button.onclick=null;button.setAttribute('aria-disabled','true');toast(t('It is in your Planner for the evening before.'),'success')},'trip-idea');
      button.textContent=words;return button}));
  }
  function ground(){
    const gone=list().filter(item=>item.stage==='no');$('applicationsBelow').hidden=!gone.length;
    $('applicationsGone').replaceChildren(...gone.map(item=>{const row=el('li'),go=el('button');go.type='button';go.append(own(el('b',item.place)),own(el('span',item.role)));go.onclick=()=>pick(item.id);row.append(go);return row}));
  }
  function render(value){
    if(value?.applications)data=value;if(!data)return;if(!find(chosen))chosen=null;
    words();kites();prepare();ground();phrase();
  }

  /** A short, polite question to someone who has not answered. */
  function letter(item){
    const pen=$('applicationsPen'),ways=$('applicationsWays');pen.value=fill(item.role?'Hello, I applied for {role} at {place} on {day}. I am still very interested. Could you please tell me how far it has come? Thank you.':'Hello, I applied at {place} on {day}. I am still very interested. Could you please tell me how far it has come? Thank you.',{role:item.role,place:item.place,day:date(item.sent_on,true)});
    ways.replaceChildren(action(navigator.share?'Send it':'Copy it',async()=>{const text=pen.value.trim();try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}$('applicationsLetter').close()}catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it.'),'error')}},'sky-primary'),action('Close',()=>$('applicationsLetter').close(),'sky-secondary'));
    $('applicationsLetter').showModal();pen.focus({preventScroll:true});
  }
  $('applicationsLetter').addEventListener('close',()=>$('applicationsTitle').focus({preventScroll:true}));

  const place=field('input','applicationsPlace',{maxLength:80,required:true,autocomplete:'off'}),role=field('input','applicationsRole',{maxLength:80,autocomplete:'off'}),stage=field('select','applicationsStageOf'),day=field('input','applicationsDay',{type:'date'}),at=field('input','applicationsAt',{type:'time'}),sent=field('input','applicationsSent',{type:'date'}),note=field('input','applicationsNote',{maxLength:300,autocomplete:'off'});
  const STAGE={ready:'not sent yet',sent:'sent',called:'called to meet',yes:'a yes',no:'a no'};
  stage.onchange=()=>phrase();
  function phrase(){
    place.placeholder=t('TCS');role.placeholder=t('internship');note.placeholder=t('a name, a link or a number');
    choices(stage,Object.keys(STAGE),value=>t(STAGE[value]));
    for(const [node,label] of [[place,'Where are you asking?'],[role,'What for'],[stage,'How far it has come'],[day,stage.value==='called'?'The day they meet you':'The last day to send it'],[at,'The time they meet you'],[sent,'The day you sent it'],[note,'Something to remember']])node.setAttribute('aria-label',t(label));
    sentence($('applicationsSentence'),'I ask {place} for {role}. It is {stage}.',{place,role,stage});
    const line=$('applicationsWhen'),which=stage.value;line.hidden=!['ready','called','sent'].includes(which);
    if(which==='ready')sentence(line,'The last day to send it is {day}.',{day});if(which==='called')sentence(line,'They meet me on {day} at {time}.',{day,time:at});if(which==='sent')sentence(line,'I sent it on {day}.',{day:sent});
    sentence($('applicationsKeep'),'To remember: {note}.',{note});$('applicationsTell').hidden=!['ready','called'].includes(which);
  }
  function write(item,next){
    editing=item||null;clientId=crypto.randomUUID();$('applicationsError').textContent='';place.value=item?.place||'';role.value=item?.role||'';phrase();stage.value=next||item?.stage||'sent';
    const same=item&&(!next||next===item.stage);day.value=same&&item.day||'';at.value=same&&item.at||'';sent.max=data.today;sent.value=item?.sent_on||data.today;note.value=item?.note||'';$('applicationsRemind').checked=item?.remind??true;
    phrase();$('applicationsSheet').showModal();(next==='called'?day:place).focus();
  }
  sheet({dialog:$('applicationsSheet'),form:$('applicationsForm'),error:$('applicationsError'),close:$('applicationsClose'),back:$('applicationsTitle'),save:async()=>{
    const which=stage.value,own={place:place.value,role:role.value,stage:which,day:['ready','called'].includes(which)&&day.value||null,at:which==='called'&&at.value||null,sent_on:which==='sent'?sent.value||null:which==='ready'?null:editing?.sent_on||null,note:note.value,remind:$('applicationsRemind').checked},back=await send(editing?'/'+editing.id:'',editing?'PUT':'POST',editing?own:{...own,client_id:clientId});
    chosen=back.application.id;open=false;$('applicationsSheet').close();await again();
  }});
  watch($('applicationsSky'),$('applicationsStage'),()=>strings());
  window.SaathiApplications={render,show:pick};
})();
