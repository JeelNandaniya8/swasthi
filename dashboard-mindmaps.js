/* Mind maps. Each saved map is a tree on a night hill; opening one shows every branch at once. */
const mapSky=window.SaathiSky,mapFields={};
async function handleMindmapSubmit(event){
  event.preventDefault();
  const topic=$('mindmapTopicInput').value.trim(),btn=$('mindmapSubmitBtn'),say=text=>window.SaathiI18n?.t(text)||text,originalText=btn.textContent;
  if(!topic||state.mapGenerating)return;
  state.mapGenerating=true;btn.disabled=true;btn.textContent=say('Checking allowance…');$('mapError').textContent='';
  try{
    const res=await SaathiJobs.create('map',{topic,language:state.user?.language||'en'},api,phase=>{btn.textContent=say(phase==='waiting'?'Waiting for result…':'Generating mindmap…')});
    if(!res.mindmap?.id||!res.mindmap?.data?.root)throw Error('Failed: no saved mindmap was returned. Retry.');
    state.activeMindmap=res.mindmap;(state.mindmaps||=[]).unshift(res.mindmap);
    if($('mapSheet').open)$('mapSheet').close();displayMindmap(res.mindmap);
  }catch(err){
    $('mapError').textContent=say(err.message||'Could not generate mindmap');if(!$('mapSheet').open)toast(err.message||'Could not generate mindmap','error');
  }finally{
    state.mapGenerating=false;btn.disabled=state.mapRemaining==null||state.mapRemaining<=0;
    renderMindmapsHistory();btn.textContent=originalText;
  }
}

function displayMindmap(mindmap){
  state.mmCollapsed=new Set();if(!mindmap?.data)return;
  $('mindmapCreatorPanel').style.display='none';$('mindmapViewerWrap').style.display='block';
  $('mindmapActiveTitle').textContent=mindmap.topic||mindmap.data.topic;$('mindmapActiveSummary').textContent=mindmap.data.summary||'';
  renderMindmapTree(mindmap.data);state.mmZoom=1;resetMindmapZoom();scrollTo({top:0});$('mindmapActiveTitle').focus({preventScroll:true});
}

function newMindmapPrompt(){$('mindmapViewerWrap').style.display='none';$('mindmapCreatorPanel').style.display='block';renderMindmapsHistory();scrollTo({top:0});$('mapTitle').focus({preventScroll:true})}
function mapSentence(){
  const {t,field,sentence}=mapSky,topic=mapFields.topic||=field('input','mindmapTopicInput',{maxLength:120,required:true,autocomplete:'off'});
  topic.placeholder=t('the water cycle');topic.setAttribute('aria-label',t('Topic'));sentence($('mapSentence'),'Show me all of {topic} at once.',{topic});
}
function openMapSheet(){mapSentence();$('mapError').textContent='';$('mapSheet').showModal();$('mindmapTopicInput').focus()}

function mindmapLayout(root,collapsed=new Set(),heightFor=()=>300){
  const nodes=[],edges=[];let depthMax=0;
  function measure(node,depth){
    const children=collapsed.has(node.id)?[]:(node.children||[]).map(child=>measure(child,depth+1));
    const height=heightFor(node),span=Math.max(height,children.reduce((sum,c)=>sum+c.span,0)+Math.max(0,children.length-1)*32);
    depthMax=Math.max(depthMax,depth);return {node,depth,height,span,children};
  }
  function place(item,top,parent){
    const entry={...item,x:200+item.depth*400,y:top+item.span/2};nodes.push(entry);if(parent)edges.push([parent,entry]);
    let childTop=top+(item.span-item.children.reduce((sum,c)=>sum+c.span,0)-Math.max(0,item.children.length-1)*32)/2;
    for(const child of item.children){place(child,childTop,entry);childTop+=child.span+32}
  }
  const tree=measure(root,0);place(tree,80,null);return {nodes,edges,width:400*(depthMax+1),height:tree.span+160};
}
function renderMindmapTree(data){
  const svg=$('mmSvg'),nodesLayer=$('mmNodes');svg.replaceChildren();nodesLayer.replaceChildren();if(!data?.root)return;
  // A formula is taller than its source, so a map that holds one is laid out again once formulas can be drawn.
  if(!window.katex&&/[\\$]/.test(JSON.stringify(data)))window.SaathiMarkup?.ready?.().then(()=>{if(window.katex&&state.activeMindmap?.data===data)renderMindmapTree(data)},()=>{});
  state.mmCollapsed??=new Set();let layout=mindmapLayout(data.root,state.mmCollapsed);state.mmLayout=layout;
  const stage=$('mmStage');stage.style.minWidth='0';stage.style.minHeight='0';stage.style.width=layout.width+'px';stage.style.height=layout.height+'px';svg.setAttribute('viewBox',`0 0 ${layout.width} ${layout.height}`);
  const language=state.user?.language||'en',labels={en:['Expand','Collapse'],gu:['ખોલો','સંકેલો'],hi:['खोलें','समेटें']}[language]||['Expand','Collapse'];
  for(const item of layout.nodes){
    const n=createNodeEl(nodesLayer,item.node.label,item.node.desc,item.x,item.y,item.depth===0?'root':item.depth===1?'pillar':'sub');
    const desc=n.querySelector('.mm-desc');if(desc)desc.tabIndex=0
    if(item.node.children?.length){const toggle=document.createElement('button');toggle.type='button';toggle.dataset.nodeId=item.node.id;toggle.textContent=state.mmCollapsed.has(item.node.id)?'+':'−';toggle.setAttribute('aria-label',(state.mmCollapsed.has(item.node.id)?labels[0]:labels[1])+' '+item.node.label);toggle.setAttribute('aria-expanded',String(!state.mmCollapsed.has(item.node.id)));toggle.onclick=()=>{state.mmCollapsed.has(item.node.id)?state.mmCollapsed.delete(item.node.id):state.mmCollapsed.add(item.node.id);renderMindmapTree(data);[...nodesLayer.querySelectorAll('button')].find(b=>b.dataset.nodeId===item.node.id)?.focus({preventScroll:true})};n.append(toggle)}
  }
  const elements=[...nodesLayer.children],heights=new Map(layout.nodes.map((item,index)=>[item.node.id,elements[index].offsetHeight]));
  layout=mindmapLayout(data.root,state.mmCollapsed,node=>heights.get(node.id)||120);state.mmLayout=layout;
  stage.style.width=layout.width+'px';stage.style.height=layout.height+'px';svg.setAttribute('viewBox',`0 0 ${layout.width} ${layout.height}`);
  for(let i=0;i<layout.nodes.length;i++){elements[i].style.left=layout.nodes[i].x+'px';elements[i].style.top=layout.nodes[i].y+'px'}
  for(const [parent,child] of layout.edges)drawBranch(svg,parent.x+160,parent.y,child.x-160,child.y,parent.depth);
  const vp=$('mmViewport');if(!vp.clientWidth)state.mmPendingMap=data;if(!vp.mmResizeObserver&&window.ResizeObserver){vp.mmResizeObserver=new ResizeObserver(()=>{if(vp.clientWidth&&state.mmPendingMap){const pending=state.mmPendingMap;state.mmPendingMap=null;renderMindmapTree(pending);resetMindmapZoom()}});vp.mmResizeObserver.observe(vp)}vp.tabIndex=0;vp.setAttribute('aria-label',({gu:'માઇન્ડમેપ. સરકાવીને જુઓ; + અને − થી ઝૂમ, 0 થી મૂળ કદ.',hi:'माइंडमैप। स्क्रॉल करके देखें; + और − से ज़ूम, 0 से मूल आकार।'})[language]||'Mindmap. Scroll to pan; plus and minus to zoom, zero to reset.');vp.onkeydown=e=>{if(e.target!==vp)return;if(['+','=','-','0'].includes(e.key)){e.preventDefault();e.key==='0'?resetMindmapZoom():zoomMindmap(e.key==='-'?-.1:.1)}};
  if(!vp.dataset.panBound){vp.dataset.panBound='true';let drag=null;vp.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('.mm-node'))return;drag={x:e.clientX,y:e.clientY,left:vp.scrollLeft,top:vp.scrollTop};vp.setPointerCapture(e.pointerId)});vp.addEventListener('pointermove',e=>{if(drag){vp.scrollLeft=drag.left+drag.x-e.clientX;vp.scrollTop=drag.top+drag.y-e.clientY}});for(const name of ['pointerup','pointercancel','lostpointercapture'])vp.addEventListener(name,()=>{drag=null})}
  applyMindmapZoom();
}

/** Branches grow thinner and fainter away from the trunk, as they do on a tree. */
function drawBranch(svg,x1,y1,x2,y2,depth){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path'),bend=(x2-x1)*.55;
  path.setAttribute('d',`M ${x1} ${y1} C ${x1+bend} ${y1}, ${x2-bend} ${y2}, ${x2} ${y2}`);path.setAttribute('stroke-width',Math.max(1.5,4.5-depth*1.5));path.setAttribute('opacity',Math.max(.4,.8-depth*.2));svg.append(path);
}

function createNodeEl(container,label,desc,x,y,type){
  const el=document.createElement('div');
  el.className=`mm-node ${type}`;
  el.style.left=`${x}px`;
  el.style.top=`${y}px`;

  const titleEl=document.createElement('div');
  titleEl.className='mm-title';
  if(window.SaathiMarkup)window.SaathiMarkup.inline(titleEl,label);else titleEl.textContent=label;

  el.appendChild(titleEl);
  if(desc){
    const descEl=document.createElement('div');
    descEl.className='mm-desc';
    if(window.SaathiMarkup)window.SaathiMarkup.inline(descEl,desc);else descEl.textContent=desc;
    el.appendChild(descEl);
  }

  container.appendChild(el);return el;
}

function zoomMindmap(delta){
  state.mmZoom=Math.min(2.0,Math.max(0.01,+(state.mmZoom+delta).toFixed(2)));
  applyMindmapZoom();
}

function resetMindmapZoom(){
  const vp=$('mmViewport'),layout=state.mmLayout||{width:1400,height:900};
  // A whole-map thumbnail made 14px labels unreadable on phones. Keep at
  // least 12px text and use the existing scroll/pan surface for larger maps.
  state.mmZoom=Math.max(12/14,Math.min(1,(vp.clientWidth-16)/layout.width,(vp.clientHeight-16)/layout.height));
  applyMindmapZoom();
  const root=layout.nodes?.[0];
  vp.scrollLeft=root?Math.max(0,root.x*state.mmZoom-vp.clientWidth/2):0;
  vp.scrollTop=root?Math.max(0,root.y*state.mmZoom-vp.clientHeight/2):0;
  vp.title=window.SaathiI18n?.t('Readable view. Scroll to explore the map.')||'Readable view. Scroll to explore the map.';
}

function applyMindmapZoom(){
  const stage=$('mmStage');
  if(stage){stage.style.transform=`scale(${state.mmZoom})`;let sizer=$('mmSizer');if(!sizer){sizer=document.createElement('div');sizer.id='mmSizer';sizer.setAttribute('aria-hidden','true');$('mmViewport').append(sizer)}sizer.style.width=(state.mmLayout?.width||1400)*state.mmZoom+'px';sizer.style.height=(state.mmLayout?.height||900)*state.mmZoom+'px'}
  if($('mindmapZoomIndicator'))$('mindmapZoomIndicator').textContent=`${Math.round(state.mmZoom*100)}%`;
}

/** A small tree, always the same one for the same map. */
function mapTree(id){
  const spread=value=>{const x=Math.sin(value)*43758.5453;return x-Math.floor(x)},limbs=[],buds=[];
  (function grow(x,y,angle,length,depth,seed){
    const tipX=x+Math.cos(angle)*length,tipY=y+Math.sin(angle)*length;limbs.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${tipX.toFixed(1)} ${tipY.toFixed(1)}" stroke-width="${(depth*.9+.7).toFixed(1)}"/>`);
    if(!depth){buds.push(`<circle cx="${tipX.toFixed(1)}" cy="${tipY.toFixed(1)}" r="${(1.5+spread(seed)*1.3).toFixed(1)}"/>`);return}
    for(const side of [-1,1])grow(tipX,tipY,angle+side*(.3+.34*spread(seed*3.1+side)),length*(.68+.14*spread(seed*5.3+side)),depth-1,seed*1.7+side*2.3);
  })(50,96,-Math.PI/2+(spread(id)-.5)*.2,25,4,id+.37);
  return `<svg class="map-tree" viewBox="0 0 100 100" aria-hidden="true"><g>${limbs.join('')}</g>${buds.join('')}</svg>`;
}
function drawMaps(){
  const stage=$('mapStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
  const phone=width<560,across=phone?2:3,front=height-(phone?84:92),gap=phone?150:168,rows=Math.max(1,Math.min(3,Math.floor((front-20)/gap))),maps=(state.mindmaps||[]).slice(0,across*rows),cell=width/across,w=Math.min(cell-8,190),used=Math.max(1,Math.ceil(maps.length/across));
  // The newest trees stand on the nearest hill; older ones stand on the hills behind it.
  const ground=(row,x)=>front-row*gap+Math.sin(x/width*2.3+row*2.1)*(phone?8:16);
  mapSky.lights($('mindmapsHistoryList'),maps.map((map,n)=>{const row=Math.floor(n/across),many=Math.min(across,maps.length-row*across),x=width/2+(n%across-(many-1)/2)*cell;return {key:map.id,x,y:ground(row,x)-76,w,name:map.topic,line:map.created_at?mapDay(map):'',cls:'tree',vars:{'--near':'0'}}}),id=>loadSavedMindmap(id));
  $('mapHills').setAttribute('viewBox',`0 0 ${width} ${height}`);
  $('mapHills').innerHTML=Array.from({length:used},(_,n)=>{const row=used-1-n;let edge='';for(let x=-1600;x<=width+1600;x+=20)edge+=`L${x} ${ground(row,x).toFixed(1)}`;return `<path style="--depth:${(1-row*.3).toFixed(2)}" d="M-1600 ${height+400}${edge}V${height+400}Z"/>`}).join('')+(maps.length?'':`<g class="hint-of" transform="translate(${(width/2-75).toFixed(0)} ${(ground(0,width/2)-143).toFixed(0)}) scale(1.5)">${mapTree(8).match(/<g>.*<\/g>/)[0]}</g>`);
  for(const button of $('mindmapsHistoryList').querySelectorAll('.tree'))if(!button.querySelector('svg'))button.firstChild.innerHTML=mapTree(Number(button.dataset.key));
}
function mapDay(map){return new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{timeZone:window.SaathiClock?.zone?.()||undefined,day:'numeric',month:'long'}).format(new Date(map.created_at))}
function renderMindmapsHistory(){
  mapSentence();
  window.SaathiJobs?.showAllowance($('mindmapAllowance'),'map',api,value=>{state.mapRemaining=value?.remaining??null;$('mindmapSubmitBtn').disabled=state.mapGenerating||!value||!value.remaining});
  openLinkedRecord('mindmap');
  const {t,action}=mapSky,some=Boolean((state.mindmaps||[]).length);
  $('mapTitle').textContent=t('See the whole idea at once.');$('mapSay').textContent=t(some?'Every tree is a map you grew. Press one to open it.':'Name a chapter, and its parts open out like branches.');
  $('mapActs').replaceChildren(action('Grow a new map',()=>openMapSheet(),'sky-primary'));drawMaps();
}

async function loadSavedMindmap(id){
  try{
    const res=await api(`/api/mindmaps/${id}`);
    if(res.mindmap){
      state.activeMindmap=res.mindmap;
      displayMindmap(res.mindmap);
    }
  }catch(err){
    toast(err.message||'Could not load mindmap','error');
  }
}

async function shareMindmapWhatsApp(){
  const text=mapSky.t('A map of {topic}, made with Swasthi.').replace('{topic}',state.activeMindmap?.topic||'')+'\n'+location.origin;
  try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(mapSky.t('Copied. You can paste it in a message.'),'success')}}
  catch(error){if(error.name!=='AbortError')toast(mapSky.t('This phone could not share it.'),'error')}
}

function wrapMindmapText(ctx,text,width){
  const lines=[];for(const paragraph of String(text||'').split('\n')){let line='';for(const word of paragraph.split(/\s+/)){const candidate=line?line+' '+word:word;if(ctx.measureText(candidate).width<=width){line=candidate;continue}if(line)lines.push(line);line='';for(const char of word){if(line&&ctx.measureText(line+char).width>width){lines.push(line);line=''}line+=char}}lines.push(line)}return lines;
}
function exportMindmapPng(){
  const data=state.activeMindmap?.data;if(!data?.root)return;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx){toast('Image export is unavailable in this browser.','error');return}
  const text=new Map();const layout=mindmapLayout(data.root,new Set(),node=>{ctx.font='600 20px system-ui';const title=wrapMindmapText(ctx,node.label,288);ctx.font='16px system-ui';const desc=wrapMindmapText(ctx,node.desc,288);text.set(node,{title,desc});return 40+title.length*26+desc.length*22});
  const scale=Math.min(2,Math.sqrt(16000000/(layout.width*layout.height)),16000/layout.height);
  canvas.width=Math.ceil(layout.width*scale);canvas.height=Math.ceil(layout.height*scale);ctx.scale(scale,scale);ctx.fillStyle='#0b1d29';ctx.fillRect(0,0,layout.width,layout.height);
  for(const [parent,child] of layout.edges){ctx.strokeStyle='#e2b768';ctx.globalAlpha=.7;ctx.lineWidth=2.5;ctx.beginPath();const from=parent.x+160,to=child.x-160,bend=(to-from)*.55;ctx.moveTo(from,parent.y);ctx.bezierCurveTo(from+bend,parent.y,to-bend,child.y,to,child.y);ctx.stroke();ctx.globalAlpha=1}
  for(const item of layout.nodes){const x=item.x-160,y=item.y-item.height/2;const trunk=item.depth===0;ctx.fillStyle=trunk?'#f6cf7a':'#1a3a4a';ctx.beginPath();ctx.roundRect(x,y,320,item.height,16);ctx.fill();let lineY=y+28;ctx.fillStyle=trunk?'#14222b':'#f7fafb';ctx.font='600 20px system-ui';for(const line of text.get(item.node).title){ctx.fillText(line,x+16,lineY);lineY+=26}ctx.fillStyle=trunk?'#33424b':'#c3d5de';ctx.font='16px system-ui';for(const line of text.get(item.node).desc){ctx.fillText(line,x+16,lineY);lineY+=22}}
  canvas.toBlob(blob=>{if(!blob){toast('Image export failed. Please retry.','error');return}const url=URL.createObjectURL(blob),link=document.createElement('a');link.download='swasthi-map.png';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('Mindmap PNG downloaded.','success')},'image/png');
}

mapSentence();$('mapClose').onclick=()=>$('mapSheet').close();mapSky.watch($('mapSky'),$('mapStage'),drawMaps);
window.SaathiMaps={render:renderMindmapsHistory};
