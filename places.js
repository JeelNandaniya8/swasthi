/* The names of every place, the way people say them, and the way there.
   "Bills kholo" opens Bills, and "akshar mota karo" makes the letters larger. All of it is understood on this device. */
(function(){
  'use strict';
  // view: [its name, other words for it]. Each word is a whole answer to "what do you want to open?".
  const PLACES={
    overview:['Today','home screen|aaj nu page|aajnu|આજ|आज'],
    tasks:['Planner','tasks|task|to do|todo|to do list|kaam|kam|kaam ni yadi|yojana|plan|કામ|યોજના|કામની યાદી|काम|योजना|काम की सूची'],
    trips:['Journeys','trips|trip|journey|travel|musafari|pravas|yatra|tickets|મુસાફરી|પ્રવાસ|ટિકિટ|यात्रा|यात्राएँ|सफ़र|टिकट'],
    calendar:['Calendar','calender|month|mahino|tarikh|tithi|panchang|festivals|tahevar|કેલેન્ડર|તિથિ|પંચાંગ|તહેવાર|कैलेंडर|तिथि|पंचांग|त्योहार'],
    week:['Your week','week|my week|athvadiyu|hafta|અઠવાડિયું|તમારું અઠવાડિયું|हफ़्ता|सप्ताह'],
    meetings:['Meetings','meeting|mulakat|appointments|appointment|મુલાકાત|મુલાકાતો|મીટિંગ|मुलाकात|मुलाकातें|मीटिंग'],
    reminders:['Reminders','reminder|alarm|alarms|yaad|રીમાઇન્ડર|રીમાઇન્ડર્સ|રિમાઇન્ડર|એલાર્મ|रिमाइंडर|अलार्म'],
    habits:['Habits','habit|aadat|aadato|tev|water|pani|આદત|આદતો|ટેવ|પાણી|आदत|आदतें|पानी'],
    body:['Health','body|tabiyat|doctor|medical|medicine|medicines|dava|davao|bp|sugar|weight|vajan|report|reports|તબિયત|ડૉક્ટર|ડોક્ટર|દવા|દવાઓ|વજન|सेहत|डॉक्टर|दवा|दवाई|दवाइयाँ|वज़न|तबीयत'],
    pegs:['Who has what','lent things|borrowed things|who has what|aapeli vastu|lidheli vastu|vastuo|repair|laundry|dhobi|library|આપેલી વસ્તુ|લીધેલી વસ્તુ|રિપેર|ધોબી|उधार की चीज़ें|मरम्मत|धोबी'],
    nights:['Study time','study time|study hours|reading time|vanchvano samay|bhanvano samay|vanchan|વાંચવાનો સમય|વાંચન|पढ़ाई का समय|पढ़ाई'],
    balance:['Balance','life balance|balance of my life|work life balance|jivan nu balance|jeevan nu balance|jindagi nu balance|santulan|mobile of my life|સંતુલન|જીવનનું સંતુલન|संतुलन|जीवन का संतुलन|zindagi ka balance'],
    moves:['Movement','movement|walk|walks|walking|running|exercise|kasrat|fitness|chalva|chalvanu|workout|ચાલવું|કસરત|વ્યાયામ|चलना|कसरत|व्यायाम'],
    sleep:['Sleep','ungh|oongh|neend|nind|ઊંઘ|ઉંઘ|नींद'],
    healer:['Care','calm|breathing|breathe|rest|aaram|shanti|shwas|sukhakari|સુખાકારી|આરામ|શાંતિ|શ્વાસ|आराम|शांति|साँस|ख़याल और सुकून'],
    checkins:['Check-ins','check in|checkin|checkins|mood|man|mind|મન|મૂડ|ચેક-ઇન|मन|मूड|चेक-इन'],
    journal:['Journal','diary|dairy|rojnishi|daily page|ડાયરી|રોજનીશી|જર્નલ|डायरी|जर्नल'],
    cycle:['Cycle','period|periods|masik|menstrual cycle|menstruation|mahwari|માસિક|પિરિયડ|પીરિયડ|मासिक|माहवारी|पीरियड'],
    kin:['Family health','family health|ghar ni tabiyat|gharni tabiyat|dadi ni tabiyat|baby|vaccine|vaccines|vaccination|rasi|rasikaran|tikakaran|ઘરની તબિયત|રસી|રસીકરણ|घर की सेहत|टीका|टीकाकरण'],
    moments:['Good moments','moments|good moment|sari kshano|yaado|memories|સારી ક્ષણો|યાદો|अच्छे पल|यादें'],
    people:['Your people','people|my people|contacts|contact|family and friends|friends|loko|mitro|dosto|birthdays|janmdivas|લોકો|તમારા લોકો|મિત્રો|જન્મદિવસ|आपके लोग|लोग|दोस्त|जन्मदिन'],
    stories:['Stories','story|vato|varta|kisse|વાતો|વાર્તા|किस्से|कहानियाँ'],
    family:['Family','parivar|ghar na loko|પરિવાર|परिवार'],
    gifts:['Gift book','gifts|gift|vyavhar|vahevar|chandlo|shagun|shadi|lagan|વ્યવહાર|ચાંદલો|शगुन'],
    home:['Home','ghar|things|where things are|service|warranty|vastuo|ઘર|વસ્તુઓ|વોરંટી|घर|चीज़ें|वारंटी'],
    food:['Food','khavanu|khava nu|khana|khane|bhojan|jamvanu|rasoi|meals|menu|ભોજન|ખાવાનું|જમવાનું|રસોઈ|खाना|भोजन|रसोई'],
    bring:['To bring','shopping|shopping list|kharidi|lavvanu|lavanu|bazaar|bazar|market|લાવવાનું|ખરીદી|બજાર|लाना है|ख़रीदारी|बाज़ार'],
    supplies:['What runs out','supplies|kirana|grocery|groceries|kariyanu|ration|gas|khutse|શું ખૂટશે|કરિયાણું|રાશન|किराना|राशन|क्या ख़त्म होगा'],
    daily:['Comes every day','milk|dudh|doodh|newspaper|chhapu|maid|kamvali|bai|રોજ આવે|દૂધ|છાપું|रोज़ आता है|दूध|अख़बार'],
    keys:['Keys for home','ghar ni chavi|ghar ni chavio|passwords|insurance|vimo|documents|papers|kagal|kagaliya|nominee|ઘરની ચાવીઓ|વીમો|કાગળ|કાગળિયાં|દસ્તાવેજ|घर की चाबियाँ|बीमा|काग़ज़|दस्तावेज़'],
    urgent:['Urgent help','help|emergency|sos|police|ambulance|fraud|madad|તાત્કાલિક મદદ|મદદ|ઇમરજન્સી|મુશ્કેલી|तुरंत मदद|मदद|इमरजेंसी'],
    real:['Is it real?','is it real|scam|fake|fake message|sachu ke khotu|આ સાચું છે|छल|क्या यह सच है|ठगी'],
    money:['Money','paisa|paise|kharch|kharcho|spending|expenses|expense|budget|hisab|hisaab|pagar|salary|પૈસા|ખર્ચ|ખર્ચો|હિસાબ|પગાર|पैसे|पैसा|ख़र्च|खर्च|हिसाब|तनख़्वाह'],
    bills:['Bills','bill|light bill|rent|bhadu|emi|recharge|hapta|બિલ|ભાડું|હપ્તા|बिल|किराया|किस्त'],
    debts:['Lent and borrowed','debts|udhar|udhaar|uchina|len den|levad devad|loan|ઉધાર|લેવડ દેવડ|उधार|लेन देन'],
    someday:['Someday','movies|movie|films|watch list|watchlist|bucket list|books|kyarek|ક્યારેક|ફિલ્મો|कभी|फ़िल्में'],
    dreams:['Dreams','dream|savings|saving|bachat|sapna|goals|goal|સપનાં|સપના|બચત|सपने|बचत'],
    study:['Study','revision|bhantar|bhanvanu|padhai|abhyas|flashcards|અભ્યાસ|ભણતર|पढ़ाई'],
    classes:['Classes','class|time table|timetable|attendance|hajri|college|school|ક્લાસ|ટાઇમટેબલ|હાજરી|क्लास|टाइमटेबल|हाज़िरी'],
    exams:['Exams','exam|pariksha|પરીક્ષા|परीक्षा'],
    results:['Results','result|marks|parinam|cgpa|પરિણામ|માર્ક્સ|परिणाम|नतीजे|अंक'],
    applications:['Applications','application|job|jobs|naukri|nokri|arji|internship|scholarship|admission|અરજી|અરજીઓ|નોકરી|आवेदन|नौकरी'],
    mocktests:['Mock tests','mock test|practice test|test series|quiz|મોક ટેસ્ટ|मॉक टेस्ट'],
    mindmaps:['Mind maps','mind map|mindmap|mindmaps|માઇન્ડમેપ|માઇન્ડમેપ્સ|माइंड मैप|माइंड मैप्स'],
    memory:['Memory','what you know|what you know about me|મેમરી|मेमोरी'],
    account:['Account','settings|setting|profile|my account|login|language|bhasha|password|notifications|notification|lock|સેટિંગ|સેટિંગ્સ|એકાઉન્ટ|ભાષા|પાસવર્ડ|सेटिंग|सेटिंग्स|खाता|भाषा|पासवर्ड'],
  };
  // The dot under a letter is written in many ways, and a phone may leave it out.
  const clean=text=>String(text||'').normalize('NFD').replace(/\u093c/g,'').normalize('NFC').toLocaleLowerCase().replace(/[’']s(?= |$)/g,'').replace(/[“”"‘’'.,!?।:]+/g,' ').replace(/\s+/g,' ').trim();
  const BY=new Map();for(const [view,[name,words]] of Object.entries(PLACES))for(const word of [name,...words.split('|')])if(!BY.has(clean(word)))BY.set(clean(word),view);
  const PART={password:'you',પાસવર્ડ:'you',पासवर्ड:'you',lock:'keeps',notifications:'voice',notification:'voice'};
  const OPEN='(?:kholo|khol|kholi (?:do|de|aapo|aap|nakho)|khol (?:do|de|dijiye)|kholiye|open karo?|open kar do|batavo|batav|batavi (?:do|de)|batao|bata do|bataiye|dikhao|dikha (?:do|de)|dikhaiye|dekhao|joi e|jova (?:do|che)|jovu che|jovi che|jovo che|dekhna (?:hai|he)|dekhni hai|ખોલો|ખોલ|ખોલી (?:દો|આપો)|બતાવો|બતાવ|દેખાડો|જોવું છે|જોવી છે|જોવા છે|खोलो|खोल दो|खोलें|खोलिए|दिखाओ|दिखा दो|दिखाएँ|दिखाइए|देखना है|देखनी है)';
  const FIRST=new RegExp('^(?:(?:please|swasthi|hey swasthi|can you|mane|muje|mujhe|maru|mara|mari|maro|mera|mere|meri|મને|મારું|મારા|મારી|મારો|मुझे|मेरा|मेरे|मेरी) )*(?:open|show(?: me)?|go to|take me to|bring up) (?:(?:the|my|up) )*(.+?)(?: (?:page|screen|section|list|please))*$','u');
  const LAST=new RegExp('^(?:(?:please|swasthi|hey swasthi|mane|muje|mujhe|maru|mara|mari|maro|mera|mere|meri|my|મને|મારું|મારા|મારી|મારો|मुझे|मेरा|मेरे|मेरी) )*(.+?)(?: (?:nu|no|ni|na|ka|ki|ke|વાળું|નું|નો|ની|ના|का|की|के))?(?: (?:page|pages|panu|section|screen|list|yadi|પાનું|પેજ|યાદી|पन्ना|पेज|सूची))?(?: (?:ma|par|pe|mein|me|માં|પર|में|पर))? (?:'+OPEN+'|(?:jao|lai jao|le jao|le chalo|lai ja|chalo|જાઓ|લઈ જાઓ|जाओ|ले चलो))(?: (?:ne|na|please|ને))?$','u');
  const WHERE=/^(.+?)(?: (?:nu|no|ni|na|ka|ki|ke|નું|નો|ની|ના|का|की|के))?(?: (?:page|panu|પાનું|પેજ|पेज|पन्ना) (?:kya+n? (?:che|chhe)|kaha+n? (?:hai|he)|ક્યાં છે|कहाँ है|कहां है)| (?:kya+n?|kaha+n?|ક્યાં|कहाँ|कहां) (?:lakh[vua]\p{L}*|lakhay|joi shakay|joi saku|jova mal(?:se|e)|likh\p{L}*|dikhe\p{L}*|milega|લખ[\p{L}\p{M}]*|જોવા મળ[\p{L}\p{M}]*|लिख[\p{L}\p{M}]*|मिलेगा|दिखेगा)(?: (?:che|hai|he|છે|है))?)$/u;
  const SETTINGS=/^(?:settings?|સેટિંગ્?સ?|सेटिंग्?स?) (?:kya+n? (?:che|chhe)|kaha+n? (?:hai|he)|ક્યાં છે|कहाँ है|कहां है)$|^where (?:is|are) (?:the |my )?settings?$/u;
  const LETTERS='(?:akshar|akshro|aksharo|letters?|text|words|fonts?|font size|text size|lakhan|lakhelu|અક્ષર|અક્ષરો|લખાણ|अक्षर|लिखावट)',DO='(?: (?:karo|kar|kari do|kar do|kari de|kari aapo|rakho|joie|joie che|chahiye|please|કરો|કરી દો|રાખો|જોઈએ|જોઈએ છે|करो|कर दो|रखो|चाहिए))';
  const BIG='(?:mot[aiou]|bigger|larger|big|large|bad[aei]|bade|મોટા|મોટું|મોટો|बड़े|बड़ा)',SMALL='(?:nan[aiou]|small|smaller|normal|chhot[aei]|chot[aei]|pehla jeva|સામાન્ય|નાના|નાનું|छोटे|छोटा|सामान्य)';
  const SET=[
    [new RegExp('^(?:mara |mere |the |my )*'+LETTERS+'(?: (?:thoda|vadhare|bahu|bau|bov|thode|aur|too|very|so|are|is|થોડા|વધારે|બહુ|थोड़े|और|बहुत))* (?:'+SMALL+'(?: (?:che|chhe|lage che|pade che|hai|lagte hain|છે|લાગે છે|પડે છે|है|हैं|लगते हैं))|too small|so small|very small|small|(?:dekhata|vanchata|vanchay|dikhte|dikhta|દેખાતા|વંચાતા|दिखते) (?:nathi|nahi|nahin|nai|નથી|नहीं)(?: hai)?)$|^i can(?:not|t| t) (?:read|see) (?:this|the (?:letters|words|text)|it)$','u'),'large',true],
    [new RegExp('^(?:mara |mere )?'+LETTERS+'(?: (?:thoda|vadhare|haji|thode|aur|થોડા|વધારે|હજી|थोड़े|और))* '+BIG+DO+'?$|^(?:make |show )?(?:the |my )*(?:(?:'+LETTERS+') (?:bigger|larger|big|large)|(?:bigger|larger|large|big|mota) '+LETTERS+DO+'?)$|^(?:મોટા અક્ષર(?:ો)?|बड़े अक्षर)'+DO+'?$','u'),'large',true],
    [new RegExp('^'+LETTERS+'(?: (?:thoda|pachha|pacha|thode|થોડા|પાછા|थोड़े))* '+SMALL+DO+'$|^(?:make |show )?(?:the |my )*(?:'+LETTERS+' (?:smaller|small|normal)|(?:smaller|normal|standard) '+LETTERS+')$','u'),'large',false],
    [/^(?:turn on |use |switch to |put on )?(?:dark|night) (?:mode|theme|screen)(?: (?:on|karo|kar do|kari do|chalu karo|rakho|lagao))?$|^screen (?:dark|kali|andhari) (?:karo|kari do|kar do)$|^(?:ડાર્ક મોડ|डार्क मोड)(?: (?:કરો|ચાલુ કરો|રાખો|करो|चालू करो|लगाओ))?$|^turn off light mode$|^light (?:mode|theme) (?:bandh|off|band)(?: (?:karo|kar do|kari do))?$/u,'theme','dark'],
    [/^(?:turn on |use |switch to |put on )?(?:light|day) (?:mode|theme|screen)(?: (?:on|karo|kar do|kari do|chalu karo|rakho|lagao))?$|^(?:લાઇટ મોડ|लाइट मोड)(?: (?:કરો|ચાલુ કરો|રાખો|करो|चालू करो|लगाओ))?$|^turn off dark mode$|^dark (?:mode|theme) (?:bandh|off|band)(?: (?:karo|kar do|kari do))?$/u,'theme','light'],
    [/^(?:turn off|stop|close|leave) (?:the )?simple (?:view|mode)$|^(?:simple (?:view|mode)|saral dekhav|સરળ દેખાવ|सरल रूप) (?:bandh|band|off|kadhi nakho|hatao|બંધ|बंद|हटाओ)(?: (?:karo|kari do|kar do|કરો|કરી દો|करो|कर दो))?$/u,'simple',false],
    [/^(?:turn on |use |switch to |open )?(?:the )?simple (?:view|mode)(?: (?:on|karo|kar do|kari do|chalu karo|rakho))?$|^(?:saral dekhav|સરળ દેખાવ|सरल रूप)(?: (?:karo|rakho|chalu karo|કરો|રાખો|ચાલુ કરો|करो|रखो|चालू करो))?$/u,'simple',true],
  ];
  const TONGUE={gu:'gujarati|gujrati|ગુજરાતી|गुजराती',hi:'hindi|હિન્દી|હિંદી|हिन्दी|हिंदी',en:'english|angreji|angrezi|inglish|અંગ્રેજી|ઇંગ્લિશ|अंग्रेज़ी|अंग्रेजी|इंग्लिश'};
  for(const [code,words] of Object.entries(TONGUE)){
    const w='(?:'+words.normalize('NFD').replace(/\u093c/g,'').normalize('NFC')+')';
    SET.push([new RegExp('^(?:mane |mujhe |મને |मुझे |aa |swasthi |badhu |બધું |सब )*'+w+'(?: ?(?:ma|mein|me|માં|में))(?: (?:karo|kar do|kari do|kari nakho|batavo|bataviye|batao|dikhao|rakho|joie|joie che|chahiye|bolo|vaat karo|baat karo|કરો|કરી દો|બતાવો|બોલો|રાખો|જોઈએ|જોઈએ છે|करो|कर दो|दिखाओ|बोलो|रखो|चाहिए))$|^(?:(?:app|swasthi|language|bhasha|ભાષા|भाषा|ni bhasha) )+'+w+'(?: (?:karo|kar do|kari do|rakho|કરો|રાખો|કરી દો|करो|रखो|कर दो))$|^'+w+' (?:bhasha|language|ભાષા|भाषा)(?: (?:karo|kar do|kari do|rakho|joie|chahiye|કરો|રાખો|करो|रखो))$|^(?:(?:change|switch|set)(?: the| my)?(?: app)?(?: language)?(?: in)?(?: ?to)|speak(?: in)?|talk in|show(?: it| everything)? in|use) '+w+'$','u'),'language',code]);
  }
  const ACCOUNT=[[/^(?:change (?:the |my )?(?:app )?language|(?:language|bhasha|ભાષા|भाषा) (?:bada?l\p{L}*|change|બદલ[\p{L}\p{M}]*|बदल[\p{L}\p{M}]*)(?: .{1,12})?)$/u,''],[/^(?:change (?:my )?password|(?:maro |mare |mera |મારો |મારે |मेरा )?(?:password|પાસવર્ડ|पासवर्ड) (?:bada?l\p{L}*|change|બદલ[\p{L}\p{M}]*|बदल[\p{L}\p{M}]*)(?: .{1,12})?)$/u,'you'],[/^(?:log ?out|sign out|log out|લોગઆઉટ|લૉગઆઉટ|लॉगआउट)(?: (?:me|karo|karvu che|kar do|kari do|karna hai|કરો|કરવું છે|करो|करना है))?$|^delete (?:my )?account$|^(?:maru |mera |મારું |मेरा )?(?:account|એકાઉન્ટ|अकाउंट|खाता) (?:delete|બંધ|ડિલીટ|डिलीट|बंद)(?: .{1,12})?$/u,'leave'],[/^(?:download|export) (?:all )?my data$|^(?:maro |mera |મારો |मेरा )?(?:data|ડેટા|डेटा) (?:download|export|ડાઉનલોડ|डाउनलोड)(?: .{1,12})?$/u,'keeps']];

  // The rules are read without the dot too, as the words are.
  const plain=rule=>new RegExp(rule.source.normalize('NFD').replace(/\u093c/g,'').normalize('NFC'),'u');
  for(const list of [SET,ACCOUNT])for(const one of list)one[0]=plain(one[0]);const WAYS=[FIRST,LAST,WHERE].map(plain),GEAR=plain(SETTINGS);

  // A lamp for work: "25 minute padhvu che", "timer 10 minute", "focus karvu che".
  const WORK='(?:padhvu|padhva besvu|bhanvu|bhanva besvu|vanchvu|study|focus|dhyan|revision karvu|kaam karvu|kam karvu|padhna|padhai karni|padhai|kaam karna|ભણવું|વાંચવું|કામ કરવું|ધ્યાન|पढ़ना|पढ़ाई|काम करना|ध्यान)',LONG='(\\d{1,3}|ek|adho|aadha|aadho|dodh|be|do|one|half an?|two|એક|અડધો|બે|एक|आधा|दो) ?(minutes?|mins?|min|minit|minat|kalak|kallak|ghant[ae]|hours?|hr|મિનિટ|કલાક|मिनट|घंटा|घंटे)',NUM={ek:1,one:1,'એક':1,'एक':1,be:2,do:2,two:2,'બે':2,'दो':2,adho:.5,aadha:.5,aadho:.5,'half a':.5,'half an':.5,'અડધો':.5,'आधा':.5,dodh:1.5};
  const LAMP=[new RegExp('^(?:(?:mare|mane|hu|i want to|let me|mujhe|મારે|मुझे|have|now|abhi|હવે|अब) )*(?:'+LONG+' (?:mate |sudhi |tak |ke liye |for |માટે |तक )?'+WORK+'|'+WORK+' (?:for )?'+LONG+')(?: (?:karvu|karna|karvi|karni|che|chhe|hai|karo|કરવું|છે|करना|है))*$','u'),new RegExp('^(?:start |set |put )?(?:a |an |ek )?'+LONG+' (?:no |nu |ka |નું |નો |का )?(?:timer|focus timer|ટાઇમર|टाइमर)(?: (?:muko|mukjo|karo|chalu karo|lagao|lagavo|set karo|મૂકો|ચાલુ કરો|लगाओ))?$|^(?:start |set )?(?:a )?(?:timer|focus timer|ટાઇમર|टाइमर) (?:for |of )?'+LONG+'(?: (?:no|nu|ka|muko|karo|chalu karo|lagao|lagavo|મૂકો|लगाओ))*$','u')].map(plain),
    JUST=plain(/^(?:(?:mare|mane|mujhe|i want to|have|મારે|मुझे) )*(?:focus(?: (?:karvu|karna|mode|session|time))?|dhyan thi (?:padhvu|bhanvu|kaam karvu))(?: (?:che|hai|start|chalu karo|karo|shuru karo|છે|है))*$|^(?:start|begin) (?:a )?(?:focus|study|timer)(?: session| mode)?$|^timer (?:chalu karo|muko|lagao|start)?$/u);
  function lamp(text){
    for(const rule of LAMP){const hit=rule.exec(text);if(!hit)continue;const [count,unit]=hit.slice(1).filter(Boolean),minutes=Math.round((NUM[count]??Number(count))*(/^(?:k|g|h|ક|घ)/u.test(unit)?60:1));return minutes>=1&&minutes<=120?{do:'focus',minutes}:null}
    return JUST.test(text)?{do:'focus',minutes:25}:null;
  }
  // Something to be explained belongs in the conversation. Writing and solving are left alone: they may be homework to do.
  const TEACH=[/^(?:please |swasthi )*(?:tell me|give me|write) (?:a |an )?(?:(?:good|funny|new|short) )?(?:jokes?|shayari|poem|riddle|thought|quote)(?: (?:for|about|on) .{2,60}| of the day)?$/u,/^(?:please |swasthi |mane |mujhe |મને |मुझे )*(?:tell me |give me |write )?(?:a |an |ek |koi |એક |કોઈ |एक |कोई )*(?:(?:good|funny|new|saro|sari|navo|achh?a|achh?i|સારો|સારી|अच्छा|अच्छी) )?(?:jokes?|shayari|shayri|kavita|poem|riddle|ukhanu|ukhana|paheli|suvichar|vichar|thought|quote|ટુચકો|જોક|શાયરી|કવિતા|ઉખાણું|સુવિચાર|વિચાર|चुटकुला|जोक|शायरी|कविता|पहेली|सुविचार|विचार)(?: (?:for|about|on) .{2,60}| of the day)?(?: (?:kaho|kahejo|kehjo|bolo|sambhlavo|sambhalavo|sunao|suna do|batao|aapo|કહો|બોલો|સંભળાવો|सुनाओ|सुनाइए|बताओ|बोलो))$/u,/^(?:please |swasthi )*(?:mane|mujhe|muje|mne|મને|मुझे) (?:samja+v(?:o|jo|i de|i do)?|samjha(?:o|iye|do| do)?|સમજાવ(?:ો|જો)?|समझाओ|समझा दो) .{2,120}$/u,/^(?:please |swasthi )*(?:(?:explain|teach me(?: about)?|tell me about|what is the (?:meaning|formula|definition|theory|law|difference)(?: of| for| between)?|meaning of|difference between|define|how does|how do|who (?:invented|discovered|wrote|founded|was)) .{2,120})$/u,/^(?:please |swasthi |mane |mujhe |મને |मुझे )*.{2,120} (?:samja+v(?:o|jo|sho|i de|i do)?|samjha(?:o|iye|do| do| de|na)?|સમજાવ(?:ો|જો|શો)?|समझाओ|समझा दो|समझाइए)(?: (?:ne|na|please|ને))?$/u,/^(?:mane |mujhe |મને |मुझे )?.{2,120} (?:vishe|vise|ke bare me|ke baare me|ke baare mein|વિશે|के बारे में) (?:kaho|kahe|kahejo|janavo|batavo|batao|bataiye|કહો|જણાવો|બતાવો|बताओ|बताइए)$/u,/^.{2,120} (?:arth|matlab|niyam|formula|sutra|meaning|vyakhya|definition|paribhasha|difference|tafavat|antar|fark|અર્થ|મતલબ|નિયમ|સૂત્ર|વ્યાખ્યા|તફાવત|अर्थ|मतलब|नियम|सूत्र|परिभाषा|अंतर) (?:shu|su|shun|kya|શું|क्या)(?: (?:che|chhe|hai|thay|hota hai|છે|થાય|है|होता है))?$/u,/^.{2,80} etle shu(?: (?:che|thay))?$|^.{2,80} એટલે શું(?: (?:છે|થાય))?$/u,/^.{2,120} (?:kevi rite|kai rite|kaise|કેવી રીતે|કઈ રીતે|कैसे) (?:kam kare|kaam kare|kaam karta|kaam karti|thay|bane|chale|banta|banti|hota|hoti|chalta|chalti|કામ કરે|થાય|બને|ચાલે|काम करता|काम करती|होता|होती|बनता|बनती|चलता|चलती)(?: (?:che|hai|છે|है))?$/u].map(plain),
    OWN=plain(/(?:^| )(?:my|mine|maru|maro|mari|mara|mera|meri|mere|swasthi|મારું|મારો|મારી|મારા|मेरा|मेरी|मेरे|ravi|kaka|(?:ne|ko) samj\p{L}*|ને સમજ[\p{L}\p{M}]*|को समझ[\p{L}\p{M}]*)(?= |$)|^(?:mane|mujhe) (?:koi|kon)/u);

  // "Maru athvadiyu goothvi de", "plan my week": what has no day is laid over the days that have room.
  const LAY=[/^(?:please |swasthi )*(?:plan|lay out|arrange|organi[sz]e|sort out|schedule)(?: out)? (?:my |the |this |next )*(?:week|days ahead|tasks|pending (?:tasks|work|things)|work)(?: (?:for me|please))?$/u,
    /^(?:please |swasthi |mane |mujhe |मुझे |મને )*(?:maru |mari |mara |mera |mere |meri |aa |is |aakhu |pura |pure |poora |મારું |મારા |આ |આખું |मेरा |मेरे |इस |पूरा |पूरे )*(?:ath?vadiy(?:u|a|anu|ana)|aathvadiyu|week|haft[ae]|hafta|saptah|baki (?:na )?kaam|badha kaam|kaam|અઠવાડિયું|અઠવાડિયાનું|અઠવાડિયા|બાકી કામ|બધા કામ|हफ़्ता|हफ़्ते|सप्ताह|बाकी काम|सारे काम)(?: (?:nu|na|ka|ke|ki|નું|ના|का|के))?(?: (?:kaam|કામ|काम))? ?(?:ne |ko |ને |को )?(?:go+th?vi? ?(?:de|do|aap|aapo|dejo|nakho|karo)|gothvo|plan(?:ning)? (?:kar|karo|kari (?:de|do|aap|aapo)|kar (?:de|do)|banav|banavo|bana (?:de|do))|arrange (?:kar|karo|kari (?:de|do)|kar (?:de|do))|set (?:kari (?:de|do|aap)|kar (?:de|do))|jama (?:de|do)|ગોઠવી? ?(?:દે|દો|આપ|આપો|દેજો)|ગોઠવો|પ્લાન (?:કરો|કરી દે|કરી દો|બનાવો)|प्लान (?:करो|कर दो|कर दें|बनाओ|बना दो)|जमा दो|सजा दो|व्यवस्थित (?:करो|कर दो))$/u].map(plain);

  /** "Bills kholo" is {view:'bills'}, "akshar mota karo" is {set:'large',to:true}. Null for anything else. */
  function said(raw){
    const text=clean(raw);if(!text||text.length>160)return null;
    for(const [rule,set,to] of SET)if(rule.test(text))return {set,to};
    for(const [rule,part] of ACCOUNT)if(rule.test(text))return {view:'account',name:'Account',...(part?{part}:{})};
    if(GEAR.test(text))return {view:'account',name:'Account'};
    for(const rule of WAYS){const found=rule.exec(text);if(!found)continue;const word=found[1].replace(/^(?:the|my) /,''),view=BY.get(word)||BY.get(word.replace(/ (?:nu|no|ni|na|ka|ki|ke|નું|નો|ની|ના|का|की|के)$/u,''));if(view)return {view,name:PLACES[view][0],...(PART[word]?{part:PART[word]}:{})}}
    if(LAY.some(rule=>rule.test(text)))return {do:'week'};
    if(/^(?:(?:mari|mere|mara|મારી|मेरे) (?:sathe|saathe|sath|saath|સાથે|साथ) (?:thodi |થોડી |थोड़ी )?(?:va+t|vato|ba+t|baatein|વાત|વાતો|बात|बातें) (?:karo?|kar ?ne|karjo|karoge|karsho|કરો|કરશો|કર|करो|करोगे|कीजिए)|(?:mujh ?se|muj ?se|मुझसे) (?:ba+t|बात) (?:karo|करो)|(?:can (?:you|we) )?talk (?:to|with) me|mare va+t karvi che|મારે વાત કરવી છે|mujhe ba+t karni hai|मुझे बात करनी है)(?: please)?$/iu.test(text))return {do:'talk',words:String(raw).trim()};
    return lamp(text)||(TEACH.some(rule=>rule.test(text))&&!OWN.test(text.replace(/^(?:mane|mujhe|muje|mne|મને|मुझे) /u,''))?{do:'talk',words:String(raw).trim()}:null);
  }
  /** What is typed in the menu. Names come first, then the other words for a place. */
  function find(raw,label=view=>PLACES[view][0]){
    const text=clean(raw);if(!text)return [];
    const sure=said(raw);if(sure?.view)return [sure.view];
    const score=view=>{let best=0;for(const [word,worth] of [[clean(label(view)),3],[clean(PLACES[view][0]),3],...PLACES[view][1].split('|').map(one=>[clean(one),1])]){if(word===text)best=Math.max(best,worth+3);else if(word.startsWith(text))best=Math.max(best,worth+1);else if(text.length>1&&word.includes(' '+text))best=Math.max(best,worth);}return best};
    return Object.keys(PLACES).map(view=>[view,score(view)]).filter(([,worth])=>worth).sort((a,b)=>b[1]-a[1]).map(([view])=>view);
  }
  /** seen: {view:[weight,day]}. A visit counts for less as days pass, so a place once busy steps back by itself. */
  const weigh=(mark,day)=>mark?mark[0]*Math.pow(.93,Math.max(0,day-mark[1])):0;
  const visit=(seen,view,day)=>({...seen,[view]:[Math.round((weigh(seen[view],day)+1)*100)/100,day]});
  function near(seen,waiting,day,room=5){
    const often=Object.keys(seen).filter(view=>PLACES[view]&&view!=='cycle'&&weigh(seen[view],day)>=.5).sort((a,b)=>weigh(seen[b],day)-weigh(seen[a],day));
    return [...new Set([...waiting,...often,'bills','people','body','money','home'])].slice(0,room);
  }

  const api={said,find,near,visit,PLACES};
  if(typeof module!=='undefined'){module.exports=api;return}
  const t=value=>window.SaathiI18n?.t(value)||value,$=id=>document.getElementById(id);
  const DONE={large:{true:'The letters are larger now.',false:'The letters are their usual size.'},theme:{dark:'It is dark now.',light:'It is light now.'},simple:{true:'One thing at a time now.',false:'Everything is in sight again.'}};
  /** Does what was asked: a place is opened, a choice is changed. options: {api, notify}. */
  async function go(way,options){
    if(way.do==='talk'){try{sessionStorage.setItem('swasthi-ask',way.words)}catch(_){}location.href='/chat';return}
    if(way.do==='week')return window.SaathiHub.layWeek();
    if(way.do==='focus')return window.SaathiHub.focus(null,way.minutes);
    if(way.set==='language'){const picker=$('languageSelect');if(picker){if(picker.value!==way.to){picker.value=way.to;picker.dispatchEvent(new Event('change',{bubbles:true}))}return}await options.api('/api/preferences',{method:'PATCH',body:JSON.stringify({language:way.to})});location.reload();return}
    if(way.set){({large:window.SaathiTextSize,theme:window.SaathiTheme,simple:window.SaathiSimpleView})[way.set]?.apply(way.to);options.notify(t(DONE[way.set][way.to]),'success');if(way.set==='simple')scrollTo(0,0);return}
    if(!window.openView){location.href='/dashboard#'+way.view;return}
    window.openView(way.view);if(way.part&&window.SaathiSelf)window.SaathiSelf.open(way.part);
  }

  // The menu: what is waiting and what you use stand near. Every other place is behind the part of life it belongs to.
  const KEY='swasthi-places',LIFE={tasks:'work',checkins:'mind',body:'health'},today=()=>Math.floor(Date.now()/864e5);
  const read=()=>{try{const kept=JSON.parse(localStorage.getItem(KEY)||'{}');return kept&&typeof kept==='object'&&!Array.isArray(kept)?kept:{}}catch(_){return {}}};
  const button=view=>document.querySelector('.nav [data-view="'+view+'"]'),label=view=>button(view)?.querySelector('[data-i18n]')?.textContent||t(PLACES[view][0]);
  function visited(view){if(!PLACES[view]||['overview','tasks','account','cycle'].includes(view))return;try{localStorage.setItem(KEY,JSON.stringify(visit(read(),view,today())))}catch(_){}}
  function row(view){
    const one=document.createElement('button'),name=document.createElement('b'),from=button(view);one.type='button';one.dataset.near=view;name.textContent=label(view);one.append(name);
    if(from?.classList.contains('waiting')){const why=$('life-'+(LIFE[view]||view)),line=document.createElement('small');line.textContent=why?.textContent||t('Something is waiting here');if(why?.hasAttribute('data-user-content'))line.setAttribute('data-user-content','');one.append(line);one.classList.add('waiting')}
    if(from?.classList.contains('active'))one.setAttribute('aria-current','page');one.onclick=()=>window.openView(view);return one;
  }
  function unfold(group){
    for(const head of document.querySelectorAll('.nav-head')){const mine=head===group&&head.getAttribute('aria-expanded')!=='true';head.setAttribute('aria-expanded',String(mine));$(head.getAttribute('aria-controls')).hidden=!mine}
  }
  function draw(){
    const box=$('navNear');if(!box)return;const words=$('navFind').value.trim(),found=find(words,label).slice(0,8),waiting=[...document.querySelectorAll('.nav-group [data-view].waiting')].map(node=>node.dataset.view);
    $('sidebar').classList.toggle('finding',Boolean(words));$('navNearTitle').hidden=Boolean(words);
    if(words&&!found.length){const none=document.createElement('p'),all=document.createElement('button');none.textContent=t('No place has that name.');all.type='button';all.textContent=t('Look in everything you wrote');all.onclick=()=>{$('navFind').value='';draw();$('scrim').click();window.SaathiHub.search(words)};box.replaceChildren(none,all)}
    else box.replaceChildren(...(words?found:near(read(),waiting,today(),innerWidth>640?6:5)).map(row));
    for(const head of document.querySelectorAll('.nav-head')){const inside=[...$(head.getAttribute('aria-controls')).querySelectorAll('[data-view]')];head.querySelector('small').textContent=inside.map(node=>node.textContent.trim()).join(', ')}
  }
  /** Called each time the menu opens. It begins at the place you are in, if that is in sight. */
  function open(){
    const field=$('navFind');if(!field)return;field.value='';field.placeholder=t('Where to?');field.setAttribute('aria-label',t('Where to?'));draw();
    for(const head of document.querySelectorAll('.nav-head')){head.setAttribute('aria-expanded','false');$(head.getAttribute('aria-controls')).hidden=true}
    const here=document.querySelector('.nav [data-view].active'),close=document.querySelector('#navNear [aria-current]');
    if(!close&&here?.closest('.nav-group'))unfold(here.closest('.nav-group').querySelector('.nav-head'));
    (close||(here?.offsetParent?here:null)||document.querySelector('#navNear button'))?.focus();
  }
  function connect(){
    if(!$('navNear'))return;$('navFind').oninput=draw;
    $('navFind').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();document.querySelector('#navNear button')?.click()}};
    for(const head of document.querySelectorAll('.nav-head'))head.onclick=()=>unfold(head);
  }
  document.addEventListener('DOMContentLoaded',connect);
  window.SwasthiPlaces={...api,go,visited,open,draw};
})();
