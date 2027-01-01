/* Good moments are parijat, the flower that opens only in the dark. One line makes one flower. They are never counted aloud. */
(function(){
  'use strict';
  const {t,el,own,action,more,lights,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let data=null,reading=null,editing=false,open=false,fresh=null,ids={},older=false;
  const lang=()=>document.documentElement.lang||'en';
  const day=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(value));
  const month=value=>new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(value));
  const spread=value=>{const x=Math.sin(value*12.9898)*43758.5453;return x-Math.floor(x)};
  function read(item){reading=item;editing=open=false;render();focus($('momentsTitle'),$('momentsSky'))}
  async function another(){const {moment}=await api('/api/moments/any'+(reading?'?but='+reading.id:''));if(moment)read(moment)}
  async function remove(item){
    if(!await confirmAction({title:t('Let this one go?'),message:t('The flower goes, and its words with it.'),confirmLabel:t('Delete')}))return;
    await api('/api/moments/'+item.id,{method:'DELETE'});reading=null;await reload('moments');$('momentsTitle').focus();
  }
  function write(item){
    editing=!!item;if(!item)reading=null;open=false;render();const box=$('momentWords');box.value=item?.words||'';$('momentError').textContent='';if(small())$('momentsSky').scrollIntoView();box.focus({preventScroll:true});
  }
  function words(){
    const title=$('momentsTitle'),line=$('momentsSay'),acts=$('momentsActs'),form=$('momentsForm');acts.replaceChildren();title.removeAttribute('data-user-content');title.classList.toggle('long',!!reading&&!editing&&reading.words.length>70);
    form.hidden=!!reading&&!editing;$('momentsAdd').hidden=!form.hidden;$('momentSave').textContent=t(editing?'Save':'Keep it');$('momentWords').placeholder=t('Someone kept a seat for me');$('momentWords').setAttribute('aria-label',t('One good thing'));
    if(reading&&!editing){
      own(title).textContent=reading.words;line.textContent=day(reading.day);
      acts.append(...(data.moments.length>1?[action('Another one',another,'sky-primary')]:[]),...more('momentsMore',reading.words.slice(0,60),open,()=>{open=!open;render()},[action('Edit',()=>write(reading)),action('Delete',()=>remove(reading))]));return;
    }
    title.textContent=t(editing?'Say it your way.':'What was good, even a little?');
    line.textContent=t(editing?'':fresh?'It is open now. It will still be here on a darker day.':data.moments.length?'Press a flower to read it again.':'Parijat opens only in the dark. Write one line, and it waits here for a day that needs it.');
    if(!editing&&data.moments.length)acts.append(action('Show me one',another));
  }
  /** One parijat: white petals turned like a small wheel, around a heart the colour of fire. */
  function flower(x,y,size,turn,cls,id){
    let petals='';for(let n=0;n<7;n++)petals+=`<path transform="rotate(${(n*360/7+turn).toFixed(1)})" d="M0 0 C${size*.1} ${-size*.3} ${size*.02} ${-size*.62} ${size*.2} ${-size} C${size*.42} ${-size*.98} ${size*.56} ${-size*.74} ${size*.42} ${-size*.5} C${size*.32} ${-size*.3} ${size*.16} ${-size*.16} 0 0Z"/>`;
    return `<g class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"${id?` data-moment="${id}"`:''}><circle class="air" r="${(size*2.1).toFixed(1)}"/><g class="petals">${petals}</g><circle class="heart" r="${(size*.2).toFixed(1)}"/></g>`;
  }
  /** One bough reaches in from the side. Everything else grows from a place on it. */
  function bough(width,height,phone){
    const from=[width+(phone?40:260),height*(phone?.2:.12)],bend=[width*.62,height*(phone?.3:.28)],to=[width*.03,height*(phone?.56:.6)],at=p=>[0,1].map(n=>(1-p)**2*from[n]+2*p*(1-p)*bend[n]+p*p*to[n]);
    let thick='',over=[],under=[];for(let n=0;n<=24;n++){const [x,y]=at(n/24),wide=(phone?5:7)*(1-n/24)+1.2,knot=Math.sin(n*1.9)*2.2;over.push(`${x.toFixed(1)} ${(y+knot-wide).toFixed(1)}`);under.unshift(`${x.toFixed(1)} ${(y+knot+wide).toFixed(1)}`)}
    thick=`<path class="wood" d="M${over.join(' L')} L${under.join(' L')}Z"/>`;return {at,thick};
  }
  const leaf=(x,y,angle,size)=>`<path class="leaf" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)})" d="M0 0 C${size*.3} ${-size*.42} ${size*.75} ${-size*.3} ${size} 0 C${size*.75} ${size*.3} ${size*.3} ${size*.42} 0 0Z"/>`;
  function field(width,height){
    const top=height-(small()?74:96);let back='',grass='';
    for(let x=-1600;x<=width+1600;x+=22)back+=` L${x} ${(top-16-22*spread(x+3)-20*Math.sin(x/190)).toFixed(1)}`;
    for(let n=0,x=small()?-20:-900;x<width+(small()?20:900);n++,x+=5+6*spread(n)){const tall=14+34*spread(n*3.1)**2,lean=(spread(n*7.7)-.5)*26;grass+=`M${x.toFixed(1)} ${height+4} q${(lean*.2).toFixed(1)} -${(tall*.6+20).toFixed(1)} ${lean.toFixed(1)} -${(tall+34).toFixed(1)} q${(-lean*.5).toFixed(1)} ${(tall*.5).toFixed(1)} ${(3-lean).toFixed(1)} ${(tall+34).toFixed(1)}Z`}
    return [`<path class="far" d="M-1600 ${height+300}${back} L${width+1600} ${height+300}Z"/>`,`<path class="near" d="M-1600 ${height-26} H${width+1600} V${height+300} H-1600Z"/><path class="near" d="${grass}"/>`];
  }
  function draw(){
    if(!data)return;const stage=$('momentsStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=small(),room=Math.min(Math.floor(width/(phone?54:62)),14),shown=data.moments.slice(0,room);if(reading&&!shown.some(item=>item.id===reading.id)){if(shown.length>=room)shown.pop();shown.push(reading)}
    // Each opens at its own place along the bough, above it or below it by turns, so no two cover each other.
    shown.sort((a,b)=>spread(a.id*1.37)-spread(b.id*1.37));const {at,thick}=bough(width,height,phone),[far,near]=field(width,height),along=x=>{let low=0,high=1;for(let n=0;n<22;n++){const p=(low+high)/2;if(at(p)[0]>x)low=p;else high=p}return [low,at(low)]},slot=Math.min(width/Math.max(1,shown.length),phone?84:110),start=width/2-slot*shown.length/2;
    let twigs='',leaves='',blooms='';
    for(let n=0;n<(phone?11:17);n++){const [x,y]=at((n+.6)/(phone?11.4:17.4)),up=n%2?1:-1;leaves+=leaf(x,y,up*(38+50*spread(n*4.1))+(n%3?180:0),(phone?24:32)*(.75+.5*spread(n*2.9)))}
    const spots=shown.map((item,index)=>{
      const x=start+slot*(index+.5),[,[,y]]=along(x),side=index%2?1:-1,reach=(phone?34:46)+(phone?34:60)*spread(item.id*9.7),fx=Math.max(26,Math.min(width-26,x+(spread(item.id*6.1)-.5)*Math.max(0,slot-50))),fy=Math.max(30,y+side*reach),chosen=item.id===reading?.id,size=(phone?17:22)*(.88+.24*spread(item.id*4.9))*(chosen?1.35:1);
      twigs+=`<path class="twig" d="M${(x+14).toFixed(1)} ${along(x+14)[1][1].toFixed(1)} Q${(x+6).toFixed(1)} ${(y+side*reach*.5).toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}"/>`;leaves+=leaf((x+fx)/2+5,y+side*reach*.5,side*40+(index%4<2?180:0),phone?18:24);
      blooms+=flower(fx,fy,size,spread(item.id*3.3)*51,'bloom'+(chosen?' chosen':'')+(item.id===fresh?' opening':''),item.id);
      return {key:item.id,w:48,x:fx,y:fy,name:item.words,line:day(item.day),chosen,cls:'parijat'};
    });
    // A few buds are always there: something is still to open.
    for(const [n,place] of [.34,.62,.93].entries()){const [x,y]=at(place),side=n%2?1:-1;twigs+=`<path class="twig" d="M${x.toFixed(1)} ${y.toFixed(1)} q-4 ${side*9} -12 ${side*17}"/>`;blooms+=`<path class="bud" transform="translate(${(x-12).toFixed(1)} ${(y+side*17).toFixed(1)}) rotate(${side<0?-28:208})" d="M0 2 q-5 -8 0 -17 q5 9 0 17Z"/>`}
    const svg=$('momentsField');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.innerHTML='<defs><radialGradient id="parijatAir"><stop offset="0" stop-color="#ffe3b8" stop-opacity=".34"/><stop offset="1" stop-color="#ffe3b8" stop-opacity="0"/></radialGradient></defs>'+far+near+twigs+thick+leaves+blooms;
    lights($('momentsList'),spots,key=>read(shown.find(item=>item.id===Number(key))));
  }
  function list(){
    const groups=new Map();for(const item of data.moments){const key=month(item.day);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item)}
    $('momentsRows').replaceChildren(...[...groups].map(([name,items])=>{const box=el('section'),all=el('ul');box.append(el('h3',name),all);for(const item of items){const entry=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.words)),el('span',new Intl.DateTimeFormat(lang()+'-IN',{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(item.day))));row.onclick=()=>{read(item);$('momentsSky').scrollIntoView()};entry.append(row);all.append(entry)}return box}));
    $('momentsBelow').hidden=!data.moments.length;$('momentsOlder').hidden=!data.more;
  }
  function render(value){
    if(value?.moments)data=value;if(!data)return;words();draw();list();
  }
  $('momentsOlder').onclick=async event=>{
    if(older)return;older=true;const button=event.currentTarget,count=data.moments.length;
    try{const next=await api('/api/moments?after='+data.moments.at(-1).id);data={moments:[...data.moments,...next.moments],more:next.more};list();$('momentsRows').querySelectorAll('.sky-row')[count]?.focus()}catch(error){toast(t(error.message),'error')}finally{older=false;button.disabled=false}
  };
  $('momentsAdd').onclick=()=>write(null);
  $('momentsForm').onsubmit=async event=>{
    event.preventDefault();const box=$('momentWords'),button=$('momentSave'),said=box.value.trim();if(button.disabled)return;if(!said){box.focus();return}
    button.disabled=true;$('momentError').textContent='';
    try{
      if(editing){const {moment}=await api('/api/moments/'+reading.id,{method:'PUT',body:JSON.stringify({words:said})});reading=moment;editing=false}
      // The same words keep one id until they are saved, so a retry cannot grow two.
      else{const {moment}=await api('/api/moments',{method:'POST',body:JSON.stringify({words:said,client_id:ids[said]??=crypto.randomUUID()})});delete ids[said];fresh=moment.id;reading=null}
      box.value='';await reload('moments');$('momentsTitle').focus({preventScroll:true});
    }catch(error){$('momentError').textContent=t(error.message)}finally{button.disabled=false}
  };
  watch($('momentsSky'),$('momentsStage'),()=>requestAnimationFrame(draw));
  window.SaathiMoments={render,show:read,another:async()=>{fresh=null;await another()}};
})();
