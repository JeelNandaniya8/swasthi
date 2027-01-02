(function(){
  'use strict';
  /* A question about your own life, answered in one sentence. The words are understood here, on this device;
     the server is asked only for the fact, such as "spent, from this day to that day". */
  const W={
    spend:/^(?:spen[dt]|spending|expenses?|kharch\p{L}*|vapra?\p{L}*|ખર્ચ[\p{L}\p{M}]*|વાપર[\p{L}\p{M}]*|વપરા[\p{L}\p{M}]*|ख़?र्च[\p{L}\p{M}]*)$/u,
    much:/^(?:much|many|ket?l[aiou]\p{L}*|kitn\p{L}*|કેટલ[\p{L}\p{M}]*|कितन[\p{L}\p{M}]*)$/u,
    money:/^(?:money|paisa|paise|rupiya|rupees?|પૈસા|રૂપિયા|पैसा|पैसे|रुपये|रुपए)$/u,
    when:/^(?:when|kya?are|kyaare|kab|ક્યારે|कब)$/u,
    who:/^(?:who|whom|whose|kon|kone|kona|koni|kaun|kisko|kise|kisne|kisse|kiska|kiski|કોણ|કોને|કોના|કોની|કોનો|कौन|किसको|किसे|किसने|किससे|किसका|किसकी)$/u,
    what:/^(?:what|whats|which|how|shu|su|shun|kya|kyu|kayu|kayo|kai|kem|kevu|kevi|kaisa|kaisi|kaun[\p{L}]*|શું|કયું|કયો|કયા|કઈ|કેમ|કેવું|કેવી|क्या|कौन[\p{L}\p{M}]*|कैसा|कैसी)$/u,
    owe:/^(?:owes?|owed|udhar|udhaar|ઉધાર|उधार)$/u,
    give:/^(?:aapvan\p{L}*|apvan\p{L}*|levan\p{L}*|dena|dene|deni|lena|lene|leni|આપવાન[\p{L}\p{M}]*|લેવાન[\p{L}\p{M}]*|देन[\p{L}\p{M}]*|लेन[\p{L}\p{M}]*)$/u,
    left:/^(?:left|remaining|bachy?[aeiou]\p{L}*|bach\p{L}*|vadhy\p{L}*|baki|baaki|બચ્[\p{L}\p{M}]*|વધ્ય[\p{L}\p{M}]*|બાકી|बच[\p{L}\p{M}]*|बाकी|बाक़ी)$/u,
    may:/^(?:can|shak\p{L}*|sak\p{L}*|શક[\p{L}\p{M}]*|सक[\p{L}\p{M}]*)$/u,
    talk:/^(?:talk|talked|talking|speak|spoke|spoken|call|called|phone|phoned|vaat|vat|vato|baat|baatein|વાત|વાતો|ફોન|बात|बातें|फ़ोन|फोन)$/u,
    past:/^(?:last|did|was|were|ago|since|chhell?\p{L}*|chell?\p{L}*|thai|thayi|thayel\p{L}*|kari|kidhi|karyo|karyu|hui|huyi|aakhri\p{L}*|baar|vaar|vakhat|વાર|વખત|बार|pichh\p{L}*|hat[aiou]|tha|thi|છેલ્લ[\p{L}\p{M}]*|થઈ|થઇ|કરી|કરેલી|કર્યો|હતી|હતું|हुई|की|किया|आख़िरी|आखिरी|पिछली|था|थी)$/u,
    birthday:/^(?:birthdays?|bday|janm?a?m?divas|janamdivas|janmdin|janamdin|જન્મદિવસ|जन्मदिन)$/u,
    exam:/^(?:exams?|tests?|papers?|pariksha|parixa|પરીક્ષા|પેપર|परीक्षा|पेपर|एग्ज़ाम|एग्जाम)$/u,
    bill:/^(?:bills?|rent|fees?|emi|recharge|bhadu|kiraya|hapto|installment|premium|બિલ|ભાડું|ફી|હપ્તો|રિચાર્જ|बिल|किराया|फ़ीस|फीस|क़?िस्त|रिचार्ज)$/u,
    meeting:/^(?:meetings?|appointments?|મીટિંગ|મિટિંગ|એપોઇન્ટમેન્ટ|मीटिंग|अपॉइंटमेंट)$/u,
    lesson:/^(?:class|lecture|lesson|ક્લાસ|લેક્ચર|क्लास|लेक्चर)$/u,
    sleep:/^(?:sleep|slept|sleeping|u+n?gh\p{L}*|oo?n?gh\p{L}*|sut[aiouy]\p{L}{0,2}|suyo|neend|nind|soy[ae]|soyi|ઊંઘ[\p{L}\p{M}]*|ઉંઘ[\p{L}\p{M}]*|સૂત[\p{L}\p{M}]*|नींद|सोय[\p{L}\p{M}]*|सोई)$/u,
    free:/^(?:free|navr[aiou]|khali|ફ્રી|નવર[\p{L}\p{M}]*|फ़्री|फ्री|खाली)$/u,
    work:/^(?:work|works|tasks?|todos?|pending|kaam|kam|kamo|કામ|કામો|काम)$/u,
    next:/^(?:next|upcoming|coming|aavt[iou]|agl[aei]|આવતી|આવતું|હવે|अगल[\p{L}\p{M}]*)$/u,
    ends:/^(?:ends?|finish|finishes|last|lasts|khali|khatam|khalas|ખલાસ|khutse|khutshe|khuti|khute|puru|puri|chalse|chalshe|chalase|chalega|chalegi|chalenge|ખૂટશે|ખુટશે|ખતમ|પૂરું|પૂરી|ચાલશે|ख़त्म|खत्म|चलेगा|चलेगी|चलेंगे)$/u,
    out:/^(?:out|runs?|thase|thashe|thai|hoga|hogi|honge|jashe|jase|થશે|જશે|होगा|होगी|होंगे)$/u,
    days:/^(?:days?|divas|divso|din|દિવસ|दिन)$/u
  };
  const READINGS={pressure:/^(?:bp|pressure|બીપી|બ્લડપ્રેશર|પ્રેશર|बीपी|प्रेशर)$/u,sugar:/^(?:sugar|glucose|diabetes|સુગર|શુગર|ડાયાબિટીસ|शुगर|डायबिटीज़?)$/u,weight:/^(?:weight|weigh|vajan|wajan|વજન|वज़न|वजन)$/u,temperature:/^(?:temperature|fever|tav|taav|bukhar|તાવ|बुखार)$/u,oxygen:/^(?:oxygen|spo2|ઓક્સિજન|ऑक्सीजन)$/u};
  const MONTHS=['january|jan|જાન્યુઆરી|जनवरी','february|feb|ફેબ્રુઆરી|फरवरी|फ़रवरी','march|માર્ચ|मार्च','april|એપ્રિલ|अप्रैल','મે|मई','june|જૂન|जून','july|જુલાઈ|जुलाई','august|aug|ઓગસ્ટ|ઑગસ્ટ|अगस्त','september|sept|સપ્ટેમ્બર|सितंबर|सितम्बर','october|oct|ઓક્ટોબર|ઑક્ટોબર|अक्टूबर|अक्तूबर','november|nov|નવેમ્બર|नवंबर|नवम्बर','december|dec|ડિસેમ્બર|दिसंबर|दिसम्बर'].map(names=>new RegExp('^(?:'+names+')(?:ma|માં|માં)?$','u'));
  const SPAN={named:{test:word=>MONTHS.some(re=>re.test(word))},today:/^(?:today|aaj|aaje|aje|આજે|आज)$/u,yesterday:/^(?:yesterday|gaikale|ગઈકાલે)$/u,tomorrow:/^(?:kale|kaale|kal|કાલે|कल)$/u,week:/^(?:week|athvadi\p{L}*|aathvadi\p{L}*|hafte|hafta|haft\p{L}*|અઠવાડિ[\p{L}\p{M}]*|હફ્ત[\p{L}\p{M}]*|हफ़्ते|हफ्ते|सप्ताह)$/u,month:/^(?:month|months|mahin\p{L}*|maheen\p{L}*|મહિન[\p{L}\p{M}]*|महीन[\p{L}\p{M}]*)$/u,year:/^(?:year|varsh|varsh\p{L}*|varas|saal|વર્ષ[\p{L}\p{M}]*|साल)$/u};
  const WEEKDAYS=[/^(?:sunday|raviva?a?r\p{L}*|itvar|રવિવાર[\p{L}\p{M}]*|रविवार|इतवार)$/u,/^(?:monday|somva?a?r\p{L}*|સોમવાર[\p{L}\p{M}]*|सोमवार)$/u,/^(?:tuesday|mangalva?a?r\p{L}*|મંગળવાર[\p{L}\p{M}]*|मंगलवार)$/u,/^(?:wednesday|budhva?a?r\p{L}*|બુધવાર[\p{L}\p{M}]*|बुधवार)$/u,/^(?:thursday|guruva?a?r\p{L}*|ગુરુવાર[\p{L}\p{M}]*|गुरुवार)$/u,/^(?:friday|shukra?va?a?r\p{L}*|શુક્રવાર[\p{L}\p{M}]*|शुक्रवार)$/u,/^(?:saturday|shaniva?a?r\p{L}*|શનિવાર[\p{L}\p{M}]*|शनिवार)$/u];
  const BEFORE=/^(?:last|previous|past|gaya|gai|gayi|gayu|pichh?l[aei]|પાછલ[\p{L}\p{M}]*|ગયા|ગઈ|ગયું|पिछल[\p{L}\p{M}]*|बीते)$/u;
  const THERE=/^(?:attend\p{L}*|ha+ja+ri|bunk\p{L}*|હાજરી|બંક|हाज़िरी|हाजिरी|बंक)$/u,SAVED=/^(?:saved?|savings?|bhega|bhegu|bachav\p{L}*|bachaye|jama|ભેગ[\p{L}\p{M}]*|બચાવ[\p{L}\p{M}]*|જમા|बचाए|बचाये|जमा|इकट्ठ[\p{L}\p{M}]*)$/u,NEED=/^(?:need|joie|joiye|joiae|joishe|chahiye|જોઈએ|જોઈશે|चाहिए)$/u;
  // What is left after these is the name that was asked about.
  const SMALL=new Set(`a an the i we me my mine our you is are am was were be been do does did done have has had will would should could can to for on in of at by with from and or it its this that these those there so far total all any ever long ago since until due date day time up any get got give gave pay paid return back next last still left much many need owe been
    aa e te tena maari maara maaru maaro maru maro mari mara mare mane hu ame amaru apnu apna tu che chhe chu chhu hatu hati hato hata thayu thayo thay thai thayi thaya gayu gayo gaya gai kari karyu karyo karavani karavanu karavvani karavvanu karavvi karvo karvu karvi karva karvanu karvani karvano karvana aapvana levana bharvanu bharvani bharvana bharva no ni nu na ne e pan par upar ma maa mate pachhal sathe saathe jode pase thi kyo kul badha badhu sudhi vise
    hai hain hoon hu tha thi the hua hui huye kiya ki ka ke ko se me mein mai main par pe liye sath saath kul sab mera meri mere mujhe humne maine hamara raha rahi gaya gayi bharna bharni karna karni kitne kitna
    આ એ તે મારું મારો મારી મારા મારે મને હું અમે છે છું હતું હતી હતો હતા થયું થયો થયા થાય થઈ થઇ ગયું ગયો ગયા ગઈ કરી કર્યો કર્યું કરવું કરવો કરવી કરવાનું કરવાની કરવાનો આપવાના લેવાના ભરવાનું ભરવાની ભરવાના નો ની નું ના ને પણ પર ઉપર માં માટે પાછળ સાથે જોડે પાસે પાસેથી થી કુલ બધા બધું
    यह ये वह वो इस उस is us मेरा मेरी मेरे मुझे मैं मैंने हम हमने है हैं हूँ हूं था थी थे हुआ हुई हुए किया की का के को से में पर लिए साथ पास कुल सब रहा रही गया गई भरना भरनी करना करनी देना लेना`.split(/\s+/));
  // Rameshbhai and Ramesh are one person, however politely the name is said.
  const plainly=names=>names.length>1&&names.some(name=>!POLITE.test(name))?names.filter(name=>!POLITE.test(name)).map(bare):names.map(bare),bare=name=>name.replace(/(?<=[\p{L}\p{M}]{3})(?:bhai|ben|ભાઈ|બેન|બહેન|भाई|बहन)$/u,'');
  const POLITE=/^(?:bhai|ben|bahen|ji|sir|madam|ભાઈ|બેન|બહેન|જી|સર|भाई|बहन|जी|सर)$/u;
  const shift=(day,count)=>{const at=new Date(day+'T00:00:00Z');at.setUTCDate(at.getUTCDate()+count);return at.toISOString().slice(0,10)};
  const say=value=>value.toLocaleLowerCase().replace(/[’']s(?![\p{L}])/gu,'').replace(/(\p{L})\.(?=\p{L}\b)/gu,'$1');
  // A named month is said in the person's own language; every other span has words of its own.
  const spell=when=>/^month:/.test(when||'')?new Intl.DateTimeFormat(typeof document==='undefined'?'en':document.documentElement.lang||'en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(when.slice(6)+'-01T00:00Z')):typeof window==='undefined'?when:window.SaathiI18n?.t(when)||when;
  function span(words,now){
    const day=now.slice(0,10),has=re=>words.some(word=>re.test(word)),
      // "Petrol ma ketla gaya aa mahine" went this month. Only "gaya mahine" is the month before.
      before=[SPAN.week,SPAN.month,SPAN.year].some(re=>words.some((word,n)=>re.test(word)&&(BEFORE.test(words[n-1]||'')||BEFORE.test(words[n-2]||'')&&!/^(?:aa|this|is|chalu|આ|ચાલુ|इस)$/u.test(words[n-1]))));
    if(has(SPAN.yesterday)||has(SPAN.tomorrow))return {from:shift(day,-1),to:shift(day,-1),when:'Yesterday'};
    if(has(SPAN.today))return {from:day,to:day,when:'Today'};
    // "December ma ketlo kharch thayo" is the December that has been, and never this month.
    const month=MONTHS.findIndex(re=>has(re));if(month>=0){const year=Number(day.slice(0,4))-(month+1>Number(day.slice(5,7))?1:0),from=year+'-'+String(month+1).padStart(2,'0')+'-01',end=shift(new Date(Date.UTC(year,month+1,1)).toISOString().slice(0,10),-1);return {from,to:end>day?day:end,when:from.slice(0,7)===day.slice(0,7)?'This month':'month:'+from.slice(0,7)}}
    if(has(SPAN.week)){const start=shift(day,-((new Date(day+'T00:00:00Z').getUTCDay()+6)%7));return before?{from:shift(start,-7),to:shift(start,-1),when:'Last week'}:{from:start,to:day,when:'This week'}}
    if(has(SPAN.year)){const year=Number(day.slice(0,4));return before?{from:(year-1)+'-01-01',to:(year-1)+'-12-31',when:'Last year'}:{from:year+'-01-01',to:day,when:'This year'}}
    const first=day.slice(0,8)+'01';if(before&&has(SPAN.month)){const end=shift(first,-1);return {from:end.slice(0,8)+'01',to:end,when:'Last month'}}
    return {from:first,to:day,when:'This month'};
  }
  /* One measure in another: "5 feet 7 inch ketla cm". Only measures that mean the same everywhere. A vigha does not. */
  const SIZE=[['mm|millimet(?:er|re)s?|मिमी','mm','l',.001],['cms?|centimet(?:er|re)s?|સેમી|સેન્ટિમીટર|सेमी|सेंटीमीटर','cm','l',.01],['kms?|kilomet(?:er|re)s?|કિમી|કિલોમીટર|किमी|किलोमीटर','km','l',1000],['met(?:er|re)s?|mtr|મીટર|मीटर','m','l',1],['inch(?:es)?|ઇંચ|इंच','in','l',.0254],['feet|foot|fut|ft|ફૂટ|ફુટ|फ़ीट|फीट|फुट','ft','l',.3048],['yards?|gaj|var|વાર|ગજ|गज','yd','l',.9144],['miles?|માઇલ|मील','mi','l',1609.344],
    ['mg|milligrams?','mg','w',.001],['kgs?|kilos?|kilograms?|કિલો|किलो','kg','w',1000],['g|gm|gms|grams?|ગ્રામ|ग्राम','g','w',1],['pounds?|lbs?|પાઉન્ડ|पाउंड','lb','w',453.59237],['ounces?|oz','oz','w',28.349523],['tol[aoe]|તોલા|तोला','tola','w',11.6638038],['quintals?|ક્વિન્ટલ|क्विंटल','quintal','w',100000],['tons?|tonnes?|ટન|टन','t','w',1000000],
    ['ml|millilit(?:er|re)s?','ml','v',1],['lit(?:er|re)s?|ltr|લિટર|लीटर','L','v',1000],['gallons?','gal','v',3785.411784],['sq(?:uare)? ?(?:ft|feet|foot|fut)|sqft','sq ft','a',.09290304],['sq(?:uare)? ?(?:m|met(?:er|re)s?)|sqm','sq m','a',1],['sq(?:uare)? ?(?:yards?|gaj|var)','sq yd','a',.83612736],['acres?|એકર|एकड़','acre','a',4046.8564224],['hectares?|હેક્ટર|हेक्टेयर','ha','a',10000],
    ['seconds?|sec|સેકન્ડ|सेकंड','s','t',1],['minutes?|mins?|minit|મિનિટ|मिनट','min','t',60],['hours?|hrs?|kalak|kallak|ghant[ae]|કલાક|घंटे|घंटा','h','t',3600],['(?:degrees? )?(?:c|celsius)|°c','°C','d',0],['(?:degrees? )?(?:f|fahrenheit)|°f','°F','d',0]];
  function measured(raw){
    if(raw.length>70||!/\d/.test(raw))return null;const line=raw.toLocaleLowerCase().replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966),names=SIZE.map(one=>one[0]).sort((a,b)=>b.length-a.length).join('|'),of=word=>SIZE.find(one=>new RegExp('^(?:'+one[0]+')$','iu').test(word)),given=[];
    const rest=line.replace(new RegExp('(?<![\\d.])(\\d+(?:\\.\\d+)?) ?('+names+')(?![\\p{L}\\p{M}])','giu'),(_,count,unit)=>{given.push([Number(count),of(unit)]);return ' '}).replace(/\s+/g,' ').trim();
    if(!given.length||given.length>2||given.some(one=>!one[1])||/\d/.test(rest))return null;
    const want=new RegExp('^(?:(?:how many|how much|convert|what is|is|etle|એટલે|यानी|=) )*(?:(?:ketl[aiou]|kitn[aei]|કેટલ[\\p{L}\\p{M}]+|कितन[\\p{L}\\p{M}]+|in|to|into|ma|me|mein|ne|ko|na|ka|ke|na ketla|માં|ને|ના|में|को|के|=|equals?) )*('+names+')(?: (?:ma|me|mein|in|is|are there in|ketl[aiou]|kitn[aei]|thay|thaay|che|chhe|hai|hain|hota hai|hote hain|hoy|karo|batavo|માં|થાય|છે|में|होते|होता|है|हैं|કેટલા|कितना|कितने))*$','iu').exec(rest),into=want&&of(want[1]);
    if(!into||given.some(one=>one[1][2]!==into[2])||given[0][1]===into)return null;
    const value=into[2]==='d'?(into[1]==='°F'?given[0][0]*9/5+32:(given[0][0]-32)*5/9):given.reduce((sum,[count,unit])=>sum+count*unit[3],0)/into[3];
    return {about:'sum',value:Number(Math.abs(value)>=1?value.toFixed(2):value.toPrecision(3)),unit:into[1]};
  }
  /** The clock, the day and a small sum. They need nobody's server, and someone without glasses can hear them. */
  function ofNow(text,sums){
    // "2 lakh na 5 taka", "45 hajar + 5 hajar".
    if(sums&&/\d/.test(text)&&/[+*×÷%-]|taka|percent|ટકા|प्रतिशत/iu.test(text))text=sums(String(text));
    const line=say(text).trim().replace(/[?।.]+$/u,'').replace(/\s+/g,' ');
    if(/^(?:what time is it(?: now)?|what(?:s| is|’s)? the time(?: now)?|time (?:shu|su|shun|ketlo|kya)(?: (?:thayo|hua|hai|che|chhe))*|ket?la (?:vagya|vaagya)(?: (?:che|chhe))?|kitne baje(?: hain?)?|kitna baja(?: hai)?|(?:અત્યારે )?કેટલા વાગ્યા(?: છે)?|(?:સમય|ટાઇમ) (?:શું|કેટલો)(?: (?:થયો|છે))*|कितने बजे(?: हैं| है)?|(?:समय|टाइम) क्या (?:है|हुआ)(?: है)?)$/iu.test(line))return {about:'now',kind:'time'};
    if(/^(?:(?:what(?:s| is|’s)?|which) (?:the )?(?:date|day|todays date|today’s date)(?: is it)?(?: today)?|what day is (?:it|today)|(?:aaj|aaje|aje|aaj ki) (?:kai|kayi|kya|kaun ?si|ket?li|kitni) (?:tarikh|taarikh|date)(?: (?:che|chhe|hai))?|(?:tarikh|taarikh) (?:kai|kayi|kya)(?: (?:che|chhe|hai))?(?: aaje| aaj)?|(?:aaj|aaje|aje) (?:kayo|kyo|kaun ?sa) (?:va+r|divas|din)(?: (?:che|chhe|hai))?|આજે (?:કઈ તારીખ|કયો (?:વાર|દિવસ))(?: છે)?|आज (?:क्या|कौन सी) तारीख़?(?: है)?|आज कौन सा दिन(?: है)?)$/iu.test(line))return {about:'now',kind:'date'};
    let part=/^(\d+(?:\.\d+)?) ?(?:%|percent|taka|ટકા|प्रतिशत) (?:of |off )?(?:₹ ?)?([\d,]+(?:\.\d+)?)$/iu.exec(line);if(!part&&(part=/^(?:₹ ?)?([\d,]+(?:\.\d+)?) ?(?:na|nu|no|ka|ke|ના|નું|का|के) (\d+(?:\.\d+)?) ?(?:%|percent|taka|ટકા|प्रतिशत)(?: (?:ketla|kitna|kitne|કેટલા|कितना))?$/iu.exec(line)))part=[0,part[2],part[1]];
    if(part){const value=Number(part[1])*Number(part[2].replace(/,/g,''))/100;return {about:'sum',value:Number(value.toFixed(4))}}
    const turned=measured(line);if(turned)return turned;
    // A date, a pressure and a telephone number also hold signs, so a lone "-" needs its spaces and a lone "/" needs its "=".
    const sum=String(text).trim().replace(/[×xX]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/(?<=\d),(?=\d)/g,'').replace(/=?\s*(?:(?:ketl[aiou]|kitn[aei]|કેટલા|कितना|कितने)(?: (?:thay|thaya|che|chhe|hai|hote hain|hua|થાય|થયા|છે|है|होता है|होते हैं|हुआ))?)?\s*\??$/iu,'');
    if(sum.length>60||!/^[\d\s.+\-*\/()]+$/.test(sum)||!/\d\s*[+*]\s*[\d(]|\d\s*\)?\s+-\s+[\d(]/.test(sum)&&!/[÷]|\/.*=\s*\??$/.test(text))return null;
    const bits=sum.match(/\d+(?:\.\d+)?|[-+*\/()]/g);if(bits.join('')!==sum.replace(/\s/g,''))return null;let n=0;
    const one=()=>{if(bits[n]==='-'){n++;return -one()}if(bits[n]==='('){n++;const inside=plus();if(bits[n++]!==')')throw 0;return inside}const value=Number(bits[n++]);if(Number.isNaN(value))throw 0;return value},times=()=>{let value=one();while(bits[n]==='*'||bits[n]==='/')value=bits[n++]==='*'?value*one():value/one();return value},plus=()=>{let value=times();while(bits[n]==='+'||bits[n]==='-')value=bits[n++]==='+'?value+times():value-times();return value};
    try{const value=plus();return n===bits.length&&Number.isFinite(value)?{about:'sum',value:Number(value.toFixed(4))}:null}catch{return null}
  }
  /** What took the most, how often, how much water, whose number, what was good, and a whole week looked back on. */
  function ofMore(text,words,now){
    const line=say(text).replace(/[?।.!]+\s*$/u,'').replace(/\s+/g,' ').trim(),clean=list=>list.filter(word=>!SMALL.has(word)&&!Object.values(SPAN).some(re=>re.test(word))&&!BEFORE.test(word)&&!/^\d+$/.test(word)).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})(?:ને|નો|ની|નું|ના|માં|એ)$/u,'')).slice(0,4),many=words.some(word=>W.much.test(word));
    // "Sauthi vadhare kharch shema thayo?"
    // "Mara paisa kya gaya?" wants to know what took them.
    if(/^(?:(?:my|mara|mera|mere|maru|badha|sab|મારા|બધા|मेरे|सब|aa mahine|is mahine) )*(?:paisa|paise|money|પૈસા|पैसे|पैसा) (?:(?:kya+|kaha+n?|kyan|ક્યાં|कहाँ|कहां) (?:gay[aou]|gaye|jay|jaay|ja rah[aei]|gya|ગયા|જાય|गए|गये|जाते|जा रहे))(?= |$)|^where (?:did|does|has) (?:all )?(?:my |the )?money (?:go|gone)(?= |$)/u.test(line)&&!/\d/.test(line))return {about:'spent',kind:'most',...span(words.some(word=>SPAN.week.test(word)||SPAN.month.test(word)||SPAN.year.test(word)||SPAN.today.test(word))?words:['month'],now),words:[]};
    if(/(?:^| )(?:most|sauthi|sab ?se|સૌથી|सबसे)(?= )/u.test(line)&&(words.some(word=>W.spend.test(word))||/(?:^| )(?:money|paisa|paise|પૈસા|पैसे|पैसा)(?= |$)/u.test(line)&&/(?:^| )(?:go|went|goes|gay[aou]|gaye|ગયા|गए|गये)(?= |$)/u.test(line))&&!/\d{3}/.test(line)){const got=span(words,now);return {about:'spent',kind:'most',...got,words:[]}}
    if(/^how (?:many glasses of|much) water(?: today| so far| so far today)?$/u.test(line))return {about:'water'};
    if(many&&!/(?:^| )(?:should|must|can|need|joie|joiye|chahiye|pivu|pivanu|જોઈએ|चाहिए)(?= |$)/u.test(line)&&/(?:^| )(?:water|paa?ni|પાણી|पानी)(?= |$)/u.test(line)&&/(?:^| )(?:drink|drank|drunk|pi+dh\p{L}*|piy[aeou]\p{L}*|પીધ[\p{L}\p{M}]*|पिय[\p{L}\p{M}]*|पी)(?= |$)/u.test(line))return {about:'water'};
    // "Ravi no number shu che?" A roll number is not a telephone, and is looked for among the things that were given a place.
    const whose=/^(?:what(?:s| is) )?(?:my |the )?(.{2,40}?)(?: (?:no|nu|na|ka|ki)|નો|ના| નો| का)? (?:(?:phone|mobile|contact|whatsapp|ફોન|મોબાઇલ|फ़ोन|फोन|मोबाइल) )?(?:number|nambar|nambr|નંબર|नंबर)(?: (?:(?:shu|su|shun|kya|kayo|aap|aapo|apo|batav|batavo|bata|batao|do|de|shodh|શું|કયો|આપો|આપ|બતાવો|क्या|दो|बताओ)|che|chhe|hai|છે|है))*$/u.exec(line);
    if(whose&&(/^[^\d]{2,24} (?:no|nu|ka) (?:phone |mobile |contact )?(?:number|nambar|nambr)$|^\D{2,24}(?:નો| का) (?:ફોન |मोबाइल |फ़ोन )?(?:નંબર|नंबर)$/u.test(line)||words.some(word=>W.what.test(word))||/(?:aap|apo|aapo|batav\p{L}*|bata|batao|do|de|shodh|આપો|આપ|બતાવો|दो|बताओ)$/u.test(line)||/\?\s*$/.test(text))){const named=plainly(clean(whose[1].split(' ')));if(named.length)return {about:'number',words:named}}
    if(/^(?:what (?:made|makes) me (?:happy|glad|smile)|what do i (?:like|love)|(?:mane|mne|mujhe) (?:shu |su |shun |kya )+(?:gam[et]\p{L}*|gamtu|achh?a lag\p{L}*|pasand)(?: (?:che|chhe|hatu|hai|tha))?|(?:hu|main) (?:kyare|shema|kab|kisme) khush (?:hato|hati|thayo|thai|tha|thi)|મને શું (?:ગમે|ગમતું)(?: (?:છે|હતું))?|मुझे क्या (?:पसंद|अच्छा लगता)(?: (?:है|था))?)$/u.test(line))return {about:'glad'};
    // "Kale raate shu khadhu hatu?" is about food, and it is always about a day that is over or is running now.
    const ate=/^(?:(today|yesterday|last night|aaje|aaj|aje|gaikale|kale|kaale|kal|આજે|ગઈકાલે|કાલે|आज|कल) )?(?:(?:raat|raate|savare|subah|bapore|dopahar|sanje|sham|રાત્રે|સવારે|બપોરે|સાંજે|रात|सुबह|दोपहर|शाम)(?: (?:ko|ne|ma|को))? )?(?:(?:me|maine|main|i|mein ne|મેં|मैंने) )?(?:(today|yesterday|aaje|aaj|gaikale|kale|kal|આજે|ગઈકાલે|કાલે|आज|कल) )?(?:what did i (?:eat|have for (?:lunch|dinner|breakfast))|(?:shu|su|shun|kya|શું|क्या) (?:shu |su |kya )?(?:khadhu|khadhelu|khaya|khaya tha|jamyo|jamya|jami|ખાધું|ખાધેલું|જમ્યા|खाया))(?: (?:hatu|hatuu|tha|che|hai|હતું|था))?(?: (today|yesterday|last night|aaje|aaj|gaikale|kale|kal|આજે|ગઈકાલે|કાલે|आज|कल))?$/u.exec(line);
    if(ate){const said=ate[1]||ate[2]||ate[3]||'';return {about:'ate',from:/^(?:yesterday|last night|gaikale|kaa?le|kal|ગઈકાલે|કાલે|कल)$/u.test(said)?shift(now.slice(0,10),-1):now.slice(0,10)}}
    // "Gaya athvadiye shu karyu?" looks back on all of its days.
    if(words.some(word=>SPAN.week.test(word))&&/(?:^| )(?:what (?:did i do|have i done|happened)|(?:me |mane )?(?:shu |su |shun )+(?:kary[ua]|kidhu|thayu)|(?:kya )+(?:kiya|hua)|(?:શું )+(?:કર્યું|કર્યુ|થયું|કીધું)|(?:क्या )+(?:किया|हुआ))(?= |$)/u.test(line)){const got=span(words,now);return {about:'past',from:got.from,to:got.to,when:got.when}}
    // "Gym ketli vaar gayo aa mahine?" With no stretch named, a month is meant.
    const often=/(?:^| )(?:how many (?:times|days)|how often|ket?l[aiou] (?:divas|divso|vaa?r|vakhat)|kitn[aei] (?:din|baar|bar)|કેટલા દિવસ|કેટલી (?:વાર|વખત)|कितने दिन|कितनी बार)(?= |$)/u.exec(line);
    if(often&&!/(?:^| )(?:since|left|until|till|baki|bachya|chal\p{L}*|last|thi|se|pachhi|pachi|until|thase|thashe|che|chhe|hai|than|bunk\p{L}*|miss\p{L}*|vaat|baat|talk\p{L}*|sut\p{L}*|slept|leave|leaves|raja|બાકી|ચાલ[\p{L}\p{M}]*|થી|પછી|છે|बाकी|चल[\p{L}\p{M}]*|से|है|बात|વાત)(?= |$)/u.test(line)&&/(?:^| )(?:did|have|go|went|gay[aou]|gai|gaye|kary[aou]|kari|thai|thayu|thayo|kidh[aiou]|kiya|ki|kiye|hui|hua|ગયો|ગઈ|ગયા|કર્યું|કર્યો|કરી|થઈ|થયું|गया|गई|किया|की|हुई|हुआ)(?= |$)/u.test(line)){
      const got=span(words,now),spoken=Object.entries(SPAN).some(([name,re])=>name!=='tomorrow'&&words.some(word=>re.test(word))),names=clean(words.filter(word=>!W.much.test(word)&&!W.days.test(word)&&!/^(?:how|often|times?|vaa?r|vakhat|baar|bar|habits?|go|went|going|વાર|વખત|આદત|बार|आदत|ગયો|गया)$/u.test(word)));
      return names.length||/habit|આદત|आदत/iu.test(line)?{about:'times',...(spoken?got:span(['month'],now)),words:names}:null;
    }
    // "Ketla divas thi kasrat nathi kari?" asks when it last was.
    if(/(?:^| )(?:ket?la (?:divas|time|samay) ?thi|kitne din ?se|how long|કેટલા (?:દિવસ|સમય) ?થી|कितने दिन ?से)(?= )/u.test(line)&&/(?:^| )(?:nathi|nahi|nahin|haven’t|haven't|have not|નથી|नहीं)(?= )/u.test(line)&&!['talk','sleep'].some(name=>words.some(word=>W[name].test(word)))){const names=clean(words.filter(word=>!W.much.test(word)&&!W.days.test(word)&&!/^(?:thi|se|nathi|nahi|nahin|samay|time|haven|t|not|how|long|gay[aou]|gai|ki|kiya|done|been|થી|નથી|સમય|से|नहीं|गया|की)$/u.test(word)));return names.length&&names.length<4?{about:'last',words:names}:null}
    return null;
  }
  /** What is being asked, or null when it is not one of the things Swasthi can answer in a sentence. */
  /** "Maths ma ketla marks aavya?", "what is my CGPA", "physics ma pass thava ketla joiye". */
  function ofMarks(text){
    const line=String(text).toLowerCase().replace(/[?!.।,]+/gu,' ').replace(/\s+/g,' ').trim();if(line.length>90||/\d/.test(line.replace(/(?:sem|std|class|standard) ?\d+|\d+(?:th|mu|ma)/g,'')))return null;
    const edge='(?![\\p{L}\\p{M}])',start='(?<![\\p{L}\\p{M}])',has=words=>new RegExp(start+'(?:'+words+')'+edge,'u').test(line);
    const MARKS='marks?|cgpa|sgpa|spi|cpi|માર્ક્સ?|ગુણ|मार्क्स?|अंक|नंबर',PASS='pass (?:thava|thavu|thva|hone|hona|karva|karne)|to pass|પાસ થવા|पास होने',HOW='ketl[aiou]|kitn[aei]|how (?:many|much)|what|shu|su|kya|kyu|કેટલ[\\p{M}]*|શું|कितन[\\p{M}]*|क्या';
    const point=/(?<![a-z])(cgpa|sgpa|spi|cpi)(?![a-z])/.exec(line);
    if(point)return has(HOW)||/^(?:my |maro |maru |mari |mera |meri )?(?:cgpa|sgpa|spi|cpi)$/.test(line)?{about:'marks',words:[point[1]]}:null;
    if(!has(HOW)||!(has(MARKS)||has(PASS))||has('when|kyare|kab|ક્યારે|कब'))return null;
    const words=line.replace(new RegExp(start+'(?:'+PASS+'|'+MARKS+'|'+HOW+'|do|did|does|i|my|me|mane|mare|mujhe|mere|have|has|need|needed|get|got|score|scored|still|more|in|is|are|the|for|to|ma|mein|aavya|avya|aavyu|aaye|mile|malya|joie|joiye|joishe|joise|chahiye|haju|hju|aur|che|chhe|hai|hain|hata|hato|the|tha|lavva|lava|lane|મારે|મને|માં|આવ્યા|મળ્યા|જોઈએ|જોઈશે|હજી|હજુ|છે|હતા|મને|मुझे|मेरे|में|आए|मिले|चाहिए|और|हैं|है|थे)'+edge,'gu'),' ').replace(/(?<=[\p{L}\p{M}]{2})માં(?= |$)/gu,'').split(/\s+/).filter(Boolean);
    return words.length<5?{about:'marks',words:words.filter(word=>!/^(?:mara|maro|maru|mari|mera|meri|મારા|મારો)$/u.test(word))}:null;
  }
  /** "Ramesh e ketlo chandlo aapyo hato?", "how much did we give at Priya's wedding". */
  function ofGift(text){
    const line=String(text).toLowerCase().replace(/['’]s(?= |$)/gu,'').replace(/[?!.।,]+/gu,' ').replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}])',start='(?<![\\p{L}\\p{M}])',has=words=>new RegExp(start+'(?:'+words+')'+edge,'u').test(line);if(line.length>90||/\d/.test(line))return null;
    const GIFT='chandlo|chandla|chandlu|vyavahar|vyavhar|shagun|shagan|gift|gifts|ચાંદલો|ચાંદલા|વ્યવહાર|શગુન|ભેટ|शगुन|चांदला|व्यवहार|भेंट|गिफ्ट',OCC='lagan|lagna|wedding|marriage|shaa?di|reception|લગ્ન|લગ્નમાં|शादी',WHAT='ketlo|ketla|ketlu|su|shu|how much|what|kitna|kitne|kya|કેટલો|કેટલા|શું|कितना|कितने|क्या';
    if(!has(WHAT)||!has(GIFT)&&!(has(OCC)&&has('aapy[aou]|apy[aou]|karyo|lakhavyo|gave|give|given|diya|diye|આપ્યો|આપ્યા|दिया|दिए'))||has('ideas?|levu|levi|buy|lau|apvu|aapvu|should|joie'))return null;
    const words=line.replace(new RegExp(start+'(?:'+[GIFT,OCC,WHAT].join('|')+'|aapy[aou]|apy[aou]|karyo|karya|lakhavyo|aavyo|aavya|aavyu|gave|give|given|got|get|did|do|we|i|us|they|from|to|at|for|the|in|of|our|ame|me|e|ae|ne|na|no|ni|nu|ma|mein|ke|ka|ki|ko|hato|hata|che|hai|tha|the|diya|diye|taraf|thi|se|aaya|mila|aapyo|અમે|મેં|એ|ને|ના|નો|માં|આપ્યો|આપ્યા|કર્યો|આવ્યો|હતો|હતા|છે|ने|को|की|के|में|दिया|दिए|था|थे|है|हमने|मैंने)'+edge,'gu'),' ').split(/\s+/).filter(Boolean).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})(?:એ|ને|ના)$/u,''));
    return words.length&&words.length<5?{about:'gift',words}:null;
  }
  /** "TCS nu shu thayu?", "kya kya apply karyu che", "which applications are open". */
  function ofChance(text){
    const line=String(text).toLowerCase().replace(/[?!.।,]+/gu,' ').replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}])',start='(?<![\\p{L}\\p{M}])',has=words=>new RegExp(start+'(?:'+words+')'+edge,'u').test(line);if(line.length>90||/\d/.test(line)||has('leave|raja|sick|રજા|छुट्टी'))return null;
    const ASK='appl(?:y|ied)|applications?|arji|arjio|internships?|interviews?|scholarships?|અરજી|અરજીઓ|ઇન્ટર્નશિપ|ઇન્ટરવ્યુ|आवेदन|इंटर्नशिप|इंटरव्यू',WHAT='what|which|where|how|when|status|kya+|kyan|kyare|shu|su|ketli|ketla|kaun|kahan|kitne|kitni|kab|ક્યાં|ક્યારે|શું|કેટલી|कहाँ|कहां|क्या|कब|कितने';
    if(!has(ASK)||!has(WHAT)||has('how to|write|lakhvu|lakhi|kevi rite|kaise|કેવી રીતે|कैसे'))return null;
    const words=line.replace(new RegExp(start+'(?:'+ASK+'|'+WHAT+'|i|have|has|is|are|do|did|my|the|of|for|to|at|in|open|pending|happened|going|me|maro|mari|mara|maine|meri|mera|nu|no|ni|na|ka|ki|ke|ma|mein|mate|karyu|kari|kiya|ki|thayu|thay|hua|che|chhe|hai|hain|with|મેં|મારી|મારો|ની|નું|નો|માં|કરી|કર્યું|થયું|છે|मैंने|मेरी|मेरे|का|की|के|में|किया|हुआ|है|हैं)'+edge,'gu'),' ').split(/\s+/).filter(Boolean);
    return words.length<4?{about:'chance',words}:null;
  }
  /** "Goa kyare javanu che?", "trip mate su levanu baki che", "when is my trip". */
  function ofTrip(text){
    const line=String(text).toLowerCase().replace(/[?!.।,]+/gu,' ').replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}])',start='(?<![\\p{L}\\p{M}])',has=words=>new RegExp(start+'(?:'+words+')'+edge,'u').test(line);if(line.length>90||/\d/.test(line))return null;
    const TRIP='trip|tour|pravas|yatra|journey|travel|travell?ing|bag|ટ્રિપ|પ્રવાસ|મુસાફરી|યાત્રા|બેગ|ट्रिप|यात्रा|सफ़र|सफर|बैग',WHEN='when|kyare|kyaare|kab|ketla divas|how many days|kitne din|ક્યારે|કેટલા દિવસ|कब|कितने दिन',GO='javanu|javano|javani|jaana|jana|go|going|leave|leaving|nikalvanu|nikalna|જવાનું|નીકળવાનું|जाना|निकलना',PACK='pack|packing|packed|levanu|levani|levana|lena|le jana|take|bring|mukvanu|મૂકવાનું|લેવાનું|લેવાની|लेना|ले जाना|रखना',WHAT='what|su|shu|kya|haju|baki|left|શું|હજી|બાકી|क्या|बाक़ी|बाकी';
    const pack=has(TRIP)&&has(PACK)&&has(WHAT)||/^what (?:is left|do i (?:still )?(?:have|need)) to pack$/.test(line);if(!pack&&!(has(WHEN)&&(has('trip|tour|pravas|yatra|ટ્રિપ|પ્રવાસ|યાત્રા|ट्रिप|यात्रा')||has(GO)&&!has('exam|paper|class|school|college|doctor|dentist|bank|meeting|office|suva|sone|bed|gym|temple|mandir|પરીક્ષા|ડૉક્ટર|સ્કૂલ|परीक्षा|डॉक्टर|स्कूल'))))return null;
    const words=line.replace(new RegExp(start+'(?:'+[TRIP,WHEN,GO,PACK,WHAT].join('|')+'|i|am|is|are|do|we|my|the|for|to|in|on|a|have|need|still|mare|mari|maro|maru|mane|ame|amare|mujhe|meri|mera|hume|mate|maate|ni|no|nu|ki|ka|ke|liye|ma|me|che|chhe|hai|hain|after|મારે|મારી|અમારે|માટે|ની|નો|છે|मुझे|मेरी|हमें|के|लिए|की|में|है|हैं)'+edge,'gu'),' ').split(/\s+/).filter(Boolean);
    return words.length<4?{about:'trip',words}:null;
  }
  /** "Gadi ketla km chali?", "what is broken at home". */
  function ofCare(text){
    const line=say(text).replace(/[?!.।,]+/gu,' ').replace(/\s+/g,' ').trim();if(line.length>80||/\d/.test(line))return null;
    if(/^(?:what(?:'s| is)? (?:broken|not working)(?: (?:at home|in the house|now))?|(?:ghar ?ma |ghar mein |atyare |ઘરમાં |घर में )?(?:shu |su |shun |kya |kai kai |શું |क्या )+(?:bagdy[aou]|bagdel[uo]|kharab|band|bandh|બગડ્યું|બગડેલું|ખરાબ|બંધ|ख़राब|खराब|बंद|बिगड़ा)(?: (?:padyu|che|chhe|hai|છે|પડ્યું|है|पड़ा))*)$/u.test(line))return {about:'care',kind:'broken',words:[]};
    if(!/(?<![\p{L}\p{M}])(?:km|kms|kilometers?|kilometres?|કિમી|કિલોમીટર|किमी|किलोमीटर)(?![\p{L}\p{M}])/u.test(line)||!/(?<![\p{L}\p{M}])(?:how many|how much|ket?l[aiou]|kitn[aei]|when|kyare|kab|next|કેટલ[\p{M}]*|ક્યારે|कितन[\p{M}]*|कब)(?![\p{L}\p{M}])/u.test(line)||/(?<![\p{L}\p{M}])(?:walk|walked|run|ran|chalyo|dodyo|door|far|dur|chalvu|doda|ચાલ્યો|દૂર|दूर|चलना)(?![\p{L}\p{M}])/u.test(line)&&!/(?<![\p{L}\p{M}])(?:car|bike|gadi|scooter|activa|ગાડી|કાર|બાઇક|गाड़ी|कार|बाइक)/u.test(line))return null;
    const words=(line.match(/[\p{L}\p{M}]+/gu)||[]).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})(?:ની|નું|નો|ના|ને)$/u,'')).filter(word=>!SMALL.has(word)&&!/^(?:km|kms|kilomet.*|how|when|ket?l[aiou]|kitn[aei]|kyare|kab|next|servic.*|chal.*|run|ran|driven|gone|reading|meter|કિમી|કિલોમીટર|કેટલ.*|ક્યારે|ચાલ.*|સર્વિસ|किमी|किलोमीटर|कितन.*|कब|चल.*|सर्विस)$/u.test(word));
    return words.length&&words.length<4?{about:'care',kind:'km',words}:null;
  }
  /** What a report showed, what was written of a day, what is owed in all, and this month beside the last. */
  const FIGURE='ha?emoglobin|hba1c|creatinine|tsh|cholesterol|ldl|hdl|triglycerides?|uric acid|vitamin [a-z]\\d{0,2}|vitamin|b ?12|calcium|platelets?|esr|crp|wbc|rbc|bilirubin|sgpt|sgot|hemo|હિમોગ્લોબિન|ક્રિએટિનિન|વિટામિન|हीमोग्लोबिन|क्रिएटिनिन|विटामिन',MINE='(?:(?:my|maru|maro|mari|mara|mera|meri|mere|મારું|મારો|મારી|मेरा|मेरी) )?',IS='(?: (?:che|chhe|hatu|hato|hati|hai|tha|thi|aavyu|aavyo|aaya|છે|હતું|આવ્યું|है|था|आया))*',
    HOW_MUCH='(?:ket?l[aiou]|kitn[aei]|shu|su|kya|કેટલ[\\p{M}]+|શું|कितन[\\p{M}]+|क्या)';
  function ofKept(text,now){
    const line=say(text).replace(/[?।.!]+\s*$/u,'').replace(/\s+/g,' ').trim(),past='(?:(?:chh?ell?[aei]|chh?ell?i (?:var|vaar|vakhat)|last(?: time)?|pichhl[ie](?: baar)?|છેલ્લે|છેલ્લી વાર|पिछली बार) )?';let hit;
    if(hit=new RegExp('^'+MINE+past+MINE+'('+FIGURE+')(?: (?:level|nu|no|ni|નું|का))? '+past+HOW_MUCH+IS+'$','iu').exec(line)||new RegExp('^(?:what (?:is|was)|how much (?:is|was)) (?:my )?(?:last |latest )?('+FIGURE+')(?: level)?$','iu').exec(line))return {about:'said',words:hit[1].split(' ').slice(0,2)};
    if(/^(?:(?:mara|mari|mere|મારા|मेरे) (?:par|upar|sar|પર|ઉપર|पर|सर) )(?:ket?l[aiou]|kitn[aei]|કેટલ[\p{M}]+|कितन[\p{M}]+) (?:devu|dev[ua]|udhar|karj\p{L}*|loan|દેવું|ઉધાર|કરજ|लोन|कर्ज़?|उधार)/iu.test(line)||/^how much (?:debt|loan) do i have$/iu.test(line))return {about:'owed',words:[]};
    if(hit=/^(?:(?:my|mari|maru|meri|મારી|मेरी) )?((?:(?:home|personal|gold|car|bike|education|ghar) )?(?:loan|લોન|लोन)) (?:haju |hju |હજી |अभी )?(?:ket?l[iu]|kitn[iae]|કેટલ[\p{M}]+|कितन[\p{M}]+) (?:haju |hju )?(?:ba+ki|left|રહી|બાકી|बाकी|बाक़ी)(?= |$)/iu.exec(line))return {about:'owed',words:hit[1].split(' ')};
    if(/(?:^| )(?:gay[aei]|last|pichhl[ae]|ગયા|पिछले) (?:month|mahin[aeo]|મહિના|મહિને|महीने) (?:karta|kartaa|thi|se|than|ni sarkhamni[a-z]*|કરતાં?|થી|से)(?= |$)/iu.test(line)&&/(?:kharch|spen[dt]|vapr|vapar|paisa|ખર્ચ|વાપર|ख़?र्च|ख़?र्च)/iu.test(line)||/(?:spen[dt]|spending).{0,24}(?:more|less|compared).{0,16}last month$/iu.test(line))return {about:'compare',words:[]};
    if(/^(?:mar[aiou] |mer[aei] |my |મારા |મારું |मेरे |मेरा )?(?:weight|vajan|વજન|वज़न|वजन)(?:માં| ma| me| mein| में)? (?:(?:ket?l|kitn|શું |shu |kya |કેટલ|कितन)[\p{L}\p{M}]* ?)(?:farak|fark|change|difference|vadhyu|ghatyu|badla|badha|ghata|ફરક|વધ્યું|ઘટ્યું|फ़?र्क़?|बढ़ा|घटा|बदला)/iu.test(line))return {about:'reading',kind:'weight'};
    if(new RegExp('^'+MINE+'(?:sugar|bp|weight|vajan|વજન|સુગર|બીપી|शुगर|बीपी|वज़न|वजन) (?:vadh|ghat|badh|વધ|ઘટ|बढ़|घट)','iu').test(line)&&/ (?:ke|kya|or|કે|या)(?= )/iu.test(line)){const kind=Object.keys(READINGS).find(name=>line.split(' ').some(word=>READINGS[name].test(word)));if(kind)return {about:'reading',kind}}
    if(hit=/^(?:(?:mane|mare|મારે|मुझे) )?(aaje|aaj|kale|kaale|kal|today|tomorrow|આજે|કાલે|आज|कल) (?:(?:mare|મારે|मुझे) )?(?:(?:shu|su|kya|શું|क्या) (?:kar[vn]\p{L}*|કરવું|करना) (?:joie|joiye|jo+i+e|chahiye|che|hai|જોઈએ|છે|चाहिए|है)|(?:kay[iou]|kai|kaun ?s[ai]|kis(?:ka|ki)|shen[iu]|કઈ|કયું|शु|कौन ?स[ाी]|किसका) (?:exam|paper|test|class|lecture|meeting|પરીક્ષા|પેપર|परीक्षा|पेपर)(?: (?:che|chhe|hai|છે|है))?)$/iu.exec(line))return {about:'day',from:/^(?:ka|tom|કા|कल)/iu.test(hit[1])?shift(now.slice(0,10),1):now.slice(0,10)};
    if(/^(?:hu |main |હું |मैं )?(?:shu|su|kya|kai|શું|क्या) (?:bhul[iy]\S* (?:gay[oi]|javu|jau|raha|rahyo|rahi)|bhool (?:gaya|gayi|raha|rahi)|ભૂલી (?:ગયો|ગઈ)|भूल (?:गया|गई|रहा|रही))(?: (?:chu|chhu|hu|hoon|છું|हूँ|हूं))?$|^(?:what (?:am i|did i) forget(?:ting)?)$/iu.test(line))return {about:'waiting'};
    if(hit=/^(.{2,24}?) ?(?:ma|mein|me|માં|में) (aa mahine|this month|is mahine|aa athvadiye|gaya mahine|aa varshe|aaje|આ મહિને|ગયા મહિને|इस महीने|पिछले महीने) (?:ket?l[aou]|kitn[ae]|કેટલ[\p{M}]+|कितन[\p{M}]+) (?:(?:paisa|rupiya|paise|પૈસા|રૂપિયા|पैसे|रुपये) )?(?:gay[aeu]|lagya|vaprya|vaparya|thaya|ગયા|વપરાયા|गए|गये|लगे)$/iu.exec(line))return {about:'spent',...span(hit[2].split(' '),now),words:hit[1].split(' ').slice(-2)};
    // "Vaal kyare kapavya hata", "gas no batlo kyare lagavyo": something a day may hold a line about.
    if(hit=/^(.{2,40}?) (?:chh?ell?e )?(?:kyare|kyaare|kab|ક્યારે|कब) (?:(?:chh?ell?e|last) )?((?:kapav|lagav|karav|badl|badlav|saf kar|dhoy|bharav|lidh|kharidy|kharid|aapy|malel|mukel|mukavy|કપાવ|લગાવ|કરાવ|બદલ|ધો|લીધ|ખરીદ|कटवा|लगवा|करवा|बदल|ख़?रीद|ख़?रीद|लगाय|लिय)[\p{L}\p{M}]*)(?: (?:hat[aiou]|tha|thi|the|che|chhe|હત[\p{M}]+|था|थी|थे|है))?$/iu.exec(line)){
      if(/(?:v[aiou]|van[aiou]|vu|ના|ની|ने|ना|नी|વાન[\p{M}]+|વું)$/u.test(hit[2])&&!/(?:vy|dh|dy|ly|py)[aiou]$/u.test(hit[2]))return null;
      const names=(hit[1].match(/[\p{L}\p{M}\p{N}]+/gu)||[]).filter(word=>!SMALL.has(word)&&!Object.values(SPAN).some(re=>re.test(word))&&!/^(?:me|no|nu|ni|na|ne|ma|navo|navi|navu|batlo|મેં|નો|નું|ની|मैंने|का|की)$/u.test(word));return names.length&&names.length<4?{about:'last',words:names}:null}
    if(hit=/^(?:(?:mane|mne|mujhe|મને|मुझे) )(?:kaik|kai|kuch|kuchh|કંઈક|कुछ) (?:saru|achh?u|achh?a|સારું|अच्छा) (?:kahe|kaho|ke|sambhlav\p{L}*|sunao|batao|batav\p{L}*|yaad apav\p{L}*|કહે|કહો|સંભળાવો|सुनाओ|बताओ|याद दिलाओ)$|^(?:tell|show) me something (?:good|nice|happy)$|^cheer me up$/iu.exec(line))return {about:'glad'};
    return null;
  }
  /** Ways of asking that the rest does not know, put in the words it does. */
  function eased(text){
    const line=String(text).trim().replace(/[?!.।]+$/u,'').replace(/\s+/g,' ');let hit;
    const SPAN_='(?:aa|is|gay[ae]|pichhl[ae]|આ|ગયા|इस|पिछले) (?:mahin[ae]|athvadiy[ae]|hapt[ae]|haft[ae]|varsh[ae]|saal|મહિને|અઠવાડિયે|વર્ષે|महीने|हफ़्ते|हफ्ते|साल)|aaje|aaj|gaikale|આજે|ગઈકાલે|आज';
    // "Ketla paisa vaparya aa athvadiye", with the days at either end.
    if(hit=new RegExp('^(?:('+SPAN_+') )?(?:me |mein |maine |મેં |मैंने )?(?:ket?l[aou]|kitn[ae]|કેટલ[\\p{M}]+|कितन[\\p{M}]+) (?:paisa|paise|rupiya|rupaye|પૈસા|રૂપિયા|पैसे|रुपये) (?:vapa?r[\\p{L}]*|kharch[\\p{L}]*|uday[ay]a|udavya|gaya|વાપર[\\p{L}\\p{M}]*|વપરા[\\p{L}\\p{M}]*|ખર્ચ[\\p{L}\\p{M}]*|ख़?र्च[\\p{L}\\p{M}]*)(?: (?:kiya|kiye|karya|thaya|hue|किए|कर्या|हुए))?(?: ('+SPAN_+'))?$','iu').exec(line))return 'how much did i spend '+(hit[1]||hit[2]||'aa mahine');
    if(/^(?:(?:mane|mujhe|મને|मुझे) )?(?:aa|is|આ|इस) (?:athvadiy[aeu]\p{L}*|haft[ae]|અઠવાડિય[\p{M}]*|हफ़?्त[\p{M}]*) (?:mane |mujhe )?(?:kevu|kevo|kaisa|કેવું|कैसा) (?:gayu|lag\p{L}*|gaya|rahyu|raha|ગયું|લાગ્યું|રહ્યું|गया|लगा|रहा)(?: (?:che|hai))?$|^(?:mane|mujhe|મને|मुझे) (?:kevu|kaisa|કેવું|कैसा) lag(?:e|yu|ta|a) (?:che |hai )?(?:aa|is) (?:athvadiye|hafte)$|^how (?:was|has) (?:my|this) week(?: been)?$/iu.test(line))return 'how have i been lately';
    if(/^(?:sauthi )?(?:motu|moto|motta|મોટું|મોટો|sabse bada|सबसे बड़ा) (?:kharch|kharcho|ખર્ચ|ખર્ચો|kharcha|खर्च|ख़र्च)(?= |$)/iu.test(line))return line.replace(/^.*?(?:kharcho|kharcha|kharch|ખર્ચો|ખર્ચ|खर्च|ख़र्च)/iu,'most spent');
    if(/^(?:the )?(?:biggest|largest|highest|top) (?:expenses?|spend(?:ing)?|cost)(?= |$)/iu.test(line))return line.replace(/^(?:the )?(?:biggest|largest|highest|top) (?:expenses?|spend(?:ing)?|cost)/iu,'most spent');
    if(hit=/^([\p{L}\p{M}]{2,20}(?: (?:kaka|mama|bhai|ben|uncle|aunty))?) ?(?:pase(?: ?thi)?|na|ne|પાસે(?:થી)?|ના|ને|से|के|को) (?:mare |મારે |मुझे )?(?:ket?l[aou]|kitn[ae]|કેટલા|कितने) (?:(?:paisa|paise|rupiya|પૈસા|पैसे) )?(?:levana|lene|aapvana|apvana|dene|લેવાના|આપવાના|लेने|देने)(?: (?:baki|baaki|che|chhe|hai|hain|બાકી|છે|बाकी|है|हैं))*$/iu.exec(line))return hit[1]+' ne ketla paisa aapvana che';
    if(/^(?:is (?:it |there )?(?:a )?(tomorrow|today) (?:a )?(?:holiday|day off|off)|(?:is|are) (?:schools?|colleges?|offices?) (?:closed|off) (tomorrow|today)|(?:do i have|have i got) (?:a )?(?:holiday|day off) (tomorrow|today))$/iu.test(line))return /today/i.test(line)?'aaje raja che?':'kale raja che?';
    if(/^how (?:many days|long)(?: are| is)?(?: left)? (?:till|until|to|for|before) (?:my |the )?(.+)$/iu.test(line)&&/exam|test|paper/iu.test(line))return line.replace(/^.*?(?:till|until|to|for|before) (?:my |the )?/iu,'')+' ne ketla divas baki che?';
    return text;
  }
  const OUT=/^(?:(?:ghar|rasoda|kitchen|ઘર|રસોડા|घर|रसोई) ?(?:ma|me|mein|માં|में) )?(?:shu|su|kai|kya|શું|कया|क्या) (?:shu |su |kya |શું )?(?:khut\p{L}*|khatam|khalas|puru|khatm|ખૂટ[\p{M}\p{L}]*|ખલાસ|ખતમ|પૂરું|खत्म|ख़त्म)(?: (?:thay[uo]?|thavanu|thava|thase|aavyu|hone|hua|ho raha|ho gaya|wala|vala|થયું|થવાનું|होने|हुआ|हो गया|वाला))*(?: (?:che|chhe|hai|છે|है))?$|^what(?:'s| is| will)? (?:about to )?(?:run(?:ning|s)?|finish(?:ed|ing)?) (?:out|low)?(?: soon)?(?: at home)?$/iu;
  function asked(said,now,parse){
    let text=String(said).replace(/(?<![\p{L}])aa?j ?na (?:divas|din)(?: ?ma| ?me)?(?![\p{L}])/iu,'aaje').replace(/આજના દિવસ(?:માં|ે)?/u,'આજે').replace(/आज के दिन(?: में)?/u,'आज');
    if(/^(?:have |next |aagal |હવે |अब |अगला )?(?:kon[aiou]|kis ?k[aie]|whose|કોનો|કોની|કોના|किसका|किसके) (?:next )?(?:birthday|janm ?di(?:vas|n)|જન્મદિવસ|जन्मदिन)(?: (?:aave|aavse|aave|aa raha|aane wala|is|next|coming|up|che|hai|આવે|છે|आ रहा|है))*[?.]?$/iu.test(text.trim()))return {about:'coming',kind:'birthday',words:[]};
    const plans=/^(?:my )?(.{3,20}?)(?: (?:no|nu|ka|na)|નો|નું| का)? (?:plan|plans|schedule|પ્લાન|प्लान) (?:shu|su|kya|શું|क्या) (?:che|chhe|hai|છે|है)[?.]?$/iu.exec(text.trim());
    if(plans){const got=/^(?:aaj|aaje|today|આજ|आज)$/iu.test(plans[1])?{day:now.slice(0,10)}:/^(?:કાલ|कल)$/u.test(plans[1])?parse?.('kale dentist',now):parse?.(plans[1],now);if(got?.day&&got.day>=now.slice(0,10))return {about:'day',from:got.day}}
    const penned=/^what (?:did|have) i (?:write|written|say|said|note|noted)(?: down)? (?:about|on) (.{2,40}?)[?.]?$/iu.exec(text.trim());if(penned)return {about:'said',words:penned[1].toLocaleLowerCase().split(' ').filter(word=>!SMALL.has(word)).slice(0,4)};
    const shown=/^(?:show|tell)(?: me)?(?: my| the)? (?:spending|expenses?|kharch|kharcho)(?: (?:on|for|of) (.{2,30}?))?(?: this month)?[?.]?$/iu.exec(text.trim());if(shown)return asked('how much did i spend'+(shown[1]?' on '+shown[1]:'')+' this month',now,parse);
    const got_=/^(aa mahine|is mahine|this month|aa varshe|is saal|this year|aaje|aaj|today|આ મહિને|આ વર્ષે|આજે|इस महीने|इस साल|आज) (?:ket?la|kitne|how much|કેટલા|कितने) (?:paisa|paise|rupiya|money|પૈસા|રૂપિયા|पैसे|रुपये|रुपए) (?:aavya|aaye|aaya|came(?: in)?|malya|mile|આવ્યા|મળ્યા|आए|मिले)(?: (?:che|hai|છે|हैं|है))?[?.]?$/iu.exec(text.trim());
    if(got_)return {about:'came',...span([...(say(got_[1]).match(/[\p{L}\p{M}\p{N}]+/gu)||[])],now),words:[]};
    // "Maru pension aavyu?" looks at what came in this month. "Chhelle sugar kyare mapi hati" is the last reading, with its day.
    const pay=/^(?:(?:has |did )?(?:my|maru|maro|mari|mera|meri|મારું|મારો|મારી|मेरा|मेरी) )?(pension|pagar|salary|stipend|પેન્શન|પગાર|पेंशन|सैलरी|वेतन|तनख़?्वाह) (?:come|came|credited|aa?v[iy][aou]?|aaya|aayi|aa gay[ai]|aavi gay[aou]|aavi gai|આવ્યું|આવ્યો|આવી|આવી ગયું|આવી ગયો|आया|आई|आ गई|आ गया)(?: (?:che|hai|છે|है|this month))?((?: (?:ke|kya|or|કે|या) (?:nahi|nahin|nai|not|નહીં|નહિ|नहीं))?)(\?|$)/iu.exec(text.trim());
    if(pay&&(pay[2]||pay[3]==='?'))return {about:'came',from:now.slice(0,8)+'01',to:now.slice(0,10),when:'This month',words:[pay[1].toLocaleLowerCase()]};
    const gone=/^(?:when (?:did i|was) )?(?:my |mari |maru |મારું |मेरा |मेरी )?(?:last(?: time)?|chh?ell?[aeiou]|aakhri(?: baar)?|pichhli baar|છેલ્લ[\p{M}]+|आख़?िरी बार|पिछली बार) (.{2,40}?) (?:kyare|kyarey|kab|when|ક્યારે|कब)(?= |\?|$)/iu.exec(text.trim());
    if(gone){const kind=Object.keys(READINGS).find(name=>gone[1].split(' ').some(word=>READINGS[name].test(word.toLocaleLowerCase())));if(kind&&gone[1].split(' ').length<4)return {about:'reading',kind}}
    // "Kaya bill baki che", "which bills are pending", "Ravi e mane ketla aapvana che": one question, asked another way.
    if(/^(?:(?:mare |mara )?(?:kaya|kya|konsa|kaun ?se|kaunse|which|કયા|ક્યા|कौन ?से)(?: (?:kaya|kya|કયા))? (?:bills?|બિલ|बिल)(?: (?:bharvana|bharva|bharne|ભરવાના|भरने))?(?: (?:are|is))? ?(?:baki|baaki|pending|unpaid|left|due|બાકી|बाकी|बाक़ी)?(?: (?:che|chhe|hai|hain|છે|है|हैं))?|bills? (?:baki|baaki) (?:che|hai)|(?:pending|unpaid|due) bills?)[?.]?$/iu.test(text.trim()))return {about:'coming',kind:'bill',words:[]};
    const owing=/^(.{2,24}?)(?: ?(?:e|એ)| ne| ने) (?:mane|mujhe|મને|मुझे) (?:ketl[aiou]|kitne|કેટલા|कितने) (?:paisa |rupiya |પૈસા |पैसे )?(?:aapvana|apvana|dene|આપવાના|देने) ?(?:baki )?(?:che|chhe|hai|hain|છે|है|हैं)?[?.]?$/iu.exec(text.trim());if(owing)return {about:'owed',words:[owing[1].toLocaleLowerCase()]};
    text=text.replace(/^(?:what is|what’s|what's|whats|how much is) (?=\d[\d.,]* ?(?:[+*×÷%x/-]|percent|plus|minus|times|into|divided))/iu,'').replace(/^how long (?:till|until|to|before) (?=.*\d)/iu,'how many days until ');
    // "What meetings do I have tomorrow" and "did I do yoga today". "Meeting tomorrow" alone is something to keep.
    const due_=/^(?:what|which|any|do i have(?: any)?) (?:meetings?|class(?:es)?|appointments?|plans?)(?: do i have| are there| is there)? ?(today|tomorrow)[?]?$/iu.exec(text.trim());if(due_)return {about:'day',from:shift(now.slice(0,10),/^tom/i.test(due_[1])?1:0)};
    const did_=/^(?:did i (?:do|finish|complete)|have i (?:done|finished)) (?:my |the )?([\p{L}]{3,20})(?: (?:today|yet|already))?[?]?$/iu.exec(text.trim());if(did_&&!/^(?:habits?|tasks?|work|things?|anything|well|today)$/iu.test(did_[1]))return {about:'did',words:[did_[1].toLowerCase()]};
    text=text.replace(/(?<![\p{L}])(mom|mum|mummy|dad|papa|daddy|wife|husband|brother|sister|son|daughter|friend)s(?= (?:birthday|number|phone))/giu,'$1');
    // "Kale savare shu che", "ghar ma dudh che", "chhelle haircut kyare karavyu": the same questions with their words in another order.
    const PART='savare|savar|bapore|sanje|saanje|raate|ratre|subah|dopahar|shaam|sham|raat ko|સવારે|બપોરે|સાંજે|રાત્રે|रात को|सुबह|दोपहर|शाम',DAY='aaj|aaje|kale|kaale|kal|આજે|કાલે|आज|कल';
    text=text.replace(new RegExp('^((?:mare |mujhe |મારે |मुझे )?(?:'+DAY+')) (?:'+PART+')(?: ko| को)? (?=(?:shu|su|shun|kya|શું|क्या) (?:shu |kya |શું |क्या )?(?:che|chhe|hai|છે|है)[?. ]*$)','iu'),'$1 ').replace(new RegExp('^(?:'+PART+') (shu|su|shun|kya|શું|क्या) (che|chhe|hai|છે|है) ('+DAY+')[?. ]*$','iu'),'$3 $1 $2')
      .replace(/^(?:chh?elle|chh?ella|last time|છેલ્લે|आख़िरी बार|आखिरी बार) (.{2,40}?) (kyare|kab|ક્યારે|कब) (?=\S)/iu,'$1 chelle $2 ')
      .replace(/^(?:kaa?le?|gai ?kale|કાલે|ગઈકાલે|कल) (?:raa?te?|ratre|રાત્રે|રાતે|रात)(?: ko| को)? (?:hu |main |હું |मैं )?(?:ketla|kitne|કેટલા|कितने) (?:kalak|ghante|કલાક|घंटे) (?=s|સૂ|સુ|सो)/iu,'kale ketlu ');
    const jar=/^(?:ghar ?(?:ma|me|mein)|ઘરમાં|घर में) (.{2,24}?) (?:che|chhe|hai|છે|है)(?: (?:ke nahi|ke nai|ya nahi|કે નહીં|કે નહિ|या नहीं))?[?. ]*$/iu.exec(text.trim())||/^(.{2,24}?) (?:che|chhe|hai|છે|है) (?:ghar ?(?:ma|me|mein)|ઘરમાં|घर में)[?. ]*$/iu.exec(text.trim());
    if(jar&&/^(?:dudh|doodh|milk|gas|tel|oil|atta|aata|lot|chokha|chawal|khand|sugar|chini|mithu|namak|salt|dava|dawa|dal|daal|cha|chai|ghee|sabu|dahi|butter|bread|eggs?|shak|sabzi|કોફી|દૂધ|ગેસ|તેલ|લોટ|ચોખા|ખાંડ|મીઠું|દવા|દાળ|ચા|ઘી|સાબુ|દહીં|શાક|दूध|गैस|तेल|आटा|चावल|चीनी|नमक|दवा|दाल|चाय|घी|साबुन|दही|सब्ज़ी)$/iu.test(jar[1]))return {about:'coming',kind:'supply',words:[jar[1].toLocaleLowerCase()]};
    const due=/^(.{2,24}?)(?: (?:na|ni|ke|pase ?(?:thi)?|se)|ના|ની|પાસેથી|પાસે| के| से) (?:mare |mujhe |મારે |मुझे )?(?:ketl[aiou]|kitne|કેટલા|कितने) (?:paisa |paise |rupiya |rupaye |પૈસા |રૂપિયા |पैसे |रुपये )?(?:baki|baaki|le?va ?na|lene|aapva ?na|dene|બાકી|લેવાના|આપવાના|बाकी|बाक़ी|लेने|देने) ?(?:che|chhe|hai|hain|છે|है|हैं)?[?. ]*$/iu.exec(text.trim());
    if(due&&!/(?:^| )(?:mahin[aeo]|month|bank|khat[ae]|account|bills?|athvadiy[ae]|week|divas|maro|mara|ghar|aaj|aaje|મહિના|બેંક|ખાતા|બિલ|महीने|बैंक|खाते|बिल)(?= |$)/iu.test(due[1]))return {about:'owed',words:[due[1].trim().toLocaleLowerCase()]};
    said=text;const before=text;text=eased(text);if(OUT.test(text.trim().replace(/[?!.।]+$/u,'')))return {about:'runs'};
    const feast=(typeof module!=='undefined'?require('./festivals.js'):window.SwasthiFestivals)?.asked(text,now.slice(0,10));if(feast)return feast;
    const now_=ofNow(text,parse?.sums);if(now_)return now_;
    const own=(typeof module!=='undefined'?require('./everyday.js'):window.SwasthiEveryday)?.asked(text===before?said:text,now,parse);if(own)return own;
    text=text.replace(/ (che|chhe|hai|hain|છે|है|हैं) (?:ke (?:nahi|nai|nathi)|ya nahi|કે નહીં|કે નહિ|या नहीं)\s*[?.]?$/iu,' $1?');
    const kept=ofKept(text,now);if(kept)return kept;
    const score=ofMarks(text);if(score)return score;
    const lent=(typeof module!=='undefined'?require('./peg-words.js'):window.SwasthiPegs)?.asked(text);if(lent)return {about:'pegs',...lent};
    const road=(typeof module!=='undefined'?require('./move-words.js'):window.SwasthiMove)?.asked(text);if(road){const got=span(String(text).toLowerCase().replace(/aa?je? sudhi(?: ma)?|so far|till now|until now|ab tak|આજ સુધી|અત્યાર સુધી|अब तक|आज तक/u,'aa varshe').replace(/[?!.।,]+/gu,' ').split(/\s+/).filter(Boolean),now);return {about:'moved',...road,...got}}
    const care=ofCare(text);if(care)return care;
    if((typeof module!=='undefined'?require('./market.js'):window.SwasthiMarket)?.asked(text))return {about:'bring'};
    const free_=(typeof module!=='undefined'?require('./day-words.js'):window.SwasthiDays)?.asked(text,now.slice(0,10),words=>parse('dentist '+words,now).day);if(free_)return free_;
    if(/(?<![\p{L}])(?:bank|account|khata|khaata|ખાતા|બેંક|खाते|बैंक) ?(?:ma|me|mein|માં|में)? (?:ketla|ketlu|kitna|kitne|how much|કેટલા|कितने)/iu.test(text))return {about:'left',words:[]};
    const near=(typeof module!=='undefined'?require('./kin-words.js'):window.SwasthiKin)?.asked(said);if(near)return near;
    const moon=(typeof module!=='undefined'?require('./cycle-words.js'):window.SwasthiCycle)?.asked(text);if(moon)return {about:'cycle',...moon};
    const free=(typeof module!=='undefined'?require('./wish-words.js'):window.SwasthiWishes)?.asked(text);if(free)return {about:'someday',...free};
    const gift=ofGift(text);if(gift)return gift;
    const chance=ofChance(text);if(chance)return chance;
    const trip=ofTrip(text);if(trip)return trip;
    // Someone who says hello is not writing down a task. They are greeted, and someone who is lost is shown how to begin.
    const plain=say(text).replace(/[!?.।,]+/gu,' ').replace(/\s+/g,' ').trim(),self='(?:swasthi|સ્વસ્થિ|स्वस्ति|स्वस्थि)';
    if(new RegExp('^(?:'+self+' )?(?:hi+|hello+|hey+|helo|hallo|namaste|namaskar|namaskaar|pranam|ram ram|jai shri? krishna|jai shree krishna|jay shree krishna|jai jinendra|jay jinendra|salaam|good (?:morning|afternoon|evening)|su ?prabhat|shubh savar|kem cho|kem che|kaise ho|kaisi ho|kaise hain|how are you|what.?s up|હાય|હેલો|નમસ્તે|નમસ્કાર|પ્રણામ|રામ રામ|જય શ્રી કૃષ્ણ|જય જિનેન્દ્ર|શુભ સવાર|કેમ છો|કેમ છે|हाय|हेलो|हैलो|नमस्ते|नमस्कार|प्रणाम|राम राम|जय श्री कृष्ण|जय जिनेंद्र|सुप्रभात|कैसे हो|कैसी हो|कैसे हैं)(?: (?:'+self+'|ji|bhai|ben|જી|ભાઈ|जी|भाई))?(?: (?:kem cho|kem che|kaise ho|how are you|કેમ છો|कैसे हो))?$','iu').test(plain))return {about:'hello'};
    if(new RegExp('^(?:help|madad|મદદ|मदद)$|^(?:'+self+' )?(?:(?:tu|tame|tum|aap|તું|તમે|तुम|आप) )?(?:mane |mujhe )?(?:shu|su|shun|kya|kai rite|શું|क्या) (?:shu |kya )?(?:madad )?(?:kari shak\\p{L}*|kare che|karo cho|kar sakt\\p{L}*|કરી શક[\\p{L}\\p{M}]*|કરે છે|કરો છો|कर सकत[\\p{L}\\p{M}]*)(?: (?:che|hai|ho|છે|है|हो))?(?: '+self+')?$|^(?:'+self+' )?(?:(?:tu|tame|tum|aap|તું|તમે|तुम|आप) (?:kon|kaun|kone|કોણ|कौन) (?:che|cho|chho|ho|hai|છે|છો|हो|है)|who (?:are you|is swasthi)|what (?:are you|is swasthi)|tamaru naam shu che|tumhara naam kya hai)$|^what can (?:you|swasthi|i) (?:do|write|say|ask)(?: here)?$|^how (?:do i|to|does) (?:use )?(?:this|swasthi|it)(?: work)?$|^(?:ahi|ahiya|ahi ya|yaha|yahan|અહીં|यहाँ|यहां) (?:shu|su|kya|શું|क्या) (?:lakh\\p{L}*|likh\\p{L}*|લખ[\\p{L}\\p{M}]*|लिख[\\p{L}\\p{M}]*)(?: (?:che|hai|છે|है))?$','iu').test(plain))return {about:'hello',lost:true};
    // "Aaje maru su kam che", "kal kya hai": what that day holds.
    const plan=/^(?:(?:my |maru |maro |mera |mari |mare |mane |મારું |મારે |मेरा |मुझे )?(today|aaj|aaje|aje|tomorrow|kale|kaale|kal|aavtikale|આજે|કાલે|आज|कल)(?: (?:maru|maro|mera|mari|mare|mujhe|મારું|મારે|मेरा|मुझे))? (?:shu|su|shun|kya|kyu|શું|क्या)(?: (?:kam|kaam|plan|program|progrem|schedule|karvanu|karna|કામ|પ્લાન|કરવાનું|काम|प्लान|करना))?(?: (?:che|chhe|hai|છે|है))?|what(?:'s| is) (?:on |happening |planned )?(?:for )?(today|tomorrow))$/iu.exec(say(text).trim().replace(/[?.!।]+$/u,''));
    if(plan)return {about:'day',from:/^(?:tom|ka|aavti|કાલે|कल)/iu.test(plan[1]||plan[2])?shift(now.slice(0,10),1):now.slice(0,10)};
    // "Chaavi kya che?" If a place was written, it is said at once.
    const lost=/^(?:where (?:is|are|did i (?:keep|put|leave)|have i (?:kept|put)) )(?:the |my )?(.{2,50}?)[?.!]*$/iu.exec(text.trim())||/^(?:(?:mari|maru|maro|mara|meri|mera|mere|મારી|મારું|મારો|मेरी|मेरा) )?(.{2,50}?) (?:(?:me |mane |મેં |मैंने )?(?:kya+n?|kaha+n?|kidhar|ક્યાં|कहाँ|कहां|किधर)) (?:(?:muk|rakh|ra+kh|mu+k|park kar)\p{L}*|gay[aiou]|gayi|gai|gaye|che|chhe|hai|hain|chhe|ગઈ|ગયું|ગયો|ગયા|गई|गया|गए|મ[ૂુ]ક[\p{L}\p{M}]*|રાખ[\p{L}\p{M}]*|છે|रख[\p{L}\p{M}]*|है|हैं)(?: (?:che|chhe|hai|hain|hati|hatu|hato|tha|thi|છે|હતી|હતું|હતો|है|हैं|था|थी))?[?.!]*$/iu.exec(text.trim());
    if(lost&&!/(?:^|\s)(?:number|nambar|nambr|નંબર|नंबर)$/iu.test(lost[1])){const named=(say(lost[1]).match(/[\p{L}\p{M}\p{N}]+/gu)||[]).filter(word=>!SMALL.has(word));if(named.length&&named.length<5)return {about:'where',words:named}}
    // "Friday shu che?" and "24 january e shu che?" ask for that day.
    const which=/^(?:what(?:’s|'s| is) (?:on |there on )?)(.{3,30}?)[?.!]*$/iu.exec(text.trim())||/^(.{3,30}?)(?: ?(?:e|ae|ne|ko|ma|na)|એ| એ| ને| को)? (?:shu|su|shun|kya|શું|क्या)(?: (?:shu|kya))? (?:che|chhe|hai|plan|છે|है)(?: (?:che|hai))?[?.!]*$/iu.exec(text.trim());
    if(which&&!/(?:week|month|year|athvadi|haft|mahin|varsh|અઠવાડ|મહિન|વર્ષ|हफ़|हफ्|महीन|साल)/iu.test(which[1])){const got=parse?.(which[1],now);if(got?.day&&got.day>=now.slice(0,10)&&!got.clock&&got.title.replace(/[\s.?]/g,'').toLocaleLowerCase()===which[1].replace(/[\s.?]/g,'').toLocaleLowerCase())return {about:'day',from:got.day}}
    // Thanks are taken warmly and never put on a list.
    if(/^(?:thanks|thank you|thank u|thx|love you|i love you|aabhar|abhar|dhanyavad|dhanyavaad|shukriya|આભાર|ધન્યવાદ|शुक्रिया|धन्यवाद)(?: (?:swasthi|so much|a lot|ji|yaar|bhai))*$/iu.test(plain))return {about:'hello',thanks:true};
    const words=say(text).match(/[\p{L}\p{M}\p{N}]+/gu)||[];if(words.length<2||words.length>14||/^how to /iu.test(text))return null;
    const has=(...names)=>names.some(name=>words.some(word=>W[name].test(word)));
    const rest=(...names)=>words.filter(word=>!SMALL.has(word)&&!names.some(name=>W[name].test(word))&&!Object.values(SPAN).some(re=>re.test(word))&&!BEFORE.test(word)&&!/^\d+$/.test(word)&&!/^(?:taarikh|tarikh|તારીખ|तारीख़?)$/u.test(word)).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})(?:ને|નો|ની|નું|ના|માં|એ)$/u,'')).filter(Boolean).slice(0,4);
    // "Dudh ketlu aavyu" and "how much milk came" ask for the same account.
    const brought=/^(?:aa mahine |this month |આ મહિને |इस महीने )?(milk|dudh|doodh|દૂધ|दूध|chh?apu|newspaper|paper|છાપું|अख़?बार|tiffin|ટિફિન|टिफ़?िन)(?: ?(?:nu|na|no|ka|નું|ના|નો|का))?(?: (?:aa mahine|this month|આ મહિને|इस महीने))? (?:ket?l[aiou]|kitn[aei]|કેટલ[\p{M}]+|कितन[\p{M}]+)(?: (?:paisa|rupiya|liter|litre|પૈસા|રૂપિયા|લિટર|पैसे|रुपये|लीटर))? (?:aa?vy[aou]|thay[aou]|aaya|aaye|hua|hue|આવ્ય[\p{M}]+|થય[\p{M}]+|आया|आए|हुआ|हुए)(?: (?:aa mahine|this month|આ મહિને|इस महीने|che|hai|છે|है))*[?.]?$/iu.exec(text.trim())||/^how much (milk) (?:came|did we get|have we had)(?: this month)?[?.]?$/iu.exec(text.trim());
    if(brought)return {about:'daily',words:[brought[1].toLocaleLowerCase()]};
    // "Dudh no hisab", "how much is the milk this month", "bai ketla divas nathi aavi".
    const ACCOUNT=/^(?:hisaa?b|hisab|account|હિસાબ|हिसाब)$/u,CAME=/^(?:aa?v[iy]\p{L}*|aay[aei]|came|come|missed?|absent|raja|chh?utt?i|nathi|nahi|nahin|not|didn.?t|આવ[\p{L}\p{M}]*|નથી|રજા|आय[\p{L}\p{M}]*|आई|नहीं|छुट्टी)$/u;
    if(words.some(word=>ACCOUNT.test(word))||/(?:^|\s)(?:how many days|ket?la (?:divas|divso)|kitne din|કેટલા દિવસ|कितने दिन)(?! ?(?:thi|se|થી|से)(?:\s|$))/iu.test(text)&&/(?:^|\s)(?:aa?v(?:i|y[aou])|aay[aei]|came|come|missed|absent|raja|chh?utt?i|આવી|આવ્યો|આવ્યા|આવ્યું|રજા|आया|आई|आए|छुट्टी)(?=\s|[?.]|$)/iu.test(text)&&!has('exam','bill','money','sleep')){
      const name=rest('much','what','days','money','past','next').filter(word=>!ACCOUNT.test(word)&&!CAME.test(word)&&!/^(?:show|bata\p{L}*|batav\p{L}*|kaho|kar\p{L}*|many|nu|no|બતાવ[\p{L}\p{M}]*|કહો|दिखा[\p{L}\p{M}]*|बता[\p{L}\p{M}]*)$/u.test(word)),when=span(words,now);
      if(name.length<4)return {about:'daily',words:name,...(when.when==='Last month'?{from:when.from}:{})};
    }
    const more_=ofMore(text,words,now);if(more_)return more_;
    if(words.some(word=>/^(?:ask|remind|yaad|yad|puch\p{L}*|poochh?\p{L}*|plan|buy|યાદ|પૂછ[\p{L}\p{M}]*|याद|पूछ[\p{L}\p{M}]*)$/u.test(word)))return null;
    // What is left over names the one thing meant.
    const question=has('much','when','who','what')||/\?\s*$/.test(text);
    if(has('money')&&has('much')&&!has('give','owe','spend')&&words.some(word=>/^(?:pase|paase|paas|પાસે|पास)$/u.test(word)))return rest('money','much','left').length?null:{about:'left'};
    if(has('much')&&has('left')&&!has('days','give','owe','work')&&!words.some(word=>SPAN.today.test(word)&&!has('money'))&&!rest('much','left','money').length)return {about:'left'};
    if(has('money')&&has('much')&&has('left')&&!has('give','owe')||has('much')&&has('spend')&&has('may'))return {about:'left'};
    if(has('spend')&&(has('much','what')||/^(?:my|maro|mara|mera|મારો|मेरा)\s/iu.test(say(text))&&words.length<5&&question))return {about:'spent',...span(words,now),words:rest('spend','much','what','money','when','who')};
    // "Petrol ma ketla gaya" is about money, and "Ravi ne ketla aapvana" about what is between two people.
    if(has('much')&&!has('days','talk','sleep','exam','lesson')&&/(?:^|\s|\p{M}|\p{L})(?:ma|mein|me|par|pachhal|માં|પાછળ|में|पर) (?:ket?l[aiou]|kitn[aei]|કેટલ[\p{L}\p{M}]*|कितन[\p{L}\p{M}]*)(?: (?:paisa|rupiya|paise|rupaye|પૈસા|રૂપિયા|पैसे|रुपये))? (?:gay[aeu]|lag[iy]?[ae]|lagya|ગયા|લાગ્યા|गए|गये|लगे)/iu.test(say(text)))return {about:'spent',...span(words,now),words:rest('spend','much','what','money','when','who')};
    if(has('much')&&has('give')&&!has('bill','days','money','owe')&&/(?: (?:ne|ko|se|pase ?thi)|ને| को| से|પાસેથી) (?:ket?l|kitn|કેટલ|कितन)/iu.test(say(text)))return {about:'owed',words:plainly(rest('owe','give','money','much','what','who','left','when'))};
    // What a worker was given is money gone, not money lent.
    {const paid=/^(?:me )?(majur|majoor|mazdoor|mazdur|labou?r|karigar|mistri|kadiya|sutar|suthar|plumber|electrician|dhobi|driver|maid|kamwali|cook|મજૂર|કારીગર|मज़दूर|मजदूर|मिस्त्री) ?(?:ne|ko|ને|को) (?:ket?l[aou]|kitn[ae]|કેટલા|कितने)(?: (?:paisa|rupiya|paise|પૈસા|पैसे))? (?:aa?py[aou]|diye|di[ey]e|આપ્યા|ચૂકવ્યા|दिए)/iu.exec(text.trim());if(paid)return {about:'spent',...(Object.keys(SPAN).some(name=>name!=='tomorrow'&&words.some(word=>SPAN[name].test(word)))?span(words,now):span(['month'],now)),words:[paid[1].toLowerCase()]}}
    if(/^(?:mare )?(?:kone|kisko|કોને|किसको|किसे) (?:phone|call|ફોન|कॉल|फ़?ोन) (?:karu|karun|karoon|કરું|करूँ|करूं|karvan[oai]|karv[oa]|karna|કરવાનો|કરવાના|કરવો|करना)(?: (?:baki|baaki|બાકી|बाकी))?(?: (?:che|chhe|hai|છે|है))?$|^(?:who|whom) (?:have|did) i not (?:talk(?:ed)? to|call(?:ed)?)(?: lately| yet| recently)?$/iu.test(text.trim()))return {about:'talked',words:[]};
    if(/^(?:mare )?(?:kona|kone|kinke|kiske|કોના|કોને|किसके|किनके) (?:kona |kone )?(?:paisa|paise|rupiya|udhar|પૈસા|ઉધાર|पैसे|उधार) (?:baki|baaki|levana|aapvana|apvana|dene|lene|બાકી|લેવાના|આપવાના|बाकी|देने|लेने)/iu.test(text.trim()))return {about:'owed',words:[]};
    if(question&&(has('owe')&&!/\d{2}/.test(text)||has('money')&&has('give')))return {about:'owed',words:plainly(rest('owe','give','money','much','what','who','left','when'))};
    const EARNED=/^(?:earn(?:ed|ings?)?|income|kama(?:ya|yu|yo|ya|ni|i)|kamani|avak|aavak|vakro|vakaro|gall?o|sales?|કમાણી|કમાય[\p{M}]*|આવક|વકરો|ગલ્લો|कमाई|कमाया|कमाए|आमदनी|बिक्री|गल्ला)$/u;
    if(words.some(word=>EARNED.test(word))&&!/\d/.test(text)&&(question||words.some(word=>SPAN.month.test(word)||SPAN.week.test(word)||SPAN.today.test(word)||SPAN.year.test(word))))return {about:'came',...span(words,now),words:words.filter(word=>/^(?:vakro|vakaro|gall?o|વકરો|ગલ્લો|बिक्री|गल्ला)$/u.test(word)).slice(0,1)};
    if(has('birthday')&&question)return {about:'coming',kind:'birthday',words:rest('birthday','when','who','what','next','much','days')};
    // "Kale me shu karyu hatu?" is asked of a memory that gets tired. It is answered from what was written that day.
    if(/(?:^|\s)(?:what (?:did i do|have i done|all did i do|happened)|(?:me |mane )?(?:shu|su|shun) (?:shu )?(?:kary[ua]|kidhu|thayu|banyu)|kya (?:kya )?(?:kiya|hua)|શું (?:શું )?(?:કર્યું|કર્યુ|થયું|કીધું)|क्या (?:क्या )?(?:किया|हुआ))(?=\s|$|\?)/iu.test(text)){
      const today=now.slice(0,10),two=/day before yesterday|parmdivs|parso|પરમદિવસ|પરમ દિવસ|परसों/iu.test(text),named=WEEKDAYS.findIndex(re=>words.some(word=>re.test(word))),back=named<0?0:((new Date(today+'T00:00:00Z').getUTCDay()-named+7)%7||7),got=span(words,now),one=['Yesterday','Today'].includes(got.when);
      const over=rest('what','much','past','days','ends','out').filter(word=>!/^(?:happened|done|parm\p{L}*|parso|before|kidhu|banyu|પરમ[\p{L}\p{M}]*|દિવસે|કીધું|થયું|કર્યુ|કર્યું|મેં|મે|परसों)$/u.test(word)&&!WEEKDAYS.some(re=>re.test(word)));
      return over.length||!two&&named<0&&!one?null:{about:'past',from:two?shift(today,-2):named<0?got.from:shift(today,-back)};
    }
    // "Kyar thi mathu dukhe che?" is the doctor's question. The other one is when it last hurt.
    const aching=words.filter(word=>/^(?:hurt\p{L}*|pain\p{L}*|ach\p{L}*|\p{L}+aches?|dukh\p{L}*|dard|દુખ[\p{L}\p{M}]*|दर्द|दुख[\p{L}\p{M}]*)$/u.test(word)),ill=/^(?:\p{L}+ache|fever|cough|cold|tav|taav|sh?ardi|udhras|khaa?nsi|bukhaa?r|zukaa?m|તાવ|શરદી|ઉધરસ|ખાંસી|बुखार|सर्दी|ज़ुकाम|जुकाम|खाँसी|खांसी)$/u,since=/(?:^|\s)(?:since when|how long|kya+r ?thi|kyare ?thi|kab ?se|ket?la (?:divas|time|samay)(?:\s?thi)?|kitne (?:din|time) ?se|ક્યાર ?થી|ક્યારથી|કેટલા (?:દિવસ|સમય) ?થી|कब से|कितने दिन ?से)(?=\s|$|\?)/iu.test(text);
    if((aching.length||words.some(word=>ill.test(word)))&&(since||has('when')&&(aching.length||has('past')))){
      const named=rest('when','what','much','days','past','left').filter(word=>!/^(?:thi|se|long|kyar|kyaar|kyarthi|hurt\p{L}*|pain\p{L}*|aching|aches|ache|dukh\p{L}*|dard|ma|mein|avyo|aavyo|aavi|time|samay|sh|ક્યાર[\p{L}\p{M}]*|દુખ[\p{L}\p{M}]*|આવ[\p{L}\p{M}]*|दर्द|दुख[\p{L}\p{M}]*|आया)$/u.test(word));
      return {about:'hurt',words:named};
    }
    const kind=Object.keys(READINGS).find(name=>words.some(word=>READINGS[name].test(word)));
    if(kind&&words.length<=3&&/^(?:my |maru |mera |મારું |मेरा )?(?:last|latest|chh?ell?[aeiou]|aakhri|pichhl[aei]|છેલ્લ[\p{L}\p{M}]*|आखिरी|आख़िरी|पिछल[\p{L}\p{M}]*) /iu.test(say(text)))return {about:'reading',kind};
    if(kind&&!has('days')&&(has('much','what')||question&&has('past')))return rest('much','what','past','when').filter(word=>!READINGS[kind].test(word)&&!/^(?:blood|level|reading|બ્લડ|ब्लड)$/u.test(word)).length?null:{about:'reading',kind};
    if(has('sleep')&&has('much','what')&&!rest('sleep','much','what','past').filter(word=>!/^(?:night|hours?|kalak|ghante|raat|raate|ratre|rat|રાત્રે|રાતે|કલાક|रात|घंटे)$/u.test(word)).length)return {about:'slept'};
    if(has('talk')&&has('when')&&has('past')&&!words.some(word=>/^(?:should|must|karvan\p{L}*|karna|કરવાન[\p{L}\p{M}]*|करना)$/u.test(word))){const name=rest('talk','when','past','what');return name.length?{about:'talked',words:plainly(name)}:null}
    if(has('talk')&&has('much')&&(has('days')||/(?:time|samay|સમય|समय)/iu.test(text))||/^how long (?:is it |has it been )?since i (?:last )?(?:called|talked|spoke|phoned)/iu.test(text)){const name=rest('talk','when','past','what','much','days').filter(word=>!/^(?:nathi|nahi|nahin|long|samay|time|last|નથી|नहीं)$/u.test(word));return {about:'talked',words:plainly(name)}}
    if(has('talk')&&has('who')&&!has('past'))return rest('talk','who','what','next').length?null:{about:'talked',words:[]};
    const named=list=>list.filter(word=>!/^(?:percent|percentage|taka|badha|badhi|kari|kar|sak\p{L}*|still|haju|more|aur|ટકા|હજી|હજુ|और|प्रतिशत)$/u.test(word)&&!SAVED.test(word)&&!THERE.test(word)&&!NEED.test(word));
    if(words.some(word=>THERE.test(word))&&(has('much','what')||question))return {about:'attendance',words:named(rest('much','what','lesson','may','left','money'))};
    if(has('much')&&!has('spend','give','owe')&&(words.some(word=>SAVED.test(word))||words.some(word=>NEED.test(word))&&/(?:^|\s)(?:still|haju|hju|more|aur|હજી|હજુ|और)(?=\s)/iu.test(say(text))))return {about:'saved',words:named(rest('much','what','money','left','past'))};
    // "Aaje class che?" and "kale ketla vage class che" are about that day.
    if((has('lesson')||has('meeting'))&&(question||has('when','much','what')||/(?:che|chhe|hai|છે|है)[?]?$/iu.test(text)&&/\?|(?:^|\s)(?:kai|koi|કોઈ|कोई)\s/iu.test(text)||/(?:^|\s)(?:kay[aiou]|kaunsi|kaunsa|કયા|કયો|કઈ|कौन ?सा|कौन ?सी)(?=\s|$)/iu.test(text))&&!has('past')&&!rest('lesson','meeting','much','what','when').filter(word=>!/^(?:vage|vagye|baje|time|koi|kay[aiou]|kaunsi|kaunsa|have|hve|pachh?i|kon|વાગ્યે|વાગે|बजे|કોઈ|कोई|કયા|કયો|કઈ|હવે|પછી|कौन|सा|सी|अब)$/u.test(word)).length){const day=/(?:^|\s)(?:have|hve|હવે|अब) (?:pachh?i|પછી)(?=\s)/iu.test(text)||words.some(word=>SPAN.today.test(word))?now.slice(0,10):words.some(word=>SPAN.tomorrow.test(word))?shift(now.slice(0,10),1):null;if(day)return {about:'day',from:day}}
    if(/^\d{1,3} (?:minutes?|mins?|minit|kalak|hours?|ghante|મિનિટ|કલાક|मिनट|घंटे) (?:pachh?i|baad|પછી|बाद) (?:shu|su|shun|kya|શું|क्या)(?: (?:che|chhe|hai|છે|है))?[?]?$/iu.test(text.trim()))return {about:'day',from:now.slice(0,10)};
    if(/^(?:(?:have|hve|ab|હવે|अब) )?(?:pachh?i|next|aage|પછી|आगे) (?:shu|su|shun|kya|શું|क्या)(?: (?:che|chhe|hai|છે|है))?[?]?$|^what(?:s|’s|'s| is) next[?]?$/iu.test(text.trim()))return {about:'day',from:now.slice(0,10)};
    // "Gas kyare bharavyo hato?" and "when did I last change the filter?" ask for the day it was done.
    if(has('when')&&!has('birthday','exam','sleep','spend','owe','money')&&/(?:^|\s)(?:did i|did we|have i|hat[uoi]|hati|tha|thi|the(?=\s*\??$)|chhell?[aei]|chell?[aei]|pichhli baar|last time|હતું|હતો|હતી|હતા|છેલ્લે|છેલ્લી|था|थी|थे|पिछली|आखिरी|आख़िरी)(?=\s|$|\?)/iu.test(say(text))){
      const DONE=/^(?:khadh\p{L}*|kha(?:ya|yi|ye)|eat|ate|cook\p{L}*|bana(?:v|y)\p{L}*|ખાધ[\p{L}\p{M}]*|બનાવ[\p{L}\p{M}]*|खा[\p{L}\p{M}]*|बना[\p{L}\p{M}]*|chang\p{L}*|clean\p{L}*|wash\p{L}*|servic(?:ed|ing)|refill\p{L}*|fill\p{L}*|repair\p{L}*|submit\p{L}*|go|went|visit\p{L}*|finish\p{L}*|buy|bought|order\p{L}*|bha?r(?:y|av|w|a)\p{L}*|saa?f|kar(?:av|w|a)\p{L}*|kary\p{L}*|kiya|ki|bada?l\p{L}*|kap(?:av|y)\p{L}*|katw?a\p{L}*|lavy\p{L}*|lidh\p{L}*|liya|dhoy\p{L}*|baar|vaar|pichhli|chukav\p{L}*|aapy\p{L}*|diya|gay[aiou]|gai|did|have|ભર[\p{L}\p{M}]*|સાફ|કરાવ[\p{L}\p{M}]*|કર[ીવ્][\p{L}\p{M}]*|બદલ[\p{L}\p{M}]*|ધોય[\p{L}\p{M}]*|લાવ[\p{L}\p{M}]*|લીધ[\p{L}\p{M}]*|साफ|साफ़|भर[\p{L}\p{M}]*|कर[\p{L}\p{M}]*|बदल[\p{L}\p{M}]*|धो[\p{L}\p{M}]*|लिया|लाए|दिया|पिछली)$/u;
      const name=rest('when','past','what').filter(word=>!DONE.test(word)&&!/^(?:bills?|બિલ|बिल)$/u.test(word));
      const steps=typeof module!=='undefined'?require('./move-words.js'):window.SwasthiMove;return name.length&&name.length<4?{about:'last',words:steps?name.map(steps.verb):name}:null;
    }
    if(question)for(const name of ['exam','bill','meeting','lesson'])if(has(name)&&(has('when','next','left')||has('what')&&has('next','bill')||has('much')&&has(name==='bill'?'bill':'days'))){
      // "Light bill" is looked for as light; "rent" has no other name to go by.
      const plain=name==='bill'?words.filter(word=>W.bill.test(word)&&!/^(?:bills?|બિલ|बिल)$/u.test(word)):[];
      return {about:'coming',kind:name==='lesson'?'class':name,words:[...rest(name,'when','next','left','what','much','days','who','money','past').filter(word=>name!=='bill'||!/^(?:aa?v[iy]\p{L}*|came|come|aa?pv\p{L}*|bharv\p{L}*|den[aei]|આપવ[\p{L}\p{M}]*|ભરવ[\p{L}\p{M}]*|देन[\p{M}]*|આવ[\p{L}\p{M}]*|आय[\p{L}\p{M}]*)$/u.test(word)),...plain].slice(0,4)};
    }
    // "How many days will the tablets last?" and "gas kyare khutshe".
    if(question&&has('ends')&&!/^when did /iu.test(text)&&!has('work','sleep','talk','money','exam','meeting','lesson','bill')&&(has('when')||has('much')&&has('days')||/\brun(?:s|ning)? out\b|\blong\b/iu.test(text)&&/^(?:how long|what)/iu.test(text))||has('when')&&/\brun(?:s|ning)? out\b/iu.test(text))return {about:'coming',kind:'supply',words:rest('ends','out','when','what','much','days','who','next','past')};
    if(has('free')&&!has('much','when','who')&&(question||/ (?:chu|chhu|hu|hoon|hun|છું|हूँ|हूं)$/iu.test(text.trim())||/^(?:am i|hu |shu hu|kya m|હું |શું હું|क्या मैं|मैं )/iu.test(text.trim()))){
      const left=text.replace(/[?.!]+$/,'').split(/\s+/).filter(word=>!W.free.test(word.toLocaleLowerCase())&&!/^(?:am|i|hu|chu|chhu|shu|kya|main|mai|hoon|hu|on|હું|છું|શું|क्या|मैं|हूँ|हूं)$/iu.test(word)).join(' '),got=parse?.(left||text,now);
      return got?.day&&got.title.replace(/[\s.?]/g,'').toLocaleLowerCase()===left.replace(/[\s.?]/g,'').toLocaleLowerCase()?{about:'day',from:got.day}:null;
    }
    if(/^(?:have|hve|now|ab|હવે|अब) (?:(?:mare|mujhe|hu|મારે|હું|मुझे|मैं) )?(?:shu|su|shun|kya|શું|क्या) (?:kar[\p{L}]*|કર[\p{L}\p{M}]*|कर[\p{L}\p{M}]*)[?.]?$|^what (?:should|do) i do (?:now|next)[?.]?$/iu.test(text.trim()))return {about:'waiting'};
    // "Dr Mehta ne kyare malvanu che", "what time is my train", "vimo kyare puro thay che".
    if((has('when')||/^what time (?:is|does)|(?:ketla|ketle|kitne|કેટલા|कितने) (?:vage|vagye|baje|વાગ્યે|વાગે|बजे)/iu.test(text))&&(!has('give')||/(?:^|\s)(?:library|books?|pustak|chopd[iao]|forms?|assignments?|projects?|files?|પુસ્તક|ચોપડી|લાઇબ્રેરી|ફોર્મ|किताब|पुस्तक|लाइब्रेरी|फ़ॉर्म)(?=\s)/iu.test(text))&&!has('past','spend','owe','money','sleep','talk')&&!/(?:^|\s)(?:should|shall|can|karvan\p{L}*|કરવાન[\p{L}\p{M}]*|करना)(?=\s|$)/iu.test(text)){
      if(has('meeting')&&!rest('when','much','what','next','meeting').filter(word=>!/^(?:vage|vagye|baje|વાગ્યે|વાગે|बजे)$/u.test(word)).length)return {about:'coming',kind:'meeting',words:[]};
      const name=rest('when','much','what','next','ends','out','talk').filter(word=>!/^(?:aapvan[aiou]|apvan[aiou]|parat|pa+chh?[iou]|return|submit|jama|આપવાની|આપવાનું|પાછી|પાછું|देनी|देना|लौटानी|mal\p{L}*|mil\p{L}*|ja(?:v|y)\p{L}*|ja[ei]?|jana|aav\p{L}*|a+na|pur[aiou]|પૂર[\p{L}\p{M}]*|expir\p{L}*|renew\p{L}*|start\p{L}*|begin\p{L}*|leave|leaves|vage|vagye|baje|uth\p{L}*|le\p{L}{1,4}|levan\p{L}*|મળ[\p{L}\p{M}]*|જ[વા][\p{L}\p{M}]*|આવ[\p{L}\p{M}]*|વાગ્યે|વાગે|मिल[\p{L}\p{M}]*|जाना|आना|बजे|is|does|my)$/u.test(word));
      if(name.length&&name.length<4)return {about:'coming',kind:'plan',words:name};
    }
    if(has('work')&&has('left','much')&&question||has('left')&&has('what')&&!has('spend','give'))return rest('work','left','much','what','who').length?null:{about:'waiting'};
    return null;
  }
  if(typeof module!=='undefined'){module.exports={asked,span};return}

  const t=value=>window.SaathiI18n?.t(value)||value,fill=(text,values)=>Object.entries(values).reduce((line,[key,value])=>line.replaceAll('{'+key+'}',value),t(text));
  const number=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(value);
  const rupees=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const date=(day,year)=>window.SaathiClock.say(day+'T00:00Z',{weekday:'long',day:'numeric',month:'long',...(year?{year:'numeric'}:{})},'UTC');
  const at=item=>item.time?window.SaathiClock.say(item.day+'T'+item.time+'Z',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'},'UTC'):date(item.day,item.days>300);
  const away=days=>days<0?fill(days===-1?'1 day late':'{count} days late',{count:number(-days)}):days===0?t('Today'):days===1?t('Tomorrow'):fill('In {count} days',{count:number(days)});
  const long=minutes=>fill(minutes%60?'{hours} hours {minutes} minutes':'{hours} hours',{hours:number(Math.floor(minutes/60)),minutes:number(minutes%60)});
  const READING={pressure:'Blood pressure',sugar:'Blood sugar',temperature:'Temperature',weight:'Weight',oxygen:'Oxygen'},UNIT={sugar:'mg/dL',weight:'kg',oxygen:'%'};
  const NAMED={plan:'{title}: {day}.',exam:'{title} is on {day}.',meeting:'{title} is on {day}.',class:'{title} is on {day}.',supply:'{title} runs out on {day}.',birthday:'{title}’s birthday is on {day}.',bill:'{title} is to be paid by {day}.'};
  const NONE={plan:'No meeting is waiting.',exam:'No exam is written here.',meeting:'No meeting is waiting.',class:'No class is written here.',birthday:'No birthday is written here yet.',bill:'No bill is waiting.',supply:'Nothing is being counted yet.'};
  const PLACE={pegs:['pegs','Who has what'],moved:['moves','Movement'],marks:['results','Results'],trip:['trips','Journeys'],chance:['applications','Applications'],rest:['calendar','Calendar'],now_do:['tasks','Planner'],kin:['kin','Family health'],cycle:['cycle','Cycle'],someday:['someday','Someday'],bring:['bring','To bring'],gift:['gifts','Gift book'],care:['home','Home'],daily:['daily','Comes every day'],times:['habits','Habits'],water:['habits','Habits'],number:['people','Your people'],ate:['food','Food'],glad:['moments','Good moments'],plan:['calendar','Calendar'],came:['money','Money'],last:['calendar','Calendar'],where:['home','Home'],now:['calendar','Calendar'],sum:['',''],attendance:['classes','Classes'],saved:['dreams','Dreams'],festival:['calendar','Calendar'],spent:['money','Money'],left:['money','Money'],owed:['debts','Lent and borrowed'],talked:['people','Your people'],reading:['body','Health'],hurt:['body','Health'],past:['week','Your week'],slept:['sleep','Sleep'],waiting:['tasks','Planner'],day:['calendar','Calendar'],exam:['exams','Exams'],meeting:['meetings','Meetings'],class:['classes','Classes'],birthday:['people','Your people'],bill:['bills','Bills'],supply:['supplies','What runs out'],hello:['chat','']};
  /** The sentence, a few smaller lines under it, and whether anything was found. */
  function told(ask,got){
    const own=window.SwasthiEveryday?.told(ask,got,{t,fill,number,date,away,long,told});if(own)return own;
    if(ask.thanks)return {found:true,line:t('Always here for you.'),more:[]};
    if(ask.about==='hello')return {found:true,line:t(ask.lost?'Write anything here, the way you would say it.':'It is good to see you. How is today?'),more:[...(ask.lost?[]:[t('Tell me anything, in your own words.')])],tries:['Wake me at 5','Vegetables 120 and milk 60','Go to the bank tomorrow, buy milk and call Ba','How much did I spend this month?'].map(line=>t(line))};
    if(ask.about==='festival'){
      const F=window.SwasthiFestivals,today=window.SaathiClock.date(),lang=document.documentElement.lang||'en',left=day=>away(Math.round((Date.parse(day)-Date.parse(today))/864e5));
      if(!ask.id){const list=F.ahead(today,4);return {found:!!list.length,line:t('These days come next.'),more:list.map(item=>F.named(item,lang)+': '+date(item.day)+'. '+left(item.day)+'.')}}
      if(ask.id==='tithi')return {found:true,line:F.tithiName(today,lang)+'.',more:[date(today)+'.',...['agiyaras','punam','amas'].map(id=>F.every.find(one=>one.id===id)).map(item=>({item,day:F.next(item,today)})).filter(one=>one.day).sort((a,b)=>a.day.localeCompare(b.day)).map(({item,day})=>F.named(item,lang)+': '+date(day)+'.')],note:'Calendars can differ by a day here. Ask at home when it is near.'};
      // In Gujarat "Holi" is the evening of the fire and the colours are Dhuleti. Elsewhere Holi is the day of colour. Both are said.
      const both=ask.id==='holi'&&['holi','holika'],first=both&&lang==='gu'&&!ask.colour?'holika':ask.id,item=F.every.find(one=>one.id===first),day=F.next(item,today),name=F.named(item,lang);if(!day)return {found:true,line:fill('{name} was on {date}. The next date is not here yet.',{name,date:date(item.day,true)}),more:[]};
      const eve=both&&F.DAYS.find(one=>one.id===both.find(id=>id!==first));
      return {found:true,day,line:fill('{name} is on {date}.',{name,date:date(day,day.slice(0,4)!==today.slice(0,4))}),more:[left(day)+'.',...(eve?[F.named(eve,lang)+': '+date(eve.day)+'.']:[])],note:item.near?'Calendars can differ by a day here. Ask at home when it is near.':''};
    }
    if(ask.about==='now'){const at=new Date();return ask.kind==='time'?{found:true,line:window.SaathiClock.say(at,{hour:'numeric',minute:'2-digit'})+'.',more:[window.SaathiClock.say(at,{weekday:'long',day:'numeric',month:'long'})+'.']}:{found:true,line:window.SaathiClock.say(at,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.',more:(window.SwasthiFestivals?.on(window.SaathiClock.date())||[]).map(item=>window.SwasthiFestivals.named(item,document.documentElement.lang)+'.')}}
    if(ask.about==='sum')return {found:true,line:new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{maximumFractionDigits:4}).format(ask.value)+(ask.unit?'\u00a0'+ask.unit:''),more:[]};
    const word=(ask.words||[]).join(' '),items=got.items||[],first=items[0];
    if(got.about==='spent'&&got.kind==='most'){
      const when=spell(ask.when);if(!first)return {found:true,line:fill('{when}: nothing is written as spent.',{when}),more:[]};
      return {found:true,line:fill('{when}: most went on {title}, {amount}.',{when,title:first.title,amount:rupees(first.amount)}),more:items.slice(1).map(item=>item.title+': '+rupees(item.amount)),note:'Only what you wrote down is counted.'};
    }
    if(got.about==='times'){
      if(!first)return {found:!word,line:t('No habit is written here yet.'),more:[]};
      const when=spell(ask.when),line=item=>fill(item.many===1?'{title}: 1 day.':'{title}: {count} days.',{title:item.title,count:number(item.many)}),seen=first.day?fill('The last time was {day}.',{day:date(first.day)}):'';
      return {found:true,line:when+'. '+line(first),more:items.length>1?items.slice(1).map(line):[seen].filter(Boolean)};
    }
    if(got.about==='water'){
      const glasses=value=>fill(value===1?'1 glass':'{count} glasses',{count:number(value)});
      return {found:true,line:got.today?fill('{amount} of water so far today.',{amount:glasses(got.today)}):t('No water is written for today yet.'),more:got.days.length?got.days.slice(0,3).map(item=>date(item.day)+': '+glasses(item.glasses)):got.today?[]:[t('Say “I drank a glass of water” each time, and Swasthi counts.')]};
    }
    if(got.about==='number'){
      if(!first)return {found:false,line:'',more:[]};
      if(!first.phone&&!first.place)return {found:true,line:fill('{name}’s number is not written here yet.',{name:first.title}),more:[t('It can be added on the Your people page.')]};
      const line=item=>item.title+': '+(item.phone||item.place);return {found:true,line:line(first),more:items.slice(1).filter(item=>item.phone||item.place).map(line),call:first.phone&&first};
    }
    if(got.about==='glad')return first?{found:true,line:first.title,more:[date(first.day,first.day.slice(0,4)!==window.SaathiClock.date().slice(0,4)),...items.slice(1).map(item=>item.title)]}:{found:true,line:t('No good moment is kept here yet.'),more:[t('When something small goes well, tell me. I will keep it for a harder day.')]};
    if(got.about==='spent'){
      const amount=Number(got.amount),bills=Number(got.bills),when=spell(ask.when);if(!amount&&!bills)return {found:!word,line:fill('{when}: nothing is written as spent.',{when}),more:[]};
      const more=items.length>1||first&&first.title.toLocaleLowerCase()!==word?items.map(item=>item.title+': '+rupees(item.amount)):[];if(amount&&bills)more.push(fill('Bills paid: {amount}',{amount:rupees(bills)}));
      return {found:true,line:!amount?fill('{when}: bills of {amount} were paid.',{when,amount:rupees(bills)}):word?fill('{when}: {amount} went on {word}.',{when,amount:rupees(amount),word}):fill('{when}: {amount} was spent.',{when,amount:rupees(amount)}),more,note:'Only what you wrote down is counted.'};
    }
    if(got.about==='left'){
      const money=got.money;if(!money)return {found:true,line:t('You have not told Swasthi how much money is with you.'),more:[]};
      if(money.over)return {found:true,line:t('This money is finished.'),more:[]};
      const more=[fill('To last until {day}.',{day:date(money.ends_on)})];if(Number(money.kept))more.push(fill('{amount} of it is kept aside for bills.',{amount:rupees(money.kept)}));
      const today=Number(money.today_left);more.unshift(Number(money.short)?fill('Bills need {amount} more.',{amount:rupees(money.short)}):today>0?fill('{amount} more for today.',{amount:rupees(today)}):t('Today’s share is used.'));
      const own=Number(money.left);if(own<=0)return {found:true,line:own?fill('{amount} more went out than you had written down.',{amount:rupees(-own)}):t('This money is finished.'),more:Number(money.kept)?[fill('Bills of {amount} are still to come.',{amount:rupees(money.kept)})]:[]};
      return {found:true,line:fill('{amount} is with you.',{amount:rupees(money.left)}),more};
    }
    if(got.about==='came'){
      const when=spell(ask.when);if(!Number(got.amount))return {found:true,line:fill('{when}: nothing is written as come in.',{when}),more:[]};
      return {found:true,line:fill('{when}: {amount} came in.',{when,amount:rupees(got.amount)}),more:items.length>1||!word?items.map(item=>item.title+': '+rupees(item.amount)):[],note:'Only what you wrote down is counted.'};
    }
    // A page of the journal is shown, and never read out.
    const wrote=list=>{const top=list[0],rest=list.slice(1),far=item=>date(item.day,item.day.slice(0,4)!==window.SaathiClock.date().slice(0,4)),whole=item=>item.title+': '+far(item);return {found:true,line:top.page?fill('{day}: this is what you wrote.',{day:far(top)}):top.title,more:[...(top.page?[]:[far(top)]),...rest.filter(item=>!item.page).map(whole)],quiet:[...(top.page?[top.title]:[]),...rest.filter(item=>item.page).map(whole)]}};
    if(got.about==='said')return first?wrote(items):{found:false,line:'',more:[]};
    if(got.about==='last'&&!first&&got.written?.length)return wrote(got.written);
    if(got.about==='compare'){
      const here=Number(got.now),before=Number(got.before),gap=Math.abs(here-before);if(!here&&!before)return {found:true,line:fill('{when}: nothing is written as spent.',{when:t('This month')}),more:[]};
      return {found:true,line:gap?fill(here>before?'{amount} more than last month by this day.':'{amount} less than last month by this day.',{amount:rupees(gap)}):t('The same as last month by this day.'),more:[fill('This month so far: {amount}',{amount:rupees(here)}),fill('Last month by this day: {amount}',{amount:rupees(before)})],note:'Only what you wrote down is counted.'};
    }
    if(got.about==='last')return first?{found:true,line:fill('{title}: {day}.',{title:first.title,day:date(first.day,first.days>300)}),more:[first.days?first.days===1?t('Yesterday'):fill('{count} days ago',{count:number(first.days)}):t('Today'),...items.slice(1).map(item=>item.title+': '+date(item.day,item.days>300))]}:{found:false,line:'',more:[]};
    const gone=item=>item.why==='use'?fill(item.way==='out'?'{name}: {who} has it, since {day}.':'{name}: it is from {who}, since {day}.',{name:item.name,who:item.who,day:date(item.since)}):fill('{name}: {place}, since {day}.',{name:item.name,place:item.who||t(item.why==='fix'?'At the repair shop':'At the laundry'),day:date(item.since)});
    if(got.about==='pegs')return first?{found:true,line:gone(first),more:items.slice(1).map(gone)}:{found:false,line:t(ask.way==='in'?'Nothing of anyone else’s is written here.':'Nothing like that is written as away.'),more:[],tries:['Lent my umbrella to Priya','Borrowed a ladder from Meena'].map(line=>t(line))};
    if(got.about==='where'&&!first&&got.away?.length)return {found:true,line:gone(got.away[0]),more:got.away.slice(1).map(gone)};
    if(got.about==='where')return first?{found:true,line:fill('{title}: {place}.',{title:first.title,place:first.place}),more:items.slice(1).map(item=>item.title+': '+item.place+'.')}:{found:false,line:'',more:[]};
    if(got.about==='daily'){
      if(!first)return {found:!word,line:t('Nobody is counted as coming every day yet.'),more:[]};
      const month=date(got.month+'-01').replace(/^.*$/,()=>window.SaathiClock.say(got.month+'-01T00:00Z',{month:'long'},'UTC')),away=item=>item.away?fill(item.away===1?'1 day missed.':'{count} days missed.',{count:number(item.away)}):t('No day was missed.');
      const line=item=>item.monthly?item.title+': '+away(item):fill('{title}, {month}: {amount}.',{title:item.title,month,amount:Number(item.total)?rupees(item.total):[number(item.count),item.unit].filter(Boolean).join(' ')});
      return {found:true,line:line(first),more:[...(items.length===1?[!Number(first.total)?away(first):first.monthly?fill('The pay for {month} is {amount}.',{month,amount:rupees(first.total)}):[number(first.count),first.unit].filter(Boolean).join(' ')+'. '+away(first)]:items.slice(1).map(line))]};
    }
    if(got.about==='care'){
      if(got.kind==='broken')return first?{found:true,line:fill('{title}: not working since {day}.',{title:first.title,day:date(first.day)}),more:items.slice(1).map(item=>fill('{title}: not working since {day}.',{title:item.title,day:date(item.day)}))}:{found:true,line:t('Everything you wrote about is working.'),more:[]};
      if(!first)return {found:false,line:'',more:[]};
      const far=item=>fill('{title}: {km} km on {day}.',{title:item.title,km:number(item.km),day:date(item.km_on)}),next=item=>item.km_next?[fill('Next service at {km} km',{km:number(item.km_next)})+(item.km_near?', '+fill('around {day}',{day:date(item.km_near)}):'')+'.']:[];
      return {found:true,line:far(first),more:[...next(first),...items.slice(1).map(far)]};
    }
    if(got.about==='runs'){const ends=item=>fill(item.days<0?'{title} should have run out by now.':!item.days?'{title} runs out today.':item.days===1?'{title} runs out tomorrow.':'{title} runs out in {count} days.',{title:item.title,count:number(item.days)});return first?{found:true,line:ends(first),more:items.slice(1,5).map(ends)}:{found:true,line:t('No jar is written here yet, so there is nothing to count.'),more:[]}}
    if(got.about==='bring')return {found:true,line:first?fill(items.length===1?'1 thing to bring':'{count} things to bring',{count:number(items.length)})+'.':t('Nothing is waiting to be brought.'),more:items.slice(0,20).map(item=>[item.title,item.amount].filter(Boolean).join(', '))};
    if(got.about==='rest'){
      const day=value=>window.SaathiClock.say(value+'T00:00Z',{weekday:'long',day:'numeric',month:'long'},'UTC'),span=item=>(item.words?item.words+': ':'')+(item.from===item.until?day(item.from):fill('{from} to {until}',{from:day(item.from),until:day(item.until)})),feasts=(window.SwasthiFestivals?.ahead(window.SaathiClock.date(),1)||[]).map(item=>fill('The next festival is {name}, {day}.',{name:window.SwasthiFestivals.named(item,document.documentElement.lang||'en'),day:day(item.day)}));
      if(got.day)return first?{found:true,line:fill('Yes, {day} is a day off.',{day:day(got.day)}),more:items.map(span)}:{found:true,line:fill('No day off is written for {day}.',{day:day(got.day)}),more:[...(window.SwasthiFestivals?.on(got.day)||[]).map(item=>window.SwasthiFestivals.named(item,document.documentElement.lang||'en')+'.'),t('If it is one, tell me: “Tomorrow is a holiday”.')]};
      return first?{found:true,line:span(first)+'.',more:[...items.slice(1).map(span),...feasts]}:{found:true,line:t('No day off is written yet.'),more:feasts,tries:['Tomorrow is a holiday'].map(line=>t(line))};
    }
    if(got.about==='now_do'){
      // One thing, never a list. Someone who asks this has enough in the head already.
      const next=got.next,at=next&&window.SaathiClock.say('2024-01-01T'+next.time+':00Z',{hour:'numeric',minute:'2-digit'},'UTC'),soon=next&&fill('{title} is at {time}.',{title:next.title,time:at}),late=got.hour>=22||got.hour<5;
      if(next&&next.minutes<=30)return {found:true,line:next.minutes?fill('Get ready for {title}. It is in {count} minutes.',{title:next.title,count:number(next.minutes)}):fill('{title} is now.',{title:next.title}),more:[]};
      if(late)return {found:true,line:t('Sleep. Nothing here needs you at this hour.'),more:got.task?[fill('{title} will still be here in the morning.',{title:got.task.title})]:[]};
      if(got.task)return {found:true,line:fill('Begin with this: {title}.',{title:got.task.title}),more:[...(next?[soon]:[]),t('Ten minutes are enough to begin. Say “timer 10 minute” and I will light a candle.')]};
      return {found:true,line:next?soon+' '+t('Until then the time is yours.'):t('Nothing is waiting. The time is yours.'),more:got.wish?[fill('You once wanted this: {title}.',{title:got.wish.title})]:[t('Step outside, drink some water, or call someone you have missed.')]};
    }
    if(got.about==='moved'){
      const count=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{maximumFractionDigits:1}).format(value),N={walk:'Walk',run:'Run',ride:'Cycling',gym:'Exercise',yoga:'Yoga',swim:'Swimming',dance:'Dance',game:'A game',other:'Something else',all:'Movement'},long=m=>[Math.floor(m/60)&&fill(Math.floor(m/60)===1?'1 hour':'{count} hours',{count:count(Math.floor(m/60))}),m%60&&fill('{count} min',{count:count(m%60)})].filter(Boolean).join(' '),far=Number(got.km)?(got.nearly?t('about')+' ':'')+fill('{count} km',{count:count(Number(got.km))}):'';
      const size=[far,got.steps&&fill('{count} steps',{count:count(got.steps)}),got.minutes&&long(got.minutes)].filter(Boolean).join(', ');
      return got.n?{found:true,line:spell(ask.when)+', '+t(N[got.kind])+': '+size+'.',more:got.days>1?[fill('On {count} days.',{count:count(got.days)})]:[]}:{found:false,line:t('Nothing is written for that yet.'),more:[],tries:['I walked 3 km today','45 minutes of yoga'].map(line=>t(line))};
    }
    if(got.about==='kin'){
      const S=window.SaathiSky.health,FIXED=['blood','allergies','conditions','medicines'],STEP={birth:'At birth','6w':'6 weeks','10w':'10 weeks','14w':'14 weeks','9m':'9 months','16m':'16 months','5y':'5 years','10y':'10 years','16y':'16 years'},LABEL={...S.names,ache:'What hurts',visit:'Went to the doctor',word:'Something to remember',rasi:'Vaccines'};
      const date=value=>window.SaathiClock.say(value+'T00:00Z',{day:'numeric',month:'long'},'UTC'),what=item=>item.kind==='rasi'?t(STEP[item.words]):'value' in item&&item.value!==null?S.shown(item):item.words,one=item=>(ask.kind==='all'?t(LABEL[item.kind])+': ':'')+what(item)+(FIXED.includes(item.kind)?'':', '+date(item.day));
      if(ask.kind==='rasi'){if(got.next)return {found:true,line:fill(got.next.day>new Date(Date.now()+198e5).toISOString().slice(0,10)?'{name}: the next vaccines are at {step}, from {day}.':'{name}: the vaccines of {step} are due since {day}.',{name:got.name,step:t(STEP[got.next.step]),day:date(got.next.day)}),more:[t('The child’s own card and the health worker decide.')]};
        return got.born_on?{found:true,line:fill('{name}: no vaccines are near.',{name:got.name}),more:[]}:{found:true,line:t('I need the day the child was born.'),more:[],tries:['Baby was born on 12 March 2026'].map(line=>t(line))}}
      if(ask.kind==='age')return got.born_on?{found:true,line:fill('{name} was born on {day}.',{name:got.name,day:window.SaathiClock.say(got.born_on+'T00:00Z',{day:'numeric',month:'long',year:'numeric'},'UTC')}),more:[window.SaathiSky.health.age(got.born_on)]}:{found:true,line:fill('The day {name} was born is not written yet.',{name:got.name||ask.words[0]}),more:[],tries:['Baby was born on 12 March 2026'].map(line=>t(line))};
      return first?{found:true,line:got.name+': '+one(first),more:items.slice(1).map(one)}:{found:true,line:fill('Nothing is written about {name} for this yet.',{name:got.name||ask.words[0]}),more:[t('Tell me when you see something, and I will keep it.')],tries:['Dadi’s sugar was 180'].map(line=>t(line))};
    }
    if(got.about==='cycle'){
      const now=got.now;if(!now)return {found:true,line:t('No period is written down yet.'),more:[t('Tell me when one begins. After two of them I can start to say when to expect the next.')],tries:['My period began today'].map(line=>t(line))};
      const day=value=>window.SaathiClock.say(value+'T00:00Z',{day:'numeric',month:'long'},'UTC'),days=count=>fill(count===1?'1 day':'{count} days',{count:number(count)}),began=fill('Your last period began on {day}.',{day:day(first.began_on)}),since=fill('Today is day {day}.',{day:number(now.day)});
      const next=!now.from?t('When the next one begins, I can start to say when to expect it.'):now.late?fill('It is {days} later than it has been.',{days:days(now.late)}):fill('The next one may begin between {from} and {to}.',{from:now.from.slice(0,7)===now.to.slice(0,7)?number(Number(now.from.slice(8))):day(now.from),to:day(now.to)}),why=now.late||ask.kind==='late'?[t('Stress, illness, a change in weight and pregnancy can all do this.'),t('If none comes for three months, see a doctor.')]:[];
      return {found:true,line:ask.kind==='last'||!now.from?began:ask.kind==='late'&&!now.late?t('By your own days it is not late yet.'):next,more:[...(ask.kind==='late'&&now.from&&!now.late?[next]:[]),...(ask.kind==='last'||!now.from?[since,next]:[began]),...why]};
    }
    if(got.about==='someday'){const told=item=>item.told_by?[fill('{name} told you about it.',{name:item.told_by})]:[];return first?{found:true,line:fill({watch:'How about watching {title}?',read:'How about reading {title}?',go:'How about going to {title}?',learn:'How about learning {title}?',do:'How about this: {title}?'}[first.kind],{title:first.title}),more:[...told(first),...(items.length>1?[fill('Or: {title}',{title:items.slice(1).map(item=>item.title).join(', ')})]:[])]}:{found:true,line:t('Nothing is kept for a free hour yet.'),more:[t('When someone praises a film, a book or a place, tell me. I will bring it back on a day like this.')],tries:['Want to watch Taare Zameen Par','Want to learn guitar'].map(line=>t(line))}}
    if(got.about==='gift'){
      if(!first)return {found:false,line:'',more:[]};
      const month=day=>window.SaathiClock.say(day+'T00:00Z',{month:'long',year:'numeric'},'UTC'),sum=item=>[item.amount&&rupees(item.amount),item.thing].filter(Boolean).join(', ')+(item.occasion?' ('+t(item.occasion)+')':''),both=item=>[item.got&&fill('They gave you {gift}, {day}.',{gift:sum(item.got),day:month(item.got.day)}),item.gave&&fill('You gave them {gift}, {day}.',{gift:sum(item.gave),day:month(item.gave.day)})].filter(Boolean);
      return {found:true,line:first.title+': '+both(first)[0],more:[...both(first).slice(1),...items.slice(1).map(item=>item.title+': '+both(item).join(' '))]};
    }
    if(got.about==='chance'){
      if(!first)return {found:!word,line:t('No application is written yet.'),more:[]};
      const far=item=>item.stage==='ready'?item.day?fill('Last day: {day}',{day:date(item.day)}):t('Not sent yet'):item.stage==='called'?item.day?fill('They meet you on {day}',{day:date(item.day)}):t('They called'):item.stage==='yes'?t('They said yes'):item.stage==='no'?t('Let go'):fill('Sent on {day}',{day:date(item.sent_on)});
      return {found:true,line:first.title+': '+far(first)+'.',more:items.slice(1).map(item=>item.title+': '+far(item))};
    }
    if(got.about==='trip'){
      if(!first)return {found:!word,line:t('No journey is written yet.'),more:[]};
      const rest=item=>!item.things?'':!item.left.length?t('Every window is lit. Go without worry.'):fill('Still to take: {names}.',{names:item.left.join(', ')});
      return {found:true,line:fill(first.days<0?'You are away: {title}, until {day}.':'You leave for {title} on {day}.',{title:first.title,day:date(first.days<0?first.back_on:first.day)}),more:[first.days>0?away(first.days):'',rest(first),...items.slice(1).map(item=>item.title+': '+date(item.day))].filter(Boolean)};
    }
    if(got.about==='marks'){
      if(!first)return {found:!word,line:t('No result is written yet.'),more:[]};
      const share=item=>!item.last?item.title:/^(?:cgpa|sgpa|gpa|spi|cpi)$/i.test(item.title)?fill('{name}: {got} of {out}.',{name:item.title,got:number(item.last.got),out:number(item.last.out_of)}):fill('{name}: {got} of {out}.',{name:item.title,got:number(item.got),out:number(item.out_of)});
      const need=item=>!item.total?'':!Number(item.need)?fill('You already have what {aim}% needs.',{aim:number(item.aim)}):!Number(item.left)?fill('All its marks are in. It came to {percent}%.',{percent:number(item.percent)}):Number(item.need)<=Number(item.left)?fill('{need} more from the {left} that are left make {aim}%.',{need:number(item.need),left:number(item.left),aim:number(item.aim)}):fill('{aim}% cannot come any more here, but {best}% still can. Talk to your teacher about the next chance.',{aim:number(item.aim),best:number(item.best)});
      return {found:true,line:share(first),more:items.length===1?[need(first)||(/^(?:cgpa|sgpa|gpa|spi|cpi)$/i.test(first.title)?'':t('Say how many marks it has in all, and Swasthi will work out what you still need.'))].filter(Boolean):items.slice(1).map(item=>share(item)+' '+need(item))};
    }
    if(got.about==='attendance'){
      if(!first)return {found:!word,line:t('No class is counted yet.'),more:[]};
      const share=item=>fill('{name}: {percent}%.',{name:item.title,percent:number(Math.floor(item.there*100/item.held))}),next=item=>item.climb?fill(item.climb===1?'Going to the next one brings back {need}%.':'Going to the next {count} brings back {need}%.',{count:number(item.climb),need:number(item.need)}):item.spare===null?'':item.spare?fill(item.spare===1?'You can miss one and still have {need}%.':'You can miss {count} and still have {need}%.',{count:number(item.spare),need:number(item.need)}):fill('It is right at {need}%. The next one counts.',{need:number(item.need)});
      if(items.length===1)return {found:true,line:share(first),more:[next(first)].filter(Boolean)};
      return {found:true,line:share(first)+' '+next(first),more:items.slice(1).map(item=>share(item)+' '+next(item))};
    }
    if(got.about==='saved'){
      if(!first)return {found:!word,line:t('Nothing is being saved for yet.'),more:[]};
      const line=item=>fill('{amount} is put aside for {name}.',{amount:rupees(item.saved),name:item.title}),rest=item=>Number(item.left)>0?fill('{amount} more to go.',{amount:rupees(item.left)}):t('It is all there.');
      return {found:true,line:line(first),more:[rest(first),...items.slice(1).map(item=>line(item)+' '+rest(item))]};
    }
    if(got.about==='owed'&&!first&&got.comes)return told({...ask,about:'daily'},{...got.comes,about:'daily'});
    if(got.about==='owed'){
      const line=item=>fill(item.way==='lent'?'{amount} more will come from {name}.':'{amount} more will go to {name}.',{amount:rupees(item.amount),name:item.title});
      if(!first)return {found:!word,line:t('Nothing is lent and nothing is borrowed.'),more:[]};
      if(items.length===1)return {found:true,line:line(first),more:[]};
      const lent=Number(got.lent),took=Number(got.took);return {found:true,line:[lent?fill('{amount} is to come back to you.',{amount:rupees(lent)}):'',took?fill('{amount} is to be given back.',{amount:rupees(took)}):''].filter(Boolean).join(' '),more:items.map(line)};
    }
    if(got.about==='talked'){
      if(!first)return {found:!word,line:t('Nobody is on your list yet.'),more:[]};
      if(word)return {found:true,line:fill('You last talked to {name} on {day}.',{name:first.title,day:date(first.day,first.days>300)}),more:[first.days?first.days===1?t('Yesterday'):fill('{count} days ago',{count:number(first.days)}):t('Today')],call:first.phone&&first};
      const waiting=items.filter(item=>item.due);if(!waiting.length)return {found:true,line:t('Nobody is waiting. You have kept in touch.'),more:[]};
      return {found:true,line:fill('{name} would be glad to hear from you.',{name:waiting[0].title}),more:waiting.map(item=>item.title+': '+fill(item.days===1?'Last talk yesterday':'Last talk {count} days ago',{count:number(item.days)})),call:waiting[0].phone&&waiting[0]};
    }
    if(got.about==='hurt'){
      if(!first)return {found:!word,line:t('Nothing is written as hurting.'),more:[]};
      const day=value=>window.SaathiClock.say(value+'T00:00Z',{day:'numeric',month:'long'},'UTC'),long=item=>fill(item.days===1?'1 day':'{count} days',{count:number(item.days)}),line=item=>item.ended_on?fill('{title}: {from} to {to}.',{title:item.title,from:day(item.began_on),to:day(item.ended_on)}):fill('{title}: since {day}.',{title:item.title,day:day(item.began_on)});
      return {found:true,line:line(first),more:[long(first),...items.slice(1).map(item=>line(item)+' '+long(item))]};
    }
    if(got.about==='coming'){
      if(!first)return {found:!word,line:t(NONE[got.kind]),more:[]};
      const line=got.kind==='supply'&&first.days<0?fill('{title} should have run out by now.',{title:first.title}):got.kind==='bill'&&first.days<0?fill('{title} was to be paid by {day}.',{title:first.title,day:at(first)}):fill(NAMED[got.kind],{title:first.title,day:at(first)});
      return {found:true,line,more:[(got.kind==='supply'&&first.days<0?at(first):away(first.days))+(first.amount?', '+rupees(first.amount):''),...items.slice(1).map(item=>item.title+': '+at(item)+(item.amount?', '+rupees(item.amount):''))]};
    }
    if(got.about==='reading'){
      const value=item=>item.value+(UNIT[got.kind]?'\u00a0'+UNIT[got.kind]:got.kind==='temperature'?'°':''),day=item=>window.SaathiClock.say(item.at,{weekday:'long',day:'numeric',month:'long'});
      if(!first)return {found:true,line:fill('{kind} is not written here yet.',{kind:t(READING[got.kind])}),more:[]};
      return {found:true,line:fill('{kind} was {value}.',{kind:t(READING[got.kind]),value:value(first)}),more:[day(first),...items.slice(1).map(item=>fill('Before that {value}, {day}',{value:value(item),day:day(item)}))]};
    }
    if(got.about==='slept'){
      if(!got.nights)return {found:true,line:t('No night is written in these seven days.'),more:[]};
      return {found:true,line:got.day===window.SaathiClock.date()?fill('Last night you slept {time}.',{time:long(got.last)}):fill('You slept {time}, up to {day}.',{time:long(got.last),day:date(got.day)}),more:got.nights>1?[fill('About {time} a night, over {count} nights.',{time:long(got.usual),count:number(got.nights)})]:[]};
    }
    if(got.about==='ate'){
      const day=date(got.day),MEAL={morning:'{title} in the morning',noon:'{title} at noon',evening:'{title} in the evening'};
      return {found:true,line:fill(first?'{day}: this is what you ate.':'{day}: no food is written. Say what you ate, and it stays with the day.',{day}),more:items.map(item=>fill(MEAL[item.meal],{title:item.title}))};
    }
    if(got.about==='past'){
      const day=ask.to&&ask.to!==ask.from?spell(ask.when):date(got.day),SAID={task:'Finished: {title}',bill:'{title} is paid.',talk:'You talked to {title}.',story:'A story from {title}.'},more=[...new Set(items.map(item=>SAID[item.kind]?fill(SAID[item.kind],{title:item.title}):item.kind==='move'?t(item.title):item.title))];
      if(Number(got.spent))more.push(fill('{amount} was spent.',{amount:rupees(got.spent)}));
      if(!more.length&&!got.pages.length)return {found:true,line:fill('{day}: nothing is written.',{day}),more:[]};
      // A page of the journal is shown, and never read out: others may be in the room.
      return {found:true,line:fill('{day}: this is what you wrote.',{day}),more,quiet:got.pages};
    }
    if(got.about==='day'){
      const day=date(got.day),hour=item=>(item.time?window.SaathiClock.say(got.day+'T'+item.time+'Z',{hour:'numeric',minute:'2-digit'},'UTC')+', ':'')+item.title,daily=got.daily?.length?[fill('As every day: {list}.',{list:got.daily.map(hour).join('; ')})]:[];
      if(!first)return {found:true,line:fill(daily.length?'{day}: nothing else is planned.':'{day}: nothing is planned. The day is yours.',{day}),more:daily};
      return {found:true,line:fill(items.length===1?'{day}: 1 thing is planned.':'{day}: {count} things are planned.',{day,count:number(items.length)}),more:[...items.map(hour),...daily]};
    }
    return got.many?{found:true,line:fill(got.many===1?'1 thing is waiting.':'{count} things are waiting.',{count:number(got.many)}),more:items.map(item=>item.title+(item.at?', '+window.SaathiClock.say(item.at,{weekday:'long',day:'numeric',month:'long'}):''))}:{found:true,line:t('Nothing is waiting. You can rest.'),more:[]};
  }
  let speaking=null,turn=0;
  function hush(){turn++;if(speaking){speaking=null;speechSynthesis.cancel()}const box=document.getElementById('captureAnswer');if(box&&!box.hidden){box.hidden=true;box.replaceChildren()}}
  /** Draws the answer under the question. aloud: the question was spoken, so the answer is spoken too. Returns false when nothing by that name is kept. */
  async function answer(ask,question,api,aloud){
    hush();const mine=turn,box=document.getElementById('captureAnswer'),query=new URLSearchParams({about:ask.about});
    for(const name of ['kind','from','to'])if(ask[name])query.set(name,ask[name]);if(ask.words?.length)query.set('words',ask.words.join(' '));
    const got=['hello','festival','now','sum',...window.SwasthiEveryday?.HERE||[]].includes(ask.about)?ask:await api('/api/answer?'+query);if(mine!==turn)return true;
    const words=told(ask,got);if(!words.found&&!words.line&&!ask.words?.length)return false;
    // Nothing found is an answer too. It is said in one line, and a search of everything stays one touch away.
    // A place or a day may still stand in a note, so those are looked for everywhere first.
    if(!words.found&&ask.words?.length&&['where','last','coming','said'].includes(ask.about)){const other=await api('/api/workspace/search?q='+encodeURIComponent(question)).catch(()=>({}));if(mine!==turn)return true;if(other.items?.length)return false}
    if(!words.found&&ask.words?.length)words.line=fill(ask.about==='spent'?'{when}: nothing is written as spent on {word}.':'Nothing is written here about {word} yet.',{word:ask.words.join(' '),when:spell(ask.when)});
    // A Hindi sentence ends with its own mark.
    if(document.documentElement.lang==='hi'){const end=line=>String(line).replace(/(?<=[\u0900-\u097F])\.(?=\s|$)/gu,'।');words.line=end(words.line);words.more=words.more.map(end)}
    const node=(tag,text,name)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(name)el.className=name;return el},link=(label,run)=>{const el=node('button',label,'sky-link');el.type='button';el.onclick=run;return el};
    const asked=node('p',question,'answer-asked'),line=node('p',words.line,'answer-line'),acts=node('div',null,'answer-acts'),more=node('ul',null,'answer-more'),[view,page]=PLACE[ask.about==='coming'?ask.kind:got.comes&&!got.items?.length?'daily':ask.about]||window.SwasthiEveryday?.PLACE[ask.about]||[];
    for(const el of [asked,line,more])el.setAttribute('data-user-content','');line.tabIndex=-1;more.append(...[...words.more,...words.quiet||[]].map(item=>node('li',item)));
    // An example is not only read: a touch puts it in the box, where it can be changed before it is kept.
    const tries=(words.tries||[]).map(line=>{const row=node('li'),put=link('“'+line+'”',()=>{const box=document.getElementById('captureText');hush();box.value=line;box.dispatchEvent(new Event('input',{bubbles:true}));box.focus()});put.classList.add('answer-try');row.append(put);return row});ask.lost?more.prepend(...tries):more.append(...tries);
    if(words.call){const call=node('a',fill('Call {name}',{name:words.call.title}),'sky-link');call.href='tel:'+words.call.phone.replace(/[^\d+]/g,'');call.setAttribute('data-user-content','');acts.append(call)}
    for(const [to,label] of words.doors||[]){if(!/^(?:\/|tel:|https:)/.test(to)){acts.append(link(label,()=>{hush();if(window.openView)window.openView(to);else location.href='/dashboard#'+to}));continue}const door=node('a',label,'sky-link');door.href=to;if(to.startsWith('https:')){door.target='_blank';door.rel='noopener noreferrer'}acts.append(door)}
    const voice=window.SaathiHub?.voice?.();
    if(voice){
      const el=link(t('Hear it'),()=>{if(speaking){speaking=null;speechSynthesis.cancel();el.textContent=t('Hear it')}else speak()});
      const speak=()=>{const said=new SpeechSynthesisUtterance([words.line,...words.more].join(' \n'));said.voice=voice;said.lang=voice.lang;said.rate=.92;speaking=said;said.onend=said.onerror=()=>{if(speaking===said){speaking=null;el.textContent=t('Hear it')}};speechSynthesis.cancel();speechSynthesis.speak(said);el.textContent=t('Stop')};
      acts.append(el);if(aloud&&ask.about!=='cycle')speak();
    }
    if(ask.about==='hello'){const talk=node('a',t('Talk with Swasthi'),'sky-link');talk.href='/chat';acts.append(talk);if(ask.lost){const now=node('a',t('Emergency: call 112'),'sky-link');now.href='tel:112';acts.append(now)}}
    else if(ask.about!=='sum'&&view)acts.append(link(fill('Open {page}',{page:t(page)}),async()=>{hush();if(!window.openView){location.href='/dashboard#'+view;return}window.openView(view);if(ask.about==='day'||words.day){await window.SaathiTools.load('calendar');await window.SaathiMonth.show(words.day||got.day)}}),link(t('Look everywhere'),()=>{hush();window.SaathiHub.search(question)}));
    box.replaceChildren(asked,line,...(more.children.length?[more]:[]),...(words.note?[node('p',t(words.note),'answer-note')]:[]),acts);box.hidden=false;line.focus({preventScroll:true});line.scrollIntoView({block:'nearest',behavior:window.SaathiSky?.calm.matches?'auto':'smooth'});return true;
  }
  /** Says one line, when this phone has a voice for the language. Never over another voice, unless it may wait for it. */
  function tellAloud(text,after){
    const voice=window.SaathiHub?.voice?.();if(!voice||!text)return false;
    const said=new SpeechSynthesisUtterance(text);said.voice=voice;said.lang=voice.lang;said.rate=.92;if(!after)speechSynthesis.cancel();speaking=said;said.onend=said.onerror=()=>{if(speaking===said)speaking=null};speechSynthesis.speak(said);return true;
  }
  addEventListener('pagehide',hush);
  window.SaathiAnswers={asked,answer,hush,say:tellAloud};
})();
