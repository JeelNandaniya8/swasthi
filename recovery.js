/* Small, on-demand recovery, and how long answers take. No chat/note text enters timing records. */
(function(){
  'use strict';
  const state={user:null,api:null,notify:()=>{}};
  const prefix=()=>`saathi-draft-v1:${state.user?.id}:`;
  const key=(kind,id)=>prefix()+kind+':'+id;
  function removeDraft(kind,id){try{localStorage.removeItem(key(kind,id))}catch(_){}}
  function getDraft(kind,id){
    if(!state.user)return null;
    try{const raw=localStorage.getItem(key(kind,id));if(!raw||raw.length>30000)return null;const data=JSON.parse(raw);if(!data)return null;if(!Number.isFinite(data.saved_at)||Date.now()-data.saved_at>86400000||data.saved_at>Date.now()){removeDraft(kind,id);return null}return data}catch(_){removeDraft(kind,id);return null}
  }
  function saveDraft(kind,id,data){
    if(!state.user||id==null)return false;
    const value={...data,saved_at:Date.now()};
    try{
      const raw=JSON.stringify(value);if(raw.length>30000)return false;
      localStorage.setItem(key(kind,id),raw);
      const keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix()));
      const savedAt=name=>{try{return JSON.parse(localStorage.getItem(name)||'{}').saved_at||0}catch(_){return 0}};
      if(keys.length>12){keys.sort((a,b)=>savedAt(a)-savedAt(b));for(const old of keys.slice(0,-12))localStorage.removeItem(old)}
      return true;
    }catch(_){return false}
  }
  function clearDrafts(){try{for(const name of Object.keys(localStorage))if(name.startsWith(prefix()))localStorage.removeItem(name)}catch(_){}}
  function forgetAccount(){const user=state.user?.id;clearDrafts();try{for(const key of ['swasthi-urgent','swasthi-week','swasthi-keep-week','swasthi-later','swasthi-was-away','swasthi-lock','swasthi-places'])localStorage.removeItem(key)}catch(_){}state.user=null;try{localStorage.setItem('saathi-draft-logout',JSON.stringify({user,at:Date.now()}))}catch(_){}}
  window.addEventListener('storage',event=>{if(event.key!=='saathi-draft-logout')return;try{if(JSON.parse(event.newValue||'{}').user===state.user?.id){clearDrafts();state.user=null}}catch(_){}});
  function id(){if(window.crypto?.randomUUID)return window.crypto.randomUUID();const bytes=window.crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('')}
  const clock=()=>window.performance?.now?.()??Date.now();
  function measureStart(url){const match=url.match(/\/conversations\/(\d+)\//);if(!state.user||!match)return null;return {request_id:id(),conversation_id:Number(match[1]),started:clock(),first_text_ms:null,user:state.user.id}}
  function measureDelta(sample){if(sample&&sample.first_text_ms===null)sample.first_text_ms=Math.min(300000,Math.max(0,Math.round(clock()-sample.started)))}
  function measureEnd(sample,outcome,error){
    if(!sample||sample.user!==state.user?.id||!state.api)return;
    const total_ms=Math.min(300000,Math.max(0,Math.round(clock()-sample.started)));
    const code=error?.code||'CLIENT_ERROR';
    const error_code=/^AI_(ACCESS|QUOTA|MODEL|CONFIGURATION|BUSY|REQUEST|TIMEOUT|CONNECTION|FORMAT)$/.test(code)?code:(outcome==='error'?'CLIENT_ERROR':'');
    Promise.resolve().then(()=>{if(sample.user===state.user?.id)return state.api('/api/response-timings',{method:'POST',body:JSON.stringify({request_id:sample.request_id,conversation_id:sample.conversation_id,first_text_ms:sample.first_text_ms,total_ms,outcome,error_code})})}).catch(()=>{});
  }
  function voiceFor(language){const voices=window.speechSynthesis?.getVoices?.()||[],base=String(language||'en').split('-')[0].toLowerCase();return voices.find(v=>v.lang?.toLowerCase()===String(language).toLowerCase())||voices.find(v=>v.lang?.toLowerCase().split('-')[0]===base)||null}
  /** Two plain sentences about waiting. Only times are kept, and they can be forgotten. */
  async function insights(){
    const {t,el,action}=window.SaathiSky,fill=(text,values)=>t(text).replace(/\{(\w+)\}/g,(whole,key)=>values[key]??whole),seconds=value=>new Intl.NumberFormat(document.documentElement.lang||'en',{maximumFractionDigits:1}).format(value/1000);
    const dialog=el('dialog',null,'sky-sheet'),title=el('h2',t('How quickly it answers')),wait=el('p',null,'sky-sentence'),came=el('p',null,'sky-promise'),acts=el('div',null,'sky-acts'),close=action('Close',()=>dialog.close(),'sky-primary');
    title.id='waitTitle';dialog.setAttribute('aria-labelledby',title.id);wait.setAttribute('role','status');dialog.append(title,wait,came,acts);acts.append(close);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());
    async function load(){
      const {summary}=await state.api('/api/response-timings');if(!dialog.open&&dialog.isConnected)dialog.showModal();
      wait.textContent=!summary.attempts?t('You have not asked Swasthi anything lately, so there is nothing to tell.'):summary.first_text_ms==null||summary.total_ms==null?t('No answer has come all the way yet.'):fill('The first words usually come in {first} seconds, and the whole answer in {total}.',{first:seconds(summary.first_text_ms),total:seconds(summary.total_ms)});
      came.textContent=(summary.attempts?fill('In the last 30 days {done} of {all} answers came all the way.',{done:summary.completed,all:summary.attempts})+' ':'')+t('Only times are kept, never your words.');
      acts.replaceChildren(close,...(summary.attempts?[action('Forget these times',async()=>{await state.api('/api/response-timings',{method:'DELETE',body:'{}'});await load();close.focus()})]:[]));
    }
    try{await load();close.focus()}catch(error){dialog.remove();state.notify(window.SaathiSky.t(error.message),'error')}
  }
  function connect(options){Object.assign(state,options);document.querySelectorAll('[data-response-timings]').forEach(el=>{el.onclick=()=>insights()});document.querySelectorAll('[data-clear-drafts]').forEach(el=>{el.onclick=()=>{clearDrafts();state.notify('Browser draft copies cleared. New typing will save a new draft.')}})}
  window.SaathiRecovery={connect,getDraft,saveDraft,removeDraft,clearDrafts,forgetAccount,measureStart,measureDelta,measureEnd,voiceFor};
})();
