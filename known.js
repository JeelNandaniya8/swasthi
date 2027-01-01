/* What Swasthi knows, as fireflies over a night meadow. Each one is something the person said; it can sleep, change its words, or be let go. */
(function(){
  'use strict';
  const {t,el,own,action,more,lights,sentence,field,sheet,watch,focus}=window.SaathiSky,$=id=>document.getElementById(id);
  let chosen=null,open=false,editing=null;
  const all=()=>state.memories,find=id=>all().find(memory=>memory.id===id);
  const spread=value=>{const x=Math.sin(value)*43758.5453;return x-Math.floor(x)};
  /** The first words name it, so nobody is asked to invent a title. */
  const named=content=>{const flat=content.replace(/\s+/g,' ').trim();if(flat.length<=40)return flat;const cut=flat.slice(0,40),space=cut.lastIndexOf(' ');return cut.slice(0,space>12?space:39)+'…'};
  const pick=id=>{chosen=id;open=false;render();focus($('knownTitle'),$('knownSky'))};

  function draw(){
    const stage=$('knownStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    const phone=width<560,across=phone?2:3,rows=Math.min(4,Math.floor((height-(phone?90:120))/94)),shown=all().slice(0,across*rows),cell=width/across,w=Math.min(cell-10,190),step=(height-(phone?96:130))/rows,mine=find(chosen);
    if(mine&&!shown.includes(mine))shown[shown.length-1]=mine;
    lights($('knownList'),shown.map((memory,n)=>{
      const row=Math.floor(n/across),free=cell-w,x=cell*(n%across)+w/2+free/2+(spread(memory.id*3.1)-.5)*free,y=34+step*row+spread(memory.id*7.7)*Math.max(0,step-92)+((n%across)%2)*Math.min(20,Math.max(0,step-92));
      return {key:memory.id,x,y,w,name:memory.label,line:memory.active?'':t('Asleep'),chosen:memory.id===chosen,cls:'firefly'+(memory.active?'':' asleep'),vars:{'--beat':(5+spread(memory.id)*4).toFixed(1)+'s','--late':(-spread(memory.id*2.3)*8).toFixed(1)+'s'}};
    }),pick);
    let grass='';for(let x=-1600;x<width+1600;x+=7){const tall=16+spread(x*1.7)*(phone?34:52),lean=(spread(x*.9)-.5)*22;grass+=`M${x} ${height+90}L${x+1} ${height-22}Q${(x+lean*.3).toFixed(1)} ${(height-22-tall*.6).toFixed(1)} ${(x+lean).toFixed(1)} ${(height-22-tall).toFixed(1)}Q${(x+5+lean*.3).toFixed(1)} ${(height-22-tall*.5).toFixed(1)} ${x+6} ${height-22}L${x+8} ${height+90}Z`}
    const field=$('knownGrass');field.setAttribute('viewBox',`0 0 ${width} ${height}`);field.innerHTML=`<path d="${grass}"/>`+(all().length?'':`<circle class="hint-glow" cx="${width/2}" cy="${height-(phone?118:150)}" r="44"/><circle class="hint-fly" cx="${width/2}" cy="${height-(phone?118:150)}" r="5"/>`);
  }
  async function change(memory,values){const data=await api('/api/memories/'+memory.id,{method:'PATCH',body:JSON.stringify(values)});state.memories=all().map(item=>item.id===memory.id?data.memory:item);render();$('knownTitle').focus()}
  async function release(memory){
    if(!await confirmAction({title:t('Let this go?'),message:t('Swasthi will forget it for good. Your chats stay as they are.'),confirmLabel:t('Let it go')}))return;
    await api('/api/memories/'+memory.id,{method:'DELETE'});state.memories=all().filter(item=>item.id!==memory.id);chosen=null;render();$('knownTitle').focus();
  }
  async function clear(){
    if(!await confirmAction({title:t('Let all of it go?'),message:t('Swasthi will forget everything here. Your care and study profiles and your chats stay.'),confirmLabel:t('Let it all go')}))return;
    await api('/api/memories',{method:'DELETE',body:JSON.stringify({confirmed:true})});state.memories=[];chosen=null;render();$('knownTitle').focus();
  }
  function words(){
    const title=$('knownTitle'),line=$('knownSay'),acts=$('knownActs'),memory=find(chosen);acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
    if(memory){
      own(title).textContent=memory.label;own(line).textContent=memory.content===memory.label?t(memory.active?'Swasthi may read this when you talk.':'Asleep. Swasthi does not read it.'):memory.content;
      acts.append(action(memory.active?'Let it sleep':'Wake it',()=>change(memory,{active:!memory.active}),'sky-primary'),...more('knownMore',memory.label,open,()=>{open=!open;words()},[action('Say it differently',()=>write(memory)),action('Let it go',()=>release(memory)),action('See all of it',()=>pick(null))]));return;
    }
    const lit=all().filter(item=>item.active).length;
    title.textContent=t(all().length?'What Swasthi knows about you.':'Swasthi knows nothing about you yet.');
    line.textContent=t(!all().length?'Only what you choose to say will ever be here.':!lit?'Everything is asleep. Swasthi reads none of it.':lit===1?'One firefly is awake. Swasthi may read it when you talk.':'{count} fireflies are awake. Swasthi may read them when you talk.').replace('{count}',lit);
    acts.append(action('Tell Swasthi something',()=>write(null),'sky-primary'));
  }
  function list(){
    $('knownAll').hidden=!all().length;
    $('knownRows').replaceChildren(...all().map(memory=>{const row=el('button',null,'sky-row');row.type='button';row.dataset.recordKind='memory';row.dataset.recordId=memory.id;row.append(own(el('b',memory.label)),el('span',memory.active?t('Awake'):t('Asleep')));row.onclick=()=>pick(memory.id);return row}));
  }
  function render(){if(chosen!==null&&!find(chosen))chosen=null;words();draw();list();phrase()}

  const text=field('textarea','knownText',{maxLength:500,required:true,rows:3});
  function phrase(){text.placeholder=t('I learn best in the early morning');text.setAttribute('aria-label',t('What should Swasthi know?'));sentence($('knownSentence'),'I want Swasthi to know: {text}',{text})}
  function write(memory){editing=memory;$('knownError').textContent='';text.value=memory?memory.content:'';$('knownSheet').showModal();text.focus()}
  sheet({dialog:$('knownSheet'),form:$('knownForm'),error:$('knownError'),close:$('knownClose'),back:$('knownTitle'),save:async()=>{
    const content=text.value.trim(),old=editing;
    // A name given elsewhere, such as "Home city", stays; a name made from the words follows the words.
    if(old){const data=await api('/api/memories/'+old.id,{method:'PATCH',body:JSON.stringify({content,...(old.label===named(old.content)?{label:named(content)}:{})})});state.memories=all().map(item=>item.id===old.id?data.memory:item)}
    else{const data=await api('/api/memories',{method:'POST',body:JSON.stringify({label:named(content),content})});state.memories.unshift(data.memory);chosen=data.memory.id}
    $('knownSheet').close();render();$('knownTitle').focus();
  }});
  $('knownClear').onclick=()=>clear().catch(error=>toast(t(error.message),'error'));
  watch($('knownSky'),$('knownStage'),()=>{if(state.loadedSections?.has('memory')||all().length)draw()});
  window.SaathiKnown={render,open:pick};
})();
