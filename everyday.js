(()=>{
  'use strict';
  /* The small questions of a day: what to cook, what to study, what this week holds, how I have been, and what Swasthi itself is.
     A question is taken only when nothing in it is left over, so a sentence that only looks like one is never caught. */
  const edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])',whole=words=>new RegExp(start+'(?:'+words+')'+edge,'gu');
  const WHAT='what|which|shu|su|shun|kya|kai|kayi|શું|કઈ|કયા|क्या|कौन सा|कौन सी',IS='is|are|was|were|am|do|does|did|have|has|i|we|me|my|our|the|a|to|of|for|in|on|there|che|chhe|chu|chhu|hai|hain|hoon|hun|hu|mare|mane|mara|maru|maro|mari|mujhe|mujhko|muje|mera|meri|mere|maine|main|hume|ame|amare|aapde|apde|hum|ma|mein|no|nu|ni|na|ne|ko|ka|ki|ke|e|pan|please|swasthi|છે|છું|મારે|મને|મારા|મારું|મારો|મારી|મેં|હું|અમે|અમારે|આપણે|માં|નું|ની|નો|ના|ને|है|हैं|हूँ|हूं|मुझे|मेरा|मेरी|मेरे|मैं|मैंने|हमें|हम|में|का|की|के|को|ने';
  const TODAY='today|tonight|now|aaje|aaj|aje|atyare|abhi|આજે|અત્યારે|आज|अभी',TOMORROW='tomorrow|kaa?le|kal|aavtikale|કાલે|આવતીકાલે|कल',THIS='this|aa|is|આ|इस',NEXT='next|aavta|aavti|avta|avti|aavtu|agle|આવતા|આવતી|अगले',WEEK='week|athvadi\\p{L}*|athvadu|aathvadi\\p{L}*|haft[ae]|saptah|અઠવાડિ[\\p{L}\\p{M}]*|અઠવાડ[\\p{L}\\p{M}]*|हफ़्त[\\p{L}\\p{M}]*|हफ्त[\\p{L}\\p{M}]*|सप्ताह',MONTH='month|mahin[aeo]\\p{L}*|મહિન[\\p{L}\\p{M}]*|महीन[\\p{L}\\p{M}]*';
  const DO='karvanu|karvu|karvana|karvani|karna|karni|karu|karun|karo|kariye|karie|should|shall|can|must|do|કરવાનું|કરવાના|કરું|કરવું|કરીએ|करना|करूँ|करूं|करें';
  const tidy=text=>String(text).toLocaleLowerCase().replace(/[’']s(?=\s|$)/gu,' is').replace(/[’']/gu,'').replace(/[?!.।,]+/gu,' ').replace(/\s+/g,' ').trim();
  /** Every need is met and, without them and the filling words, nothing is left. */
  function only(line,needs,fill){let left=line;for(const need of needs){if(!whole(need).test(line))return false}for(const words of [...needs,fill,IS])left=left.replace(whole(words),' ');return !left.trim()}
  const shift=(day,by)=>new Date(Date.parse(day+'T00:00Z')+by*864e5).toISOString().slice(0,10),has=(line,words)=>whole(words).test(line);
  const COOK='cook|eat|make|banavu|banavvu|banavvanu|banaviye|banavie|banavishu|banavisu|ra+ndhvu|ra+ndhu|ra+ndhiye|ra+ndhvanu|khavu|khavanu|khaiye|khaie|khaishu|khaishhu|jamvu|jamvanu|jamishu|jamiye|banau|banaye|banayen|banana|banaun|pakau|pakaye|pakana|khaye|khaun|khau|khana|dinner|lunch|breakfast|બનાવું|બનાવવું|બનાવવાનું|બનાવીએ|બનાવીશું|રાંધું|રાંધવું|રાંધીએ|ખાવું|ખાઈએ|ખાઈશું|જમવું|જમીશું|જમીએ|बनाऊँ|बनाऊं|बनाएँ|बनाएं|बनाना|पकाऊँ|पकाएँ|पकाएं|पकाना|खाऊँ|खाऊं|खाएँ|खाएं|खाना';
  const MEALS='morning|evening|night|noon|savare|savar|bapore|bapor|sanje|sanj|ra+te|ra+tre|ra+t|subah|dopahar|shaam|sham|nasto|nasta|nashta|nashte|dinner|lunch|breakfast|jamva|jamvama|jamvanu|khava|khavama|rasoi|rasoima|khane|khana|ghare|ghar|home|kitchen|સવારે|બપોરે|સાંજે|રાત્રે|રાતે|નાસ્તા|નાસ્તામાં|જમવા|જમવામાં|ખાવામાં|રસોઈ|રસોઈમાં|ઘરે|सुबह|दोपहर|शाम|रात|नाश्ते|खाने|घर';
  const STUDY='study|revise|bhanvu|bhanu|bhanvanu|bhaniye|vanchu|vanchvu|vanchvanu|vanchiye|vaanchu|padhu|padhna|padhe|padhun|ભણું|ભણવું|ભણવાનું|વાંચું|વાંચવું|વાંચવાનું|पढ़ूँ|पढ़ूं|पढ़ना|पढूँ|पढूं|पढना|पढ़ें';
  const MOOD='mood|feeling|feel|felt|mann?|dil|મૂડ|મન|मूड|मन',HOW='how|kevo|kevi|kevu|keva|kem|kaisa|kaisi|kaise|કેવો|કેવી|કેવું|કેમ|कैसा|कैसी|कैसे',WAS='hato|hati|hatu|hata|rahyo|rahyu|rahi|rahe|raha|tha|thi|been|lately|these|days|hamna|hamnathi|aajkal|હતો|હતી|હતું|રહ્યો|રહ્યું|હમણાં|था|थी|रहा|रही|आजकल';
  const PENDING='pending|baki|baaki|left|remaining|બાકી|बाकी',WORK='work|works|task|tasks|todo|todos|kam|kaam|kaamkaj|things|કામ|કામો|काम';
  const SELF=[
    ['remove',/^(?:(?:how (?:do i|to|can i) )?(?:delete|close|remove) (?:my |the |swasthi )?(?:account|all my data|my data)|(?:maru |mera |swasthi |swasthi nu |swasthi ka )?(?:account|akaunt|khatu|data|badhu) (?:delete|band|bandh|kadhi|remove)(?: (?:kevi rite|kem|kaise))?(?: (?:karu|karvu|karvanu|kare|karna|karun|karo|nakhu|thay|hoga|hota))?|(?:મારું )?(?:એકાઉન્ટ|ખાતું|ડેટા) (?:ડિલીટ|બંધ|કાઢી)(?: (?:કેવી રીતે|કેમ))?(?: (?:કરું|કરવું|કરવાનું|થાય|નાખું))?|(?:मेरा )?(?:अकाउंट|खाता|डेटा) (?:डिलीट|बंद)(?: कैसे)?(?: (?:करूँ|करूं|करें|करना|होगा))?)(?: (?:che|hai|છે|है))?$/u],
    ['data',/^(?:(?:who (?:can |else can |all can )?(?:sees?|reads?)|can (?:anyone|others|someone|people|my family|google|you) (?:see|read)|is) (?:my |all my )?(?:data|notes?|journal|diary|things|words|information|this)(?: (?:safe|private|secure)(?: (?:here|with you))?)?|(?:mar[aou]|mari|mera|meri|mere) (?:data|diary|nodh|vato|vaato|mahiti|likha|lakhelu|baatein)(?: (?:safe|surakshit|private|salamat)(?: (?:che|hai|rahe|rehega|chhe))*(?: (?:ne|na|kya))?|(?: (?:kone|kisko|kon|kaun|koi|koi ne))(?: (?:dekhay|dekha\p{L}*|dikhta|dikhega|joi|jue|dekh|vanche|vanchi|padh))(?: (?:shake|sake|sakta|sakshe|che|chhe|hai))*)|(?:મારો|મારી|મારું) (?:ડેટા|ડાયરી|લખેલું|માહિતી) (?:કોને દેખાય|કોણ (?:જુએ|વાંચે|જોઈ શકે)|સલામત|સુરક્ષિત)(?: છે)?|(?:मेरा|मेरी) (?:डेटा|डायरी|जानकारी) (?:किसको दिखता|कौन (?:देखता|पढ़ता|देख सकता)|सुरक्षित)(?: है)?)$/u],
    ['free',/^(?:(?:is )?(?:swasthi|this|app|aa app|aa|yeh app|ye app|સ્વસ્થિ|આ એપ)?(?: app)? ?(?:is )?(?:free|paid|mafat|મફત|ફ્રી|मुफ़्त|मुफ्त|फ्री)(?: (?:che|hai|છે|है|forever|kayam))?|(?:how much does (?:it|swasthi|this) cost|(?:swasthi|app|aa app) (?:na|no|ka|ke) (?:ketla|kitne|kitna) (?:paisa|rupiya|paise)?(?: ?(?:che|hai))?|(?:paisa|paise|પૈસા|पैसे) (?:aapva|apva|bharva|dene|આપવા|ભરવા|देने) (?:padshe|padse|padenge|padega|પડશે|पड़ेंगे)))$/u],
    ['doctor',/^(?:are you (?:a |my )?doctor|(?:tu|tame|tum|aap|swasthi|તું|તમે|तुम|आप) (?:doctor|ડૉક્ટર|ડોક્ટર|डॉक्टर) (?:che|cho|chhe|ho|hai|છે|છો|हो|हैं)|can you (?:treat|diagnose|cure)(?: me)?)$/u],
    ['away',/^(?:(?:does (?:it|swasthi|this) |will (?:it|this) )?(?:work|run)s? (?:offline|without (?:the )?(?:internet|net))|(?:internet|net|wifi|ઇન્ટરનેટ|નેટ|इंटरनेट) (?:vagar|vina|ke bina|na hoy to|nahi ho to|વગર|વિના|के बिना) (?:chale|chalshe|chalse|chalega|chalta|ચાલે|ચાલશે|चलेगा|चलता)(?: (?:che|hai|છે|है))?|offline (?:chale|chalshe|chalse|chalega)(?: (?:che|hai))?)$/u],
    ['take',/^(?:(?:how (?:do i|to|can i) )?(?:download|export|backup|back up) (?:all )?(?:my )?(?:data|everything)|(?:maro |mera |badho )?(?:data|backup) (?:download|export|levo|lena|leva|nikal\p{L}*)(?: (?:kevi rite|kem|kaise))?(?: (?:karu|karvo|karna|karun|kare|thay))?(?: (?:che|hai))?)$/u],
    ['who',/^(?:who (?:are|r) you|what are you|what is swasthi|are you (?:a |an )?(?:human|robot|ai|person|real)|(?:tu|tame|tum|aap|તું|તમે|तुम|आप) (?:kon|kaun|kon che|robot|manas|insaan|કોણ|રોબોટ|માણસ|कौन|रोबोट|इंसान) (?:che|cho|chhe|ho|hai|hain|છે|છો|हो|है|हैं)|swasthi (?:shu|su|shun|kya|kon|kaun) (?:che|chhe|hai)|(?:સ્વસ્થિ|swasthi) શું છે|(?:स्वस्थि|swasthi) क्या है)$/u],
  ];
  const ABLE=/^(?:what (?:can|all can|does) (?:swasthi|this app|it) do|(?:swasthi|aa app|ye app|yeh app|app) (?:shu |su |shun |kya )+(?:kari shake|kari sake|kare|kar sakt[aie]|karta|karti)(?: (?:che|chhe|hai))?|(?:swasthi|આ એપ) શું (?:કરી શકે|કરે)(?: છે)?|(?:swasthi|यह ऐप) क्या कर(?: सकत[ाीे]|ता|ती)(?: है)?)$/u;
  const LINES={112:'Police, fire and ambulance, anywhere in India',108:'Ambulance, in most states',14416:'Tele-MANAS: a trained person to talk to, free, day and night',1930:'Money lost to fraud',1906:'Gas leak, day and night',181:'Help for women',1098:'Help for a child'};
  const FACTS={blood:'blood group|blood type|bloodgroup|બ્લડ ગ્રુપ|ब्लड ग्रुप',allergies:'allerg\\p{L}*|એલર્જી|एलर्जी',conditions:'illness|illnesses|conditions?|bimari|bimariyan|બીમારી|बीमारी|बीमारियाँ',medicines:'medicines?|tablets?|davao|dawaiyan|dawaiya|dava|dawa|દવા|દવાઓ|दवा|दवाएँ|दवाइयाँ'};
  const WAKE='wake up|wake|get up|alarm|uthvanu|uthvu|uthu|uthna|uthvana|ઉઠવાનું|ઊઠવાનું|ઉઠવું|એલાર્મ|उठना|अलार्म';
  function asked(said,now,parse){
    const line=tidy(said).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/^(?:શું|क्या|shu|su|shun|kya) (?=(?:સ્વસ્થિ|स्वस्थि|swasthi|aa app|આ એપ|मेरा|મારો|તમે|તું|आप|तुम|tame|tum|aap|maro|mera)(?: |$))/u,''),today=now.slice(0,10);if(!line||line.length>90)return null;
    for(const [kind,rule] of SELF)if(rule.test(line))return {about:'self',kind};
    if(ABLE.test(line))return {about:'hello',lost:true};
    const number=/^(?:what is |call |who is )?(112|108|14416|1930|1906|181|1098)(?: (?:shu|su|shun|kya|no|nu|ka|kono|kiska|number|nambar|sheno|kis|cheej|શું|કોનો|નંબર|क्या|किसका|नंबर|che|chhe|hai|છે|है))*$/u.exec(line);
    if(number&&line!==number[1])return {about:'line',number:number[1]};
    const weekly=has(line,WEEK),monthly=has(line,MONTH),stretch=weekly?WEEK:MONTH;
    if((weekly||monthly)&&!/(?:last|gay[aeiou]|pichhl|ગય|पिछल|kary[ua]|kiya|did)/u.test(line)){
      const DUE='due|deadlines?|last date|bharvanu|bharvana|bills|ભરવાનું|भरना',look=[WHAT+'|how|kevu|kaisa|show|batav|batavo|anything|busy|coming|due|planned|kai|કેવું|બતાવ|कैसा'],fill=[THIS,NEXT,DO,DUE,WORK,'plan|plans|planned|look|like|happening|up|coming|busy|anything|not|kai|batav|batavo|show|programs?|schedule|baki|baaki|pending|jova|javanu|nu|કામ|બાકી|બાકી|બતાવ|बाकी|प्लान'].join('|');
      if(only(line,[stretch,...look],fill)){
        const ahead=has(line,NEXT),weekday=(new Date(today+'T00:00Z').getUTCDay()+6)%7,kind=has(line,DUE+'|baki|baaki|pending|બાકી|बाकी')?'due':undefined;
        if(weekly)return {about:'week',...(kind&&{kind}),from:ahead?shift(today,7-weekday):today,to:ahead?shift(today,13-weekday):shift(today,6),when:ahead?'Next week':'These 7 days'};
        const first=new Date(today.slice(0,7)+'-01T00:00Z');if(ahead)first.setUTCMonth(first.getUTCMonth()+1);const end=new Date(first);end.setUTCMonth(end.getUTCMonth()+1,0);
        return {about:'week',...(kind&&{kind}),from:ahead?first.toISOString().slice(0,10):today,to:end.toISOString().slice(0,10),when:ahead?'Next month':'This month'};
      }
    }
    if(/^(?:what is coming up|what is ahead|aagal shu che|aage kya hai|આગળ શું છે|आगे क्या है)$/u.test(line))return {about:'week',from:today,to:shift(today,6),when:'These 7 days'};
    if(only(line,[WHAT,COOK],[TODAY,MEALS,DO,COOK,TOMORROW,'suggest|batav|batavo|idea|something|tell|bolo|kaho|nai khabar|બતાવો|કહો|बताओ'].join('|'))||only(line,['suggest|idea|ideas|batav|batavo|batao|બતાવ|बताओ',MEALS],[TODAY,COOK,TOMORROW,'something|kai|kuch|vangi|કંઈ|कुछ'].join('|'))){
      const meal=/(?:savar|subah|morning|breakfast|nast|nasht|સવાર|નાસ્ત|सुबह|नाश्त)/u.test(line)?'morning':/(?:bapor|dopahar|noon|lunch|બપોર|दोपहर)/u.test(line)?'noon':/(?:sanj|sham|shaam|ra+t|evening|night|dinner|સાંજ|રાત|शाम|रात)/u.test(line)?'evening':null;
      const hour=Number(now.slice(11,13));return {about:'cook',kind:meal||(has(line,TOMORROW)?'any':hour<10?'morning':hour<15?'noon':'evening')};
    }
    if(only(line,[WHAT,STUDY],[TODAY,TOMORROW,DO,'first|pehla|pehle|pela|next|start|પહેલા|पहले'].join('|')))return {about:'study'};
    const near=has(line,TODAY)&&!/aajkal|आजकल/u.test(line),before=has(line,'yesterday|gaikale|gai kale|ગઈકાલે')||has(line,'kaa?le|kal|કાલે|कल');
    if(only(line,[HOW,MOOD],[WAS,TODAY,'yesterday|gaikale|gai|kaa?le|kal|ગઈકાલે|કાલે|कल',THIS,WEEK,'in|maru|taru'].join('|'))||/^(?:hu |main |મને |હું |मैं )?(?:hamna |hamana |aajkal |હમણાં |आजकल )?(?:kevo|kevi|kaisa|kaisi|કેવો|કેવી|कैसा|कैसी) (?:chu|chhu|hu|hoon|hun|છું|हूँ|हूं)$|^how (?:am i|have i been)(?: doing| lately| these days)?$/u.test(line))return {about:'felt',from:near?today:before?shift(today,-1):shift(today,-6),to:before&&!near?shift(today,-1):today};
    const TALE='story|stories|tale|varta|vaarta|kahani|kissa|kisso|વાર્તા|કહાની|કિસ્સો|कहानी|किस्सा',TOLD='told|tell|said|say|kahi|kahyu|kahyo|kidhi|kidhu|sambhlavi|sambhlavo|sambhalavi|sunai|sunao|suni|batav|read|kahi hati|કહી|કહ્યું|સંભળાવી|સંભળાવો|सुनाई|सुनाओ|कही|कहा';
    if(has(line,TALE)&&(has(line,TOLD)||has(line,WHAT))&&!/\d/.test(line)&&!has(line,'write|make|new|navi|create|lakho|likho|moral|about|નવી|नई')){
      const names=line.replace(whole([TALE,TOLD,WHAT,IS,WAS,'from|by|us|you|that|wali|vali|ek|one|who|kaun|kone|kon'].join('|')),' ').split(/\s+/).filter(Boolean);if(names.length&&names.length<3)return {about:'story',words:names.map(name=>name.replace(/(?<=[\p{L}\p{M}]{2})(?:એ|ની|નો|ના)$/u,''))};
    }
    for(const [kind,words] of Object.entries(FACTS))if(only(line,[words,kind==='medicines'?'take|taking|on|lau|levani|leta|leti|leu|chalu|chale|lai|લઉં|ચાલુ|लेता|लेती|चल':words],[WHAT,'sheni|shani|shena|kisse|kiska|kis|se|thi|allergic|kai|kayi|any|koi|rahyo|rahi|raha|what|daily|roj|right|શેની|કઈ|किस|कौन'].join('|'))&&(has(line,WHAT+'|sheni|shani|kisse|kis|kaun|શેની|કઈ|किस|कौन')||/\?/.test(said)))return {about:'fact',kind};
    if(only(line,[WAKE,'when|what time|what|kyare|kai|ket?la|ketle|kitne|kab|shu|ક્યારે|કેટલા|કેટલે|कब|कितने'],[TODAY,TOMORROW,DO,'vage|vagye|vagya|vaagye|baje|morning|savare|subah|time|up|set|mukyu|mukelu|lagavyu|need|વાગ્યે|વાગે|સવારે|बजे|सुबह'].join('|')))return {about:'wake'};
    const listed=/^(?:(?:aaje |aaj |mare |mujhe |મારે |मुझे )?(.{2,40}?) (?:lavvanu|lavvani|lavvana|lavvano|levanu|levani|levana|lavanu|laana|lana|lani|lena|leni|lene|lane|લાવવાનું|લાવવાની|લાવવાના|લેવાનું|लाना|लानी|लाने|लेना) (?:che|chhe|hai|hain|છે|है|हैं) (?:ke (?:nahi|nai|nathi)|kya|ya nahi|કે નહીં|કે નહિ|क्या|या नहीं)|do i (?:have|need) to (?:buy|bring|get) (?:any |more |some )?(.{2,40}?)|(?:is|are) (.{2,40}?) on (?:my |the )?(?:list|shopping list))$/u.exec(line);
    if(listed){const words=(listed[1]||listed[2]||listed[3]).split(' ');if(words.length<4)return {about:'listed',words}}
    if(only(line,[WHAT+'|ketla|kitne|how many|show|batav|batavo|batao|કેટલા|બતાવ|कितने|बताओ',PENDING+'|'+WORK],[PENDING,WORK,TODAY,DO,'still|haju|hju|mara|all|badha|badhu|sab|list|હજી|હજુ|બધા|सब'].join('|'))&&(has(line,PENDING)||has(line,WORK)&&!has(line,TODAY)&&/task|todo/u.test(line))||/^(?:mane |mujhe |મને |मुझे )?(?:kai|kai pan|shu|kuch|kya|કંઈ|શું|कुछ|क्या) (?:karvanu|karvanu hoy to|karna|karvanu baki|કરવાનું|करना)(?: (?:che|hoy|ho|hai|hoy to|ho to|હોય|હોય તો|हो|हो तो))? (?:yaad|yad|યાદ|याद) (?:karav|karavo|karavje|kara|karao|dilao|કરાવ|કરાવો|દેવડાવ|दिलाओ|करा|कराओ)$/u.test(line)||/^(?:remind me (?:of )?what i (?:have|need) to do)$/u.test(line))return {about:'waiting'};
    if(only(line,['ket?l[aiou]|kitn[aei]|how (?:much|many|long)|કેટલા|કેટલું|કેટલી|कितने|कितना|कितनी','ungyo|ungyi|unghyo|unghyi|ungh|unghi|sutyo|suto|suti|slept|sleep|soya|soyi|neend|nind|ઊંઘ્યો|ઊંઘી|ઊંઘ|ઉંઘ|સૂતો|સૂતી|सोया|सोई|नींद'],[TODAY,'kaa?le|kal|gai|gaikale|last|night|raat|raate|ratre|rat|hours?|hrs|kalak|ghante|ghanta|karyu|lidhi|kari|thai|hati|hato|aavi|aayi|li|did|કલાક|રાત્રે|રાતે|ગઈ|કાલે|થઈ|કરી|घंटे|रात|कल|ली|आई'].join('|')))return {about:'slept'};
    // "Did I take it?" A tired memory asks this of somebody. What is written is told, and never more than that.
    const NOT='ke (?:nahi|nai|nathi|na)|kya|ya nahi(?:n)?|કે નહીં|કે નહિ|કે નથી|क्या|या नहीं',PAST='\\p{L}*(?:yo|yu|ya|yi|dhi|dhu|dho|dha)|gai|kari|bhari|thai|aavi|khai|lai|api|aapi|muki|dai|li|di|ki|kiya|liya|diya|gaya|gayi|khaya|khayi|bhara|hua|hui|[\\p{L}\\p{M}]*(?:્યો|્યું|્યા|ધી|ધું|ધો|ધા)|ગઈ|કરી|ભરી|થઈ|આવી|ખાઈ|આપી|मुकी|मूकी|ली|दी|की|किया|लिया|दिया|गया|गई|गयी|खाया|खाई|भरा|भरी|हुआ|हुई';
    if(/^(?:did i eat(?: (?:today|anything|anything today|already))?|(?:aaje |aaj )?(?:me |maine |mai ne )?(?:khadhu|jamyo|jami|khaya|khana khaya) (?:hatu |tha |che |hai )?(?:ke nahi|ke nai|kya|ya nahi)|(?:આજે )?(?:મેં )?ખાધું કે નહીં|(?:आज )?(?:मैंने )?खाना खाया (?:क्या|या नहीं))$/u.test(line))return {about:'ate',from:today};
    const did=new RegExp('^(?:(.{2,50}?) (?:'+PAST+')(?: (?:'+PAST+'|hati|hato|hatu|thi|tha|che|chhe|hai|હતી|હતું|હતો|છે|है|थी|था))* (?:'+NOT+')|(?:did i|have i)(?: already| just)? (.{3,50}?)(?: yet| already)?)$','u').exec(line);
    if(did&&!/^(?:sleep|slept|eat|ate|spend|spent|earn|do|done|have|say|said)(?: |$)/u.test(did[2]||'')&&!(did[1]&&has(line,'kone|kon|kyare|shu|who|when|yaad|yad'))){
      const dose=has(line,'dava|dawa|dawai|goli|tablets?|medicines?|pills?|insulin|injection|દવા|ગોળી|ઇન્જેક્શન|दवा|दवाई|गोली|इंजेक्शन'),talk=has(line,'vaat|vat|call|called|phone|phoned|talk|talked|spoke|speak|baat|વાત|ફોન|બાત|बात|फ़ोन|फोन');
      const words=(did[1]||did[2]).replace(whole([IS,TODAY,'yesterday|gaikale|this|month|morning|evening|night|savare|sanje|raate|ratre|bapore|sathe|se|with|vaat|vat|call|called|phone|phoned|talk|talked|spoke|speak|baat|pay|paid|take|took|taken|go|gone|went|close|closed|lock|locked|finish|finished|send|sent|give|gave|given|buy|bought|water|clean|cleaned|already|saathe|સાથે|વાત|ફોન|સવારે|સાંજે|રાત્રે|बात|फ़ोन|फोन|साथ|सुबह|शाम|रात|से|did|'+PAST].join('|')),' ').split(/\s+/).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})(?:ની|નો|નું|ના|ને)$/u,'')).filter(Boolean);
      if(dose)return {about:'did',kind:'dose',words:words.filter(word=>!/^(?:dava|dawa|dawai|goli|tablets?|medicines?|pills?|દવા|ગોળી|दवा|दवाई|गोली)$/u.test(word)).slice(0,3)};
      // The light bill is kept as Electricity, so "bill" alone is not looked for when it has a name.
      const named=words.filter(word=>!/^(?:bills?|બિલ|बिल)$/u.test(word)),names=named.length?named:words;
      if(names.length&&names.length<4)return talk?{about:'talked',words:names}:{about:'did',...(has(line,'bills?|rent|bhadu|emi|fees?|premium|recharge|pay|paid|bhar\\p{L}*|બિલ|ભાડું|ફી|ભર[\\p{L}\\p{M}]*|बिल|किराया|फीस|भर[\\p{L}\\p{M}]*')&&{kind:'bill'}),words:names};
    }
    // "Which medicine today?" and "when is my BP tablet?" read back the person's own reminders. What to take for an illness is never answered here.
    const DRUG='dava|dawa|davao|dawai|dawaiyan|davai|goli|golio|goliyan|tablets?|medicines?|pills?|insulin|દવા|દવાઓ|ગોળી|ગોળીઓ|दवा|दवाई|दवाइयाँ|गोली|गोलियाँ';
    // "How much did I study this week?" The focus clock and the finished pages of an exam plan know.
    const LEARN='vanchyu|vanchyo|vanchi|bhanyo|bhanyu|bhani|padha|padhi|padhai|study|studied|વાંચ્યું|ભણ્યો|ભણી|पढ़ा|पढ़ी|पढ़ाई|पढा|पढी';
    if(has(line,LEARN)&&has(line,'what|ketlu|ketla|ketlo|ketli|kitna|kitni|kitne|how|did|kai|shu|su|કેટલું|કેટલા|કેટલો|કંઈ|શું|कितना|कितनी|कितने|कुछ|क्या')&&!has(line,'books?|pustak|pustako|chopdi|novel|pages?|pana|chapters?|story|newspaper|chhapu|પુસ્તક|પાનાં|किताबें?|पन्ने|why|kem|kyu|nathi|nahi|plan|should|exam|kyare|when')){
      const past=has(line,'kaa?le|kal|gaikale|yesterday|ગઈકાલે|કાલે|कल'),week=has(line,WEEK),month=has(line,'month|mahine|mahina|mahino|મહિને|મહિનામાં|મહિનો|महीने|महीना'),before=has(line,'last|gaya|gai|gaye|gya|ગયા|पिछले|पिछला'),day=new Date(today+'T00:00Z').getUTCDay(),monday=shift(today,-((day+6)%7)),first=today.slice(0,8)+'01',end=shift(first,-1);
      const words=line.replace(whole([IS,LEARN,WHAT,TODAY,THIS,WEEK,'kaa?le|kal|gaikale|yesterday|ગઈકાલે|કાલે|कल|month|mahine|mahina|mahino|મહિને|મહિનામાં|મહિનો|महीने|महीना|last|gaya|gai|gaye|gya|ગયા|पिछले|पिछला|ketlu|ketla|ketlo|ketli|kitna|kitni|kitne|how|did|kai|કેટલું|કેટલા|કેટલો|કંઈ|कितना|कितनी|कितने|कुछ|kalak|hours?|ghante|minutes?|કલાક|घंटे|time|samay|long|much|many|spend|on|have|done|hatu|hati|karyu|kari|ki|kiya|ke|nahi|so|far|sudhi|કર્યું|की|किया|હતું|total|se|thi'].join('|')),' ').split(/\s+/).map(word=>word.replace(/(?<=[\p{L}\p{M}]{2})માં$/u,'')).filter(Boolean);
      if(words.length<4)return {about:'learnt',words,...(month?before?{from:end.slice(0,8)+'01',to:end,when:'Last month'}:{from:first,to:today,when:'This month'}:week?before?{from:shift(monday,-7),to:shift(monday,-1),when:'Last week'}:{from:monday,to:today,when:'This week'}:past?{from:shift(today,-1),to:shift(today,-1),when:'Yesterday'}:{from:today,to:today,when:'Today'})};
    }
    // Which medicine suits an illness is a question for a chemist or a doctor, and Swasthi says so instead of keeping it as a task.
    if(has(line,DRUG)&&has(line,WHAT+'|kaun|konsi|kaunsi|કયા|कौन')&&has(line,'for|mate|maate|ma|mein|ke liye|માટે|માં|में|के लिए')&&has(line,'fever|cold|cough|headache|migraine|pain|acidity|gas|vomiting|diarrhoea|diarrhea|loose motions?|allergy|sleep|tav|taav|sardi|khansi|khasi|udhras|maatha|matha|pet|dukhavo|dukhe|dard|bukhar|zukam|ulti|jhada|zada|ungh|neend|તાવ|શરદી|ઉધરસ|માથા|પેટ|દુખાવો|દુખાવા|ઊલટી|ઝાડા|ઊંઘ|बुखार|सर्दी|खांसी|खाँसी|सिर|पेट|दर्द|उल्टी|दस्त|नींद')&&!has(line,'lavvani|lavvanu|lavi|lidhi|lani|buy|bought|gave|price'))return {about:'pick'};
    if((/^my (?:medicines?|tablets?|pills?)(?: (?:for )?today)?$/u.test(line)||has(line,DRUG)&&has(line,WHAT+'|when|kyare|kaya|kab|kaun|konsi|kaunsi|ketla vage|ketli|kitni|how many|time|list|batavo|batav|batao|ક્યારે|કયા|કેટલી|કેટલા|બતાવો|कब|कौन|कितनी|कितने|बताओ')&&has(line,TODAY+'|levani|levanu|levana|levi|leva|khavani|lene|leni|lena|khani|take|have|my|mari|meri|લેવાની|લેવાનું|લેવાના|લેવી|ખાવાની|મારી|लेनी|लेना|खानी|मेरी'))&&!has(line,'for|mate|maate|ke liye|if|jo|lavvani|lavvanu|lavani|lani|lana|buy|bring|bhav|price|cost|side|effects?|doctor|did|lidhi|lidhu|li|khalas|expire|expiry|kaale|kale|kal|yesterday|tomorrow|મા[ટ]ે|લાવવાની|લીધી|કાલે|के लिए|लानी|ली|कल')){
      const words=line.replace(whole([IS,TODAY,DRUG,DO,WHAT,'when|kyare|kaya|kaun|kab|konsi|kaunsi|si|sa|se|ketla|ketli|kitni|kitne|vage|how|many|much|time|at|list|show|batavo|batav|batao|levani|levanu|levana|levi|leva|khavani|lene|leni|lena|khani|take|next|badhi|sab|all|ક્યારે|કયા|કેટલી|કેટલા|વાગ્યે|બતાવો|લેવાની|લેવાનું|લેવાના|લેવી|ખાવાની|મારી|कब|कौन|सी|सा|कितनी|कितने|बजे|बताओ|लेनी|लेना|खानी|मेरी'].join('|')),' ').split(/\s+/).filter(Boolean);
      if(words.length<3)return {about:'doses',words};
    }
    // "Who is Ramesh?" Everything that is written about one person, together.
    const who=/^(?:who is|whos) (?:my )?([\p{L}\p{M}]{2,20}(?: [\p{L}\p{M}]{2,20})?)$|^(?:aa |આ |यह |ye )?([\p{L}\p{M}]{2,20}(?: [\p{L}\p{M}]{2,20})?) (?:kon|kaun|કોણ|कौन) (?:che|chhe|hai|hatu|hato|છે|હતું|હતો|है|था)$/u.exec(line);
    if(who){const words=(who[1]||who[2]).split(' ').filter(word=>!whole(IS+'|this|he|she|it|that|calling|next|free|there|here|ghare|aaje|aavyu|te|e').test(word));if(words.length===(who[1]||who[2]).split(' ').length)return {about:'person',words}}
    if(only(line,['habits?|aadato?|tev|ટેવ|આદત|આદતો|आदत|आदतें',WHAT+'|ket?l[aiou]|kitn[aei]|kaya|kaun|કેટલી|કયા|कितनी|कौन'],[TODAY,PENDING,DO,'puri|done|left|kari|thai|hui|पूरी|પૂરી|થઈ|हुई|haju|still'].join('|')))return {about:'habits'};
    if(/^(?:su khabar|shu khabar|shu navu|shu chale|shu chale che|su chale che|kya haal|kya haal hai|kya chal raha hai|kya khabar|whats new|how is it going|શું ખબર|શું ચાલે છે|શું નવું|क्या हाल है|क्या चल रहा है)$/u.test(line))return {about:'hello'};
    if(/^(?:aaje |aaj |આજે |आज )(?:shu |su |kayo |kaun ?sa |kya |કયો |શું |कौन ?सा |क्या )(?:divas|vaar|var|din|દિવસ|વાર|दिन|वार) (?:che|chhe|hai|છે|है)$/u.test(line))return {about:'now',kind:'day'};
    if(only(line,['weather|varsad|rain|havaman|mausam|garmi|thandi|barish|વરસાદ|હવામાન|ગરમી|ઠંડી|मौसम|बारिश|गर्मी|ठंड',WHAT+'|'+HOW+'|will|padshe|padse|aavshe|aavse|hogi|hoga|પડશે|આવશે|કેવું|होगी|होगा'],[TODAY,TOMORROW,'it|be|hashe|raheshe|ke|nahi|ya|aaj|હશે|કે|નહીં|कैसा|या|नहीं'].join('|')))return {about:'self',kind:'sky'};
    const lost='(?:shu|su|shun|kya|શું|क्या) (?:karu|karvu|karun|karna|karoon|કરું|કરવું|करूँ|करूं)';
    if(new RegExp('^(?:.{0,20} )?(?:ungh|neend|nind|ઊંઘ|ઉંઘ|नींद) (?:nathi aavti|nathi aavati|nahi aavti|nahi aati|nahin aati|nahi aa rahi|નથી આવતી|नहीं आती|नहीं आ रही)(?: (?:che|hai|है))?(?: (?:to )?'+lost+')$|^(?:i )?(?:cant|cannot|can not) sleep(?: what (?:should|can|do) i do)?$','u').test(line))return {about:'self',kind:'awake'};
    if(new RegExp('^(?:.{0,20} )?(?:kantalo|bore|bor|કંટાળો|बोर)(?: [\\p{L}\\p{M}]+){0,3} '+lost+'$|^(?:i am|im) bored(?: what (?:should|can|do) i do)?$','u').test(line))return {about:'now_do'};
    const body=/^(?:is my (sugar|bp|blood pressure|weight|oxygen) (?:normal|ok|okay|fine|high|low|going up|going down)|(?:maru |maro |mera |mari |મારું |मेरा )?(sugar|bp|vajan|weight|wajan|સુગર|બીપી|વજન|शुगर|बीपी|वज़न|वजन) (?:normal|barabar|vadhyu|vadhi gayu|vadhe|ghatyu|badha|badh raha|વધ્યું|ઘટ્યું|બરાબર|बढ़ा|घटा|ठीक)(?: (?:che|hai|છે|है))?(?: ke (?:ghatyu|nahi|vadhyu)| કે (?:ઘટ્યું|નહીં|વધ્યું)| या (?:घटा|नहीं)| ya (?:ghata|nahi))?)$/u.exec(line);
    if(body&&(body[1]||/ (?:ke|ya|કે|या) /u.test(line)||/\?/.test(said))){const name=body[1]||body[2];return {about:'reading',kind:/sugar|સુગર|शुगर/u.test(name)?'sugar':/bp|pressure|બીપી|बीपी/u.test(name)?'pressure':/oxygen/.test(name)?'oxygen':'weight'}}
    const rest=/^(?:ghar ?ma )?([\p{L}\p{M}]{2,20}(?: [\p{L}\p{M}]{2,20})?) (?:ket?l[aiou]|kitn[aei]|કેટલું|કેટલી|કેટલા|कितना|कितनी) (?:baki|baaki|bachyu|bachi|bacha|bachi|બાકી|બચ્યું|बाकी|बचा|बची)(?: (?:che|chhe|hai|છે|है))?$/u.exec(line);
    if(rest&&!has(line,'bills?|paisa|paise|rupiya|rupaye|udhar|exams?|'+WORK+'|divas|din|pagar|class|habits?|syllabus|time|samay|money|months?|marks|attendance|loan|emi|rent|khata|account|mare|maro|maru|પૈસા|રૂપિયા|દિવસ|ઉધાર|पैसे|रुपये|दिन|उधार'))return {about:'coming',kind:'supply',words:rest[1].split(' ')};
    const price=/^([\p{L}\p{M}]{2,20}) (?:ket?l[aiou]|kitne) (?:nu|ka|na) (?:aave|aata|aavta) (?:che|hai)$/u.exec(line);if(price)return {about:'daily',words:[price[1]]};
    const part=/^(?:(aaje|aaj|aje|kaa?le|kal|આજે|કાલે|आज|कल) )?(?:savare|sanje|bapore|ra+te|ra+tre|subah|shaam|sham|dopahar|raat|ko|સવારે|સાંજે|બપોરે|રાત્રે|सुबह|शाम|दोपहर|रात)(?: ko| को)? (?:mare |maru |mujhe )?(?:shu|su|shun|kya|શું|क्या)(?: (?:kaam|kam|plan|karvanu|karna|કામ))* (?:che|chhe|hai|છે|है)$|^what (?:is|do i have) (?:on |planned )?(this|tomorrow|today) (?:morning|afternoon|evening|night)$/u.exec(line);
    if(part)return {about:'day',from:/^(?:ka|tom|કાલે|कल)/u.test(part[1]||part[2]||'')?shift(today,1):today};
    // "Library ni book kyare return karvani che?" has a day of its own among the tasks.
    const back=/^(?:when (?:do i (?:have to |need to )?|should i )(?:return|submit|renew|give back|hand in) (.{3,40})|(.{3,40}?) (?:kyare|kab|ક્યારે|कब) (?:pachh?i |pachh?o |pachh?u |return |submit |jama |renew |wapas |vapas |પાછી |પાછો |પાછું |જમા |वापस |जमा )(?:aapv\p{L}*|apv\p{L}*|karv\p{L}*|karn[aei]|den[aei]|આપવ[\p{L}\p{M}]*|કરવ[\p{L}\p{M}]*|करन[\p{M}]*|देन[\p{M}]*)(?: (?:che|chhe|hai|છે|है))?)$/u.exec(line);
    if(back){const words=(back[1]||back[2]).split(' ').map(word=>word.replace(/(?<=[\p{L}\p{M}]{3})(?:ની|નો|નું|ના)$/u,'')).filter(word=>!whole(IS).test(word));if(words.length&&words.length<4)return {about:'coming',kind:'plan',words}}
    const any=/^(?:do i have|have i got|is there) (?:anything|something|any plans|plans|any work)(?: (?:on|for))? (.{3,24})$/u.exec(line);if(any&&parse){const got=parse('dentist '+any[1],now);if(got?.day&&!got.clock&&/^dentist$/iu.test(got.title.trim()))return {about:'day',from:got.day}}
    if(/^(?:mare|mujhe|મારે|मुझे) (?:kone|kise|kisko|કોને|किसे|किसको) (?:phone|call|ફોન|फ़ोन|फोन|कॉल) (?:karvo|karvu|karna|કરવો|करना)(?: (?:joie|joiye|chahiye|che|hai|જોઈએ|છે|चाहिए|है))*$/u.test(line))return {about:'talked',words:[]};
    // "20 January e kayo var che?" The day is worked out here, and how far it is comes with it.
    const which=/^(?:(?:what|which) (?:day|weekday)(?: of the week)? (?:is|was|falls on|will be)(?: it)?(?: on)? (.{3,30})|(.{3,30}?) (?:is|falls on|was) (?:what|which) (?:day|weekday)|(.{3,30}?)(?: (?:e|ae|ne|na|ko|no|को)| ?(?:એ|ને|ના))? (?:kay[oa]|kyo|kayo che|kaun ?sa|kaunsa|kon ?sa|shu|su|શું|કયા|કયો|કોનસા|कौन ?सा) (?:vaare?|var|din|divas|વારે?|વાર|દિવસ|दिन|वार)(?: (?:che|chhe|hato|hashe|hai|tha|hoga|aave|aavshe|padta|छ|છે|હતો|હશે|આવે|है|था|होगा))*|(?:how many days (?:until|till|to|left until|left for|left to)) (.{3,30})|(.{3,30}?)(?: ?(?:ne|na|ma|ko|ke|mein|ને|માં|को|में))? (?:ket?la divas|kitne din|કેટલા દિવસ|कितने दिन) ?(?:baki|baaki|che|rahya|bache|reh gaye|બાકી|છે|રહ્યા|बाकी|बचे|है|हैं| )*)$/u.exec(line);
    if(which&&parse){const words=which.slice(1).find(Boolean),year=/(?:^| )(19\d\d|20\d\d)$/.exec(words),got=parse('dentist '+words.replace(/ (?:19|20)\d\d$/,''),now);if(got?.day&&!got.clock&&/^dentist$/iu.test(got.title.trim())&&(/\d/.test(words)||/^(?:kale|kaale|kal|tomorrow|aavti ?kale|parmdivse|parso|parmdi|day after tomorrow|કાલે|આવતીકાલે|પરમદિવસે|परसों|कल)$/u.test(words))){const day=year?year[1]+got.day.slice(4):got.day;if(!Number.isNaN(Date.parse(day))&&new Date(day+'T00:00Z').toISOString().slice(0,10)===day)return {about:'weekday',day}}}
    return null;
  }
  /** Where the answer opens: the page, or nothing for what needs no page. */
  const PLACE={learnt:['nights','Study time'],doses:['reminders','Reminders'],pick:null,week:['calendar','Calendar'],cook:['food','Food'],study:['exams','Exams'],felt:['checkins','Check-ins'],story:['stories','Stories'],fact:['body','Health'],wake:['reminders','Reminders'],listed:['bring','To bring'],did:['week','Your week'],person:['people','Your people'],habits:['habits','Habits'],self:null,line:null,weekday:['calendar','Calendar']},HERE=['self','line','weekday','pick'];
  const TELL={
    who:['I am Swasthi. I remember for you, and I care how you are.',['I am an app, not a person. The people who love you know you better than I do.'],[['/chat','Talk with Swasthi']]],
    data:['No one else who uses Swasthi can see what you write. Your family sees only what you choose to show.',['It is kept on Swasthi’s server, so you find it on every phone.','What you say in Chat goes to Google’s Gemini, because it writes the reply. Your journal and health numbers are not given to it on their own.','You can take it all with you, or delete it, whenever you like.'],[['/privacy','Read the promises']]],
    remove:['Open Account and choose “Delete account”. Everything you wrote here is removed, and it cannot be undone.',['Take your file with you first, if you may want it one day.'],[['/api/export-data','Take it all with you'],['account','Open Account']]],
    take:['One file holds everything you have written here.',['It is on the Account page too.'],[['/api/export-data','Take it all with you']]],
    free:['Everything in Swasthi is free now.',['No card is asked for.'],[]],
    doctor:['No. I never name an illness, and I never change a medicine.',['I keep your numbers and your questions ready for the doctor.','If someone is in danger now, call 112.'],[['tel:112','Call 112']]],
    away:['To open a page, the internet is needed. What you tell me without it stays on this phone, and is kept when the internet is back.',[],[]],
  };
  Object.assign(TELL,{
    sky:['I cannot see the sky from here.',['The India Meteorological Department gives the weather of every district, free.'],[['https://mausam.imd.gov.in','Weather from the department']]],
    awake:['Do not fight for sleep. Get up, sit where the light is low, and go back when your eyes are heavy.',['Keep the phone and the clock out of sight.','Breathe out longer than you breathe in, ten times.','If many nights are like this, tell a doctor.'],[['healer','Open Care']]],
  });
  const MOODS=['Very low','A bit low','Okay','Good','Great'];
  /** k: the small tools of answers.js, so that dates and amounts are said in one way everywhere. */
  function told(ask,got,k){
    const {t,fill,number,date,away,long}=k,items=got.items||[],first=items[0],clock=time=>window.SaathiClock.say('2024-01-01T'+time+':00Z',{hour:'numeric',minute:'2-digit'},'UTC'),list=words=>new Intl.ListFormat((document.documentElement.lang||'en')+'-IN',{style:'long',type:'conjunction'}).format(words);
    if(ask.about==='self'){const [line,more,doors]=TELL[ask.kind];return {found:true,line:t(line),more:more.map(one=>t(one)),doors:doors.map(([to,label])=>[to,t(label)])}}
    if(ask.about==='line')return {found:true,line:ask.number+': '+t(LINES[ask.number])+'.',more:[],doors:[['tel:'+ask.number,fill('Call {name}',{name:ask.number})]]};
    if(ask.about==='weekday'){const today=window.SaathiClock.date(),days=Math.round((Date.parse(ask.day)-Date.parse(today))/864e5);return {found:true,day:days>=0?ask.day:'',line:date(ask.day,ask.day.slice(0,4)!==today.slice(0,4))+'.',more:[days<0?fill('{count} days ago',{count:number(-days)}):away(days)]}}
    if(ask.about==='week'){
      const late=(got.late||[]).map(one=>one.title+': '+away(one.days)),when=t(ask.when);
      if(!items.length)return {found:true,line:fill(ask.kind==='due'?'{when}: nothing has to be done by a date.':'{when}: nothing is planned. The days are yours.',{when}),more:late};
      const days=new Map();for(const one of items)days.set(one.day,[...days.get(one.day)||[],(one.time?clock(one.time)+' ':'')+(one.kind==='birthday'?fill('{title}’s birthday',{title:one.title}):one.title)]);
      const more=[...days].map(([day,titles])=>date(day)+': '+(titles.length>5?titles.slice(0,4).join(', ')+'. '+fill('And {count} more',{count:number(titles.length-4)})+'.':list(titles))),many=items.length+(got.more||0);
      return {found:true,line:fill(many===1?'{when}: 1 thing is planned.':'{when}: {count} things are planned.',{when,count:number(many)}),more:[...late,...more.slice(0,8)]};
    }
    if(ask.about==='cook'){
      if(!first)return {found:true,line:t('I do not know yet what is cooked in your home.'),more:[t('Write a few dishes once on the Food page. Then I can tell you every day what has not been made for long.')]};
      const rested=one=>one.days===null?t('You have not said yet when it was last made.'):one.days<1?t('It was made today.'):one.days===1?t('It was made yesterday.'):fill('It was last made {count} days ago.',{count:number(one.days)});
      return {found:true,line:fill('How about {title}?',{title:first.title}),more:[rested(first),...(first.needs.length?[fill('It needs {things}.',{things:list(first.needs)})]:[]),...(items.length>1?[fill('Or {titles}.',{titles:list(items.slice(1).map(one=>one.title))})]:[])]};
    }
    if(ask.about==='study'){
      if(got.task)return {found:true,line:fill('Begin with this: {title}.',{title:got.task}),more:[...(first?[fill('{title} is on {day}.',{title:first.title,day:date(first.day)})+' '+away(first.days)+'.']:[]),t('Ten minutes are enough to begin. Say “timer 10 minute” and I will light a candle.')]};
      if(first)return {found:true,line:fill('Begin with {title}. It comes first, on {day}.',{title:first.title,day:date(first.day)}),more:[away(first.days)+'.',...items.slice(1).map(one=>one.title+': '+date(one.day)),t('Ten minutes are enough to begin. Say “timer 10 minute” and I will light a candle.')]};
      return {found:true,line:t('No exam is written here.'),more:[t('Then read what you like best. That is never wasted.')]};
    }
    if(ask.about==='felt'){
      if(!first)return {found:true,line:t(ask.from===ask.to?'Nothing is written about how you were that day.':'Nothing is written about how you were in these days.'),more:[t('Tell me now, in one word. I will keep it.')]};
      const mood=one=>t(MOODS[one.mood-1]),low=items.filter(one=>one.mood<=2).length,say=one=>date(one.day)+': '+mood(one),notes=items.filter(one=>one.note).slice(0,2).map(one=>'“'+one.note+'”');
      const heavy=low>=3&&low*2>=items.length;
      return {found:true,line:items.length===1?say(first)+'.':heavy?t('These days have been heavy for you.'):fill(low?'Some days were low, and {count} were not.':'You have been all right on {count} days.',{count:number(items.length-low)}),more:[...(heavy?[t('You do not have to carry it alone. At 14416 a trained person listens, free, day and night.')]:[]),...(items.length>1?items.map(say):[])],quiet:notes,...(heavy?{doors:[['tel:14416',fill('Call {name}',{name:'14416'})]]}:{})};
    }
    if(ask.about==='story')return first?{found:true,line:fill('{name} told you this, on {day}.',{name:first.who,day:date(first.day,true)}),more:[first.title,...items.slice(1).map(one=>date(one.day)+': '+one.title)]}:{found:false,line:'',more:[]};
    if(ask.about==='fact'){
      const name=t({blood:'Blood group',allergies:'Allergies',medicines:'Medicines',conditions:'Conditions'}[ask.kind]);
      return got.words?{found:true,line:name+': '+got.words,more:[]}:{found:true,line:fill('{name}: not written here yet.',{name}),more:[],tries:[{blood:'My blood group is B+',allergies:'I am allergic to peanuts',medicines:'My medicine is Metformin',conditions:'I have asthma'}[ask.kind]].map(one=>t(one))};
    }
    if(ask.about==='wake'){
      const one=got.wake,next=got.first;
      return {found:true,line:one?fill('I will remind you at {time}, {day}.',{time:clock(one.time),day:date(one.day)}):t('No hour is set for waking.'),more:[...(next?[fill('The first thing tomorrow is {title}, at {time}.',{title:next.title,time:clock(next.time)})]:[t('Nothing with an hour is waiting tomorrow morning.')]),...(got.usual?[fill('You usually sleep {time}.',{time:long(got.usual)})]:[])],tries:one?[]:[t('Wake me at 5')]};
    }
    if(ask.about==='did'){
      const done=got.done,open=got.open,today=done&&!done.days,at=one=>date(one.day)+'. '+(one.days===1?t('Yesterday'):fill('{count} days ago',{count:number(one.days)}));
      // A second dose can harm. Only what is written is told, and the strip is a better witness than either of us.
      if(ask.kind==='dose')return {found:true,line:today?fill('It is written that this was done today: {title}.',{title:done.title}):t('It is not written here that you took it today.'),more:[...(done&&!today?[fill('The last time was {day}.',{day:date(done.day)})]:[]),t('Look at the strip and count what is left. If you are not sure, ask a doctor or a chemist before you take one more.')]};
      if(today)return {found:true,line:fill('Yes. {title}, today.',{title:done.title}),more:[]};
      if(open&&(open.late||!(done&&done.days<=20)))return {found:true,line:fill('Not yet, by what is written. {title} is still waiting.',{title:open.title}),more:[...(open.day?[date(open.day)]:[]),...(done?[fill('The last time was {day}.',{day:date(done.day)})]:[])]};
      if(done)return {found:true,line:done.title+': '+at(done)+'.',more:open&&open.day?[fill('The next one is on {day}.',{day:date(open.day)})]:[t('Nothing is written for today.')]};
      return {found:true,line:t('Nothing is written about this.'),more:[t('When you do something, tell me. Then I can answer when you ask.')]};
    }
    if(ask.about==='person'){
      const lines=Object.entries({talked:got.talked,coming:got.coming,owed:got.owed,gift:got.gift}).filter(([,one])=>one.items.length).map(([about,one])=>[about,k.told({about,kind:one.kind,words:ask.words},{about,...one})]),kin=got.kin?[fill('What is written of {name}’s health is on the Family health page.',{name:got.kin})]:[];
      const name=got.talked.items[0]?.title||got.kin||got.gift.items[0]?.title||got.owed.items[0]?.title;if(!name)return {found:false,line:'',more:[]};
      return {found:true,line:name+'.',more:[...lines.flatMap(([,one])=>[one.line]),...kin],call:lines.find(([about])=>about==='talked')?.[1].call};
    }
    if(ask.about==='learnt'){
      const time=minutes=>minutes>=60?long(minutes):fill(minutes===1?'1 minute':'{count} minutes',{count:number(minutes)}),when=t(ask.when),subject=(ask.words||[]).join(' '),done=first?[fill('Finished: {titles}.',{titles:list(items.map(one=>one.title))})]:[];
      if(!got.minutes)return {found:true,line:fill('{when}: no study time is written yet.',{when}),more:[...done,t('That is no judgement. Ten minutes now is a good beginning.')],tries:[t('I studied physics for 2 hours')]};
      return {found:true,line:subject?fill('{when}: {time} of {subject}.',{when,time:time(got.minutes),subject:subject[0].toLocaleUpperCase()+subject.slice(1)}):fill('{when}: {time} with your books.',{when,time:time(got.minutes)}),more:[...(got.subjects||[]).map(one=>one.name+': '+time(one.minutes)),...done]};
    }
    if(ask.about==='pick')return {found:true,line:t('I cannot choose a medicine for you. A chemist or a doctor can.'),more:[t('Tell them your age, what else you take, and since when it hurts.')],doors:[['healer','Open Care']]};
    if(ask.about==='doses'){
      const rows=items.map(one=>(one.time?clock(one.time)+', ':'')+one.title);
      // It reads back what the person wrote. It never says what ought to be taken, or that something was missed.
      return first?{found:true,line:items.length===1?fill('You have written 1 medicine reminder for today: {title}.',{title:rows[0]}):fill('You have written {count} medicine reminders for today.',{count:number(items.length)}),more:[...(items.length>1?rows:[]),t('This is what you wrote. The doctor’s paper is always the one to follow.')]}:{found:true,line:t('No medicine reminder is written for today.'),more:[t('Read the doctor’s paper, then tell me the name and the hour.')],tries:[t('BP tablet every day at 9 am')]};
    }
    if(ask.about==='habits'){
      const left=items.filter(one=>!one.done),done=items.length-left.length;if(!first)return {found:true,line:t('No habit is written here yet.'),more:[]};
      return {found:true,line:left.length?fill('Still to do today: {titles}.',{titles:list(left.map(one=>one.title))}):t('Everything is done for today.'),more:done&&left.length?[fill('{done} of {all} are done.',{done:number(done),all:number(items.length)})]:[]};
    }
    if(ask.about==='listed'){const thing=ask.words.join(' ');return first?{found:true,line:fill('Yes. {title} is on your list.',{title:first.title}),more:items.slice(1).map(one=>one.title)}:{found:true,line:fill('No, {thing} is not on your list.',{thing}),more:[],tries:[fill('Bring {thing}',{thing})]}}
    return null;
  }
  const api={asked,told,PLACE,HERE};
  if(typeof module!=='undefined')module.exports=api;else window.SwasthiEveryday=api;
})();
