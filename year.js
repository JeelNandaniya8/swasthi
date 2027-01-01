/* A year as a camera sees the sky when its shutter is left open: everything that was finished leaves a line of light around the star in the middle.
   Around is the time of year, and how far out is the part of life. Nothing is measured, and a dark part is only night. */
(function(){
  'use strict';
  const {t,el,own,action,watch,focus,calm}=window.SaathiSky,$=id=>document.getElementById(id);
  const LIGHT=['255,214,140','255,176,160','168,226,186','150,200,240','214,206,255'],DAWN=-Math.PI/2;
  let data=null,chosen=null,asking=0,frame=0;
  const lang=()=>document.documentElement.lang||'en',format=(month,options)=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',...options}).format(new Date(month+'-01T00:00:00Z'));
  const months=()=>Array.from({length:12},(_,n)=>{const at=new Date(data.start+'T00:00:00Z');at.setUTCMonth(at.getUTCMonth()+n);return at.toISOString().slice(0,7)});
  const day=month=>Math.round((Date.parse(month+'-01')-Date.parse(data.start))/864e5),full=month=>format(month,{month:'long',year:'numeric'});
  // The same day always leaves the same line, so the picture does not change when it is opened again.
  const chance=seed=>{const value=Math.sin(seed*127.1+11.7)*43758.5453;return value-Math.floor(value)};

  function arc(c,g,radius,from,to,color,wide){c.beginPath();c.arc(g.x,g.y,radius,from,to);c.strokeStyle=color;c.lineWidth=wide;c.stroke()}
  function night(c,g){
    for(let n=0;n<90;n++){const radius=g.r*(.12+chance(n)*.94),from=chance(n+200)*7;arc(c,g,radius,from,from+.25+chance(n+400)*.7,`rgba(190,215,235,${(.035+chance(n+600)*.06).toFixed(3)})`,1)}
    const glow=c.createRadialGradient(g.x,g.y,0,g.x,g.y,g.r*.2);glow.addColorStop(0,'rgba(255,246,222,.95)');glow.addColorStop(.12,'rgba(255,226,160,.55)');glow.addColorStop(1,'rgba(255,214,140,0)');
    c.fillStyle=glow;c.beginPath();c.arc(g.x,g.y,g.r*.2,0,7);c.fill();
  }
  /** Lines for the days from one day up to another. Each is brightest at its own day and fades into the days before it. */
  function trails(c,g,from,upto){
    const turn=2*Math.PI/data.days,first=chosen&&day(chosen),last=chosen&&first+new Date(Date.UTC(+chosen.slice(0,4),+chosen.slice(5),0)).getUTCDate();
    c.save();c.globalCompositeOperation='lighter';c.lineCap='butt';
    for(const [at,ring,many] of data.marks){
      if(at<from||at>=upto)continue;
      const lit=!chosen||at>=first&&at<last,lane=chance(at*5+ring*31),radius=g.r*(.2+(ring+.12+lane*.76)*.16),end=DAWN+(at+.5)*turn,tail=turn*(8+chance(at*3+ring)*16),wide=g.fine*(.8+Math.min(many,5)*.32);
      for(let n=0;n<8;n++)arc(c,g,radius,end-tail*(1-n/8),end-tail*(.875-n/8),`rgba(${LIGHT[ring]},${((lit?.82:.14)*((n+1)/8)**1.5).toFixed(3)})`,wide);
      if(lit){c.beginPath();c.arc(g.x+Math.cos(end)*radius,g.y+Math.sin(end)*radius,wide*.95,0,7);c.fillStyle=`rgba(${LIGHT[ring]},.95)`;c.fill()}
    }
    c.restore();
  }
  function draw(open){
    const stage=$('yearStage'),width=stage.clientWidth,height=stage.clientHeight;if(!data||!width)return;cancelAnimationFrame(frame);
    const canvas=$('yearTrails'),dense=Math.min(3,devicePixelRatio||1),c=canvas.getContext('2d'),low=innerWidth>760?64:34,g={x:width/2,y:(height-low)/2,fine:width<420?1.15:1.5};g.r=Math.min(width/2-30,(height-low)/2-26);g.y=Math.min(g.y,g.r+34);
    canvas.width=width*dense;canvas.height=height*dense;c.scale(dense,dense);night(c,g);
    const held=document.activeElement?.closest('#yearMonths')&&document.activeElement.dataset.month;
    $('yearMonths').replaceChildren(...months().map((month,n,all)=>{
      const middle=(day(month)+(all[n+1]?day(all[n+1]):data.days))/2,turn=DAWN+middle*2*Math.PI/data.days,item=el('li'),button=own(el('button',format(month,{month:'short'})));
      button.type='button';button.dataset.month=month;button.setAttribute('aria-label',button.textContent+' '+month.slice(0,4));button.classList.toggle('dim',!data.months[month]);button.style.left=(g.x+Math.cos(turn)*(g.r+14)).toFixed(1)+'px';button.style.top=(g.y+Math.sin(turn)*(g.r+14)).toFixed(1)+'px';
      button.onclick=()=>{chosen=chosen===month?null:month;words();draw()};item.append(button);return item;
    }));
    for(const button of $('yearMonths').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.month===chosen));
    if(held)$('yearMonths').querySelector(`[data-month="${held}"]`)?.focus({preventScroll:true});
    if(!open||calm.matches){trails(c,g,0,data.days);return}
    // The shutter stays open for two seconds, once.
    let began=0,shown=0;const step=now=>{began||=now;const part=Math.min(1,(now-began)/2200),upto=Math.ceil(data.days*(1-(1-part)**2));trails(c,g,shown,upto);shown=upto;if(part<1)frame=requestAnimationFrame(step)};frame=requestAnimationFrame(step);
  }
  function told(held){
    if(!held)return t('Nothing was written down here, and that is all it means.');
    return [t(held.count===1?'One thing was finished.':'{count} things were finished.').replace('{count}',new Intl.NumberFormat(lang()+'-IN').format(held.count)),held.talks?t(held.talks===1?'One of them was a talk with someone close.':'{count} of them were talks with people close to you.').replace('{count}',held.talks):'',held.good?t('You kept: “{words}”').replace('{words}',()=>held.good):''].filter(Boolean).join(' ');
  }
  function words(){
    const title=$('yearTitle'),say=$('yearSay'),acts=$('yearActs'),all=Object.values(data.months),sum=all.reduce((total,item)=>({count:total.count+item.count,talks:total.talks+item.talks}),{count:0,talks:0});
    title.removeAttribute('data-user-content');acts.replaceChildren();$('yearKey').hidden=!!chosen||!sum.count;
    if(chosen){own(title).textContent=full(chosen);own(say).textContent=told(data.months[chosen]);const month=chosen;
      acts.append(action('Open this month in the calendar',async()=>{openView('calendar');await window.SaathiTools.load('calendar');await window.SaathiMonth.show(month+'-01')}),action('The whole year',()=>{chosen=null;words();draw();title.focus()}));return}
    title.textContent=t(sum.count?'Your year, seen all at once.':data.back?'A quiet year.':'The shutter has just opened.');
    own(say).textContent=full(months()[0])+' – '+full(months()[11])+'. '+(sum.count?told(sum)+(data.name?' '+t('You talked with {name} most often.').replace('{name}',()=>data.name):''):data.back?told():t('Whatever you finish from today leaves a line of light here.'));
    if(sum.count)acts.append(action('Keep this picture',picture,'sky-primary'));
    acts.append(action('Back to the week',()=>{close();$('weekTitle').focus()}));
    if(data.earlier)acts.append(action('The year before',()=>go(data.back+1)));if(data.back)acts.append(action('The year after',()=>go(data.back-1)));
  }
  function list(){
    const held=months().filter(month=>data.months[month]).reverse();$('yearBelow').hidden=!held.length;
    $('yearRows').replaceChildren(el('p',t('From the middle outwards: people, good moments, habits, home, work.')),...held.map(month=>{const row=el('div',null,'sky-row');row.append(own(el('b',full(month))),own(el('span',told(data.months[month]))));return row}));
  }
  /** A picture for the wall or for a friend. It holds light and two dates, and nobody's name. */
  async function picture(){
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),family=getComputedStyle(document.body).fontFamily;canvas.width=1080;canvas.height=1350;
    const sky=c.createLinearGradient(0,0,0,1350);sky.addColorStop(0,'#040814');sky.addColorStop(.7,'#0c2036');sky.addColorStop(1,'#1d3a50');c.fillStyle=sky;c.fillRect(0,0,1080,1350);
    const g={x:540,y:590,r:470,fine:3.4};night(c,g);trails(c,g,0,data.days);
    c.textAlign='center';c.fillStyle='#f2f7f9';c.font=`500 44px ${family}`;c.fillText(full(months()[0])+' – '+full(months()[11]),540,1215,980);c.fillStyle='#a9c0cc';c.font=`400 30px ${family}`;c.fillText('Swasthi',540,1275);
    const blob=await new Promise(done=>canvas.toBlob(done,'image/png')),name='swasthi-'+months()[11]+'.png',file=new File([blob],name,{type:'image/png'});
    if(matchMedia('(pointer: coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]})}catch(error){if(error.name!=='AbortError')throw Error('This did not work. Please try again.')}return}
    const link=el('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1e4);toast(t('The picture is saved. It has no names in it, only light.'),'success');
  }
  function swap(year){for(const id of ['weekSky','weekBelow'])$(id).hidden=year;$('yearSky').hidden=!year;if(!year)$('yearBelow').hidden=true}
  async function go(back){
    const mine=++asking,found=await api('/api/week/year?back='+back);if(mine!==asking)return;data=found;chosen=null;swap(true);words();list();draw(true);focus($('yearTitle'),$('yearSky'));
  }
  function close(){asking++;cancelAnimationFrame(frame);if(!$('yearSky').hidden)swap(false)}
  watch($('yearSky'),$('yearStage'),()=>{if(data&&!$('yearSky').hidden)draw()});
  // Leaving the page folds the year away, so that Your week opens as the week.
  new MutationObserver(()=>{if(!$('week').classList.contains('active'))close()}).observe($('week'),{attributes:true,attributeFilter:['class']});
  window.SaathiYear={open:()=>go(0),close};
})();
