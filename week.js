/* A week drawn as one constellation. Across is the day, up is the hour, and each star is something that was finished.
   There is no goal line and no empty place marked as missing: a dark part of the sky is simply night. */
(function(){
  'use strict';
  const {t,el,own,action,sentence,field,sheet,watch}=window.SaathiSky,$=id=>document.getElementById(id);
  const WORDS={learnt:'Study time',move:'Movement',task:'To do',bill:'Bill',talk:'You talked',habit:'Habit',meeting:'Meeting',home:'Home',practice:'Practice',focus:'Quiet work',journal:'You wrote in your journal',good:'A good moment',story:'Story'};
  let data=null,chosen=null,asking=0;
  const lang=()=>document.documentElement.lang||'en';
  const format=(day,options)=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',...options}).format(new Date(day+'T00:00:00Z'));
  const clock=minute=>minute===null?'':window.SaathiClock.say(minute*6e4,{hour:'numeric',minute:'2-digit'},'UTC');
  const plus=(day,by)=>new Date(Date.parse(day)+by*864e5).toISOString().slice(0,10),days=()=>Array.from({length:7},(_,n)=>plus(data.start,n));
  const named=star=>star.kind==='story'?t('A story from {name}').replace('{name}',star.title):star.kind==='move'?t(star.title):star.title||t(WORDS[star.kind]),span=()=>format(data.start,{day:'numeric',month:'long'})+' – '+format(data.end,{day:'numeric',month:'long'});

  function draw(){
    const stage=$('weekStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const column=width/7,top=20,floor=height-104,step=26,list=$('weekStars'),points=[];list.replaceChildren();
    days().forEach((day,n)=>{
      const mine=data.stars.map((star,index)=>({star,index})).filter(item=>item.star.day===day),taken=[];
      mine.forEach(({star,index})=>{
        // Night above, morning on the horizon. Two things at the same hour stand beside each other.
        const wish=floor-(floor-top)*Math.max(0,Math.min(1,((star.minute??720)-240)/1200)),drift=(((index*7919+n*31)%97)/97-.5)*.56,lean=[drift,-drift,drift/3];let spot=null;
        for(let far=0;!spot&&far<60;far++)for(const sign of [1,-1])for(const side of lean){const y=wish+sign*far*13,x=column*(n+.5+side);if(!spot&&y>=top&&y<=floor&&taken.every(other=>Math.hypot(other.x-x,other.y-y)>=step))spot={x,y}}
        if(!spot)return;taken.push(spot);points.push(spot);
        const item=el('li'),button=el('button',null,'week-star '+star.kind);button.type='button';button.dataset.star=index;button.style.left=spot.x.toFixed(1)+'px';button.style.top=spot.y.toFixed(1)+'px';
        button.setAttribute('aria-label',[named(star),format(day,{weekday:'long'}),clock(star.minute)].filter(Boolean).join(', '));button.setAttribute('data-user-content','');button.append(el('i'));
        button.onclick=()=>{chosen=chosen===index?null:index;mark();words()};item.append(button);list.append(item);
      });
    });
    const lines=$('weekLines');lines.setAttribute('viewBox',`0 0 ${width} ${height}`);lines.replaceChildren();
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('class','week-line');path.setAttribute('d',joined(points));lines.append(path);
    $('weekDays').replaceChildren(...days().map(day=>own(el('span',format(day,{weekday:'short'})))));mark();
  }
  // Every star reaches for its nearest neighbour, so the lines make a figure and never a graph.
  function joined(points){
    const near=points.slice(1).map(point=>({point,to:points[0]})),far=item=>Math.hypot(item.point.x-item.to.x,item.point.y-item.to.y);let drawn='';
    while(near.length){
      const at=near.reduce((best,item,index)=>far(item)<far(near[best])?index:best,0),[next]=near.splice(at,1);drawn+=`M${next.to.x.toFixed(1)} ${next.to.y.toFixed(1)}L${next.point.x.toFixed(1)} ${next.point.y.toFixed(1)}`;
      for(const item of near)if(far({point:item.point,to:next.point})<far(item))item.to=next.point;
    }
    return drawn;
  }
  // A star is small and a thumb is not. A touch near a star is meant for the nearest one, and a touch on open sky lets go.
  $('weekStage').addEventListener('click',event=>{
    if(event.target.closest('button'))return;const near=[...$('weekStars').querySelectorAll('button')].map(button=>{const box=button.getBoundingClientRect();return {button,far:Math.hypot(box.left+box.width/2-event.clientX,box.top+box.height/2-event.clientY)}}).sort((a,b)=>a.far-b.far)[0];
    if(near?.far<=44){if(Number(near.button.dataset.star)!==chosen)near.button.click()}else if(chosen!==null){chosen=null;mark();words()}
  });
  function mark(){for(const button of $('weekStars').querySelectorAll('button')){const on=Number(button.dataset.star)===chosen;button.classList.toggle('chosen',on);button.setAttribute('aria-pressed',String(on))}}
  function words(){
    const title=$('weekTitle'),line=$('weekSay'),acts=$('weekActs'),star=chosen===null?null:data.stars[chosen];acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(star){own(title).textContent=named(star);own(line).textContent=[star.title&&t(WORDS[star.kind]),format(star.day,{weekday:'long',day:'numeric',month:'long'}),clock(star.minute)].filter(Boolean).join(', ');acts.append(action('The whole week',()=>{chosen=null;mark();words();title.focus()}));return}
    const count=data.stars.length,talks=data.stars.filter(item=>item.kind==='talk').length;
    title.textContent=t(!count?'A quiet week.':data.back?'The shape of that week.':'The shape of your week.');
    const said=!count?t('Nothing was written down here, and that is all it means.'):[t(count===1?'One thing was finished.':'{count} things were finished.').replace('{count}',count),talks?t(talks===1?'One of them was a talk with someone close.':'{count} of them were talks with people close to you.').replace('{count}',talks):''].filter(Boolean).join(' ');
    own(line).textContent=span()+'. '+said;
    if(!data.back)acts.append(action('Keep one line about it',()=>write(),'sky-primary'),action('Days ahead',()=>openView('calendar')));
    if(!data.back)acts.append(action('The whole year',async()=>{await window.SaathiTools.load('year');await window.SaathiYear.open()}));
    if(data.earlier)acts.append(action('The week before',()=>go(data.back+1)));if(data.back)acts.append(action('The week after',()=>go(data.back-1)));
  }
  function list(){
    $('weekAll').hidden=!data.stars.length;
    $('weekRows').replaceChildren(...days().flatMap(day=>{const mine=data.stars.filter(star=>star.day===day);return mine.length?[own(el('h3',format(day,{weekday:'long',day:'numeric',month:'long'}))),...mine.map(star=>{const row=el('div',null,'sky-row');row.append(own(el('b',named(star))),own(el('span',[star.title&&t(WORDS[star.kind]),clock(star.minute)].filter(Boolean).join(', '))));return row})]:[]}));
  }
  async function go(back){
    const mine=++asking,found=await api('/api/week?back='+back);if(mine!==asking)return;data=found;chosen=null;render();$('weekTitle').focus();
  }
  function render(value){window.SaathiYear?.close();if(value?.stars){data=value;chosen=null}if(!data)return;words();draw();list();phrase()}

  const text=field('input','weekLine',{maxLength:400,required:true,autocomplete:'off'});
  function phrase(){text.placeholder=t('the evening walk with Ba');text.setAttribute('aria-label',t('What do you want to remember?'));sentence($('weekSentence'),'From this week I want to remember {text}.',{text})}
  function write(){$('weekError').textContent='';$('weekForm').reset();$('weekSheet').showModal();text.focus()}
  sheet({dialog:$('weekSheet'),form:$('weekForm'),error:$('weekError'),close:$('weekClose'),back:$('weekTitle'),save:async()=>{
    await api('/api/journal',{method:'POST',body:JSON.stringify({title:span(),content:text.value,entry_date:data.end})});
    state.loadedSections?.delete('journal');$('weekSheet').close();toast(t('Kept in your journal.'),'success');await loadWorkspaceSections(workspaceSections.filter(item=>item.key==='week'));$('weekTitle').focus();
  }});
  watch($('weekSky'),$('weekStage'),()=>{if(data)draw()});
  window.SaathiWeek={render};
})();
