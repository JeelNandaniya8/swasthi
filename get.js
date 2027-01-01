/* The download page. The phone on it shows the real hour, in the same sky the app paints. */
(()=>{
  'use strict';
  const COPY={gu:{
    windows:'Windows માટે ડાઉનલોડ કરો',windowsWhy:'{{VERSION}}, {{SIZE}} MB. Windows 10 અને 11 માટે.',mac:'Mac માટે ડાઉનલોડ કરો',macWhy:'{{VERSION}}, {{SIZE}} MB. બંને પ્રકારના Mac માટે એક જ ફાઇલ: Apple ચિપ (M1 અને પછીના) અને Intel. macOS 11 અને પછીના માટે.',
    linux:'Ubuntu માટે ડાઉનલોડ કરો',linuxWhy:'{{VERSION}}, {{SIZE}} MB. Ubuntu 22.04 અને પછીના, Mint અને Debian માટે.',fedora:'Fedora માટે ડાઉનલોડ કરો',fedoraWhy:'{{VERSION}}, {{SIZE}} MB. Fedora અને તેના પરિવાર માટે.',windowsNote:'10 અને 11',macNote:'Apple ચિપ અને Intel',linuxNote:'Mint અને Debian પણ',fedoraNote:'.rpm ફાઇલ',androidNote:'7 અને પછીના',
    leadDesk:'Swasthi પોતાની બારીમાં ખૂલે છે. ઘડિયાળ પાસેનો નાનો સૂરજ હવે પછીનું કામ બતાવે છે. ક્યાંય પણ હો, ત્રણ કી દબાવો અને મનની વાત લખી દો.',seenDesk:'એક કમ્પ્યૂટર, જેમાં ઘડિયાળ પાસે નાનો સૂરજ છે અને લખવા માટે એક લીટી ખુલ્લી છે.',deskWhat:'કાલે સવારે 7 વાગ્યે તુલસીને પાણી',deskKeep:'Enter દબાવો એટલે Swasthi માં જશે',space:'Space',
    winTitle:'Windows માં મૂકવાની રીત',win1:'ડાઉનલોડ થયેલી ફાઇલ ખોલો. Windows કહી શકે કે એ આ ઍપને ઓળખતું નથી. More info દબાવો, પછી Run anyway.',desk2:'Swasthi ખોલીને “મારું બ્રાઉઝર ખોલો” દબાવો. ત્યાં રોજની જેમ લૉગ ઇન કરો, એટલે ઍપ જાતે ખૂલશે.',desk3:'એકાઉન્ટમાં “કેવું દેખાય છે” ખોલી “ત્યાં બતાવો” દબાવો. પછી ઘડિયાળ પાસેનો નાનો સૂરજ હવે પછીનું કામ બતાવશે, અને દરેક વાત એના સમયે કહેશે.',
    macTitle:'Mac માં મૂકવાની રીત',mac1:'ડાઉનલોડ થયેલી ફાઇલ ખોલો અને Swasthi ને Applications પર ખેંચીને મૂકો.',mac2:'Swasthi એક વાર ખોલો. Mac કહેશે કે એ એને તપાસી શક્યું નથી. Done દબાવો, System Settings ખોલો, Privacy & Security માં જાઓ અને નીચે Open Anyway દબાવો. આ ફક્ત પહેલી વાર કરવાનું છે.',
    linTitle:'Ubuntu માં મૂકવાની રીત',lin1:'ડાઉનલોડ થયેલી ફાઇલ App Center કે Software થી ખોલીને Install દબાવો. અથવા ફાઇલ જ્યાં છે એ ફોલ્ડરમાં ટર્મિનલ ખોલીને આ લખો:',
    deskSafe1:'એ Swasthi ને પોતાની બારીમાં ખોલે છે. તમારી ફાઇલો, સ્ક્રીન કે બીજી ઍપ જોતી નથી. તમે કહો તો જ કમ્પ્યૂટર સાથે શરૂ થાય છે.',deskSafe2:'કમ્પ્યૂટર ચેતવે છે કારણ કે Swasthi એ હજી Microsoft અને Apple ના પ્રમાણપત્ર માટે પૈસા ભર્યા નથી. ઍપ ફક્ત આ જ પાના પરથી ઉતારો.',
    title:'કંઈ ખોલ્યા વગર, તમારો દિવસ સામે.',lead:'Swasthi તમારા ફોનની હોમ સ્ક્રીન પર રહે છે. એક વખતે એક જ વાત બતાવે છે, અને બટન દબાવો ત્યારે સાંભળે છે.',
    android:'Android માટે ડાઉનલોડ કરો',androidWhy:'{{VERSION}}, {{SIZE}} MB. Android 7 અને પછીના ફોન માટે.',iphone:'iPhone પર આવે ત્યારે જણાવજો',iphoneWhy:'iPhone ની ઍપ હજી નથી. ત્યાં સુધી Swasthi Safari માં ખૂલે છે.',
    scan:'આ પાનું ફોનમાં ખોલવા ફોનનો કૅમેરા અહીં ધરો.',seen:'એક ફોન, જેની હોમ સ્ક્રીન પર આજનું આકાશ, હવે પછીનું કામ અને બોલવાનું ગોળ બટન છે.',what:'તુલસીને પાણી',
    howTitle:'તમારા Android ફોનમાં મૂકવાની રીત',how1:'ડાઉનલોડ થયેલી ફાઇલ ખોલો. આ બ્રાઉઝરને ઍપ નાખવા દેવી કે નહીં એમ ફોન પૂછે તો આ એક વાર માટે હા કહો.',how2:'Install દબાવો, પછી Swasthi ખોલીને લૉગ ઇન કરો.',how3:'એકાઉન્ટમાં “કેવું દેખાય છે” ખોલી “ત્યાં બતાવો” દબાવો, એટલે તમારો દિવસ હોમ સ્ક્રીન પર આવશે.',
    safeTitle:'એ શું જોઈ શકે',safe1:'એ તમારા મેસેજ, કૉલ, સંપર્કો, ફોટા કે લોકેશન માંગતી નથી. તમે ઇચ્છો તો કોઈ મેસેજ શેર કરીને જાતે આપી શકો.',safe2:'ફોન કહી શકે કે એ આ ઍપને ઓળખતો નથી. Play Store બહારની ઍપ માટે એ એની રોજની ચેતવણી છે. ઍપ ફક્ત આ જ પાના પરથી ઉતારો.',source:'ઍપ કેવી રીતે બની છે એ વાંચો',
    home:'Swasthi શું છે',browser:'બ્રાઉઝરમાં વાપરો',privacy:'ગોપનીયતા',support:'મદદ',listSay:'iPhone ની ઍપ ડાઉનલોડ થઈ શકે ત્યારે એક વાર લખવા માટે જ તમારો ઇમેઇલ રાખીએ છીએ.',email:'ઇમેઇલ',send:'મને જણાવજો',close:'બંધ કરો',
    done:'આભાર. ઍપ આવશે ત્યારે લખીશું.',wrong:'ઇમેઇલ સચવાયો નહીં. ફરી પ્રયત્ન કરો.',wait:'એક કલાક પછી ફરી પ્રયત્ન કરો.',page:'તમારા ફોન અને કમ્પ્યૂટર માટે Swasthi'
  },hi:{
    windows:'Windows के लिए डाउनलोड करें',windowsWhy:'{{VERSION}}, {{SIZE}} MB. Windows 10 और 11 के लिए।',mac:'Mac के लिए डाउनलोड करें',macWhy:'{{VERSION}}, {{SIZE}} MB. दोनों तरह के Mac के लिए एक ही फ़ाइल: Apple चिप (M1 और उसके बाद) और Intel। macOS 11 और उसके बाद के लिए।',
    linux:'Ubuntu के लिए डाउनलोड करें',linuxWhy:'{{VERSION}}, {{SIZE}} MB. Ubuntu 22.04 और उसके बाद, Mint और Debian के लिए।',fedora:'Fedora के लिए डाउनलोड करें',fedoraWhy:'{{VERSION}}, {{SIZE}} MB. Fedora और उसके परिवार के लिए।',windowsNote:'10 और 11',macNote:'Apple चिप और Intel',linuxNote:'Mint और Debian भी',fedoraNote:'.rpm फ़ाइल',androidNote:'7 और उसके बाद',
    leadDesk:'Swasthi अपनी खिड़की में खुलता है। घड़ी के पास का छोटा सूरज अगला काम दिखाता है। कहीं भी हों, तीन कुंजियाँ दबाएँ और मन की बात लिख दें।',seenDesk:'एक कंप्यूटर, जिसमें घड़ी के पास छोटा सूरज है और लिखने के लिए एक पंक्ति खुली है।',deskWhat:'कल सुबह 7 बजे तुलसी को पानी',deskKeep:'Enter दबाने पर Swasthi में जाएगा',space:'Space',
    winTitle:'Windows में डालने का तरीका',win1:'डाउनलोड हुई फ़ाइल खोलें। Windows कह सकता है कि वह इस ऐप को नहीं पहचानता। More info दबाएँ, फिर Run anyway।',desk2:'Swasthi खोलकर “मेरा ब्राउज़र खोलें” दबाएँ। वहाँ रोज़ की तरह लॉग इन करें, तो ऐप खुद खुल जाएगा।',desk3:'खाते में “कैसा दिखता है” खोलकर “वहाँ दिखाएँ” दबाएँ। फिर घड़ी के पास का छोटा सूरज अगला काम दिखाएगा, और हर बात अपने समय पर कहेगा।',
    macTitle:'Mac में डालने का तरीका',mac1:'डाउनलोड हुई फ़ाइल खोलें और Swasthi को Applications पर खींचकर रखें।',mac2:'Swasthi एक बार खोलें। Mac कहेगा कि वह इसे जाँच नहीं पाया। Done दबाएँ, System Settings खोलें, Privacy & Security में जाएँ और नीचे Open Anyway दबाएँ। यह सिर्फ़ पहली बार करना है।',
    linTitle:'Ubuntu में डालने का तरीका',lin1:'डाउनलोड हुई फ़ाइल App Center या Software से खोलकर Install दबाएँ। या फ़ाइल जिस फ़ोल्डर में है वहाँ टर्मिनल खोलकर यह लिखें:',
    deskSafe1:'यह Swasthi को अपनी खिड़की में खोलता है। आपकी फ़ाइलें, स्क्रीन या दूसरे ऐप नहीं देखता। आप कहें तभी कंप्यूटर के साथ शुरू होता है।',deskSafe2:'कंप्यूटर इसलिए चेताता है क्योंकि Swasthi ने अभी Microsoft और Apple के प्रमाणपत्र के लिए पैसे नहीं भरे हैं। ऐप सिर्फ़ इसी पेज से डाउनलोड करें।',
    title:'कुछ खोले बिना, आपका दिन सामने।',lead:'Swasthi आपके फ़ोन की होम स्क्रीन पर रहता है। एक बार में एक ही बात दिखाता है, और बटन दबाने पर सुनता है।',
    android:'Android के लिए डाउनलोड करें',androidWhy:'{{VERSION}}, {{SIZE}} MB. Android 7 और उसके बाद के फ़ोन के लिए।',iphone:'iPhone पर आए तो मुझे बताएँ',iphoneWhy:'iPhone का ऐप अभी नहीं है। तब तक Swasthi Safari में खुलता है।',
    scan:'यह पेज फ़ोन में खोलने के लिए फ़ोन का कैमरा यहाँ लाएँ।',seen:'एक फ़ोन, जिसकी होम स्क्रीन पर आज का आसमान, अगला काम और बोलने का गोल बटन है।',what:'तुलसी को पानी',
    howTitle:'अपने Android फ़ोन में डालने का तरीका',how1:'डाउनलोड हुई फ़ाइल खोलें। फ़ोन पूछ सकता है कि यह ब्राउज़र ऐप डाल सकता है या नहीं। इस एक बार के लिए हाँ कहें।',how2:'Install दबाएँ, फिर Swasthi खोलकर लॉग इन करें।',how3:'खाते में “कैसा दिखता है” खोलकर “वहाँ दिखाएँ” दबाएँ, तो आपका दिन होम स्क्रीन पर आ जाएगा।',
    safeTitle:'यह क्या देख सकता है',safe1:'यह आपके मैसेज, कॉल, संपर्क, फ़ोटो या लोकेशन नहीं माँगता। चाहें तो कोई मैसेज शेयर करके खुद दे सकते हैं।',safe2:'फ़ोन कह सकता है कि वह इस ऐप को नहीं पहचानता। Play Store के बाहर के ऐप के लिए यह उसकी आम चेतावनी है। ऐप सिर्फ़ इसी पेज से डाउनलोड करें।',source:'ऐप कैसे बना है, पढ़ें',
    home:'Swasthi क्या है',browser:'ब्राउज़र में इस्तेमाल करें',privacy:'गोपनीयता',support:'मदद',listSay:'iPhone का ऐप डाउनलोड हो सके तब एक बार लिखने के लिए ही आपका ईमेल रखते हैं।',email:'ईमेल',send:'मुझे बताएँ',close:'बंद करें',
    done:'धन्यवाद। ऐप आने पर लिखेंगे।',wrong:'ईमेल सहेजा नहीं गया। फिर कोशिश करें।',wait:'एक घंटे बाद फिर कोशिश करें।',page:'आपके फ़ोन और कंप्यूटर के लिए Swasthi'
  },en:{done:'Thank you. We will write when it is there.',wrong:'Your email was not saved. Please try again.',wait:'Please try again in an hour.',page:'Swasthi for your phone and computer',leadDesk:'Swasthi opens in its own window. A small sun by the clock shows what is next. Wherever you are, press three keys and put down what is on your mind.'}};
  const HOURS=[[0,[4,11,20],[8,23,38],[16,41,58]],[5,[7,26,39],[18,48,63],[75,74,85]],[7,[18,57,76],[43,96,112],[176,120,79]],[10,[21,80,106],[42,112,133],[79,138,147]],[16,[19,74,99],[43,106,124],[109,130,120]],[18,[14,44,64],[59,79,94],[184,111,72]],[20,[8,27,42],[22,50,74],[60,64,88]],[22,[5,15,26],[11,29,45],[20,48,74]],[24,[4,11,20],[8,23,38],[16,41,58]]];
  const PARTS={gu:['સવારે','બપોરે','સાંજે','રાત્રે'],hi:['सुबह','दोपहर','शाम','रात']};
  const $=id=>document.getElementById(id),spots=[...document.querySelectorAll('[data-t]')],facts=Object.fromEntries(['windows','mac','linux','fedora','android'].map(id=>[id+'Why',$(id).querySelector('p').textContent.match(/^(\S+), (\S+) MB/)]));
  for(const spot of spots)COPY.en[spot.dataset.t]??=spot.textContent;
  let lang='en';const t=key=>(COPY[lang][key]||COPY.en[key]).replace('{{VERSION}}',facts[key]?.[1]||'').replace('{{SIZE}}',facts[key]?.[2]||'');
  const agent=navigator.userAgent,touch=navigator.maxTouchPoints>1,mine=/Android/i.test(agent)?'android':/iPhone|iPad|iPod/.test(agent)||/Mac/.test(agent)&&touch?'iphone':/Windows/.test(agent)?'windows':/Mac/.test(agent)?'mac':/Fedora/.test(agent)?'fedora':/Linux|X11/.test(agent)?'linux':'android';
  const desk=['windows','mac','linux','fedora'].includes(mine);if(mac())document.querySelector('.keys kbd').textContent='⌘';function mac(){return mine==='mac'}
  document.documentElement.dataset.on=desk?'computer':'phone';$('scan').hidden=!desk;if(desk)document.querySelector('[data-t="lead"]').dataset.t='leadDesk';
  // The file for the device in hand comes first. The others stay, smaller, for the other devices at home.
  $(mine).parentNode.prepend($(mine));for(const way of document.querySelectorAll('.way'))way.classList.toggle('later',way.id!==mine);
  const teach=id=>{for(const how of document.querySelectorAll('.how'))how.hidden=!how.dataset.for.split(' ').includes(id==='iphone'?'android':id)};teach(mine);
  for(const way of document.querySelectorAll('.way'))way.querySelector('a.get')?.addEventListener('click',()=>teach(way.id));
  const say=(hour,minute)=>{const time=(hour%12||12)+':'+String(minute).padStart(2,'0');return PARTS[lang]?PARTS[lang][hour<4||hour>=20?3:hour<12?0:hour<16?1:2]+'\u00a0'+time:time+'\u00a0'+(hour<12?'am':'pm')};
  function colours(hour){const at=HOURS.findIndex(row=>row[0]>=hour)||1,from=HOURS[at-1],to=HOURS[at],part=(hour-from[0])/(to[0]-from[0]);return [1,2,3].map(n=>'rgb('+from[n].map((value,i)=>Math.round(value+(to[n][i]-value)*part)).join(' ')+')')}
  function paint(){
    const now=new Date(),hour=now.getHours()+now.getMinutes()/60,sky=colours(hour),root=document.documentElement.style;['--high','--mid','--low'].forEach((name,i)=>root.setProperty(name,sky[i]));
    document.querySelector('[data-clock]').textContent=$('clock').textContent=(now.getHours()%12||12)+':'+String(now.getMinutes()).padStart(2,'0');$('date').textContent=new Intl.DateTimeFormat(lang+'-IN',{weekday:'long',day:'numeric',month:'long'}).format(now);
    const next=(now.getHours()+1)%24;$('when').textContent=say(next,0);
    const canvas=$('sky'),box=canvas.getBoundingClientRect(),scale=Math.min(3,devicePixelRatio||1),width=canvas.width=Math.round(box.width*scale),height=canvas.height=Math.round(box.height*scale),pen=canvas.getContext('2d');document.querySelector('.sun').classList.toggle('moon',hour<6||hour>=19);if(!width)return;
    const wash=pen.createLinearGradient(0,0,0,height);[0,.55,1].forEach((stop,i)=>wash.addColorStop(stop,sky[i]));pen.fillStyle=wash;pen.fillRect(0,0,width,height);
    const along=value=>Math.max(.05,Math.min(.95,(value-5)/18)),on=share=>[width*share,height*(.46-.3*Math.sin(Math.PI*share))];
    pen.beginPath();for(let i=0;i<=40;i++)pen.lineTo(...on(i/40));pen.strokeStyle='rgb(255 255 255/.28)';pen.lineWidth=scale;pen.stroke();
    const moon=hour<6||hour>=19,[x,y]=on(along(hour)),glow=pen.createRadialGradient(x,y,0,x,y,(moon?22:38)*scale);glow.addColorStop(0,moon?'rgb(220 232 242/.5)':'rgb(246 207 122/.5)');glow.addColorStop(1,'rgb(246 207 122/0)');pen.fillStyle=glow;pen.fillRect(0,0,width,height);
    const dot=(value,size,colour)=>{const [a,b]=on(along(value));pen.fillStyle=colour;pen.beginPath();pen.arc(a,b,size*scale,0,7);pen.fill()};
    for(const value of [hour-5,hour-2])if(value>5)dot(value,2,'rgb(255 255 255/.45)');for(const value of [next,next+3])if(value<23&&value>hour)dot(value,3.2,'#fff');dot(hour,moon?6:9,moon?'#e9f0f5':'#f8d684');
  }
  function speak(value){
    lang=COPY[value]?value:'en';document.documentElement.lang=lang;document.title=t('page');for(const spot of spots)spot.textContent=t(spot.dataset.t);
    document.querySelectorAll('[data-lang]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lang===lang)));try{localStorage.setItem('saathi-language',lang)}catch(_){}paint();
  }
  document.querySelectorAll('[data-lang]').forEach(button=>button.onclick=()=>speak(button.dataset.lang));
  let saved='';try{saved=localStorage.getItem('saathi-language')}catch(_){}speak(new URLSearchParams(location.search).get('lang')||saved||(navigator.language||'').slice(0,2));
  addEventListener('resize',paint);setInterval(paint,20000);document.fonts?.ready.then(paint);
  const list=$('list'),status=$('listStatus');$('tell').onclick=()=>{status.textContent='';list.showModal();$('email').focus()};$('listClose').onclick=()=>list.close();
  $('listForm').onsubmit=async event=>{
    event.preventDefault();const send=$('listSend');if(send.disabled)return;send.disabled=true;status.textContent='';
    try{
      const me=await fetch('/api/me');if(!me.ok)throw Error();const {csrf_token}=await me.json();
      const answer=await fetch('/api/waitlist',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf_token||''},body:JSON.stringify({email:$('email').value.trim(),plan:'iphone',language:lang})});
      status.textContent=t(answer.ok?'done':answer.status===429?'wait':'wrong');if(answer.ok)$('email').value='';
    }catch(_){status.textContent=t('wrong')}finally{send.disabled=false}
  };
})();
