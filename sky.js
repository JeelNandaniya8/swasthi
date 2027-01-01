/* Shared pieces of the sky pages: words on one side, lights on the other, and forms that read as one sentence. */
(function(){
  'use strict';
  const t=value=>window.SaathiI18n?.t(value)||value,calm=matchMedia('(prefers-reduced-motion: reduce)');
  function el(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
  function own(node){node.setAttribute('data-user-content','');return node}
  function action(label,run,cls='sky-link'){const node=el('button',t(label),cls);node.type='button';node.onclick=async()=>{node.disabled=true;try{await run()}catch(error){toast(t(error.message),'error')}finally{node.disabled=false}};return node}
  /** Put {placeholders} of a translated sentence in place: text values are kept exactly as the person wrote them, nodes are used as they are. */
  function say(node,template,values={}){
    const parts=t(template).split(/(\{\w+\})/).filter(Boolean).map(part=>{const value=values[part.slice(1,-1)];if(!/^\{\w+\}$/.test(part)||value===undefined)return document.createTextNode(part);return value instanceof Node?value:own(el('span',value))});
    // A comma or full stop stays beside the field it closes. It never begins a line of its own.
    node.replaceChildren(...parts.map((part,index)=>{
      const next=parts[index+1],mark=/^(INPUT|SELECT)$/.test(part.nodeName)&&next?.nodeType===3&&next.data.match(/^\s*[,.:;?।]/);if(!mark)return part;
      next.data=next.data.slice(mark[0].length);const kept=el('span',null,'sky-kept');kept.append(part,mark[0].trim());return kept;
    }));
  }
  /** Edit and other rare choices stay behind three dots. */
  function more(id,label,open,toggle,choices){
    const button=action('More',()=>{toggle();document.getElementById(id)?.focus()},'sky-link sky-dots');button.id=id;button.textContent='···';button.setAttribute('aria-label',t('More')+': '+label);button.setAttribute('aria-expanded',String(open));
    if(!open)return [button];const box=el('div',null,'sky-more');box.append(...choices);return [button,box];
  }
  /** One light: a button holding a glow, a name and a short line. Existing lights move; they are never rebuilt. */
  function lights(list,items,choose){
    const known=new Map([...list.children].map(item=>[item.firstChild.dataset.key,item])),kept=new Set(items.map(item=>String(item.key)));
    for(const [key,item] of known)if(!kept.has(key))item.remove();
    for(const spot of items){
      let item=known.get(String(spot.key));
      if(!item){item=el('li');const button=el('button',null,'light');button.type='button';button.dataset.key=spot.key;button.append(el('i'),own(el('b')),own(el('small')));item.append(button)}
      const button=item.firstChild;button.onclick=()=>choose(spot.key);button.children[1].textContent=spot.name;button.children[2].textContent=spot.line;
      button.className='light '+(spot.cls||'')+(spot.chosen?' chosen':'');button.setAttribute('aria-pressed',String(Boolean(spot.chosen)));button.style.width=spot.w+'px';
      for(const [name,value] of Object.entries(spot.vars||{}))button.style.setProperty(name,value);
      button.style.transform=`translate(${(spot.x-spot.w/2).toFixed(1)}px,${(spot.y-22).toFixed(1)}px)`;list.append(item);
    }
  }
  /** Fields inside a sentence. The order of the words belongs to each language. */
  function sentence(line,template,parts){const said=t(template);if(line.dataset.said===said)return;line.dataset.said=said;say(line,template,parts)}
  function field(tag,id,options={}){return Object.assign(el(tag),{id,...options})}
  function choices(select,values,label){for(const value of values)if(![...select.options].some(option=>option.value===String(value))){const option=el('option');option.value=value;select.append(option)}for(const option of select.options)option.textContent=label(option.value)}
  /** One sheet: opens on a sentence, keeps what was typed when saving fails, and returns focus. */
  function sheet({dialog,form,error,close,save,back}){
    let saving=false;close.onclick=()=>dialog.close();
    // After a save the page itself takes the focus, so only a plain close hands it back.
    dialog.addEventListener('close',()=>{if(!saving&&!back.hidden)back.focus();saving=false});
    form.onsubmit=async event=>{event.preventDefault();const button=event.submitter||form.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;error.textContent='';saving=true;try{await save()}catch(problem){saving=false;error.textContent=t(problem.message)}finally{button.disabled=false}};
  }
  // Faint far stars give the sky depth. They carry no meaning and never move.
  function dust(canvas){
    const width=canvas.clientWidth,height=canvas.clientHeight,scale=Math.min(2,devicePixelRatio||1);if(!width)return;
    canvas.width=width*scale;canvas.height=height*scale;const pen=canvas.getContext('2d'),spread=value=>{const x=Math.sin(value)*43758.5453;return x-Math.floor(x)};pen.scale(scale,scale);
    for(let i=1;i<Math.min(260,width*height/5200);i++){pen.globalAlpha=.12+.4*spread(i*3.7)**3;pen.fillStyle='#dcebf4';pen.beginPath();pen.arc(width*spread(i*12.9898),height*.7*spread(i*78.233),.5+.8*spread(i*37.7),0,7);pen.fill()}
  }
  function watch(sky,stage,render){if('ResizeObserver'in window)new ResizeObserver(()=>{const canvas=sky.querySelector('canvas');if(canvas)dust(canvas);render()}).observe(stage)}
  const small=()=>matchMedia('(max-width:780px)').matches;
  /** How much taller words are when someone has asked for larger text, so the places they stand in grow too. */
  const text=()=>document.documentElement.dataset.textSize==='large'?1.2:1;
  function focus(title,sky){if(small())sky.scrollIntoView({behavior:calm.matches?'auto':'smooth'});title.focus({preventScroll:true})}
  async function reload(key,...stale){for(const name of ['today',...stale])state.loadedSections?.delete(name);await loadWorkspaceSections(workspaceSections.filter(item=>item.key===key))}
  // How a measurement reads, wherever it is shown. It is never called good or bad.
  const names={blood:'Blood group',allergies:'Allergies',conditions:'Conditions',medicines:'Medicines',pressure:'Blood pressure',sugar:'Blood sugar',temperature:'Temperature',oxygen:'Oxygen',weight:'Weight'};
  const count=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{maximumFractionDigits:2,useGrouping:false}).format(value);
  const shown=item=>item.kind==='pressure'?count(item.value)+'/'+count(item.second):count(item.value)+{sugar:' mg/dL',weight:' kg',temperature:Number(item.value)>50?' °F':' °C',oxygen:'%'}[item.kind];
  function age(born){
    const today=window.SaathiClock.date(),say=(words,many)=>t(words).replace('{count}',count(many)),[y,m,d]=born.split('-').map(Number),[ty,tm,td]=today.split('-').map(Number),months=(ty-y)*12+tm-m-(td<d?1:0),weeks=Math.floor((Date.parse(today)-Date.parse(born))/6048e5);
    return months<3?say(weeks===1?'1 week old':'{count} weeks old',weeks):months<36?say('{count} months old',months):say('{count} years old',Math.floor(months/12));
  }
  const meal=item=>item.meal?t(item.meal==='fasting'?'before food':'after food'):'';
  /** Questions to ask someone you love: small and easy first. What they have already been asked is not offered again. */
  const questions=["What did you play when you were a child?", "What did your home smell like in the evening?", "How did you get your name?", "Who was your best friend at school?", "What was the road to your school like?", "What was the naughtiest thing you did?", "What did you eat on festival days?", "What made your parents laugh?", "What did you do with the first money you earned?", "Which song takes you back?", "Who taught you something you still use?", "Which dish was only ever made in your home?", "What did you want to become?", "Which journey do you never forget?", "What were evenings like before there was a screen?", "What were you afraid of when you were small?", "What was the hardest year, and what carried you through it?", "Which advice turned out to be right?", "What do you miss that is no longer there?", "Which day would you live once more?", "What did you do that nobody knows about?", "What do you wish people asked you?", "What should our family never forget?", "What makes you happy these days?"];
  function beginning(person,shift=0){
    const asked=person.asked||[],left=questions.filter(one=>!asked.includes(one)&&!asked.includes(t(one))),pool=left.length?left:questions;
    // The first talks stay with the light ones. The deeper ones come closer as those are asked.
    return pool[((Number(person.id)+Math.floor(Date.now()/6048e5))%Math.min(8,pool.length)+shift)%pool.length];
  }
  window.SaathiSky={questions,beginning,health:{names,count,shown,meal,age},t,el,own,action,say,more,lights,sentence,field,choices,sheet,watch,small,text,focus,reload,calm};
})();
