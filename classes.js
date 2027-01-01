/* Classes are kites with a lamp inside, over the roofs at night. The line in the sky is what the college asks for:
   a kite above it has room to miss, a kite below it is pulled up by going. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,text,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  const MOST=14;let data=null,chosen=null,editing=null,clientId=null,open=false,last=null,slots=[];
  const lang=()=>document.documentElement.lang||'en',find=id=>data.classes.find(item=>item.id===id);
  const clock=value=>window.SaathiClock.say('2027-01-04T'+value+':00Z',{hour:'numeric',minute:'2-digit'},'UTC');
  const weekday=(number,style='long')=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',weekday:style}).format(new Date(Date.UTC(2027,0,4+number)));
  const number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),share=item=>item.held?Math.floor(item.there*100/item.held):null;
  const fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const again=async()=>{await reload('classes');$('classesTitle').focus()};
  /* One question at a time, the oldest first. */
  const waiting=()=>data.left[0]||data.day.find(item=>item.begun&&!item.state)||null;

  async function mark(item,state){
    await api('/api/classes/'+item.class_id+'/mark',{method:'PUT',body:JSON.stringify({day:item.day,starts:item.starts,state})});
    last=state?{...item,state}:null;chosen=null;await again();
  }
  async function remove(item){
    if(!await confirmAction({title:t('Remove this class?'),message:t('Its times and its count go with it.'),confirmLabel:t('Remove')}))return;
    await api('/api/classes/'+item.id,{method:'DELETE'});chosen=null;last=null;await again();
  }
  const pick=id=>{chosen=id;open=false;last=null;render();focus($('classesTitle'),$('classesSky'))};
  function standing(item){
    if(!item.held)return t('Nothing is counted yet.');
    const count=fill('You were at {there} of {held}.',{there:number(item.there),held:number(item.held)}),said={there:number(item.climb),spare:number(item.spare),count:number(item.climb??item.spare),need:number(item.need)};
    if(!item.need)return count;
    if(item.climb)return count+' '+fill(item.climb===1?'Go to the next one, and it is back at {need}%.':'Go to the next {count}, and it is back at {need}%.',said);
    if(item.spare===null)return count+' '+fill('It cannot reach {need}% again. Ask the college what helps now.',said);
    return count+' '+(item.spare?fill(item.spare===1?'You can miss one and still have {need}%.':'You can miss {count} and still have {need}%.',said):fill('It is right at {need}%. The next one counts.',said));
  }
  function words(item){
    const title=$('classesTitle'),line=$('classesSay'),acts=$('classesActs');acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(!data.classes.length){title.textContent=t('Every class is a kite.');line.textContent=t('Add one once. Swasthi keeps the timetable and shows how many you can still miss.');acts.append(action('Add a class',()=>write(null),'sky-primary'));return}
    if(item){
      own(title).textContent=item.name;line.textContent=standing(item);
      const edit=action('Edit',()=>write(item),'sky-secondary');acts.append(edit,...more('classesMore',item.name,open,()=>{open=!open;render()},[action('Remove',()=>remove(item))]));return;
    }
    if(last){
      const now=find(last.class_id);if(now){title.textContent=t({there:'Counted. You were there.',missed:'Noted. One class is one class.',off:'Left out of the count.'}[last.state]);own(line).textContent=now.name+': '+standing(now);acts.append(action(waiting()?'Next':'Done',()=>{last=null;render();$('classesTitle').focus()},'sky-primary'),action('Undo',()=>mark(last,null)));return}
    }
    const ask=waiting();
    if(ask){
      const about=find(ask.class_id);say(title,'{name}. Were you there?',{name:about.name});line.textContent=ask.day===data.today?fill('Today at {time}',{time:clock(ask.starts)}):fill('{day} at {time}',{day:weekday((new Date(ask.day).getUTCDay()+6)%7),time:clock(ask.starts)});
      acts.append(action('I was there',()=>mark(ask,'there'),'sky-primary'),action('I missed it',()=>mark(ask,'missed'),'sky-secondary'),action('It did not happen',()=>mark(ask,'off')));return;
    }
    const next=data.day.find(slot=>!slot.begun&&slot.state!=='off');
    if(next){const about=find(next.class_id);say(title,'{name} is next.',{name:about.name});own(line).textContent=[clock(next.starts),about.place].filter(Boolean).join(', ')}
    else{title.textContent=t(data.day.length?'No more classes today.':'No classes today.');line.textContent=t('Press a kite to see how much room it has.')}
  }
  function draw(grown=false){
    const stage=$('classesStage');if(!grown)stage.style.minHeight='';const width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,w=phone?(text()>1?128:112):150,tall=Math.round((phone?122:138)*text()),roof=height-(phone?50:70),rule=Math.round(height*(phone?.5:.52)),top=phone?34:40,low=roof-tall+8,below=rule+34+Math.round(30*text());
    // Those that need someone come first when the sky is too small for all of them.
    const size=item=>{const has=share(item);return has===null||!item.need?0:has-item.need};
    let shown=[...data.classes].sort((a,b)=>size(a)-size(b)).slice(0,phone?6:10);const mine=find(chosen);if(mine&&!shown.includes(mine))shown[shown.length-1]=mine;
    shown.sort((a,b)=>a.id-b.id);
    const spots=shown.map((item,index)=>{
      const has=share(item),by=size(item),above=has!==null&&by>=0,x=Math.max(w/2,Math.min(width-w/2,(index+.5)/shown.length*width));
      const y=has===null?low:above?rule-tall+6-Math.min(1,by/Math.max(1,100-item.need))*(rule-tall-top):below+Math.min(1,-by/40)*Math.max(0,low-below);
      return {item,x,y,above,key:item.id,w,name:item.name,line:has===null?t('Not counted yet'):number(has)+'%',chosen:item.id===chosen,cls:'kite'+(has===null?' resting':above?'':' low'),vars:{'--paper':'var(--paper-'+index%5+')','--near':has===null?'.25':'1','--lean':(index%2?9:-8)+'deg'}};
    });
    // Two kites never cover each other. Each one moves away from the line, so it stays on its own side.
    const settled=[];for(const spot of [...spots].sort((a,b)=>a.above===b.above?(a.above?b.y-a.y:a.y-b.y):a.above?-1:1)){for(let turn=0;turn<12;turn++){const hit=settled.find(other=>Math.abs(other.x-spot.x)<w-6&&Math.abs(other.y-spot.y)<tall);if(!hit)break;spot.y=hit.y+(spot.above?-tall:tall)}settled.push(spot)}
    const over=Math.min(...spots.map(spot=>spot.y));const shift=over<top?top-over:0,under=Math.max(...spots.map(spot=>spot.y));
    // The line sits in the middle, so a crowded side needs the room twice.
    if(!grown&&(shift>1||under>low+1)){stage.style.minHeight=Math.ceil(height+2*Math.max(shift,under-low)+4)+'px';return draw(true)}
    lights($('classesList'),spots,key=>pick(Number(key)));
    const sky=$('classesLines');sky.setAttribute('viewBox',`0 0 ${width} ${height}`);let roofs=`M-1600 ${height+200} V${roof+18}`;
    for(let x=-1600,n=0;x<width+1600;n++){const wide=90+(n*53)%80,up=(n*37)%34;roofs+=` H${x} V${roof+6-up} h${wide*.3} v-${n%3?0:16} h${wide*.2} v${n%3?0:16} h${wide*.5}`;x+=wide}
    sky.innerHTML=(data.classes.some(item=>item.need)?`<path class="rule" d="M${phone?-40:0} ${rule+8} H${width+1600}"/>`:'')+spots.map(({x,y,cls},index)=>{const from=x+(index%2?-60:60),low_=roof+4,at=y+(phone?28:34);return `<path class="string${cls.includes('resting')?' slack':''}" d="M${x} ${at} Q${x+(index%2?-4:4)} ${(at+low_)/2+30} ${from} ${low_}"/>`}).join('')+`<path class="roofs" d="${roofs} V${height+200} Z"/>`+(data.classes.length?'':`<g class="hint-of" transform="translate(${width*(phone?.62:.5)} ${height*.3})"><path d="M0 -34 L24 0 L0 34 L-24 0 Z M0 -34 V34 M-24 0 H24"/><path d="M0 34 q-18 ${height*.25} -${phone?60:90} ${(roof-height*.3).toFixed(0)}"/></g>`);
    $('classesRule').hidden=!data.classes.some(item=>item.need);$('classesRule').style.top=rule+14+'px';
  }
  function week(){
    const box=$('classesWeek'),parts=[];
    for(let n=0;n<7;n++){
      const day=(data.weekday+n)%7,meets=data.classes.flatMap(item=>item.times.filter(slot=>slot.weekday===day).map(slot=>({item,starts:slot.starts}))).sort((a,b)=>a.starts.localeCompare(b.starts));if(!meets.length)continue;
      const part=el('section'),list=el('ul');part.append(own(el('h3',n===0?t('Today'):n===1?t('Tomorrow'):weekday(day))),list);
      for(const {item,starts} of meets){
        const row=el('li',null,'class-row'),name=el('button',null,'sky-row');name.type='button';name.append(own(el('span',clock(starts))),own(el('b',item.name)),own(el('span',item.place)));name.onclick=()=>pick(item.id);row.append(name);
        const slot=n===0&&data.day.find(seen=>seen.class_id===item.id&&seen.starts===starts);
        if(slot?.state){const state=el('p',t({there:'You were there',missed:'Missed',off:'Did not happen'}[slot.state]),'class-state');state.append(' ',action('Change',()=>mark(slot,null)));row.append(state)}
        list.append(row);
      }
      parts.push(part);
    }
    // Classes that did not fit in the sky stay one press away.
    const rest=data.classes.filter(item=>!$('classesList').querySelector(`[data-key="${item.id}"]`));
    if(rest.length){const part=el('section'),list=el('ul');part.append(el('h3',t('Higher up, with room to spare')),list);for(const item of rest){const row=el('li',null,'class-row'),name=el('button',null,'sky-row');name.type='button';name.append(own(el('span',share(item)===null?'':number(share(item))+'%')),own(el('b',item.name)),own(el('span',item.place)));name.onclick=()=>pick(item.id);row.append(name);list.append(row)}parts.push(part)}
    box.replaceChildren(...parts);$('classesBelow').hidden=!parts.length;
  }
  function render(value){
    if(value?.classes)data=value;if(!data)return;
    if(chosen!==null&&!find(chosen))chosen=null;
    $('classesAdd').hidden=!data.classes.length;words(chosen===null?null:find(chosen));draw();week();phrase();
  }

  const name=field('input','className',{maxLength:80,required:true,autocomplete:'off'}),place=field('input','classPlace',{maxLength:80,autocomplete:'off'}),need=field('select','classNeed'),
    there=field('input','classThere',{type:'number',min:0,max:1000,required:true,inputMode:'numeric'}),held=field('input','classHeld',{type:'number',min:0,max:1000,required:true,inputMode:'numeric'});
  function phrase(){
    name.placeholder=t('Physics');place.placeholder=t('Room 4');choices(need,[75,80,85,90,70,65,60,50,100,0],value=>Number(value)?fill('{need}% of the time',{need:number(Number(value))}):t('whenever I like'));
    for(const [node,label] of [[name,'The class'],[place,'Where it is'],[need,'How often I must be there'],[there,'Classes I was at'],[held,'Classes held so far']])node.setAttribute('aria-label',t(label));
    sentence($('classSentence'),'{name} is in {place}. I have to be there {need}.',{name,place,need});sentence($('classCount'),'So far I was at {there} of {held}.',{there,held});
  }
  function times(){
    $('classTimes').replaceChildren(...slots.map((slot,index)=>{
      const line=el('p',null,'sky-sentence class-time'),day=field('select',''),at=field('input','',{type:'time',required:true,value:slot.starts});day.removeAttribute('id');at.removeAttribute('id');
      choices(day,[0,1,2,3,4,5,6],value=>weekday(Number(value)));day.value=slot.weekday;day.setAttribute('aria-label',t('Day'));at.setAttribute('aria-label',t('Time'));
      day.onchange=()=>{slot.weekday=Number(day.value)};at.oninput=()=>{slot.starts=at.value};say(line,'{day} at {time}',{day,time:at});
      const drop=action('Remove',()=>{slots.splice(index,1);times();$('classMoreTime').focus()});drop.setAttribute('aria-label',t('Remove')+': '+weekday(slot.weekday)+' '+slot.starts);line.append(' ',drop);return line;
    }));$('classMoreTime').hidden=slots.length>=MOST;$('classMoreTime').textContent=t(slots.length?'One more time':'Add a day and time');
  }
  function write(item){
    editing=item?.id??null;clientId=null;$('classError').textContent='';phrase();name.value=item?.name||'';place.value=item?.place||'';
    if(item&&![...need.options].some(option=>option.value===String(item.need))){choices(need,[item.need],value=>Number(value)?fill('{need}% of the time',{need:number(Number(value))}):t('whenever I like'))}
    need.value=item?.need??75;there.value=item?.there??0;held.value=item?.held??0;slots=item?item.times.map(slot=>({...slot})):[{weekday:data.weekday,starts:'09:00'}];times();$('classSheet').showModal();name.focus();
  }
  // The next one is usually the same hour on the next day.
  $('classMoreTime').onclick=()=>{const before=slots.at(-1);slots.push(before?{weekday:(before.weekday+1)%7,starts:before.starts}:{weekday:data.weekday,starts:'09:00'});times();$('classTimes').lastChild.querySelector('select').focus()};
  $('classesAdd').onclick=()=>write(null);
  sheet({dialog:$('classSheet'),form:$('classForm'),error:$('classError'),close:$('classClose'),back:$('classesAdd'),save:async()=>{
    clientId??=crypto.randomUUID();const body={name:name.value,place:place.value,need:Number(need.value),there:Number(there.value),held:Number(held.value),times:slots};
    const saved=await api(editing?'/api/classes/'+editing:'/api/classes',{method:editing?'PUT':'POST',body:JSON.stringify(editing?body:{...body,client_id:clientId})});
    chosen=editing||saved.id||null;last=null;open=false;$('classSheet').close();await again();
  }});
  watch($('classesSky'),$('classesStage'),()=>requestAnimationFrame(()=>{if(data)draw()}));
  window.SaathiClasses={render};
})();
