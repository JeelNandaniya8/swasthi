(function(){
  'use strict';
  /* A question about your own life, answered in one sentence. The words are understood here, on this device;
     the server is asked only for the fact, such as "spent, from this day to that day". */
  const W={
    spend:/^(?:spen[dt]|spending|expenses?|kharch\p{L}*|vapra?\p{L}*|ખર્ચ[\p{L}\p{M}]*|વાપર[\p{L}\p{M}]*|વપરા[\p{L}\p{M}]*|खर्च[\p{L}\p{M}]*)$/u,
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
    bill:/^(?:bills?|rent|fees?|emi|recharge|bhadu|kiraya|hapto|installment|premium|બિલ|ભાડું|ફી|હપ્તો|રિચાર્જ|बिल|किराया|फ़ीस|फीस|किस्त|रिचार्ज)$/u,
    meeting:/^(?:meetings?|appointments?|મીટિંગ|મિટિંગ|એપોઇન્ટમેન્ટ|मीटिंग|अपॉइंटमेंट)$/u,
    lesson:/^(?:class|lecture|lesson|ક્લાસ|લેક્ચર|क्लास|लेक्चर)$/u,
    sleep:/^(?:sleep|slept|sleeping|u+n?gh\p{L}*|oo?n?gh\p{L}*|sut[aiouy]\p{L}{0,2}|suyo|neend|nind|soy[ae]|soyi|ઊંઘ[\p{L}\p{M}]*|ઉંઘ[\p{L}\p{M}]*|સૂત[\p{L}\p{M}]*|नींद|सोय[\p{L}\p{M}]*|सोई)$/u,
    free:/^(?:free|navr[aiou]|khali|ફ્રી|નવર[\p{L}\p{M}]*|फ़्री|फ्री|खाली)$/u,
    work:/^(?:work|works|tasks?|todos?|pending|kaam|kam|kamo|કામ|કામો|काम)$/u,
    next:/^(?:next|upcoming|coming|aavt[iou]|agl[aei]|આવતી|આવતું|હવે|अगल[\p{L}\p{M}]*)$/u,
    ends:/^(?:ends?|finish|finishes|last|lasts|khali|khatam|khutse|khutshe|khuti|khute|puru|puri|chalse|chalshe|chalase|chalega|chalegi|chalenge|ખૂટશે|ખુટશે|ખતમ|પૂરું|પૂરી|ચાલશે|ख़त्म|खत्म|चलेगा|चलेगी|चलेंगे)$/u,
    out:/^(?:out|runs?|thase|thashe|thai|hoga|hogi|honge|jashe|jase|થશે|જશે|होगा|होगी|होंगे)$/u,
    days:/^(?:days?|divas|divso|din|દિવસ|दिन)$/u
  };
  const READINGS={pressure:/^(?:bp|pressure|બીપી|બ્લડપ્રેશર|પ્રેશર|बीपी|प्रेशर)$/u,sugar:/^(?:sugar|glucose|diabetes|સુગર|શુગર|ડાયાબિટીસ|शुगर|डायबिटीज़?)$/u,weight:/^(?:weight|weigh|vajan|wajan|વજન|वज़न|वजन)$/u,temperature:/^(?:temperature|fever|tav|taav|bukhar|તાવ|बुखार)$/u,oxygen:/^(?:oxygen|spo2|ઓક્સિજન|ऑक्सीजन)$/u};
  const SPAN={today:/^(?:today|aaj|aaje|aje|આજે|आज)$/u,yesterday:/^(?:yesterday|gaikale|ગઈકાલે)$/u,tomorrow:/^(?:kale|kaale|kal|કાલે|कल)$/u,week:/^(?:week|athvadi\p{L}*|aathvadi\p{L}*|hafte|hafta|haft\p{L}*|અઠવાડિ[\p{L}\p{M}]*|હફ્ત[\p{L}\p{M}]*|हफ़्ते|हफ्ते|सप्ताह)$/u,month:/^(?:month|months|mahin\p{L}*|maheen\p{L}*|મહિન[\p{L}\p{M}]*|महीन[\p{L}\p{M}]*)$/u,year:/^(?:year|varsh|varsh\p{L}*|varas|saal|વર્ષ[\p{L}\p{M}]*|साल)$/u};
  const WEEKDAYS=[/^(?:sunday|raviva?a?r\p{L}*|itvar|રવિવાર[\p{L}\p{M}]*|रविवार|इतवार)$/u,/^(?:monday|somva?a?r\p{L}*|સોમવાર[\p{L}\p{M}]*|सोमवार)$/u,/^(?:tuesday|mangalva?a?r\p{L}*|મંગળવાર[\p{L}\p{M}]*|मंगलवार)$/u,/^(?:wednesday|budhva?a?r\p{L}*|બુધવાર[\p{L}\p{M}]*|बुधवार)$/u,/^(?:thursday|guruva?a?r\p{L}*|ગુરુવાર[\p{L}\p{M}]*|गुरुवार)$/u,/^(?:friday|shukra?va?a?r\p{L}*|શુક્રવાર[\p{L}\p{M}]*|शुक्रवार)$/u,/^(?:saturday|shaniva?a?r\p{L}*|શનિવાર[\p{L}\p{M}]*|शनिवार)$/u];
  const BEFORE=/^(?:last|previous|past|gaya|gai|gayi|gayu|pichh?l[aei]|પાછલ[\p{L}\p{M}]*|ગયા|ગઈ|ગયું|पिछल[\p{L}\p{M}]*|बीते)$/u;
  // What is left after these is the name that was asked about.
  const SMALL=new Set(`a an the i we me my mine our you is are am was were be been do does did done have has had will would should could can to for on in of at by with from and or it its this that these those there so far total all any ever long ago since until due date day time up any get got give gave pay paid return back next last still left much many need owe been
    aa e te tena maari maara maaru maaro maru maro mari mara mare mane hu ame amaru apnu apna tu che chhe chu chhu hatu hati hato hata thayu thayo thay thai thayi thaya gayu gayo gaya gai kari karyu karyo karvo karvu karvi karva karvanu karvani karvano karvana aapvana levana bharvanu bharvani bharvana bharva no ni nu na ne e pan par upar ma maa mate pachhal sathe saathe jode pase thi kyo kul badha badhu sudhi vise
    hai hain hoon hu tha thi the hua hui huye kiya ki ka ke ko se me mein mai main par pe liye sath saath kul sab mera meri mere mujhe humne maine hamara raha rahi gaya gayi bharna bharni karna karni kitne kitna
    આ એ તે મારું મારો મારી મારા મારે મને હું અમે છે છું હતું હતી હતો હતા થયું થયો થયા થાય થઈ થઇ ગયું ગયો ગયા ગઈ કરી કર્યો કર્યું કરવું કરવો કરવી કરવાનું કરવાની કરવાનો આપવાના લેવાના ભરવાનું ભરવાની ભરવાના નો ની નું ના ને પણ પર ઉપર માં માટે પાછળ સાથે જોડે પાસે પાસેથી થી કુલ બધા બધું
    यह ये वह वो इस उस is us मेरा मेरी मेरे मुझे मैं मैंने हम हमने है हैं हूँ हूं था थी थे हुआ हुई हुए किया की का के को से में पर लिए साथ पास कुल सब रहा रही गया गई भरना भरनी करना करनी देना लेना`.split(/\s+/));
  // Rameshbhai and Ramesh are one person, however politely the name is said.
  const plainly=names=>names.length>1&&names.some(name=>!POLITE.test(name))?names.filter(name=>!POLITE.test(name)).map(bare):names.map(bare),bare=name=>name.replace(/(?<=[\p{L}\p{M}]{3})(?:bhai|ben|ભાઈ|બેન|બહેન|भाई|बहन)$/u,'');
  const POLITE=/^(?:bhai|ben|bahen|ji|sir|madam|ભાઈ|બેન|બહેન|જી|સર|भाई|बहन|जी|सर)$/u;
  const shift=(day,count)=>{const at=new Date(day+'T00:00:00Z');at.setUTCDate(at.getUTCDate()+count);return at.toISOString().slice(0,10)};
  const say=value=>value.toLocaleLowerCase().replace(/[’']s(?![\p{L}])/gu,'').replace(/(\p{L})\.(?=\p{L}\b)/gu,'$1');
  function span(words,now){
    const day=now.slice(0,10),has=re=>words.some(word=>re.test(word)),before=has(BEFORE);
    if(has(SPAN.yesterday)||has(SPAN.tomorrow))return {from:shift(day,-1),to:shift(day,-1),when:'Yesterday'};
    if(has(SPAN.today))return {from:day,to:day,when:'Today'};
    if(has(SPAN.week)){const start=shift(day,-((new Date(day+'T00:00:00Z').getUTCDay()+6)%7));return before?{from:shift(start,-7),to:shift(start,-1),when:'Last week'}:{from:start,to:day,when:'This week'}}
    if(has(SPAN.year)){const year=Number(day.slice(0,4));return before?{from:(year-1)+'-01-01',to:(year-1)+'-12-31',when:'Last year'}:{from:year+'-01-01',to:day,when:'This year'}}
    const first=day.slice(0,8)+'01';if(before&&has(SPAN.month)){const end=shift(first,-1);return {from:end.slice(0,8)+'01',to:end,when:'Last month'}}
    return {from:first,to:day,when:'This month'};
  }
  /** What is being asked, or null when it is not one of the things Swasthi can answer in a sentence. */
  function asked(text,now,parse){
    const feast=(typeof module!=='undefined'?require('./festivals.js'):window.SwasthiFestivals)?.asked(text,now.slice(0,10));if(feast)return feast;
    // Someone who says hello is not writing down a task. They are greeted, and someone who is lost is shown how to begin.
    const plain=say(text).replace(/[!?.।,]+/gu,' ').replace(/\s+/g,' ').trim(),self='(?:swasthi|સ્વસ્થિ|स्वस्ति|स्वस्थि)';
    if(new RegExp('^(?:'+self+' )?(?:hi+|hello+|hey+|helo|hallo|namaste|namaskar|namaskaar|pranam|ram ram|jai shri? krishna|jai shree krishna|jay shree krishna|jai jinendra|jay jinendra|salaam|good (?:morning|afternoon|evening)|su ?prabhat|shubh savar|kem cho|kem che|kaise ho|kaisi ho|kaise hain|how are you|what.?s up|હાય|હેલો|નમસ્તે|નમસ્કાર|પ્રણામ|રામ રામ|જય શ્રી કૃષ્ણ|જય જિનેન્દ્ર|શુભ સવાર|કેમ છો|કેમ છે|हाय|हेलो|हैलो|नमस्ते|नमस्कार|प्रणाम|राम राम|जय श्री कृष्ण|जय जिनेंद्र|सुप्रभात|कैसे हो|कैसी हो|कैसे हैं)(?: (?:'+self+'|ji|bhai|ben|જી|ભાઈ|जी|भाई))?(?: (?:kem cho|kem che|kaise ho|how are you|કેમ છો|कैसे हो))?$','iu').test(plain))return {about:'hello'};
    if(new RegExp('^(?:help|madad|મદદ|मदद)$|^(?:'+self+' )?(?:(?:tu|tame|tum|aap|તું|તમે|तुम|आप) )?(?:mane |mujhe )?(?:shu|su|shun|kya|kai rite|શું|क्या) (?:shu |kya )?(?:madad )?(?:kari shak\\p{L}*|kare che|karo cho|kar sakt\\p{L}*|કરી શક[\\p{L}\\p{M}]*|કરે છે|કરો છો|कर सकत[\\p{L}\\p{M}]*)(?: (?:che|hai|ho|છે|है|हो))?(?: '+self+')?$|^what can (?:you|swasthi|i) (?:do|write|say|ask)(?: here)?$|^how (?:do i|to|does) (?:use )?(?:this|swasthi|it)(?: work)?$|^(?:ahi|ahiya|ahi ya|yaha|yahan|અહીં|यहाँ|यहां) (?:shu|su|kya|શું|क्या) (?:lakh\\p{L}*|likh\\p{L}*|લખ[\\p{L}\\p{M}]*|लिख[\\p{L}\\p{M}]*)(?: (?:che|hai|છે|है))?$','iu').test(plain))return {about:'hello',lost:true};
    const words=say(text).match(/[\p{L}\p{M}\p{N}]+/gu)||[];if(words.length<2||words.length>14||/^how to /iu.test(text))return null;
    const has=(...names)=>names.some(name=>words.some(word=>W[name].test(word)));
    if(words.some(word=>/^(?:ask|remind|yaad|yad|puch\p{L}*|poochh?\p{L}*|plan|buy|યાદ|પૂછ[\p{L}\p{M}]*|याद|पूछ[\p{L}\p{M}]*)$/u.test(word)))return null;
    // What is left over names the one thing meant.
    const rest=(...names)=>words.filter(word=>!SMALL.has(word)&&!names.some(name=>W[name].test(word))&&!Object.values(SPAN).some(re=>re.test(word))&&!BEFORE.test(word)&&!/^\d+$/.test(word)&&!/^(?:taarikh|tarikh|તારીખ|तारीख)$/u.test(word)).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})(?:ને|નો|ની|નું|ના|માં|એ)$/u,'')).filter(Boolean).slice(0,4);
    const question=has('much','when','who','what')||/\?\s*$/.test(text);
    if(has('money')&&has('much')&&!has('give','owe','spend')&&words.some(word=>/^(?:pase|paase|paas|પાસે|पास)$/u.test(word)))return rest('money','much','left').length?null:{about:'left'};
    if(has('much')&&has('left')&&!has('days','give','owe','work')&&!words.some(word=>SPAN.today.test(word)&&!has('money'))&&!rest('much','left','money').length)return {about:'left'};
    if(has('money')&&has('much')&&has('left')&&!has('give','owe')||has('much')&&has('spend')&&has('may'))return {about:'left'};
    if(has('spend')&&(has('much','what')||/^(?:my|maro|mara|mera|મારો|मेरा)\s/iu.test(say(text))&&words.length<5&&question))return {about:'spent',...span(words,now),words:rest('spend','much','what','money','when','who')};
    // "Petrol ma ketla gaya" is about money, and "Ravi ne ketla aapvana" about what is between two people.
    if(has('much')&&!has('days','talk','sleep','exam','lesson')&&/(?:^|\s|\p{M}|\p{L})(?:ma|mein|me|par|pachhal|માં|પાછળ|में|पर) (?:ket?l[aiou]|kitn[aei]|કેટલ[\p{L}\p{M}]*|कितन[\p{L}\p{M}]*)(?: (?:paisa|rupiya|paise|rupaye|પૈસા|રૂપિયા|पैसे|रुपये))? (?:gay[aeu]|lag[iy]?[ae]|lagya|ગયા|લાગ્યા|गए|गये|लगे)/iu.test(say(text)))return {about:'spent',...span(words,now),words:rest('spend','much','what','money','when','who')};
    if(has('much')&&has('give')&&!has('bill','days','money','owe')&&/(?: (?:ne|ko|se|pase ?thi)|ને| को| से|પાસેથી) (?:ket?l|kitn|કેટલ|कितन)/iu.test(say(text)))return {about:'owed',words:plainly(rest('owe','give','money','much','what','who','left','when'))};
    if(question&&(has('owe')&&!/\d{2}/.test(text)||has('money')&&has('give')))return {about:'owed',words:plainly(rest('owe','give','money','much','what','who','left','when'))};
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
    if(has('talk')&&has('who')&&!has('past'))return rest('talk','who','what','next').length?null:{about:'talked',words:[]};
    if(question)for(const name of ['exam','bill','meeting','lesson'])if(has(name)&&(has('when','next','left')||has('what')&&has('next','bill')||has('much')&&has(name==='bill'?'bill':'days'))){
      // "Light bill" is looked for as light; "rent" has no other name to go by.
      const plain=name==='bill'?words.filter(word=>W.bill.test(word)&&!/^(?:bills?|બિલ|बिल)$/u.test(word)):[];
      return {about:'coming',kind:name==='lesson'?'class':name,words:[...rest(name,'when','next','left','what','much','days','who','money','past'),...plain].slice(0,4)};
    }
    // "How many days will the tablets last?" and "gas kyare khutshe".
    if(question&&has('ends')&&!has('work','sleep','talk','money','exam','meeting','lesson','bill')&&(has('when')||has('much')&&has('days')||/\brun(?:s|ning)? out\b|\blong\b/iu.test(text)&&/^(?:how long|what)/iu.test(text))||has('when')&&/\brun(?:s|ning)? out\b/iu.test(text))return {about:'coming',kind:'supply',words:rest('ends','out','when','what','much','days','who','next','past')};
    if(has('free')&&!has('much','when','who')&&(question||/^(?:am i|hu |shu hu|kya m|હું |શું હું|क्या मैं|मैं )/iu.test(text.trim()))){
      const left=text.replace(/[?.!]+$/,'').split(/\s+/).filter(word=>!W.free.test(word.toLocaleLowerCase())&&!/^(?:am|i|hu|chu|chhu|shu|kya|main|mai|hoon|hu|on|હું|છું|શું|क्या|मैं|हूँ|हूं)$/iu.test(word)).join(' '),got=parse?.(left||text,now);
      return got?.day&&got.title.replace(/[\s.?]/g,'').toLocaleLowerCase()===left.replace(/[\s.?]/g,'').toLocaleLowerCase()?{about:'day',from:got.day}:null;
    }
    if(/^(?:have|hve|now|ab|હવે|अब) (?:(?:mare|mujhe|hu|મારે|હું|मुझे|मैं) )?(?:shu|su|shun|kya|શું|क्या) (?:kar[\p{L}]*|કર[\p{L}\p{M}]*|कर[\p{L}\p{M}]*)[?.]?$|^what (?:should|do) i do (?:now|next)[?.]?$/iu.test(text.trim()))return {about:'waiting'};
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
  const NAMED={exam:'{title} is on {day}.',meeting:'{title} is on {day}.',class:'{title} is on {day}.',supply:'{title} runs out on {day}.',birthday:'{title}’s birthday is on {day}.',bill:'{title} is to be paid by {day}.'};
  const NONE={exam:'No exam is written here.',meeting:'No meeting is waiting.',class:'No class is written here.',birthday:'No birthday is written here yet.',bill:'No bill is waiting.',supply:'Nothing is being counted yet.'};
  const PLACE={festival:['calendar','Calendar'],spent:['money','Money'],left:['money','Money'],owed:['debts','Lent and borrowed'],talked:['people','Your people'],reading:['body','Health'],hurt:['body','Health'],past:['week','Your week'],slept:['sleep','Sleep'],waiting:['tasks','Planner'],day:['calendar','Calendar'],exam:['exams','Exams'],meeting:['meetings','Meetings'],class:['classes','Classes'],birthday:['people','Your people'],bill:['bills','Bills'],supply:['supplies','What runs out'],hello:['chat','']};
  /** The sentence, a few smaller lines under it, and whether anything was found. */
  function told(ask,got){
    if(ask.about==='hello')return {found:true,line:t(ask.lost?'Write anything here, the way you would say it.':'It is good to see you. How is today?'),more:[...(ask.lost?[]:[t('Tell me anything, in your own words.')])],tries:['Wake me at 5','Vegetables 120 and milk 60','Go to the bank tomorrow, buy milk and call Ba','How much did I spend this month?'].map(line=>t(line))};
    if(ask.about==='festival'){
      const F=window.SwasthiFestivals,today=window.SaathiClock.date(),lang=document.documentElement.lang||'en',left=day=>away(Math.round((Date.parse(day)-Date.parse(today))/864e5));
      if(!ask.id){const list=F.ahead(today,4);return {found:!!list.length,line:t('These days come next.'),more:list.map(item=>F.named(item,lang)+': '+date(item.day)+'. '+left(item.day)+'.')}}
      // In Gujarat "Holi" is the evening of the fire and the colours are Dhuleti. Elsewhere Holi is the day of colour. Both are said.
      const both=ask.id==='holi'&&['holi','holika'],first=both&&lang==='gu'&&!ask.colour?'holika':ask.id,item=F.DAYS.find(one=>one.id===first),day=F.next(item,today),name=F.named(item,lang);if(!day)return {found:true,line:fill('{name} was on {date}. The next date is not here yet.',{name,date:date(item.day,true)}),more:[]};
      const eve=both&&F.DAYS.find(one=>one.id===both.find(id=>id!==first));
      return {found:true,day,line:fill('{name} is on {date}.',{name,date:date(day,day.slice(0,4)!==today.slice(0,4))}),more:[left(day)+'.',...(eve?[F.named(eve,lang)+': '+date(eve.day)+'.']:[])],note:item.near?'Calendars can differ by a day here. Ask at home when it is near.':''};
    }
    const word=(ask.words||[]).join(' '),items=got.items||[],first=items[0];
    if(got.about==='spent'){
      const amount=Number(got.amount),bills=Number(got.bills),when=t(ask.when);if(!amount&&!bills)return {found:!word,line:fill('{when}: nothing is written as spent.',{when}),more:[]};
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
    if(got.about==='past'){
      const day=date(got.day),SAID={task:'Finished: {title}',bill:'{title} is paid.',talk:'You talked to {title}.',story:'A story from {title}.'},more=[...new Set(items.map(item=>SAID[item.kind]?fill(SAID[item.kind],{title:item.title}):item.title))];
      if(Number(got.spent))more.push(fill('{amount} was spent.',{amount:rupees(got.spent)}));
      if(!more.length&&!got.pages.length)return {found:true,line:fill('{day}: nothing is written.',{day}),more:[]};
      // A page of the journal is shown, and never read out: others may be in the room.
      return {found:true,line:fill('{day}: this is what you wrote.',{day}),more,quiet:got.pages};
    }
    if(got.about==='day'){
      const day=date(got.day);if(!first)return {found:true,line:fill('{day}: nothing is planned. The day is yours.',{day}),more:[]};
      return {found:true,line:fill(items.length===1?'{day}: 1 thing is planned.':'{day}: {count} things are planned.',{day,count:number(items.length)}),more:items.map(item=>(item.time?window.SaathiClock.say(got.day+'T'+item.time+'Z',{hour:'numeric',minute:'2-digit'},'UTC')+', ':'')+item.title)};
    }
    return got.many?{found:true,line:fill(got.many===1?'1 thing is waiting.':'{count} things are waiting.',{count:number(got.many)}),more:items.map(item=>item.title+(item.at?', '+window.SaathiClock.say(item.at,{weekday:'long',day:'numeric',month:'long'}):''))}:{found:true,line:t('Nothing is waiting. You can rest.'),more:[]};
  }
  let speaking=null,turn=0;
  function hush(){turn++;if(speaking){speaking=null;speechSynthesis.cancel()}const box=document.getElementById('captureAnswer');if(box&&!box.hidden){box.hidden=true;box.replaceChildren()}}
  /** Draws the answer under the question. aloud: the question was spoken, so the answer is spoken too. Returns false when nothing by that name is kept. */
  async function answer(ask,question,api,aloud){
    hush();const mine=turn,box=document.getElementById('captureAnswer'),query=new URLSearchParams({about:ask.about});
    for(const name of ['kind','from','to'])if(ask[name])query.set(name,ask[name]);if(ask.words?.length)query.set('words',ask.words.join(' '));
    const got=['hello','festival'].includes(ask.about)?ask:await api('/api/answer?'+query);if(mine!==turn)return true;
    const words=told(ask,got);if(!words.found)return false;
    const node=(tag,text,name)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(name)el.className=name;return el},link=(label,run)=>{const el=node('button',label,'sky-link');el.type='button';el.onclick=run;return el};
    const asked=node('p',question,'answer-asked'),line=node('p',words.line,'answer-line'),acts=node('div',null,'answer-acts'),more=node('ul',null,'answer-more'),[view,page]=PLACE[ask.about==='coming'?ask.kind:ask.about];
    for(const el of [asked,line,more])el.setAttribute('data-user-content','');line.tabIndex=-1;more.append(...[...words.more,...words.quiet||[]].map(item=>node('li',item)));
    // An example is not only read: a touch puts it in the box, where it can be changed before it is kept.
    const tries=(words.tries||[]).map(line=>{const row=node('li'),put=link('“'+line+'”',()=>{const box=document.getElementById('captureText');hush();box.value=line;box.dispatchEvent(new Event('input',{bubbles:true}));box.focus()});put.classList.add('answer-try');row.append(put);return row});ask.lost?more.prepend(...tries):more.append(...tries);
    if(words.call){const call=node('a',fill('Call {name}',{name:words.call.title}),'sky-link');call.href='tel:'+words.call.phone.replace(/[^\d+]/g,'');call.setAttribute('data-user-content','');acts.append(call)}
    const voice=window.SaathiHub?.voice?.();
    if(voice){
      const el=link(t('Hear it'),()=>{if(speaking){speaking=null;speechSynthesis.cancel();el.textContent=t('Hear it')}else speak()});
      const speak=()=>{const said=new SpeechSynthesisUtterance([words.line,...words.more].join(' \n'));said.voice=voice;said.lang=voice.lang;said.rate=.92;speaking=said;said.onend=said.onerror=()=>{if(speaking===said){speaking=null;el.textContent=t('Hear it')}};speechSynthesis.cancel();speechSynthesis.speak(said);el.textContent=t('Stop')};
      acts.append(el);if(aloud)speak();
    }
    if(ask.about==='hello'){const talk=node('a',t('Talk with Swasthi'),'sky-link');talk.href='/chat';acts.append(talk);if(ask.lost){const now=node('a',t('Emergency: call 112'),'sky-link');now.href='tel:112';acts.append(now)}}
    else acts.append(link(fill('Open {page}',{page:t(page)}),async()=>{hush();if(!window.openView){location.href='/dashboard#'+view;return}window.openView(view);if(ask.about==='day'||words.day){await window.SaathiTools.load('calendar');await window.SaathiMonth.show(words.day||got.day)}}),link(t('Look everywhere'),()=>{hush();window.SaathiHub.search(question)}));
    box.replaceChildren(asked,line,...(more.children.length?[more]:[]),...(words.note?[node('p',t(words.note),'answer-note')]:[]),acts);box.hidden=false;line.focus({preventScroll:true});line.scrollIntoView({block:'nearest',behavior:window.SaathiSky?.calm.matches?'auto':'smooth'});return true;
  }
  addEventListener('pagehide',hush);
  window.SaathiAnswers={asked,answer,hush};
})();
