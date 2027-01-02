const CACHE_NAME = "saathi-shell-8ffee57abc";
const APP_SHELL = [
  "/", "/privacy", "/terms",
  "/limitations", "/support", "/offline.html", "/account-clock.js?v=80e61a695b", "/care-words.js?v=67492696cd", "/market.js?v=1668c8b4d1", "/wish-words.js?v=25a917056d", "/cycle-words.js?v=a59c44f140", "/kin-words.js?v=fbf00ea52b", "/move-words.js?v=2f231a695c", "/night-words.js?v=6eb088ef76", "/peg-words.js?v=6c5b1ee012", "/day-words.js?v=5d5ee41d20", "/places.js?v=f45d41dd02", "/trouble.js?v=a0ef452e5e", "/away.js?v=5178ba4a37", "/lock.js?v=9cc9d227da", "/manifest.webmanifest",
  "/saathi-icon.svg", "/public.css?v=674f164023", "/theme.js?v=ae5e9adea4", "/site-theme.css?v=cf8c6d5f23"
];

// Pages we never want to cache (auth/account pages)
const NO_CACHE_PATHS = ["/account", "/api/", "/download/"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

// Fixed words only: a lock screen never shows a name or an amount.
const CARE_ALERTS={
  bill:{url:'/dashboard#bills',en:'A bill needs your attention. Open Swasthi to see it.',gu:'એક બિલ ભરવાનું યાદ રાખજો. જોવા માટે Swasthi ખોલો.',hi:'एक बिल भरना याद रखें। देखने के लिए Swasthi खोलें।'},
  meeting:{url:'/dashboard#meetings',en:'A meeting is coming up. Open Swasthi to see it.',gu:'તમારી એક મુલાકાત આવી રહી છે. જોવા માટે Swasthi ખોલો.',hi:'आपकी एक मुलाकात आने वाली है। देखने के लिए Swasthi खोलें।'},
  birthday:{url:'/dashboard#people',en:'Someone close to you has a birthday today. Open Swasthi to see who.',gu:'આજે તમારા એક પોતાના માણસનો જન્મદિવસ છે. કોનો, એ જોવા Swasthi ખોલો.',hi:'आज आपके किसी अपने का जन्मदिन है। किसका, यह देखने के लिए Swasthi खोलें।'},
  home:{url:'/dashboard#home',en:'Something at home needs you. Open Swasthi to see what.',gu:'ઘરની એક વાત યાદ રાખવાની છે. શું, એ જોવા Swasthi ખોલો.',hi:'घर की एक बात याद रखनी है। क्या, यह देखने के लिए Swasthi खोलें।'},
  peg:{url:'/dashboard#pegs',en:'Tomorrow something should be back in its place. Open Swasthi to see what.',gu:'કાલે કોઈ વસ્તુ એની જગ્યાએ પાછી પહોંચવાની છે. જોવા Swasthi ખોલો.',hi:'कल कोई चीज़ अपनी जगह वापस पहुँचनी है। देखने के लिए Swasthi खोलें।'},
  kin:{url:'/dashboard#kin',en:'Tomorrow a child at home is old enough for the next vaccines. Open Swasthi to see them.',gu:'કાલથી ઘરના બાળકની પછીની રસીનો સમય થાય છે. જોવા Swasthi ખોલો.',hi:'कल से घर के बच्चे के अगले टीकों का समय है। देखने के लिए Swasthi खोलें।'},
  chance:{url:'/dashboard#applications',en:'Tomorrow is a day you wrote down for something you asked for. Open Swasthi to see it.',gu:'તમે જેના માટે અરજી કરી છે, એનો લખેલો દિવસ કાલે છે. જોવા Swasthi ખોલો.',hi:'जिसके लिए आपने आवेदन किया है, उसका लिखा हुआ दिन कल है। देखने के लिए Swasthi खोलें।'},
  trip:{url:'/dashboard#trips',en:'You leave tomorrow. Open Swasthi to see what is still to be taken.',gu:'કાલે નીકળવાનું છે. હજી શું લેવાનું બાકી છે, એ જોવા Swasthi ખોલો.',hi:'कल निकलना है। अभी क्या लेना बाक़ी है, यह देखने के लिए Swasthi खोलें।'},
  supply:{url:'/dashboard#supplies',en:'Something at home will run out soon. Open Swasthi to see what.',gu:'ઘરમાં એક વસ્તુ ખૂટવા આવી છે. કઈ, એ જોવા Swasthi ખોલો.',hi:'घर में एक चीज़ ख़त्म होने वाली है। कौन सी, यह देखने के लिए Swasthi खोलें।'},
  family:{url:'/dashboard#family',en:'Someone at home is thinking of you.',gu:'ઘરનું કોઈ તમને યાદ કરે છે.',hi:'घर का कोई आपको याद कर रहा है।'},
  person:{url:'/dashboard#people',en:'Is there a moment today to call someone close, just to ask how they are?',gu:'આજે તમારા એક પોતાના માણસને ખાલી હાલચાલ પૂછવા ફોન કરશો?',hi:'आज अपने किसी करीबी को बस हालचाल पूछने के लिए फ़ोन करेंगे?'}
};

// Keep reminder details inside the signed-in workspace, including on lock screens.
self.addEventListener('push', event => {
  let payload={};
  try{payload=event.data?.json()||{}}catch(_){}
  const digest=payload.kind==='digest',care=CARE_ALERTS[payload.kind];
  const tag=/^(?:saathi-reminder-\d+-\d+|saathi-digest-\d{4}-\d{2}-\d{2})$/.test(payload.tag||'')?payload.tag:'saathi-reminder';
  if(care)return event.waitUntil(self.registration.showNotification('Swasthi',{
    body:care[payload.lang]||care.en,icon:'/icon-192.png',badge:'/icon-badge.png',tag,renotify:false,data:{url:care.url}
  }));
  event.waitUntil(self.registration.showNotification(digest?'Your Swasthi summary':'Swasthi reminder',{
    body:digest?'Your scheduled reminders are ready to review. Open Swasthi when it suits you.':'A reminder you scheduled is due. Open Swasthi to review it.',
    icon:'/icon-192.png',badge:'/icon-badge.png',tag,renotify:false,data:{url:'/dashboard#reminders'}
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target=Object.values(CARE_ALERTS).map(item=>item.url).find(url=>url===event.notification.data?.url)||'/dashboard#reminders';
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(client=>client.url===self.location.origin+target);
    if(existing)return existing.focus();
    return self.clients.openWindow(target);
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

// Words shared from another app stay on the device. They travel in the part of the address that is never sent to a server.
async function receiveShare(request){
  let words='';
  try{const form=await request.formData(),file=form.get('file');
    // A statement shared from a payment app waits on this phone until the page takes it, and the page takes it only once.
    if(file instanceof File&&file.size){await (await caches.open(CACHE_NAME)).put('/shared-file',new Response(file,{headers:{'X-Name':encodeURIComponent(file.name||'file'),'X-At':String(Date.now())}}));return Response.redirect('/dashboard#share-file',303)}
    for(const name of ['title','text','url']){const part=String(form.get(name)||'').trim();if(part&&!words.includes(part))words+=(words?'\n':'')+part}}catch(_){}
  return Response.redirect('/dashboard'+(words?'#share='+encodeURIComponent(words.slice(0,4000)):'#share-again'),303);
}

// A free server sleeps when nobody has come for a while, and its host shows a page of its own until it is up, about a minute.
// Every answer of ours carries the time it took, so an answer without it came from somewhere else.
const ours=response=>response.type==='opaqueredirect'||(response.headers.get('server-timing')||'').includes('app;dur=');
async function waking(){
  const page=await caches.match('/offline.html');if(!page)return null;
  return new Response((await page.text()).replace('<html ','<html data-waking '),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method === "POST" && url.origin === self.location.origin && url.pathname === "/share") return event.respondWith(receiveShare(request));

  // Never intercept non-GET, cross-origin, or API requests
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // The sign-in page is never kept, but it waits for a sleeping server like the others.
  if (request.mode === "navigate" && url.pathname === "/account") return event.respondWith(fetch(request).then(async response => ours(response) ? response : await waking() || response));
  if (NO_CACHE_PATHS.some(p => url.pathname.startsWith(p))) return;

  // For navigation requests (page loads): Network-first with cache fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async response => {
          if (!ours(response)) return await caches.match(request) || await waking() || response;
          // Cache public pages but not authenticated ones
          if (response.ok && !["/dashboard", "/chat"].includes(url.pathname)) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          // Offline fallback: try cache, then offline.html
          const cached = await caches.match(request);
          if (cached) return cached;
          // For dashboard/chat offline: return offline.html with helpful message
          return caches.match("/offline.html");
        })
    );
    return;
  }

  // For static assets (JS/CSS/images/fonts): Cache-first
  if (/\.(css|js|svg|png|jpg|webp|woff2?|ico)(\?|$)/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Default: network-first
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
