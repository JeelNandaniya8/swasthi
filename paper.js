/* A paper held under a lamp. One photo is read, and what it says comes up beside it, line by line, to be looked at.
   Nothing is kept until the person says so, and one press on Today takes all of it back. */
(function(){
  'use strict';
  const node=typeof module!=='undefined';
  /** What came from the paper, in the shape the box on Today keeps things in. */
  function thing(item){
    const {kind,title,day,time,amount}=item,g={title,name:title,text:title,day:day||null,clock:time||null,amount:amount||null,minutes:null,repeats:null,every_days:7,months:null,days:null,place:null,long:false};
    if(kind==='event'||kind==='exam')return {...g,kind:day&&time?'meeting':'task',amount:null};
    if(kind==='ticket')return {...g,kind:'trip',trip:{first:day,last:item.until||day,clock:time||null}};
    if(kind==='class')return {...g,kind:'class',day:null,meets:item.weekdays};
    if(kind==='bring')return {...g,kind:'bring',bring:[{name:title,amount:item.quantity||''}]};
    if(kind==='result')return {...g,kind:'result',marks:{title:'',got:amount,out:item.out_of}};
    if(kind==='bill')return {...g,kind:day?'bill':'task'};
    if(kind==='spent')return {...g,kind:'spent'};
    if(kind==='thing')return {...g,kind:'thing'};
    return {...g,kind:'task',amount:null};
  }
  /** Which parts can be put right by hand: a wrong digit on a bill is a wrong bill. */
  const PARTS={bill:['day','amount'],spent:['day','amount'],event:['day','time'],exam:['day','time'],task:['day','time'],ticket:['day','time'],thing:['day'],class:['time'],result:['amount','out_of'],bring:['quantity']};
  const whole=item=>!!item.title.trim()&&!(item.kind==='bill'&&!item.day)&&!(item.kind==='spent'&&!(item.amount>0))&&!(item.kind==='ticket'&&!item.day)&&!(item.kind==='class'&&!item.time)&&!(item.kind==='thing'&&!item.day)&&!(item.kind==='result'&&!(Number(item.amount)>0&&Number(item.out_of)>=Number(item.amount)));
  if(node){module.exports={thing,whole,PARTS};return}

  const {t,el}=window.SaathiSky,lang=()=>document.documentElement.lang||'en',fill=(text,values)=>Object.entries(values).reduce((line,[key,value])=>line.replaceAll('{'+key+'}',value),t(text)),count=value=>new Intl.NumberFormat(lang()+'-IN').format(value);
  const SAY={medicine:'There are medicines on this paper. I do not set a medicine from a photo, because one wrong digit can harm. Follow what the doctor wrote.',identity:'This looks like an identity paper or a card. I kept nothing of it. Please do not show such papers.',unreadable:'I could not read this one. Hold it flat, in good light, with the whole paper in sight.',none:'I found no day, bill or list on this paper.'};
  const LABEL={day:'Day',time:'Time',amount:'Amount',out_of:'Out of',quantity:'How much'};
  let dialog=null,parts={},turn=0,picture='',items=[],busy=false;
  const press=(label,run,name='sky-link')=>{const button=el('button',t(label),name);button.type='button';button.onclick=run;return button};
  function build(){
    if(dialog)return;
    dialog=el('dialog',null,'sky-sheet paper');dialog.id='paperSheet';dialog.setAttribute('aria-labelledby','paperTitle');
    parts.title=el('h2');parts.title.id='paperTitle';parts.title.tabIndex=-1;
    parts.body=el('div');parts.wrong=el('p',null,'sky-error');parts.wrong.setAttribute('role','alert');parts.acts=el('div',null,'sky-acts');
    dialog.append(parts.title,parts.body,parts.wrong,parts.acts);document.getElementById('overview').append(dialog);
    dialog.addEventListener('close',()=>{turn++;drop();document.getElementById('capturePhoto')?.focus()});
  }
  function drop(){if(picture)URL.revokeObjectURL(picture);picture='';items=[]}
  const done=press('Close',()=>dialog.close());
  function pick(label,note,camera){
    const box=el('label',null,'paper-pick'+(camera?' paper-camera':'')),input=el('input');input.type='file';input.accept=camera?'image/*':'image/jpeg,image/png,image/webp,application/pdf';if(camera)input.setAttribute('capture','environment');
    input.onchange=()=>{const file=input.files[0];input.value='';if(file)void read(file)};box.append(input,el('b',t(label)));if(note)box.append(el('small',t(note)));return box;
  }
  function begin(wrong=''){
    drop();parts.title.textContent=t('Show me a paper');parts.wrong.textContent=wrong;
    const touch=matchMedia('(pointer:coarse)').matches,choose=el('div',null,'paper-choose');
    choose.append(...(touch?[pick('Take a photo','',true)]:[]),pick(touch?'Choose from the phone':'Choose a photo or PDF','',false));
    parts.body.replaceChildren(el('p',t('A bill, a wedding card, a ticket, a timetable, a shopping list. I read it, and you say what to keep.'),'paper-say'),choose,el('p',t('When you choose one, Google’s Gemini reads the photo, under Google’s own rules. Swasthi does not keep the photo. Do not show an identity card, a bank card or a medical report.'),'sky-promise'));
    done.textContent=t('Close');parts.acts.replaceChildren(done);
  }
  /** A phone photo is many times larger than reading needs. It is made small here, which also leaves its place and time behind. */
  async function small(file){
    if(!/^image\//.test(file.type))return file;
    const image=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>{throw Error('This photo could not be opened. Please choose another one.')}),by=Math.min(1,1800/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
    canvas.width=Math.round(image.width*by);canvas.height=Math.round(image.height*by);const paint=canvas.getContext('2d');paint.fillStyle='#fff';paint.fillRect(0,0,canvas.width,canvas.height);paint.drawImage(image,0,0,canvas.width,canvas.height);image.close();
    const made=await new Promise(ready=>canvas.toBlob(ready,'image/jpeg',.86));if(!made)throw Error('This photo could not be opened. Please choose another one.');return new File([made],'paper.jpg',{type:'image/jpeg'});
  }
  function seen(reading){
    const box=el(picture?'button':'div',null,'paper-seen'+(reading?' reads':''));if(!picture){box.append(el('span',t('PDF')));return box}
    const image=el('img');image.src=picture;image.alt=t('Your paper');box.type='button';box.setAttribute('aria-expanded','false');box.append(image);
    box.onclick=()=>{const wide=box.classList.toggle('wide');box.setAttribute('aria-expanded',String(wide))};return box;
  }
  async function read(given){
    const mine=++turn;parts.wrong.textContent='';
    try{
      const file=await small(given);if(mine!==turn||!dialog.open)return;drop();if(/^image\//.test(file.type))picture=URL.createObjectURL(file);
      parts.title.textContent=t('Reading it…');const wait=el('p',t('This can take half a minute.'),'paper-say');wait.setAttribute('role','status');parts.body.replaceChildren(seen(true),wait);parts.acts.replaceChildren(done);
      const form=new FormData();form.append('file',file);form.append('ai_confirmed','true');
      const got=await window.api('/api/photo',{method:'POST',body:form});if(mine!==turn||!dialog.open)return;
      items=got.things.map(one=>({...one,keep:one.sure}));found(got.paper);
    }catch(error){if(mine===turn&&dialog.open)begin(t(error.message))}
  }
  function found(paper){
    const word=SAY[paper]||(items.length?'':SAY.none);
    parts.title.textContent=t(items.length?'This is what I read':'Nothing to keep');
    const list=el('ul',null,'paper-list');list.append(...items.map(row));
    parts.body.replaceChildren(seen(false),el('div',null,'paper-words'));parts.body.lastChild.append(...(word?[el('p',t(word),'paper-say')]:[]),...(items.length?[el('p',t('Look at the paper and at each line. A photo can be read wrong.'),'paper-say'),list]:[]));
    const keep=press('Keep them',save,'sky-primary');keep.id='paperKeep';parts.acts.replaceChildren(...(items.length?[keep]:[]),press('Another paper',()=>begin()),done);tally();parts.title.focus({preventScroll:true});dialog.scrollTop=0;
  }
  function row(item,index){
    const line=el('li',null,item.sure?'':'paper-doubt'),tick=el('input'),name=el('input'),what=el('p',null,'paper-what'),change=press('Change',()=>{const open=fields.hidden;fields.hidden=!open;change.setAttribute('aria-expanded',String(open));if(open)fields.querySelector('input')?.focus()}),fields=el('div',null,'paper-fields');
    const say=()=>{const g=thing(item);what.textContent=whole(item)?[t(window.SaathiCapture.NAMES[g.kind]),window.SaathiCapture.detail(g.kind,g)].filter(Boolean).join(', '):t('Something is missing here. Press Change.')};
    tick.type='checkbox';tick.checked=item.keep;tick.setAttribute('aria-label',fill('Keep {title}',{title:item.title}));tick.onchange=()=>{item.keep=tick.checked;tally()};
    name.type='text';name.maxLength=80;name.value=item.title;name.setAttribute('aria-label',t('Name'));name.setAttribute('data-user-content','');name.oninput=()=>{item.title=name.value;say();tally()};what.setAttribute('data-user-content','');
    fields.hidden=true;fields.id='paperFields'+index;change.setAttribute('aria-expanded','false');change.setAttribute('aria-controls',fields.id);
    for(const part of PARTS[item.kind]){const label=el('label'),input=el('input');input.type={day:'date',time:'time',quantity:'text'}[part]||'number';if(input.type==='number'){input.min='0';input.step='any';input.inputMode='decimal'}input.value=item[part]??'';input.oninput=()=>{item[part]=input.value||null;say();tally()};label.append(el('span',t(LABEL[part])),input);fields.append(label)}
    say();line.append(tick,name,what,...(item.sure?[]:[el('p',t('I am not sure of this one. Look at the paper.'),'paper-unsure')]),change,fields);return line;
  }
  function tally(){const keep=document.getElementById('paperKeep');if(!keep)return;const chosen=items.filter(item=>item.keep);keep.disabled=busy||!chosen.length||!chosen.every(whole);keep.textContent=chosen.length===items.length&&items.length>1?t('Keep them all'):fill(chosen.length===1?'Keep 1':'Keep {count}',{count:count(chosen.length)})}
  async function save(){
    const chosen=items.filter(item=>item.keep);if(busy||!chosen.length)return;busy=true;tally();parts.wrong.textContent='';
    try{
      await window.SaathiCapture.keepAll(chosen.map(item=>thing({...item,title:item.title.trim()})),one=>{const at=chosen[one];items=items.filter(item=>item!==at)});
      dialog.close();
    }catch(error){if(dialog.open){found('');parts.wrong.textContent=t(error.message)}}finally{busy=false;tally()}
  }
  function open(file){build();begin();dialog.showModal();parts.title.focus({preventScroll:true});if(file)void read(file)}
  window.SwasthiPaper={open};
})();
