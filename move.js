/* Movement: a road through the hills at dawn. Every walk, run or game stands beside it as a milestone, the newest one nearest.
   There is no goal and no empty stone for a day without one. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  const KINDS=['walk','run','ride','gym','yoga','swim','dance','game','other'],NAME={walk:'Walk',run:'Run',ride:'Cycling',gym:'Exercise',yoga:'Yoga',swim:'Swimming',dance:'Dance',game:'A game',other:'Something else'};
  let data=null,chosen=null,open=false,editing=null,clientId=null,frame=0;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN',{maximumFractionDigits:1}).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=(day,options={weekday:'long',day:'numeric',month:'long'})=>window.SaathiClock.say(day+'T00:00Z',options,'UTC'),far=value=>fill('{count} km',{count:number(value)});
  const long=minutes=>{const h=Math.floor(minutes/60),m=minutes%60;return [h&&fill(h===1?'1 hour':'{count} hours',{count:number(h)}),m&&fill('{count} min',{count:number(m)})].filter(Boolean).join(' ')};
  const title=item=>item.what?item.what[0].toLocaleUpperCase()+item.what.slice(1):t(NAME[item.kind]),size=item=>[item.km&&far(item.km),item.steps&&fill('{count} steps',{count:number(item.steps)}),item.minutes&&long(item.minutes)].filter(Boolean).join(', ');
  const find=id=>data?.entries.find(item=>item.id===id),pick=id=>{chosen=id;open=false;render();focus($('movesTitle'),$('movesSky'))};
  const again=async()=>{await reload('moves','week');$('movesTitle').focus({preventScroll:true})};
  async function remove(item){if(!await confirmAction({title:t('Take this one away?'),message:title(item)+', '+size(item),confirmLabel:t('Remove')}))return;await api('/api/moves/'+item.id,{method:'DELETE'});chosen=null;open=false;await again()}

  function words(){
    const head=$('movesTitle'),line=$('movesSay'),acts=$('movesActs'),item=find(chosen),{km,minutes,nearly}=data.year;acts.replaceChildren();line.replaceChildren();
    if(item){head.replaceChildren(own(el('span',title(item)+', '+size(item))));line.textContent=date(item.day);acts.append(action('Change it',()=>write(item),'sky-secondary'),...more('movesMore',title(item),open,()=>{open=!open;render()},[action('Remove',()=>remove(item)),action('The whole road',()=>pick(null))]));return}
    const road=Number(km);
    if(!data.entries.length){head.textContent=t('Where did your feet take you?');line.textContent=t('A walk to the temple, a run, a game, yoga at home. Write it once it is done. There is no goal to reach here.')}
    else{
      head.textContent=road?fill(nearly?'About {count} km since 1 January':'{count} km since 1 January',{count:number(road)}):minutes?fill('{time} since 1 January',{time:long(minutes)}):t('A new year, a new road');
      // Two roads many people know: a marathon is 42.195 km, and the walk to Dandi in 1930 was about 385 km.
      line.textContent=road>=385?t('That is longer than the road from Sabarmati to Dandi.'):road>=42.2?t('That is longer than a marathon.'):road&&minutes?fill('And {time} that were written down by the clock.',{time:long(minutes)}):t('Every stone is a day you moved. The days between them are only road.');
    }
    acts.append(action('Write one',()=>write(),'sky-primary'));
  }
  function draw(){
    if(!data)return;const stage=$('movesStage'),width=stage.clientWidth;if(!width)return;
    const phone=width<560,room=phone?4:7;let shown=data.entries.slice(0,room);const mine=find(chosen);if(mine&&!shown.includes(mine))shown=[...shown.slice(0,room-1),mine];
    const large=window.SaathiSky.text(),step=(phone?94:96)*large,height=Math.max(phone?430:480,shown.length*step+150),svg=$('movesRoad');stage.style.minHeight=height+'px';svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.style.height=height+'px';
    // The road narrows as it climbs to the horizon, swinging from side to side between the stones.
    const top=78,half=y=>{const near=(y-top)/(height-top);return 4+near*near*(phone?38:62)},middle=y=>{const near=(y-top)/(height-top);return width*(.52+Math.sin(near*7.2+.4)*.15*(1-near*.35))},left=[],right=[];
    for(let y=top+18;y<=height+60;y+=12){left.push(`${(middle(y)-half(y)).toFixed(1)} ${y}`);right.unshift(`${(middle(y)+half(y)).toFixed(1)} ${y}`)}
    const marks=[];for(let y=top+30,gap=14;y<height;y+=gap*2){gap=10+(y-top)/height*34;marks.push(`<path d="M${middle(y).toFixed(1)} ${y.toFixed(0)}L${middle(y+gap).toFixed(1)} ${(y+gap).toFixed(0)}" stroke-width="${(1+half(y)*.07).toFixed(1)}"/>`)}
    const ridge=(base,tall,seed,cls)=>{let d=`M-1600 ${height}V${base}`;for(let x=-1600;x<=width+1600;x+=80)d+=`L${x} ${(base-tall*(.5+.5*Math.sin(x*.0061+seed))*(.6+.4*Math.sin(x*.017+seed*3))).toFixed(1)}`;return `<path class="${cls}" d="${d}V${height+400}Z"/>`};
    // Fields fold towards the walker, each a little darker, and a few trees keep the road company.
    const fields=[0,1,2,3,4].map(index=>{const near=(index+1)/5,base=top+30+near*near*(height-top)*.72;return ridge(base,8+near*26,index*1.9+.6,'move-field f'+index)}).join('');
    const trees=[[.1,.1],[.86,.07],[.95,.16],[.05,.3],[.9,.42]].map(([x,at])=>{const y=top+30+at*(height-top),r=5+at*58;return `<g class="move-tree"><path d="M${width*x} ${y}v${-r*1.5}" stroke-width="${1+at*6}"/><circle cx="${width*x}" cy="${y-r*1.9}" r="${r}"/><circle cx="${width*x-r*.8}" cy="${y-r*1.45}" r="${r*.7}"/><circle cx="${width*x+r*.85}" cy="${y-r*1.5}" r="${r*.66}"/></g>`}).join('');
    svg.innerHTML=`<circle class="move-sun" cx="${width*.52}" cy="${top-4}" r="34"/>${ridge(top+14,58,1.2,'move-far')}${ridge(top+40,38,3.1,'move-mid')}<path class="move-land" d="M-1600 ${height+400}V${top+34}Q${width*.5} ${top-4} ${width+1600} ${top+34}V${height+400}Z"/>${fields}${trees}<path class="move-road" d="M${left.join('L')}L${right.join('L')}Z"/><g class="move-line">${marks.join('')}</g>`;
    lights($('movesList'),shown.map((item,index)=>{
      // The newest stone stands nearest, at the foot of the road.
      const y=height-64*large-index*step,side=index%2?1:-1,w=Math.min(phone?132:176,width*.4)*(1-index*(phone?.03:.045)),x=Math.max(w/2,Math.min(width-w/2,middle(y)+side*(half(y)+w/2+(phone?4:22))));
      return {key:item.id,name:title(item),line:size(item),chosen:item.id===chosen,w,x,y:y-26*large,cls:'milestone'};
    }),key=>pick(Number(key)));
  }
  function below(){
    const box=$('movesWeeks'),most=Math.max(1,...data.weeks.map(week=>Number(week.km)));$('movesBelow').hidden=!data.entries.length;
    box.replaceChildren(...data.weeks.map(week=>{const row=el('li'),road=el('i');road.style.width=Math.max(Number(week.km)?3:0,Number(week.km)/most*100)+'%';const from=date(week.week,{day:'numeric',month:'short'}),to=date(new Date(Date.parse(week.week)+6*864e5).toISOString().slice(0,10),{day:'numeric',month:'short'});
      row.append(el('b',week.week>new Date(Date.parse(data.today)-7*864e5).toISOString().slice(0,10)?t('This week'):from+' – '+to),el('span',[Number(week.km)&&far(week.km),week.minutes&&long(week.minutes)].filter(Boolean).join(', ')),road);return row}));
    const rest=data.entries.slice(5);$('movesAll').hidden=!rest.length;$('movesRows').replaceChildren(...rest.map(item=>{const entry=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',title(item)+', '+size(item))),el('span',date(item.day,{day:'numeric',month:'long',year:'numeric'})));row.onclick=()=>pick(item.id);entry.append(row);return entry}));
  }
  function render(value){if(value?.entries)data=value;if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;words();below();phrase();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}

  const kind=field('select','movesKind'),what=field('input','movesWhat',{maxLength:60,autocomplete:'off'}),km=field('input','movesKm',{type:'number',inputMode:'decimal',min:'0.01',max:'1000',step:'0.01'}),minutes=field('input','movesMinutes',{type:'number',inputMode:'numeric',min:'1',max:'1440',step:'1'}),steps=field('input','movesSteps',{type:'number',inputMode:'numeric',min:'1',max:'200000',step:'1'}),day=field('input','movesDay',{type:'date',required:true});
  const named=()=>{$('movesWhatLine').hidden=!['game','other'].includes(kind.value)};kind.onchange=named;
  function phrase(){
    for(const [node,label] of [[kind,'What you did'],[what,'Which one'],[km,'Kilometres'],[minutes,'Minutes'],[steps,'Steps'],[day,'On which day']])node.setAttribute('aria-label',t(label));what.placeholder=t('cricket, garba');for(const node of [km,minutes,steps])node.placeholder='0';
    choices(kind,KINDS,value=>t(NAME[value]));sentence($('movesSentence'),'{kind}, on {day}',{kind,day});sentence($('movesWhatLine'),'It was {what}.',{what});sentence($('movesSizeLine'),'{km} km, or {minutes} minutes, or {steps} steps',{km,minutes,steps});
  }
  function write(item){editing=item?.id??null;clientId=crypto.randomUUID();$('movesError').textContent='';phrase();kind.value=item?.kind||data?.entries[0]?.kind||'walk';what.value=item?.what||'';km.value=item?.km||'';minutes.value=item?.minutes||'';steps.value=item?.steps||'';day.max=window.SaathiClock.date();day.value=item?.day||day.max;named();$('movesSheetTitle').textContent=t(item?'Change it':'What did you do?');$('movesSheet').showModal();(item?km:kind).focus()}
  sheet({dialog:$('movesSheet'),form:$('movesForm'),error:$('movesError'),close:$('movesClose'),back:$('movesTitle'),save:async()=>{
    if(!Number(km.value)&&!Number(minutes.value)&&!Number(steps.value)){km.focus();throw new Error(t('Say how far or how long.'))}
    const got=await api('/api/moves'+(editing?'/'+editing:''),{method:editing?'PUT':'POST',body:JSON.stringify({client_id:clientId,kind:kind.value,what:what.value,km:km.value||null,minutes:minutes.value||null,steps:steps.value||null,day:day.value})});chosen=editing?got.entry.id:null;open=false;$('movesSheet').close();await again();
  }});
  watch($('movesSky'),$('movesStage'),()=>requestAnimationFrame(draw));
  window.SaathiMoves={render,title,size,show:id=>pick(Number(id))};
})();
