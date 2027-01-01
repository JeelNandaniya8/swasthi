/* Apply appearance before the first paint, without depending on account data. */
(function(){
  'use strict';
  let choice=null;
  try{choice=localStorage.getItem('saathi-theme')}catch(_){}
  if(!['light','dark'].includes(choice))choice=null;
  /* Swasthi is a sky, and most of it is night. Light pages are there for whoever asks for them. */
  function current(){return choice||'dark'}
  function refresh(){
    const theme=current();document.documentElement.dataset.theme=theme;document.documentElement.dataset.themeBy=choice?'person':'swasthi';
    document.documentElement.style.colorScheme=theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#101622':'#f4f6fb');
    document.querySelectorAll('[data-theme-toggle]').forEach(button=>{
      const labels=({gu:['હળવો દેખાવ પસંદ કરો','ઘેરો દેખાવ પસંદ કરો'],hi:['हल्का रंग चुनें','गहरा रंग चुनें']}[document.documentElement.lang]||['Switch to light mode','Switch to dark mode']);
      const label=labels[theme==='dark'?0:1];
      button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(theme==='dark'));button.title=label;
      if(button.hasAttribute('data-theme-label'))button.textContent=theme==='dark'?'Light appearance':'Dark appearance';
    });
  }
  function apply(theme){if(!['light','dark'].includes(theme))return;choice=theme;try{localStorage.setItem('saathi-theme',theme)}catch(_){}refresh()}
  window.SaathiTheme={current,refresh,apply,toggle:()=>apply(current()==='dark'?'light':'dark')};
  window.addEventListener('storage',event=>{if(event.key==='saathi-theme'){choice=['light','dark'].includes(event.newValue)?event.newValue:null;refresh()}});
  document.addEventListener('DOMContentLoaded',()=>{refresh();document.querySelectorAll('[data-theme-action]').forEach(button=>button.addEventListener('click',window.SaathiTheme.toggle))});
  if(window.MutationObserver)new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  refresh();
})();

/* A device preference, chosen explicitly and applied before account loading. */
(function(){
  let large=false;try{large=localStorage.getItem('saathi-large-text')==='on'}catch(_){}
  function refresh(){
    document.documentElement.dataset.textSize=large?'large':'normal';
    const language=document.documentElement.lang||'en';
    const copy={en:['Use larger text','Use standard text'],gu:['મોટા અક્ષરો રાખો','સામાન્ય અક્ષરો રાખો'],hi:['बड़े अक्षर रखें','सामान्य अक्षर रखें']}[language]||['Use larger text','Use standard text'];
    document.querySelectorAll('[data-large-text]').forEach(button=>{button.textContent=copy[large?1:0];button.setAttribute('aria-pressed',String(large))});
  }
  function apply(enabled){large=Boolean(enabled);try{localStorage.setItem('saathi-large-text',large?'on':'off')}catch(_){}refresh()}
  window.SaathiTextSize={refresh,apply};
  window.addEventListener('storage',event=>{if(event.key==='saathi-large-text'){large=event.newValue==='on';refresh()}});
  document.addEventListener('DOMContentLoaded',()=>{refresh();document.querySelectorAll('[data-large-text]').forEach(button=>button.addEventListener('click',()=>apply(!large)))});
  refresh();
})();

/* Simple view, chosen on a device: Today keeps one thing at a time, and the people to call. */
(function(){
  let simple=false;try{
    // Someone at home can send a link that opens this way the first time.
    if(location.pathname==='/account'&&new URLSearchParams(location.search).get('view')==='simple'){localStorage.setItem('swasthi-simple','on');window.SaathiTextSize?.apply(true)}
    simple=localStorage.getItem('swasthi-simple')==='on';
  }catch(_){}
  function refresh(){
    document.documentElement.dataset.view=simple?'simple':'full';
    const copy={en:['Use simple view','Show everything'],gu:['સરળ દેખાવ રાખો','બધું બતાવો'],hi:['सरल रूप रखें','सब कुछ दिखाएँ']}[document.documentElement.lang]||['Use simple view','Show everything'];
    document.querySelectorAll('[data-simple-view]').forEach(button=>{button.textContent=copy[simple?1:0]});
  }
  function apply(enabled){simple=Boolean(enabled);try{localStorage.setItem('swasthi-simple',simple?'on':'off')}catch(_){}if(simple)window.SaathiTextSize?.apply(true);refresh();window.SaathiHub?.relabel?.()}
  window.SaathiSimpleView={refresh,apply,on:()=>simple};
  window.addEventListener('storage',event=>{if(event.key==='swasthi-simple'){simple=event.newValue==='on';refresh()}});
  document.addEventListener('DOMContentLoaded',()=>{refresh();document.querySelectorAll('[data-simple-view]').forEach(button=>button.addEventListener('click',()=>{const next=!simple;apply(next);if(next)window.openView?.('overview');scrollTo(0,0)}))});
  if(window.MutationObserver)new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  refresh();
})();
