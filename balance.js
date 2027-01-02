/* Balance: the mobile that hangs above a cradle, the first balance anybody ever looked at. Three small things for doing
   hang on one arm and three for being on the other. A thing grows with the days it was part of, and the arms lean. */
(function(){
  'use strict';
  const {t,el,action,text,focus,calm}=window.SaathiSky,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',KEY='swasthi-balance';
  // The name, the page where it can grow, and the little thing that stands for it: a book, a house, a leaf, a parrot, a flower, a moon.
  const PARTS={
    work:['Work and study','nights','Study time','M-15 -13 Q-7 -18 0 -12 Q7 -18 15 -13 V11 Q7 6 0 12 Q-7 6 -15 11Z M0 -12 V12'],
    home:['Home and money','home','Home','M0 -18 L17 -3 H13 V15 H-13 V-3 H-17Z M-4 15 V4 H4 V15'],
    body:['Body','moves','Movement','M0 -19 C16 -9 15 10 0 18 C-15 10 -16 -9 0 -19Z M0 -13 V18 M0 -2 L7 -7 M0 5 L8 0 M0 -2 L-7 -7 M0 5 L-8 0'],
    people:['People','people','Your people','M-15 -5 C-15 -15 -4 -18 2 -12 C10 -9 12 0 9 7 L17 17 L4 13 C-5 14 -11 7 -10 -1 L-17 1Z M-8 -9 h.1 M-2 -2 C3 -1 6 4 6 8'],
    joy:['Joy','moments','Good moments','M0 -6 C-8 -22 8 -22 0 -6 C14 -17 22 -3 6 0 C20 7 9 20 2 6 C2 22 -14 17 -5 4 C-19 9 -21 -7 -6 -3 C-19 -13 -6 -22 0 -6Z M-3.500 0 A3.500 3.500 0 1 0 3.500 0 A3.500 3.500 0 1 0 -3.500 0'],
    quiet:['Quiet','journal','Journal','M6 -18 A18 18 0 1 0 17 8 A14.500 14.500 0 0 1 6 -18Z']};
  const KINDS={task:'To do',meeting:'Meetings',practice:'Practice',focus:'Quiet work',learnt:'Study time',home:'Home',bill:'Bills',brought:'To bring',move:'Movement',sleep:'Sleep',reading:'Health',talk:'You talked',story:'Stories',good:'Good moments',lived:'Someday',journal:'Journal',checkin:'Check-ins'};
  const ORDER=['work','home','body','people','joy','quiet'];
  let data=null,chosen=null,turn=0,still=[0,0,0];
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN').format(value),fill=(words,values)=>t(words).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const days=count=>fill(count===1?'1 day':'{count} days',{count:number(count)}),part=name=>data.parts.find(one=>one.part===name),total=()=>data.parts.reduce((sum,one)=>sum+one.days,0);
  // What someone wants more of is a wish kept on this device. It is never sent.
  const wish=()=>{try{const kept=localStorage.getItem(KEY);return PARTS[kept]?kept:null}catch(_){return null}},want=name=>{try{name?localStorage.setItem(KEY,name):localStorage.removeItem(KEY)}catch(_){}};
  const lean=()=>{const sum=names=>names.reduce((all,name)=>all+part(name).days,0),doing=sum(ORDER.slice(0,3)),being=sum(ORDER.slice(3));return doing+being?(being-doing)/(doing+being):0};
  const begun=()=>data.parts.reduce((sum,one)=>sum+one.days,0)>=6;
  const pick=name=>{chosen=name===chosen?null:name;words();draw(still);if(chosen)settle(2.4);focus($('balanceTitle'),$('balanceSky'))};

  function words(){
    const head=$('balanceTitle'),line=$('balanceSay'),rows=$('balanceKinds'),acts=$('balanceActs'),hoped=wish();acts.replaceChildren();rows.replaceChildren();
    if(chosen){
      const one=part(chosen),[name,view,label]=PARTS[chosen];head.textContent=t(name);
      line.textContent=(one.days?fill('{days} of the last {span}.',{days:days(one.days),span:number(data.span)}):t('Nothing is written here in the last four weeks.'))+' '+(one.before||one.days?fill('In the four weeks before that, {days}.',{days:days(one.before)}):t('That may be just right for now.'));
      rows.append(...one.kinds.map(kind=>{const row=el('li');row.append(el('b',t(KINDS[kind.kind])),el('span',days(kind.days)));return row}));
      acts.append(action(label,()=>openView(view),'sky-primary'),action(hoped===chosen?'This is enough for me':'I want more of this',()=>{want(hoped===chosen?null:chosen);words();draw(still);$('balanceTitle').focus({preventScroll:true})}),action('The whole mobile',()=>pick(chosen)));
    }else if(!begun()){
      head.textContent=t('It hangs still for now');line.textContent=t('Each thing you write here gives it weight: a talk, a walk, a page. In a few days you will see which way your life is leaning.');
    }else{
      const tilt=lean(),sorted=[...data.parts].sort((a,b)=>b.days-a.days),most=sorted[0],least=sorted.at(-1);
      head.textContent=t(Math.abs(tilt)<.16?'Doing and being, side by side':tilt<0?'These weeks leaned towards doing':'These weeks leaned towards being');
      line.textContent=fill('{most}: {days}. {least}: {few}. The parts need not be equal. Only you know if this is right for now.',{most:t(PARTS[most.part][0]),days:days(most.days),least:t(PARTS[least.part][0]),few:days(least.days)});
    }
    if(hoped&&!chosen){const one=part(hoped);rows.append(el('li',fill('You wanted more of this: {name}. In the last 7 days, {days}.',{name:t(PARTS[hoped][0]),days:days(one.week)}),'balance-wish'));acts.append(action('See it',()=>pick(hoped)))}
    rows.hidden=!rows.children.length;
  }

  // The stage is 360 wide. Angles are in degrees, and an arm that carries more goes down.
  const turned=()=>{const arm=names=>{const [a,b,c]=names.map(name=>part(name).days),sum=a+b+c;return sum?Math.max(-15,Math.min(15,(c-a)/sum*17)):0};return [Math.max(-11,Math.min(11,lean()*15)),arm(ORDER.slice(0,3)),arm(ORDER.slice(3))]};
  function places([main,left,right]){
    const end=(x,y,half,angle)=>{const r=angle*Math.PI/180;return [x+half*Math.cos(r),y+half*Math.sin(r)]},top=[180,64],L=end(...top,-90,main),R=end(...top,90,main),hang=(at,angle,names)=>{
      const y=at[1]+46,a=end(at[0],y,-58,angle),c=end(at[0],y,58,angle),ends=[a,[at[0],y],c],drop=[54,132+(text()>1||$('balanceSky').clientWidth<350?56:0),70];return {at:[at[0],y],ends,spots:names.map((name,n)=>({name,x:ends[n][0],y:ends[n][1]+drop[n]+(names[0]==='people'&&n!==1?14:0),from:ends[n]}))}};
    return {top,L,R,arms:[hang(L,left,ORDER.slice(0,3)),hang(R,right,ORDER.slice(3))]};
  }
  function draw(angles){
    const at=places(angles),lines=$('balanceLines'),list=$('balanceParts'),path=(d,cls)=>{const node=document.createElementNS(NS,'path');node.setAttribute('d',d);node.setAttribute('class',cls);return node},p=([x,y])=>x.toFixed(1)+' '+y.toFixed(1);
    const bow=(a,c,rise)=>`M${p(a)} Q${((a[0]+c[0])/2).toFixed(1)} ${((a[1]+c[1])/2-rise).toFixed(1)} ${p(c)}`,thread=(a,c)=>`M${p(a)} L${p(c)}`;
    lines.replaceChildren(path(thread([180,0],[at.top[0],at.top[1]-9]),'thread'),path(bow(at.L,at.R,18),'arm'),...at.arms.flatMap((arm,n)=>[path(thread(n?at.R:at.L,[arm.at[0],arm.at[1]-6]),'thread'),path(bow(arm.ends[0],arm.ends[2],12),'arm')]),...at.arms.flatMap(arm=>arm.spots.map((spot,n)=>path(thread([spot.from[0],spot.from[1]-(n===1?6:0)],[spot.x,spot.y-22*size(spot.name)]),'thread'+(wish()===spot.name?' gold':'')))));
    for(const spot of at.arms.flatMap(arm=>arm.spots)){
      let button=list.querySelector(`[data-part="${spot.name}"]`);const one=part(spot.name);
      if(!button){const item=el('li');button=el('button',null,'toy');button.type='button';button.dataset.part=spot.name;button.onclick=()=>pick(spot.name);button.insertAdjacentHTML('beforeend','<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="'+PARTS[spot.name][3]+'"/></svg>');button.append(el('b'),el('small'));item.append(button);list.append(item)}
      button.style.left=(spot.x/3.6).toFixed(2)+'%';button.style.top=(spot.y/4).toFixed(2)+'%';button.style.setProperty('--size',size(spot.name).toFixed(2));button.className='toy '+spot.name+(one.days?'':' bare')+(chosen===spot.name?' chosen':'');button.setAttribute('aria-pressed',String(chosen===spot.name));
      button.children[1].textContent=t({work:'Work',home:'Home'}[spot.name]||PARTS[spot.name][0]);button.children[2].textContent=days(one.days);
    }
  }
  const size=name=>.72+.62*Math.sqrt(part(name).days/data.span);
  /** It sways once and comes to rest, the way a hand would leave it. */
  function settle(push=9){
    const goal=turned(),mine=++turn,from=performance.now();still=goal;if(calm.matches)return draw(goal);
    const step=now=>{if(mine!==turn)return;const s=(now-from)/1000,fade=Math.exp(-1.7*s);draw(goal.map((angle,n)=>angle+push*(n===1?-.7:1)*fade*Math.cos((3.1+n*.7)*s)));if(fade>.02&&!document.hidden)requestAnimationFrame(step);else draw(goal)};requestAnimationFrame(step);
  }
  function render(value){const fresh=!!value?.parts;if(fresh)data=value;if(!data)return;words();still=turned();draw(still);if(fresh)settle()}
  window.SaathiBalance={render,show:name=>{chosen=PARTS[name]?name:null;render()},PARTS};
})();
