/* Each subject is a rangoli on a courtyard floor. Every result is one ring of petals, filled as far as it went. Nobody else's is ever shown beside it. */
(function(){
  'use strict';
  const {t,el,own,action,say,more,sentence,field,sheet,focus,calm}=window.SaathiSky,$=id=>document.getElementById(id);
  let items=null,today='',chosen=null,open=false,aiming=null,clientId=null,fresh=null;
  const lang=()=>document.documentElement.lang||'en',number=value=>new Intl.NumberFormat(lang()+'-IN',{maximumFractionDigits:2}).format(value),fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole);
  const date=day=>window.SaathiClock.say(day+'T00:00Z',{day:'numeric',month:'long',...(day.slice(0,4)===today.slice(0,4)?{}:{year:'numeric'})},'UTC'),find=id=>items?.find(item=>item.id===id),plain=value=>value.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[,%\s]/g,'');
  const send=(path,method,body)=>api('/api/results'+path,{method,...(body?{body:JSON.stringify(body)}:{})}),latest=item=>{const last=item.tests.at(-1);return last?last.day+String(last.id).padStart(12,'0'):''};
  const again=async()=>{render(await send('','GET'));$('resultsTitle').focus({preventScroll:true})};
  const pick=id=>{chosen=Number(id);open=false;render();focus($('resultsTitle'),$('resultsSky'))};
  // A grade point has no end to fill. Each one stands by itself.
  const graded=item=>/^(?:cgpa|sgpa|gpa|spi|cpi)$/i.test(item.name);

  /** One line about what is still to come. It says what can be done, and never what was lost. */
  function needs(item){
    if(!item.total)return '';const aim=number(item.aim),left=number(item.left);
    if(!Number(item.need))return fill('You already have what {aim}% needs.',{aim});
    if(!Number(item.left))return fill('All its marks are in. It came to {percent}%.',{percent:number(item.percent)});
    if(Number(item.need)<=Number(item.left))return fill('{need} more from the {left} that are left make {aim}%.',{need:number(item.need),left,aim});
    return fill('{aim}% cannot come any more here, but {best}% still can. Talk to your teacher about the next chance.',{aim,best:number(item.best)});
  }
  function words(){
    const title=$('resultsTitle'),line=$('resultsSay'),acts=$('resultsActs');acts.replaceChildren();line.replaceChildren();
    if(!items.length){title.textContent=t('What did the paper bring?');line.textContent=t('Write one result. It becomes a ring of petals, and Swasthi works out what you still need.');acts.append(action('Write a result',()=>write(),'sky-primary'));return}
    const item=find(chosen),last=item.tests.at(-1);
    if(!last)say(title,'{name} is waiting for its first result.',{name:item.name});
    else if(graded(item))say(title,'{name}: {got} of {out}.',{name:item.name,got:own(el('span',number(last.got))),out:own(el('span',number(last.out_of)))});
    else say(title,'{name}: {got} of {out}.',{name:item.name,got:own(el('span',number(item.got))),out:own(el('span',number(item.out_of)))});
    line.append(own(el('span',graded(item)?(item.tests.length>1?fill('The one before was {got}.',{got:number(item.tests.at(-2).got)}):''):item.total?needs(item):t('Say how many marks it has in all, and Swasthi will work out what you still need.'))));
    acts.append(action('Write a result',()=>write(item),'sky-primary'));if(!graded(item))acts.append(action(item.total?'Change the aim':'What do I need?',()=>aim(item),'sky-secondary'));
    acts.append(...more('resultsMore',item.name,open,()=>{open=!open;render()},[action('Sweep this rangoli away',()=>remove(item))]));
  }
  async function remove(item){if(!await confirmAction({title:t('Sweep this rangoli away?'),message:t('This subject and every result in it will go.'),confirmLabel:t('Sweep it away')}))return;await send('/subjects/'+item.id,'DELETE');chosen=null;open=false;await again()}

  /* Rings grow outward in the order the papers came. Petals alternate with dots, as fingers leave them. */
  const PETALS=[8,12,16,20,24,28];
  function rangoli(item,index){
    const rings=(item.tests.length?item.tests:[{got:0,out_of:1,id:0}]).slice(-PETALS.length),size=150,parts=[];
    rings.forEach((test,ring)=>{
      const count=PETALS[ring],radius=30+ring*22,full=Number(test.got)/Number(test.out_of)*count,long=11,wide=Math.min(7.5,Math.PI*radius/count*.62);
      parts.push(`<circle class="chalk" r="${radius+13}"/>`);
      for(let n=0;n<count;n++){
        const turn=(n*360/count).toFixed(2),share=Math.max(0,Math.min(1,full-n)),petal=`M0 ${-radius+long}Q${wide} ${-radius} 0 ${-radius-long}Q${-wide} ${-radius} 0 ${-radius+long}Z`;
        parts.push(`<g transform="rotate(${turn})"><path class="petal" d="${petal}"/>${share>=.04?`<path class="petal full c${(index+ring)%5}${test.id===fresh?' fresh':''}" style="--n:${n};opacity:${(.35+.65*share).toFixed(2)}" d="${petal}"/>`:''}<circle class="dot" cy="${-radius-17}" r="1.5" transform="rotate(${(180/count).toFixed(2)})"/></g>`);
      }
    });
    const reach=30+(rings.length-1)*22+22;
    return `<svg viewBox="${-reach} ${-reach} ${reach*2} ${reach*2}" aria-hidden="true"><g>${parts.join('')}<circle class="lamp-glow" r="17"/><path class="lamp" d="M-9 2Q0 13 9 2Q0 5 -9 2Z"/><path class="flame" d="M0 -11Q5 -3 0 2Q-5 -3 0 -11Z"/></g></svg>`;
  }
  function floor(){
    const box=$('resultsFloor'),shown=items.length?items:[{id:0,name:'',tests:[]}];box.classList.toggle('blank',!items.length);box.style.setProperty('--many',shown.length);
    const order=[...shown].sort((a,b)=>(b.id===chosen)-(a.id===chosen)||a.id-b.id);
    box.replaceChildren(...order.map(item=>{
      const at=shown.indexOf(item),button=el(items.length?'button':'div',null,'rangoli'+(item.id===chosen?' chosen':''));button.innerHTML=rangoli(item,at);if(!items.length)return button;
      const last=item.tests.at(-1);button.type='button';button.setAttribute('aria-pressed',String(item.id===chosen));button.onclick=()=>pick(item.id);button.setAttribute('aria-label',item.name);
      button.append(own(el('b',item.name)),own(el('small',!last?'':graded(item)?number(last.got):fill('{got} of {out}',{got:number(item.got),out:number(item.out_of)}))));return button;
    }));
  }
  function rings(){
    const list=$('resultsRings'),item=find(chosen);list.hidden=!item?.tests.length;if(list.hidden){list.replaceChildren();return}
    list.replaceChildren(...[...item.tests].reverse().map(test=>{
      const row=el('li'),name=own(el('b',test.title||t('A result'))),line=own(el('span',fill('{got} of {out}',{got:number(test.got),out:number(test.out_of)})+', '+date(test.day))),gone=action('Remove',async()=>{if(!await confirmAction({title:t('Remove this result?'),message:fill('{got} of {out}',{got:number(test.got),out:number(test.out_of)})+', '+date(test.day),confirmLabel:t('Remove')}))return;await send('/'+test.id,'DELETE');await again()});
      gone.setAttribute('aria-label',t('Remove')+': '+(test.title||t('A result'))+', '+date(test.day));row.append(name,line,gone);return row;
    }));
  }
  function render(value){
    if(value?.subjects){items=value.subjects;today=value.today}if(!items)return;
    if(!find(chosen))chosen=[...items].sort((a,b)=>latest(b).localeCompare(latest(a)))[0]?.id??null;
    words();floor();rings();phrase();fresh=null;
  }

  const subject=field('input','resultsSubject',{maxLength:80,required:true,autocomplete:'off'}),title=field('input','resultsName',{maxLength:80,autocomplete:'off'}),got=field('input','resultsGot',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:7}),out=field('input','resultsOut',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:7}),day=field('input','resultsDay',{type:'date',required:true}),total=field('input','resultsTotal',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:7}),want=field('input','resultsWant',{inputMode:'decimal',required:true,autocomplete:'off',maxLength:5}),whole=field('input','resultsWhole',{maxLength:80,required:true,autocomplete:'off'});
  subject.setAttribute('list','resultsKnown');
  function phrase(){
    subject.placeholder=t('Maths');title.placeholder=t('Mid-term');got.placeholder='24';out.placeholder='30';
    for(const [node,label] of [[subject,'Subject'],[title,'Which paper, if you want to say'],[got,'The marks you got'],[out,'The marks of the whole paper'],[day,'The day it came'],[total,'All the marks of this subject'],[want,'The percent you want'],[whole,'Subject']])node.setAttribute('aria-label',t(label));
    sentence($('resultsSentence'),'In {subject}, {title} brought {got} of {out} on {day}.',{subject,title,got,out,day});sentence($('resultsAimSentence'),'{subject} has {total} marks in all, and I want {aim}%.',{subject:whole,total,aim:want});
  }
  function write(item){
    clientId=crypto.randomUUID();$('resultsError').textContent='';phrase();$('resultsKnown').replaceChildren(...(items||[]).map(one=>Object.assign(el('option'),{value:one.name})));
    subject.value=item?.name||'';title.value='';got.value='';out.value=item&&graded(item)?'10':'';day.value=day.max=today;$('resultsSheet').showModal();(item?got:subject).focus();
  }
  function aim(item){aiming=item;$('resultsAimError').textContent='';phrase();whole.value=item.name;total.value=item.total||String(Math.max(100,Number(item.out_of)));want.value=item.aim||'40';$('resultsAimSheet').showModal();total.focus();total.select()}
  sheet({dialog:$('resultsSheet'),form:$('resultsForm'),error:$('resultsError'),close:$('resultsClose'),back:$('resultsTitle'),save:async()=>{
    const back=await send('','POST',{subject:subject.value,title:title.value,got:plain(got.value),out_of:plain(out.value),day:day.value,client_id:clientId});chosen=back.subject.id;fresh=calm.matches?null:back.id;open=false;$('resultsSheet').close();await again();
  }});
  sheet({dialog:$('resultsAimSheet'),form:$('resultsAimForm'),error:$('resultsAimError'),close:$('resultsAimClose'),back:$('resultsTitle'),save:async()=>{await send('/subjects/'+aiming.id,'PUT',{name:whole.value,total:plain(total.value),aim:plain(want.value)});$('resultsAimSheet').close();await again()}});
  window.SaathiResults={render,show:pick,needs};
})();
