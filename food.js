/* "What shall we eat?" is asked in every home, every day. The moon is a thali, and the dish that has waited longest sits in the middle of it. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id),DAY=864e5;
  let data=null,chosen=null,passed=[],open=false,editing=null,frame=0;const picked=new Set();
  const lang=()=>document.documentElement.lang||'en',today=()=>window.SaathiClock.date(),number=value=>new Intl.NumberFormat(lang()).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const slot=()=>{const hour=window.SaathiClock.hour();return hour<11?'morning':hour<16?'noon':'evening'};
  // Dishes that many homes know, so that nobody begins with an empty page. Each is kept in the words of the person who touched it.
  const KNOWN=[['Khichdi','ખીચડી','खिचड़ी','evening','#e0a12c'],['Dal rice','દાળ ભાત','दाल चावल','noon','#e9c45c'],['Poha','પૌંઆ','पोहा','morning','#f0cf5a'],['Roti and sabzi','રોટલી શાક','रोटी सब्ज़ी','any','#6f8f3a'],['Upma','ઉપમા','उपमा','morning','#efe2c4'],['Idli','ઈડલી','इडली','any','#f8f4ea'],['Paratha','પરાઠા','पराठा','morning','#b98246'],['Thepla','થેપલાં','थेपला','any','#a3983a'],['Dosa','ઢોસા','डोसा','evening','#d59a4e'],['Pulao','પુલાવ','पुलाव','any','#e2cb94'],['Rajma rice','રાજમા ચાવલ','राजमा चावल','noon','#8b3a2a'],['Kadhi','કઢી','कढ़ी','any','#f0d27a'],['Chole','છોલે','छोले','any','#84552f'],['Eggs','ઈંડાં','अंडे','any','#f6dd8c'],['Pav bhaji','પાવભાજી','पाव भाजी','evening','#b9452f'],['Bhakri','ભાખરી','भाकरी','evening','#a87b4a']];
  const word=dish=>dish[{gu:1,hi:2}[lang()]||0],known=()=>{const here=new Set((data?.dishes||[]).map(dish=>dish.name.toLocaleLowerCase()));return KNOWN.filter(dish=>!dish.slice(0,3).some(name=>here.has(name.toLocaleLowerCase())))};
  const find=id=>data.dishes.find(dish=>dish.id===id),last=dish=>dish.eaten.at(-1)?.on||null,waited=dish=>Math.round((Date.parse(today())-Date.parse(last(dish)||dish.since))/DAY),now=()=>data.dishes.find(dish=>dish.eaten.some(one=>one.on===today()&&one.meal===slot()));
  // The longest wait comes first. A dish made for another hour is offered only when nothing else is left.
  const longest=(a,b)=>waited(b)-waited(a)||Number(Boolean(last(a)))-Number(Boolean(last(b)))||a.id-b.id;
  const order=()=>[...data.dishes].sort((a,b)=>Number(![slot(),'any'].includes(a.meal))-Number(![slot(),'any'].includes(b.meal))||longest(a,b));
  const offer=()=>{const all=order(),fits=all.filter(dish=>[slot(),'any'].includes(dish.meal)),pool=fits.length?fits:all;return pool.find(dish=>!passed.includes(dish.id))||pool[0]};
  const again=async()=>{await reload('food');$('foodTitle').focus()},send=(path,method,body)=>api('/api/food'+path,{method,body:JSON.stringify(body||{})});
  const line=dish=>{const days=waited(dish);return last(dish)?days<=0?t('Today'):days===1?t('Yesterday'):fill('{count} days ago',{count:number(days)}):t('Not yet')};
  const pick=id=>{chosen=Number(id);open=false;render();focus($('foodTitle'),$('foodSky'))};
  const mark=(dish,method)=>send(`/${dish.id}/eaten`,method,{on:today(),meal:slot()});
  async function remove(dish){if(!await confirmAction({title:t('Take this dish off the plate?'),message:t('Swasthi will not offer it again. You can write it back at any time.'),confirmLabel:t('Take it off')}))return;await send('/'+dish.id,'DELETE');chosen=null;open=false;await again()}
  async function shop(dish){await api('/api/tasks',{method:'POST',body:JSON.stringify({title:fill('Buy for {name}: {needs}',{name:dish.name,needs:dish.needs.join(', ')}).slice(0,180),priority:'medium'})});state.loadedSections?.delete('tasks');state.loadedSections?.delete('today');toast(t('It is in your Planner.'),'success')}
  function words(){
    const title=$('foodTitle'),about=$('foodSay'),acts=$('foodActs');acts.replaceChildren();title.textContent=about.textContent='';
    if(!data.dishes.length){
      title.textContent=t('What does your home cook?');about.textContent=t('Touch what you know. Swasthi remembers which dish has waited longest, so that one question is lighter every day.');
      const list=el('div',null,'food-known');for(const dish of KNOWN){const key=dish[0],chip=action('',()=>{},'food-chip');own(chip).textContent=word(dish);chip.setAttribute('aria-pressed',String(picked.has(key)));chip.onclick=()=>{picked.has(key)?picked.delete(key):picked.add(key);chip.setAttribute('aria-pressed',String(picked.has(key)));keep.hidden=!picked.size;draw()};list.append(chip)}
      const keep=action('Put these on the plate',async()=>{await send('','POST',{dishes:KNOWN.filter(dish=>picked.has(dish[0])).map(dish=>({name:word(dish),meal:dish[3]}))});picked.clear();await again()},'sky-primary');keep.hidden=!picked.size;
      acts.append(list,keep,action('Write another dish',()=>write(null)));return;
    }
    const eaten=now(),dish=chosen!==null&&find(chosen)||eaten||offer(),hour=slot(),rare=()=>more('foodMore',dish.name,open,()=>{open=!open;render()},[...(dish.needs.length?[action('Put what it needs in the Planner',()=>shop(dish))]:[]),action('Edit',()=>write(dish)),action('Take it off',()=>remove(dish))]);
    chosen=dish.id;
    if(dish===eaten){say(title,'{name} it is.',{name:dish.name});about.textContent=t('One question less today. It goes to the back of the line now.');acts.append(action('Something else after all',async()=>{await mark(dish,'DELETE');passed=[dish.id];chosen=null;await again()}),...rare());return}
    say(title,{morning:'{name} this morning?',noon:'{name} for lunch?',evening:'{name} tonight?'}[hour],{name:dish.name});
    const days=waited(dish),parts=[document.createTextNode(!last(dish)?t('It has not been on the plate since you wrote it here.'):days<=0?t('You already had it today.'):days===1?t('You had it yesterday.'):fill('You last had it {count} days ago.',{count:number(days)}))];
    if(dish.needs.length){const needs=el('span');say(needs,'It needs {needs}.',{needs:dish.needs.join(', ')});parts.push(document.createTextNode(' '),needs)}
    about.append(...parts);
    acts.append(action('Yes, this one',async()=>{if(eaten)await mark(eaten,'DELETE');await mark(dish,'POST');passed=[];open=false;await again()},'sky-primary'),...(data.dishes.length>1?[action('Something else',()=>{passed.push(dish.id);chosen=null;open=false;let next=offer();if(passed.includes(next.id)){passed=[dish.id];next=offer()}chosen=next.id;render();title.focus()})]:[]),...rare());
  }
  const FOODS=['#58853a','#d9792a','#8b3054','#e0a12c','#b9452f','#84552f','#f4d06a'],colour=(dish,seed)=>KNOWN.find(one=>one.slice(0,3).some(name=>name.toLocaleLowerCase()===dish.toLocaleLowerCase()))?.[4]||FOODS[seed%FOODS.length];
  function draw(){
    if(!data)return;const stage=$('foodStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<520,R=Math.min(width/2-4,height/2-(phone?6:24),290),cx=width/2,cy=height/2,svg=$('foodPlate');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    svg.innerHTML=`<defs><radialGradient id="foodSteel" cx=".4" cy=".34" r=".8"><stop offset="0" stop-color="#fbfaf2"/><stop offset=".55" stop-color="#dfe3e0"/><stop offset="1" stop-color="#a9b3b6"/></radialGradient></defs><circle class="food-glow" cx="${cx}" cy="${cy}" r="${R}"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#foodSteel)"/><circle cx="${cx}" cy="${cy}" r="${R-7}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${R-13}" fill="none" stroke="#7d8a8f" stroke-opacity=".35" stroke-width="2"/>${[[-.36,-.5,.13],[.3,-.16,.09],[-.2,.26,.11],[.42,.4,.15],[-.62,.1,.07],[.1,.66,.07]].map(([x,y,r])=>`<circle cx="${cx+x*R}" cy="${cy+y*R}" r="${r*R}" fill="#8d9a9c" fill-opacity=".1"/>`).join('')}`;
    const around=phone?5:6;let shown;
    if(data.dishes.length){const first=find(chosen)||offer();shown=[first,...order().filter(dish=>dish!==first)].slice(0,around+1).map(dish=>({key:dish.id,name:dish.name,line:line(dish),seed:dish.id,chosen:dish===first}))}
    else shown=KNOWN.filter(dish=>picked.has(dish[0])).slice(0,around+1).map(dish=>({key:dish[0],name:word(dish),line:'',seed:KNOWN.indexOf(dish)}));
    const ring=shown.length-1,w=Math.min(phone?92:132,R*.58);
    lights($('foodList'),shown.map((dish,index)=>{const turn=-Math.PI/2+(index-1)/Math.max(1,ring)*2*Math.PI,far=index?R*(phone?.63:.62):0;return {...dish,w,x:cx+Math.cos(turn)*far,y:cy+Math.sin(turn)*far-(phone?14:16),cls:'bowl'+(data.dishes.length?'':' offered'),vars:{'--food':colour(dish.name,dish.seed)}}}),key=>{if(data.dishes.length)return pick(key);picked.delete(key);render()});
  }
  function rows(){
    const box=$('foodRows'),parts=[];if(data.dishes.length>1){const list=el('ul');for(const dish of [...data.dishes].sort(longest)){const item=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',dish.name)),own(el('span',line(dish))));row.onclick=()=>pick(dish.id);item.append(row);list.append(item)}const part=el('section');part.append(el('h2',t('Who has waited longest')),list);parts.push(part)}
    const left=data.dishes.length?known():[];if(left.length){const part=el('section'),list=el('div',null,'food-known');part.append(el('h2',t('Do you make these too?')),list);for(const dish of left)list.append(own(Object.assign(action('',async()=>{await send('','POST',{dishes:[{name:word(dish),meal:dish[3]}]});await reload('food')},'food-chip'),{textContent:word(dish)})));parts.push(part)}
    box.replaceChildren(...parts);$('foodBelow').hidden=!parts.length;
  }
  function render(value){if(value?.dishes)data=value;if(!data)return;if(chosen!==null&&!find(chosen))chosen=null;$('foodAdd').hidden=!data.dishes.length;words();rows();phrase();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
  const name=field('input','foodName',{maxLength:60,required:true,autocomplete:'off'}),meal=field('select','foodMeal'),needs=field('input','foodNeeds',{maxLength:300,autocomplete:'off'});
  function phrase(){name.placeholder=t('khichdi');needs.placeholder=t('rice, dal');for(const [node,label] of [[name,'The dish'],[meal,'When it is eaten'],[needs,'What it needs, with commas']])node.setAttribute('aria-label',t(label));choices(meal,['any','morning','noon','evening'],value=>t({any:'at any time',morning:'for breakfast',noon:'for lunch',evening:'for dinner'}[value]));sentence($('foodSentence'),'We make {name} {meal}. It needs {needs}.',{name,meal,needs})}
  function write(dish){editing=dish?.id??null;$('foodError').textContent='';phrase();name.value=dish?.name||'';meal.value=dish?.meal||'any';needs.value=dish?.needs.join(', ')||'';$('foodSheetTitle').textContent=t(dish?'Change it as you like':'A dish of your home');$('foodSheet').showModal();name.focus()}
  $('foodAdd').onclick=()=>write(null);
  sheet({dialog:$('foodSheet'),form:$('foodForm'),error:$('foodError'),close:$('foodClose'),back:$('foodAdd'),save:async()=>{
    const body={name:name.value,meal:meal.value,needs:needs.value.split(/[,،\n]/).map(one=>one.trim()).filter(Boolean)},saved=await send(editing?'/'+editing:'',(editing?'PUT':'POST'),editing?body:{dishes:[body]});
    chosen=editing??saved.dishes.find(dish=>dish.name.toLocaleLowerCase()===body.name.trim().replace(/\s+/g,' ').toLocaleLowerCase())?.id??null;open=false;$('foodSheet').close();await again();
  }});
  watch($('foodSky'),$('foodStage'),()=>requestAnimationFrame(draw));
  window.SaathiFood={render,show:pick};
})();
