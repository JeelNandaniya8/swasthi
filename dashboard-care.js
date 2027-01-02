/* Care is a night sea and one light that breathes. It asks nothing: no form, no score, no record of a visit. */
(function(){
  'use strict';
  const {t,el,action,watch,small}=window.SaathiSky,$=id=>document.getElementById(id),IN=4,OUT=6;
  // One sense at a time, from many things to one. A star goes out as each is found, until only this moment is left.
  const SENSES=['Name 5 things you can see.','Touch 4 things near your hands.','Listen for 3 sounds.','Notice 2 smells around you.','Take 1 slow sip of water.'];
  /* A craving is a sea that rises and goes down. The water follows the clock, not a promise: most fade in minutes, some take half an hour. */
  const LOW=24,HIGH=52,TOP=180,ENDS=720,EVERY=40,HELPS=['Drink a glass of water, slowly.','Hold something in your hands, or chew some saunf.','Stand up and go to another room, or outside.','Breathe in through the nose, and out slowly through the mouth.','Call someone, even to talk about something else.','Remember why you wanted to leave it.'];
  let since=0,strong=false,helped=-1;
  let mode='rest',timer=0,left=0,breaths=0,sense=0;
  const here=()=>$('healer').classList.contains('active');

  function link(label,href,cls){const node=el('a',t(label),cls);node.href=href;return node}
  function show(){
    const title=$('careTitle'),line=$('careSay'),acts=$('careActs'),sky=$('careSky');sky.dataset.mode=mode;
    if(mode==='breathe'||mode==='wave')return;
    acts.replaceChildren();
    if(mode==='rest'){
      title.textContent=t(breaths?'That was enough.':'You can stop here for a minute.');line.textContent=t(breaths?'Stay as long as you like.':'Nothing on this page asks anything of you.');
      acts.append(action(breaths?'Breathe again':'Breathe with me',breathe,'sky-primary'),link('Just talk it through','/chat?care=listen','sky-secondary'),action('Come back to this moment',()=>{mode='senses';sense=0;show();$('careTitle').focus()}));
    }else if(sense<SENSES.length){
      title.textContent=t(SENSES[sense]);line.textContent=t('Say them aloud or only in your mind. There is no hurry.');
      acts.append(action('Done',()=>{sense++;show();$('careTitle').focus()},'sky-primary'),action('Stop',rest));
    }else{
      title.textContent=t('You are here, now.');line.textContent=t('If it still feels too heavy, talking to a person helps.');
      acts.append(link('Call 14416','tel:14416','sky-primary'),action('Breathe with me',breathe,'sky-secondary'),action('Finish',rest));
    }
    stars();
  }
  function rest(){clearInterval(timer);still();mode='rest';show();$('careTitle').focus()}
  function still(){$('careSky').style.removeProperty('--sea');$('careSky').style.removeProperty('--swell');$('careStage').style.removeProperty('--shore')}
  function wave(){
    clearInterval(timer);mode='wave';since=Date.now();strong=false;helped=-1;show();$('careTitle').setAttribute('aria-live','off');water();choices();
    timer=setInterval(()=>{if(!here()||mode!=='wave'){clearInterval(timer);if(mode==='wave'){still();mode='rest';show()}return}water()},5000);$('careTitle').focus({preventScroll:true});scrollTo({top:0});
  }
  function choices(){
    const acts=$('careActs');acts.replaceChildren(action('It has passed',passed,'sky-primary'),action('It is still strong',()=>{strong=true;since=Date.now()-TOP*1000;helped=-1;water();choices();$('careTitle').focus({preventScroll:true})},'sky-secondary'));
    if(strong)acts.append(link('Tobacco quitline: 1800-112-356','tel:1800112356','sky-secondary'),link('De-addiction line: 14446','tel:14446','sky-secondary'));
    acts.append(action('Stop',rest));
  }
  function water(){
    const gone=(Date.now()-since)/1000,up=gone<TOP?gone/TOP:Math.max(0,1-(gone-TOP)/(ENDS-TOP)),sea=LOW+(HIGH-LOW)*(1-Math.cos(Math.PI*up))/2,sky=$('careSky');
    sky.style.setProperty('--sea',sea.toFixed(1)+'%');sky.style.setProperty('--swell',(3+9*up).toFixed(1)+'px');
    const say=t(strong&&gone<TOP+EVERY?'Then we stay. A strong one takes longer, and it also goes down.':gone<TOP*.5?'The want is a wave. You only have to float.':gone<TOP*1.6?'This is the high part. It does not stay.':gone<ENDS?'About now it usually starts to go down.':'The water is low again.'),title=$('careTitle');if(title.textContent!==say)title.textContent=say;
    const turn=Math.floor(gone/EVERY)%HELPS.length;if(turn!==helped){helped=turn;$('careSay').textContent=t(HELPS[turn])}
    stars(sea);
  }
  function passed(){
    clearInterval(timer);const sky=$('careSky');sky.style.setProperty('--sea',LOW+'%');sky.style.setProperty('--swell','3px');$('careTitle').textContent=t('The water went down, and you are still here.');$('careSay').textContent=t('If it comes again, it is a new wave. You know now that one can pass.');
    $('careActs').replaceChildren(action('Finish',rest,'sky-primary'),action('Breathe with me',()=>{still();breathe()},'sky-secondary'));stars(LOW);$('careTitle').focus({preventScroll:true});
  }
  function breathe(){
    mode='breathe';breaths=0;show();const acts=$('careActs');acts.replaceChildren(action('Stop',rest,'sky-secondary'));
    // Read once by a screen reader; the changing words would talk over the breath.
    $('careTitle').setAttribute('aria-live','off');$('careSay').textContent=t('Follow the light. Stop if you feel dizzy.');stars();phase(true);acts.firstChild.focus({preventScroll:true});
  }
  function phase(rising){
    clearInterval(timer);const sky=$('careSky');left=rising?IN:OUT;if(rising)breaths++;
    sky.dataset.breath=rising?'in':'out';
    const tell=()=>$('careTitle').replaceChildren(t(rising?'Breathe in':'Breathe out')+' ',el('span',new Intl.NumberFormat(document.documentElement.lang||'en').format(left),'care-count'));tell();
    timer=setInterval(()=>{if(!here()||mode!=='breathe'){clearInterval(timer);if(mode==='breathe'){mode='rest';show()}return}if(--left)tell();else phase(!rising)},1000);
  }
  function stars(level){
    const stage=$('careStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
    // The light only shines on water, so its path begins at the horizon.
    const sky=$('careSky').getBoundingClientRect(),sea=(typeof level==='number'?level:parseFloat(getComputedStyle($('careSky')).getPropertyValue('--sea')))/100;$('careStage').style.setProperty('--shore',(sky.top+sky.height*(1-sea)-stage.getBoundingClientRect().top+6).toFixed(0)+'px');
    const count=mode==='senses'?SENSES.length-sense:0,reach=small()?Math.min(width*.4,150):Math.min(width*.36,230);
    $('careStars').setAttribute('viewBox',`0 0 ${width} ${height}`);
    $('careStars').innerHTML=Array.from({length:count},(_,n)=>{const angle=Math.PI*(1.12+.76*(SENSES.length===1?.5:n/(SENSES.length-1)));return `<circle class="care-star" cx="${(width/2+Math.cos(angle)*reach).toFixed(1)}" cy="${(height*.46+Math.sin(angle)*reach*.8).toFixed(1)}" r="7"/>`}).join('');
  }

  /* Sounds are made on the device, so nothing is downloaded and nothing is played from elsewhere. */
  let audio=null,playing=null,nodes=[];
  function quiet(){
    for(const node of nodes){try{node.stop?.();node.disconnect()}catch(_){}}nodes=[];playing=null;
    document.querySelectorAll('[data-sound]').forEach(button=>button.setAttribute('aria-pressed','false'));
  }
  function sound(kind){
    const again=playing===kind;quiet();if(again)return;
    audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();
    const volume=audio.createGain();volume.gain.setValueAtTime(0,audio.currentTime);volume.gain.linearRampToValueAtTime(kind==='tone'?.07:.09,audio.currentTime+1.5);volume.connect(audio.destination);
    if(kind==='tone')for(const pitch of [216,432]){const wave=audio.createOscillator();wave.frequency.value=pitch;wave.connect(volume);wave.start();nodes.push(wave)}
    else{
      const size=4*audio.sampleRate,buffer=audio.createBuffer(1,size,audio.sampleRate),out=buffer.getChannelData(0),b=[0,0,0,0,0,0,0];
      for(let i=0;i<size;i++){const w=Math.random()*2-1;b[0]=.99886*b[0]+w*.0555179;b[1]=.99332*b[1]+w*.0750759;b[2]=.969*b[2]+w*.153852;b[3]=.8665*b[3]+w*.3104856;b[4]=.55*b[4]+w*.5329522;b[5]=-.7616*b[5]-w*.016898;out[i]=(b[0]+b[1]+b[2]+b[3]+b[4]+b[5]+b[6]+w*.5362)*.08;b[6]=w*.115926}
      const noise=audio.createBufferSource(),filter=audio.createBiquadFilter();noise.buffer=buffer;noise.loop=true;filter.type=kind==='rain'?'lowpass':'bandpass';filter.frequency.value=kind==='rain'?850:400;noise.connect(filter);filter.connect(volume);noise.start();nodes.push(noise,filter);
      // Waves come and go about as slowly as a calm breath.
      if(kind==='waves'){const swell=audio.createOscillator(),depth=audio.createGain();swell.frequency.value=.1;depth.gain.value=.05;swell.connect(depth);depth.connect(volume.gain);swell.start();nodes.push(swell,depth)}
    }
    nodes.push(volume);playing=kind;document.querySelector(`[data-sound="${kind}"]`).setAttribute('aria-pressed','true');
  }
  document.querySelectorAll('[data-sound]').forEach(button=>{button.onclick=()=>sound(button.dataset.sound)});
  watch($('careSky'),$('careStage'),stars);show();
  window.SaathiCare={render(){if(mode==='wave'){helped=-1;water();choices()}else show()},wave};$('careWave').onclick=wave;
  window.stopCare=()=>{clearInterval(timer);quiet();audio?.close().catch(()=>{});audio=null};
})();
