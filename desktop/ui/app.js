/* Paints the sky of this hour behind the two small pages, and carries words from the box to Swasthi. */
(async()=>{
  'use strict';
  const ask=(name,given)=>window.__TAURI_INTERNALS__.invoke(name,given),$=id=>document.getElementById(id);
  const HOURS=[[0,[4,11,20],[8,23,38],[16,41,58]],[5,[7,26,39],[18,48,63],[75,74,85]],[7,[18,57,76],[43,96,112],[176,120,79]],[10,[21,80,106],[42,112,133],[79,138,147]],[16,[19,74,99],[43,106,124],[109,130,120]],[18,[14,44,64],[59,79,94],[184,111,72]],[20,[8,27,42],[22,50,74],[60,64,88]],[22,[5,15,26],[11,29,45],[20,48,74]],[24,[4,11,20],[8,23,38],[16,41,58]]];
  function paint(){
    const now=new Date(),hour=now.getHours()+now.getMinutes()/60,at=HOURS.findIndex(row=>row[0]>hour),from=HOURS[at-1],to=HOURS[at],part=(hour-from[0])/(to[0]-from[0]);
    const canvas=$('sky'),scale=devicePixelRatio||1,width=canvas.width=innerWidth*scale,height=canvas.height=innerHeight*scale,pen=canvas.getContext('2d'),wash=pen.createLinearGradient(0,0,0,height);
    [0,.55,1].forEach((stop,i)=>wash.addColorStop(stop,'rgb('+from[i+1].map((value,n)=>Math.round(value+(to[i+1][n]-value)*part)).join(' ')+')'));pen.fillStyle=wash;pen.fillRect(0,0,width,height);
    if(!document.body.classList.contains('wait'))return;
    const on=share=>[width*share,height*(.46-.3*Math.sin(Math.PI*share))],moon=hour<6||hour>=19,[x,y]=on(Math.max(.06,Math.min(.94,(hour-5)/18)));
    pen.beginPath();for(let i=0;i<=60;i++)pen.lineTo(...on(i/60));pen.strokeStyle='rgb(255 255 255/.26)';pen.lineWidth=scale;pen.stroke();
    const size=(moon?15:24)*scale,glow=pen.createRadialGradient(x,y,0,x,y,size*5);glow.addColorStop(0,moon?'rgb(220 232 242/.4)':'rgb(246 207 122/.5)');glow.addColorStop(1,'rgb(246 207 122/0)');pen.fillStyle=glow;pen.fillRect(0,0,width,height);
    pen.fillStyle=moon?'#e9f0f5':'#f8d684';pen.beginPath();pen.arc(x,y,size,0,7);pen.fill();
  }
  addEventListener('resize',paint);setInterval(paint,60000);paint();
  let told={};
  async function read(){told=await ask('now');document.documentElement.lang=told.language||'en'}
  const form=$('form');
  if(form){
    const box=$('words'),begin=async()=>{paint();await read();box.placeholder=told.hint;box.setAttribute('aria-label',told.hint);$('keep').textContent=told.keep;box.focus()};
    addEventListener('swasthi-write',begin);addEventListener('focus',()=>box.focus());
    // Esc or a click elsewhere only hides the box. What was written is still there next time.
    // The box goes when the key comes up again. Hidden while a key is still down, it would swallow the first letter of the next visit.
    let after=null;addEventListener('keydown',event=>{if(event.key==='Escape')after=()=>ask('leave')});
    addEventListener('keyup',event=>{if(after&&['Escape','Enter'].includes(event.key)){after();after=null}});
    form.addEventListener('submit',event=>{event.preventDefault();const words=box.value.trim();if(words)after=()=>{ask('give',{words});box.value=''}});
    return begin();
  }
  await read();$('state').textContent=told.waking;addEventListener('swasthi-away',()=>{$('state').textContent=told.away});
  for(const one of told.left){const row=document.createElement('li'),when=document.createElement('time'),what=document.createElement('b');when.textContent=one.when;what.textContent=one.what;row.append(when,what);$('left').append(row)}
})();
