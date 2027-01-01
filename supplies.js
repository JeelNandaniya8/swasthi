/* What a home uses up, as jars of light on a kitchen shelf at night. The light falls a little every day, so what is about to end is seen before it is missed. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,focus,reload}=window.SaathiSky,$=id=>document.getElementById(id);
  let items=null,chosen=null,open=false,editing=null,filling=null,frame=0,clientId=crypto.randomUUID();
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN',{maximumFractionDigits:2}).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=day=>window.SaathiClock.say(day+'T00:00Z',{weekday:'long',day:'numeric',month:'long'},'UTC'),shift=(day,count)=>{const at=new Date(day+'T00:00:00Z');at.setUTCDate(at.getUTCDate()+count);return at.toISOString().slice(0,10)};
  const find=id=>items.find(item=>item.id===id),again=async()=>{await reload('supplies','calendar','reminders');$('suppliesTitle').focus()},send=(path,method,body)=>api('/api/supplies'+path,{method,...(body?{body:JSON.stringify(body)}:{})});
  // Things that many homes run out of. Touching one opens the sentence with the usual words already in it.
  const KNOWN=[['Medicine strip','ગોળીની પટ્ટી','दवा की पट्टी',1],['Gas cylinder','ગેસનો બાટલો','गैस सिलेंडर',30],['Wheat flour','ઘઉંનો લોટ','गेहूँ का आटा',7],['Rice','ચોખા','चावल',7],['Milk powder','દૂધનો પાવડર','दूध पाउडर',1],['Cooking oil','તેલ','तेल',7],['Soap','સાબુ','साबुन',30],['Pet food','પાલતુનો ખોરાક','पालतू का खाना',1]];
  const word=row=>row[{gu:1,hi:2}[lang()]||0],EVERY={1:'each day',7:'each week',30:'each month'};
  const counted=(value,unit)=>own(el('span',number(value)+(unit?' '+unit:'')));
  const line=item=>item.days<=0?t('Run out'):item.days===1?t('1 day'):fill('{count} days',{count:number(item.days)});
  const pick=id=>{chosen=Number(id);open=false;render();focus($('suppliesTitle'),$('suppliesSky'))};
  async function remove(item){if(!await confirmAction({title:t('Take this off the shelf?'),message:t('Swasthi will stop counting it. You can write it again at any time.'),confirmLabel:t('Take it off')}))return;await send('/'+item.id,'DELETE');chosen=null;open=false;await again()}
  async function shop(item){
    const before=item.ends_on,due=before>window.SaathiClock.date()?window.SaathiClock.fromInput(before+'T18:00'):null;
    await api('/api/tasks',{method:'POST',body:JSON.stringify({title:fill('Buy {name}',{name:item.name}),due_at:due,priority:'medium'})});state.loadedSections?.delete('tasks');state.loadedSections?.delete('today');toast(t('It is in your Planner.'),'success');
  }
  function words(){
    const title=$('suppliesTitle'),about=$('suppliesSay'),acts=$('suppliesActs');acts.replaceChildren();about.textContent='';
    if(!items.length){
      title.textContent=t('What must never run out?');about.textContent=t('Write how much there is and how fast it goes. Swasthi knows the day it ends, and tells you before that.');
      const list=el('div',null,'food-known');for(const row of KNOWN)list.append(own(Object.assign(action('',()=>write(null,row),'food-chip'),{textContent:word(row)})));acts.append(list,action('Write something else',()=>write(null),'sky-primary'));return;
    }
    const item=chosen!==null&&find(chosen)||items[0];chosen=item.id;const low=item.days<=7;
    if(item.days<=0)say(title,'{name} has run out.',{name:item.name});else say(title,item.days===1?'{name}: enough for today.':'{name}: enough for {count} days.',{name:item.name,count:number(item.days)});
    if(item.days<=0)about.textContent=fill('By the count, it ended on {day}.',{day:date(item.ends_on)});else say(about,{1:'There should be {left} now, and {used} goes each day. It lasts through {day}.',7:'There should be {left} now, and {used} goes each week. It lasts through {day}.',30:'There should be {left} now, and {used} goes each month. It lasts through {day}.'}[item.every_days],{left:counted(item.left,item.unit),used:number(item.used),day:date(item.ends_on)});
    acts.append(action('I bought more',()=>buy(item),low?'sky-primary':'sky-link'),action('Plan to buy it',()=>shop(item)),...more('suppliesMore',item.name,open,()=>{open=!open;render()},[action('Count it again',()=>write(item)),action('Take it off the shelf',()=>remove(item))]));
  }
  /** One glass jar, drawn from its foot. The light inside stands as high as what is left. */
  function jar(x,y,w,part,chosen,index){
    const h=w*1.26,lid=w*.16,neck=w*.34,top=y-h,inner=h-w*.17,level=Math.max(part>0?.045:0,part)*inner,body=(inset,from)=>`M${x-neck} ${from}Q${x-w/2+inset} ${from+w*.1} ${x-w/2+inset} ${from+w*.3}V${y-w*.1-inset}Q${x-w/2+inset} ${y-inset} ${x-w/2+w*.13} ${y-inset}H${x+w/2-w*.13}Q${x+w/2-inset} ${y-inset} ${x+w/2-inset} ${y-w*.1-inset}V${from+w*.3}Q${x+w/2-inset} ${from+w*.1} ${x+neck} ${from}Z`,surface=y-5-level;
    return `<g class="jar${chosen?' chosen':''}"><ellipse class="jar-glow" cx="${x}" cy="${y-level/2}" rx="${w*.72}" ry="${Math.max(w*.2,level*.72)}" style="opacity:${part>0?(chosen?.5:.3):0}"/><clipPath id="jarClip${index}"><path d="${body(5,top+lid)}"/></clipPath><path class="jar-back" d="${body(0,top+lid)}"/>${part>0?`<g clip-path="url(#jarClip${index})"><rect class="jar-light" x="${x-w/2}" y="${surface}" width="${w}" height="${level+8}"/><ellipse class="jar-top" cx="${x}" cy="${surface}" rx="${w/2-5}" ry="${w*.055}"/>${[[.2,.3],[-.24,.5],[.05,.72],[-.1,.18],[.28,.64]].map(([dx,up])=>`<circle class="jar-mote" cx="${x+dx*w}" cy="${y-8-up*level*.86}" r="${w*.018+.6}"/>`).join('')}</g>`:''}<path class="jar-glass" d="${body(0,top+lid)}"/><path class="jar-shine" d="M${x-w*.36} ${top+lid+w*.34}V${y-w*.3}"/><rect class="jar-lid" x="${x-neck-w*.05}" y="${top}" width="${(neck+w*.05)*2}" height="${lid}" rx="${w*.045}"/></g>`;
  }
  function draw(){
    if(!items)return;const stage=$('suppliesStage'),width=stage.clientWidth;if(!width)return;
    const phone=width<520,shown=items.length?items.slice(0,phone?6:8):KNOWN.slice(0,phone?3:4).map((row,index)=>({name:'',share:[.9,.55,.2,.7][index]}));
    if(items.length&&!shown.some(item=>item.id===chosen))shown[shown.length-1]=find(chosen);
    const columns=Math.min(phone?3:4,shown.length>(phone?3:4)?Math.ceil(shown.length/2):shown.length),rows=Math.ceil(shown.length/columns),cell=width/Math.max(columns,phone?2:3),w=Math.min(cell*.62,phone?92:128),tall=w*1.26+(items.length?118:60),height=Math.max(phone?330:480,rows*tall+40);stage.style.minHeight=height+'px';
    const svg=$('suppliesShelf'),left=(width-columns*cell)/2,start=(height-rows*tall)/2;svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.style.height=height+'px';
    const foot=row=>start+row*tall+w*1.26+12,place=index=>({x:left+(index%columns+.5)*cell,y:foot(Math.floor(index/columns))});
    svg.innerHTML='<defs><linearGradient id="jarFire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a6"/><stop offset=".5" stop-color="#f4b94f"/><stop offset="1" stop-color="#c9772a"/></linearGradient><linearGradient id="jarWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a3a"/><stop offset=".3" stop-color="#5d3926"/><stop offset="1" stop-color="#331f19"/></linearGradient></defs>'+Array.from({length:rows},(_,row)=>`<rect x="0" y="${foot(row)}" width="${width}" height="13" rx="3" fill="url(#jarWood)"/>`).join('')+shown.map((item,index)=>{const at=place(index);return jar(at.x,at.y,w,item.share??Math.min(1,Number(item.left)/Number(item.filled)),item.id!==undefined&&item.id===chosen,index)}).join('');
    lights($('suppliesList'),items.length?shown.map((item,index)=>{const at=place(index);return {key:item.id,name:item.name,line:line(item),chosen:item.id===chosen,w:Math.min(cell-8,170),x:at.x,y:at.y-w*1.26+22,cls:'jar-name'+(item.days<=3?' low':''),vars:{'--jar':w*1.26+20+'px'}}}):[],pick);
  }
  function rows(){
    const box=$('suppliesRows');$('suppliesBelow').hidden=items.length<2;if(items.length<2)return box.replaceChildren();
    const part=el('section'),list=el('ul');part.append(el('h2',t('What ends first')),list);
    for(const item of items){const one=el('li'),row=el('button',null,'sky-row');row.type='button';row.append(own(el('b',item.name)),own(el('span',item.days<=0?t('Run out'):line(item)+', '+date(item.ends_on))));row.onclick=()=>pick(item.id);one.append(row);list.append(one)}box.replaceChildren(part);
  }
  function render(value){if(value?.supplies)items=value.supplies;if(!items)return;if(chosen!==null&&!find(chosen))chosen=null;$('suppliesAdd').hidden=!items.length;words();rows();phrase();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
  const plain=value=>value.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/,/g,'').trim();
  const name=field('input','supplyName',{maxLength:80,required:true,autocomplete:'off'}),amount=field('input','supplyAmount',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:9}),unit=field('input','supplyUnit',{maxLength:20,autocomplete:'off'}),used=field('input','supplyUsed',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:9}),every=field('select','supplyEvery'),remind=field('select','supplyRemind'),added=field('input','supplyAdded',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:9});
  function phrase(){
    name.placeholder=t('BP tablets');amount.placeholder='30';unit.placeholder=t('tablets');used.placeholder='2';
    for(const [node,label] of [[name,'What it is'],[amount,'How much there is now'],[unit,'What you count it in'],[used,'How much is used'],[every,'How often'],[remind,'When to tell you'],[added,'How much you bought']])node.setAttribute('aria-label',t(label));
    choices(every,[1,7,30],value=>t(EVERY[value]));choices(remind,['',1,3,7,14],value=>t({'':'do not tell me',1:'tell me 1 day before',3:'tell me 3 days before',7:'tell me a week before',14:'tell me 2 weeks before'}[value]));
    sentence($('suppliesSentence'),'{name}: there are {amount} {unit}. {used} goes {every}. Before it ends, {remind}.',{name,amount,unit,used,every,remind});enough();
  }
  // The answer shows while the sentence is being written, so the count can be trusted before it is kept.
  function enough(){const have=Number(plain(amount.value)),go=Number(plain(used.value)),days=have>0&&go>0?Math.min(3650,Math.floor(have*Number(every.value)/go+1e-9)):null;$('suppliesEnough').textContent=days===null?'':days<1?t('That is not enough for one day.'):fill(days===1?'Enough for 1 day, through {day}.':'Enough for {count} days, through {day}.',{count:number(days),day:date(shift(window.SaathiClock.date(),days-1))})}
  for(const node of [amount,used,every])node.addEventListener('input',enough);
  function write(item,row){
    editing=item?.id??null;clientId=crypto.randomUUID();$('suppliesError').textContent='';phrase();
    name.value=item?.name||(row?word(row):'');amount.value=item?item.left:'';unit.value=item?.unit||'';used.value=item?.used||(row?.[3]===30?'1':'');every.value=item?.every_days||row?.[3]||1;remind.value=item?item.remind_days??'':3;enough();
    $('suppliesSheetTitle').textContent=t(item?'Count it again':'How much is there?');$('suppliesSheet').showModal();(name.value&&!item?amount:item?amount:name).focus();
  }
  const filled=()=>sentence($('suppliesMoreSentence'),'I bought {amount} more.',{amount:added});
  function buy(item){filling=item;$('suppliesMoreError').textContent='';filled();$('suppliesMoreTitle').textContent=item.name;const usual=Number(item.filled);added.value=usual===Number(item.left)?'':item.filled;$('suppliesMoreSheet').showModal();added.focus();added.select()}
  $('suppliesAdd').onclick=()=>write(null);
  sheet({dialog:$('suppliesSheet'),form:$('suppliesForm'),error:$('suppliesError'),close:$('suppliesClose'),back:$('suppliesAdd'),save:async()=>{
    const body={name:name.value,unit:unit.value,amount:plain(amount.value),used:plain(used.value),every_days:Number(every.value),remind_days:remind.value?Number(remind.value):null},saved=await send(editing?'/'+editing:'',editing?'PUT':'POST',editing?body:{...body,client_id:clientId});
    chosen=saved.supply.id;open=false;$('suppliesSheet').close();await again();
  }});
  sheet({dialog:$('suppliesMoreSheet'),form:$('suppliesMoreForm'),error:$('suppliesMoreError'),close:$('suppliesMoreClose'),back:$('suppliesAdd'),save:async()=>{await send('/'+filling.id+'/more','POST',{amount:plain(added.value),ends_on:filling.ends_on});open=false;$('suppliesMoreSheet').close();await again()}});
  watch($('suppliesSky'),$('suppliesStage'),()=>requestAnimationFrame(draw));
  window.SaathiSupplies={render,show:pick};
})();
