(function(){
  'use strict';
  /* "Light bill bhari didhu." Someone says what they have done, and the thing it belongs to is marked.
     The words are understood here, on this device; the server is asked only which bill, person or task has that name. */
  const MARKET=()=>typeof module!=='undefined'?require('./market.js'):window.SwasthiMarket;
  const word=text=>new RegExp('(?:^|(?<= ))(?:'+text+')(?: (?:gay?[aiou]|lidh[aiou]|didh[aiou]|li|liya|che|chhe|hai|ગઈ|ગયું|ગયો|લીધી|લીધું|દીધું|દીધી|છે|गई|गया|ली|लिया|है))*(?= |$)','u');
  // What was done. The first one that fits is taken, so "gave back" is looked at before "gave".
  const SORE="head|headache|migraine|stomach|tummy|belly|stomachache|back|backache|knees?|tooth|toothache|teeth|throat|eyes?|ears?|earache|legs?|foot|feet|hands?|arms?|neck|shoulders?|chest|fever|cough|cold|flu|pain|ache|acidity|dizziness|vomiting|nausea|swelling|mathu|matha|mathano|pet|kamar|ghu?n?tan|dant|daant|galu|gala|aankh|ankh|kaan|pag|haath|hath|khabho|gardan|dok|tav|taav|sh?ardi|udhras|khaa?nsi|chakkar|ulti|dukhav[oa]|dard|bukhaa?r|zukaa?m|jukaa?m|sir|ghutn[ae]|daa?nt|soj[oi]|માથું|માથા|પેટ|કમર|ઘૂંટણ|દાંત|ગળું|આંખ|કાન|પગ|હાથ|ખભો|ડોક|તાવ|શરદી|ઉધરસ|ખાંસી|ચક્કર|દુખાવો|સોજો|सिर|पेट|कमर|घुटना|घुटने|दाँत|दांत|गला|आँख|आंख|कान|पैर|हाथ|कंधा|गर्दन|बुखार|बुख़ार|सर्दी|ज़ुकाम|जुकाम|खाँसी|खांसी|चक्कर|दर्द|सूजन",PAINED=new RegExp('(?:^| )(?:'+SORE+')(?:નો|ની|નું|નો)?(?= |$)','u'),PAIN=/^(?:pain|ache|dukhav[oa]|dard|hurting|feels?|feeling|completely|much|દુખાવો|दर्द)$/u;
  const DID=[
    // A film seen, a book read, a place reached. It is looked for among the things kept for one day, and then in the Planner.
    ['lived',word("^(?:i |we |have |just )*finished (?:watching|reading|learning)|(?:jo+i|va+nchi|shikhi) (?:lidh|nakhy)[aiou]|shikhi gay[aiou]|(?:jai|fari) aavy[aou]|(?:dekh|padh|see?kh) (?:li|liya|liye)|see?kh gay[aei]|ghoom aay[aei]|(?:જોઈ|વાંચી|શીખી) (?:લીધી|લીધું|લીધો|નાખી|ગયો|ગઈ)|(?:જઈ|ફરી) (?:આવ્યો|આવ્યા|આવી)|(?:देख|पढ़|सीख) (?:ली|लिया)|सीख (?:गया|गई)|घूम (?:आया|आए|आई)")],
    // Something that hurt and no longer does. Only said of the body: "the milk is gone" is another matter.
    ['eased',word("(?:is |has |have |feels? )?(?:completely |all |much )?(?:gone(?: away)?|stopped(?: hurting)?|better|cured|healed)|(?:mati|mti|utri|utari|sara|saru|saro|sari|band|ochh?u|ochh?o) (?:thai |thay )?(?:gay?[aiou]|che)|maty[aou]|utry[ao]|saru|(?:theek|thik|band|khatam) (?:ho )?(?:gay[aei]|hai)|utar gaya|chala gaya|(?:મટી|ઊતરી|ઉતરી|સારું થઈ|સારો થઈ|બંધ થઈ) (?:ગયું|ગયો|ગઈ)|મટ્યું|મટ્યો|(?:ठीक हो|उतर|चला|बंद हो) (?:गया|गई|गए)")],
    // Work that comes round again: the tank, the clothes, the plants. "Gave water" is looked at before "gave".
    ['finished',word("^(?:i |we |have |just )*(?:cleaned|washed|watered|changed|replaced|serviced|repaired|fixed|swept|mopped|ironed)|(?:is |are |has been |have been )?(?:cleaned|washed|watered|changed|replaced|serviced|repaired|fixed|swept|mopped|ironed)$|(?:saa?f|clean|change|service|repair|wash) (?:kary[aou]|kari(?: (?:didh|lidh|nakhy)[aiou])?|kar (?:diy[ae]|liy[ae]|di|li)|kiy[ae]|ki|thai gay?[aiou]|ho gay[aei])|dhoy[aou]|dhoi (?:nakhy|lidh|didh)[aiou]|dho (?:diy[ae]|liy[ae]|di|li)|bada?l(?:y|avy)[aou]|badl(?:av)?i (?:nakhy|lidh|didh)[aiou]|badal (?:diy[ae]|liy[ae]|di|li)|pani (?:a?apy[aou]|a?api didh[aiou]|pivda[vd]y[aou]|nakhy[aou]|diya|de diya|dala)|સાફ (?:કરી|કર્યું|કર્યો|કર્યા|કરી દીધું|કરી દીધી|કરી નાખ્યું|કરી નાખી|થઈ ગયું|થઈ ગઈ)|ધોયા|ધોયું|ધોયો|ધોઈ (?:નાખ્યા|નાખ્યું|લીધા|દીધા)|બદલ્યું|બદલ્યો|બદલ્યા|બદલી (?:નાખ્યું|નાખ્યો|દીધું|દીધો|લીધું)|પાણી (?:આપ્યું|આપી દીધું|પાયું|નાખ્યું)|(?:साफ़|साफ) (?:किया|की|किए|कर दिया|कर दी|कर ली|कर लिया|हो गया|हो गई)|धोए|धोया|धो (?:दिए|दिया|लिए|लिया|दी)|बदला|बदली|बदल (?:दिया|दी|ली|लिया)|पानी (?:दिया|दे दिया|डाला)")],
    ['back',word("(?:gave|paid|returned|sent)(?: me| it)? back|returned|(?:pacha|pachha|pachu|pachhu|pachi|wapas|vapas|wapis)(?: (?:aapya|apya|apyu|aapyu|aapi didha|aapi gay?[aiou]|mali gay?[aiou]|malya|diya|diye|de diy[ae]|mil gay[ae]|aay[ae]))|lauta diy[ae]|પાછા (?:આપ્યા|આપી દીધા|મળ્યા|મળી ગયા)|(?:वापस|वापिस) (?:दिए|किए|दे दिए|मिल गए|मिले|कर दिए)|लौटा दिए")],
    ['talked',word("^(?:i |we |just |have |had )*(?:talked|spoke|spoken|called|phoned|rang)(?: to| with)?|(?:vaa?t|vato|baa?t|phone|call)(?: (?:thai|thayi|thay?i gay?i|kari|kari lidhi|kidhi|karyo|karyu|kari lidho|ki|hui|ho gay?i|kar li|kiya|kar liya))|(?:વાત|ફોન) (?:થઈ|થઇ|થઈ ગઈ|થઇ ગઇ|કરી|કરી લીધી|કર્યો|કરી લીધો)|(?:बात|फ़ोन|फोन) (?:हुई|हो गई|की|कर ली|किया|कर लिया)")],
    ['paid',word("(?:i |we |have |already |just )*paid(?: off)?|(?:is |are )?paid|(?:bhari|chukvi|chukavi|aapi|api) (?:didh[aiou]|nakhy?[aiou]|lidh[aiou])|bhary[aou]|(?<=(?:fee|fees|emi|premium|sip|loan)(?: \\d+)? )bhari|(?:bhar|chuka|de|jama kar) (?:diy[ae]|diya|di)|(?:ભરી|ચૂકવી|આપી) (?:દીધું|દીધો|દીધી|દીધા|નાખ્યું|લીધું)|ભર્યું|ભર્યો|ભરાઈ ગયું|(?:भर|चुका|दे|जमा कर) (?:दिया|दी|दिए)")],
    ['ate',word("^(?:i |we )*(?:ate|cooked)|khadh[aiou]|khaya|khayi|banav[iy]?[aiou]?|khai lidh[aiou]|kha liy[ae]|kha li|ખાધું|ખાધી|ખાધો|ખાધા|ખાઈ લીધું|ખાઈ લીધી|બનાવી|બનાવ્યું|खाया|खाई|खाए|खा लिया|खा ली|बनाया|बनाई")],
    ['more',word("^(?:i |we )*(?:bought|refilled|restocked|got more|got new)|(?:is |has )?(?:refilled|restocked|come|arrived)|(?:lai|lay?i) aavy?[aiou]|(?:lai|lay?i|kharidi) lidh[aiou]|le liy[ae]|le li|khareed liy[ae]|lavy[aou]|a+vi gay?[aiou]|a+vy[aou]|bharav[iy][aiou]?(?: lidh[aiou])?|bharai gay?[aiou]|kharidy[aou]|le aay[aei]|aa gay[aei]|bharwa liy[ae]|bharwa li|kharida|khareeda|(?:લઈ લીધું|લઈ લીધો|લઈ લીધી|લઈ લીધા|ખરીદી લીધું|ખરીદી લીધા|લઈ આવ્યો|લઈ આવ્યા|લઈ આવી|લાવ્યો|લાવ્યા|લાવી|આવી ગયો|આવી ગઈ|આવી ગયું|આવી ગયા|ભરાવ્યો|ભરાવી લીધો|ખરીદ્યું|ખરીદ્યા)|(?:ले लिया|ले ली|ले लिए|ले आया|ले आए|ले आई|आ गया|आ गई|आ गए|भरवा लिया|भरवा ली|ख़?रीदा|ख़?रीदा|ख़?रीदे|ख़?रीदे)")],
    ['finished',word("^(?:i |we |have |just )*(?:finished|completed|submitted|did|done with)|(?:is |are )?(?:done|finished|completed|submitted)$|(?:puru|puri|puro|pura|khatam|khatm|complete|submit) (?:thai gay?[aiou]|thay[aou]|kary[aou]|kari(?: (?:didh|lidh|nakhy)[aiou])?|kar (?:diya|liya|di|li)|ho gay[aei]|kiya|ki|hua|hui)|pa?ti gay?[aiou]|patav[iy][aou]?(?: didh[aiou])?|(?:thai gay?[aiou]|kari (?:didh|lidh|nakhy)[aiou]|ho gay[aei]|kar (?:liya|diya|li|di))$|(?:પૂરું|પૂરી|પૂરો|ખતમ|સબમિટ) (?:થઈ ગયું|થઈ ગઈ|થયું|કર્યું|કર્યો|કરી|કરી દીધું|કરી નાખ્યું|કરી લીધું)|પતી (?:ગયું|ગઈ|ગયો)|પતાવ્યું|પતાવી દીધું|(?:થઈ ગયું|થઈ ગઈ|થઈ ગયો|કરી દીધું|કરી લીધું|કરી નાખ્યું)$|(?:पूरा|पूरी|ख़त्म|खत्म|सबमिट) (?:हो गया|हो गई|किया|की|कर दिया|कर दी|कर लिया|हुआ)|(?:हो गया|हो गई|कर लिया|कर ली|कर दिया|कर दी)$")]
  ];
  const BILL=/^(?:bills?|rent|fees?|emi|recharge|bhadu|kiraya|hapto|installment|premium|બિલ|ભાડું|ફી|હપ્તો|રિચાર્જ|बिल|किराया|फ़ीस|फीस|क़?िस्त|रिचार्ज)$/u,PLAIN=/^(?:bills?|બિલ|बिल)$/u;
  const NOT=/(?:^| )(?:not|never|nathi|nahi|nahin|nai|na|haven['’]?t|didn['’]?t|hasn['’]?t|yet|haju|baki|if|when|jo|agar|નથી|નહીં|નહિ|હજુ|બાકી|જો|नहीं|नही|बाकी|अगर|अभी)(?= |$)/u;
  // Yesterday has its own day, and these marks are for today. What is still to come has not been done.
  const OTHER=/(?:^| )(?:yesterday|tomorrow|kale|kaale|kal|gaikale|parmdivse|parso|last|ago|will|should|must|કાલે|ગઈકાલે|कल|परसों)(?= |$)/u;
  const SMALL=new Set(`a an the i we me my mine our you is are was has have had just now today all of to with for from by and it its this that some more already finally new at in on
    aaj aaje aje hamna hamnaj me mane maru maro mari mara ame amaru ne e no ni nu na nu thi sathe saathe jode pase se ko ka ki ke mera meri mere mujhe maine humne mein par pe saath sath aaj abhi che chhe hai pan to badhu badha rs rupees rupee rupiya rupaye
    આજે હમણાં મેં મને મારું મારો મારી અમે સાથે જોડે પાસે ને એ છે તો બધું રૂપિયા आज अभी मैंने मुझे मेरा मेरी हमने साथ से को का की के ने है तो सब रुपये रुपए`.split(/\s+/));
  const UNIT=/^(?:kg|kgs|kilo|gm|gms|grams?|lit(?:re|er)s?|ltr|packets?|strips?|bottles?|boxes|box|cans?|tablets?|goli|કિલો|લિટર|પેકેટ|ગોળી|બોટલ|किलो|लीटर|पैकेट|गोली|बोतल)$/u;
  // Rameshbhai and Ramesh are one person, however politely the name is said.
  const plainly=names=>names.length>1&&names.some(name=>!POLITE.test(name))?names.filter(name=>!POLITE.test(name)).map(bare):names.map(bare),bare=name=>name.replace(/(?<=[\p{L}\p{M}]{3})(?:bhai|ben|ભાઈ|બેન|બહેન|भाई|बहन)$/u,'');
  const POLITE=/^(?:bhai|ben|bahen|ji|sir|madam|ભાઈ|બેન|બહેન|જી|સર|भाई|बहन|जी|सर)$/u;
  const digits=text=>text.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966);
  // "Khand khalas", "દવા પૂરી થઈ ગઈ", "we are out of rice". Homework that is finished is something else, so the softer words count only after something a house uses up.
  const STOCK='(?:dudh|doodh|milk|gas|tel|oil|atta|aato|lot|chokha|chawal|khand|sugar|chini|mithu|namak|salt|dava|dawa|dawai|goli|golio|tablets?|medicine|shampoo|sabu|toothpaste|દૂધ|ગેસ|તેલ|લોટ|ચોખા|ખાંડ|મીઠું|દવા|ગોળી|दूध|गैस|तेल|आटा|चावल|चीनी|नमक|दवा|दवाई|गोली|rice|sugar|salt|bread|flour|dal|daal|daar|cha|chai|tea|coffee|soap|ghee|besan|medicines|insulin|diapers?|pani ni bottle|ચા|ઘી|દાળ|સાબુ|દવાઓ|ગોળીઓ|चाय|घी|दाल|साबुन|शक्कर|नमक|दवाइयाँ|गोलियाँ)',
    AFTER='(?: (?:thai|thay|ho|gay?[aiou]|gai|gya|che|chhe|hai|hain|થઈ|થઇ|ગઈ|ગયું|ગયો|ગયા|ગઇ|છે|हो|गई|गया|गए|गयी|है|हैं))*$',
    OUT=[new RegExp('^(.{2,50}?) (?:khalas|khallas|khuti|khutyu|khuta|khali(?= (?:thai|ho))|ran out|has run out|is finished(?<=(?:^| )'+STOCK+' is finished)|ખલાસ|ખૂટી|ખુટી|ખાલી(?= થ)|ख़ाली(?= हो)|खाली(?= हो))'+AFTER,'u'),new RegExp('^((?:.{2,40} )?'+STOCK+') (?:khatam|khatm|puru|puri|puro|pura|pati|over|finished|ખતમ|પૂરું|પૂરી|પૂરો|પૂરા|પતી|खत्म|ख़त्म|पूरी|पूरा)'+AFTER,'u'),/^(?:i |we )?(?:(?:am |are )?(?:all )?out of|ran out of|have run out of) (.{2,50})$/u];
  function ranOut(text){
    for(const one of OUT){const hit=one.exec(text);if(!hit)continue;if(/(?:^| )(?:time|money|paisa|patience|battery|charge|balance|data|bed|order|office|town|station|પૈસા|બેટરી|पैसे|बैटरी)(?= |$)/u.test(hit[1]))return null;
      const said=hit[1].replace(/^(?:stock|ghar|kitchen|rasoda) ?ma /u,''),words=said.split(' ').filter(item=>!SMALL.has(item)&&(said===item||!UNIT.test(item))&&!/^(?:stock|ghar|gharma|kitchen|rasoda|rasoi|home|ઘરમાં|રસોડામાં|घर|रसोई|₹|\d.*)$/u.test(item)).map(item=>item.replace(/(?<=[\p{L}\p{M}]{2})(?:ની|નું|નો|ના)$/u,''));
      return words.length&&words.length<5?{kind:'out',words}:null}
    return null;
  }
  // The last words of a day and the first of the next one. They begin and end the night on the Sleep page.
  const NIGHT=/^(?:(?:ok |chalo |hu |hve |have |ab |main |mai |હું |હવે |ચાલો |अब |मैं )*(?:su jau|su jav|suva jau|suva jav|sui jau|sone ja (?:raha|rahi)|so (?:raha|rahi)|સૂઈ જાઉં|સુઈ જાઉં|સૂવા જાઉં|સુવા જાઉં|सोने जा (?:रहा|रही)|सो (?:रहा|रही))(?: (?:chu|chhu|hu|hoon|hun|છું|हूँ|हूं))?|good ?night|gn|shubh ra+t(?:ri|ree)?|(?:i am |i’m |i'm |im )?(?:going|off) to (?:sleep|bed)|શુભ રાત્રિ|શુભ રાત્રી|शुभ रात्रि)(?: swasthi)?$/u,
    UP=/^(?:(?:hu |me |main |mai |હું |मैं )?(?:uthi gay[aiou]|uthi gai|jagi gay[aiou]|jagi gai|uth gay[aei]|jag gay[aei]|ઊઠી ગય[ોી]|ઊઠી ગઈ|ઉઠી ગયો|ઉઠી ગઈ|જાગી ગયો|જાગી ગઈ|उठ गया|उठ गई|जाग गया|जाग गई)(?: (?:chu|chhu|hu|hoon|છું|हूँ|हूं))?|i(?: am|’m|'m) (?:up|awake)|i woke up|just woke up)(?: swasthi)?$/u;
  // A glass of water, however often it is said. Water for the plants is not meant.
  const MANY={a:1,one:1,ek:1,two:2,be:2,do:2,three:3,tran:3,teen:3,four:4,char:4,chaar:4,five:5,panch:5,paanch:5,એક:1,બે:2,ત્રણ:3,ચાર:4,પાંચ:5,एक:1,दो:2,तीन:3,चार:4,पाँच:5,पांच:5},HOW='(?:(\\d{1,2}|'+Object.keys(MANY).join('|')+') )?(?:(?:more|biju|bija|aur|બીજું|બીજા|और) )?',GLASS='(?:glass(?:es)?|gilas|galas|ગ્લાસ|ગિલાસ|गिलास|ग्लास)',SIP='(?:pidh[aiou](?: (?:che|chhe))?|pi+dh[aiou]|pi+ lidh[aiou]|piy[aeou]|pi+ liy[ae]|પીધું|પીધુ|પીધા|પીધો|પી લીધું|पिया|पिये|पिए|पी लिया)',AQUA='(?:water|paa?ni|પાણી|पानी)',
    DRANK=[new RegExp('^(?:(?:me|maine|hamna|aaje|aaj|મેં|હમણાં|આજે|मैंने|आज) )*'+HOW+'(?:'+GLASS+' )?'+AQUA+' '+SIP+'$','u'),new RegExp('^(?:(?:me|maine|મેં|मैंने) )?'+AQUA+' (?:(?:na|nu|no|ke|ka|ના|નો|के|का) )?'+HOW+GLASS+' '+SIP+'$','u'),new RegExp('^(?:i |i have |i just |just )?(?:drank|had|drunk) '+HOW+'(?:'+GLASS+' (?:of )?)?'+AQUA+'(?: (?:now|just now|today))?$','u')];
  function drank(text){for(const one of DRANK){const hit=one.exec(text);if(hit){const many=hit[1]?MANY[hit[1]]||Number(hit[1]):1;return many>=1&&many<=20?{kind:'drank',words:[],amount:String(many)}:null}}return null}
  // "Aaje bai nathi aavi", "no milk today", "kaka kale nahi aave". Only someone who comes every day can be missed, so the name is asked of that list alone.
  const WHEN_AWAY=/(?:^| )(today|aaje|aaj|aje|this morning|yesterday|gaikale|gai kale|tomorrow|aavti ?kale|aavtikale|kale|kaale|kal|આજે|આજ|ગઈકાલે|ગઈ કાલે|આવતીકાલે|કાલે|आज|कल)(?= |$)/u,NO='(?:nathi|nthi|nahi|nahin|nai|na|નથી|નહીં|નહિ|ન|नहीं|नही|न)',
    AWAY=[[new RegExp('^(.{2,40}?) (?:nahot[aiou]|nhot[aiou]|નહોત[ીોુંા]+) (?:aa?v[iy][aou]?|આવ[\\p{M}\\p{L}]*)$','u'),-1],[new RegExp('^(.{2,40}?) '+NO+' (?:aa?vi|aa?vy[aou]|aa?y[aei]|aay[aei]|આવી|આવ્યો|આવ્યા|આવ્યું|આવ્યુ|आया|आई|आयी|आए)(?: (?:che|chhe|hai|hati|hato|tha|thi|the|છે|હતી|હતો|है|था|थी|थे))?$','u'),-1],[new RegExp('^(.{2,40}?) (?:aa?vi|aa?vy[aou]|આવી|આવ્યો|આવ્યા|આવ્યું) (?:nathi|nthi|નથી)$','u'),-1],
      [new RegExp('^(.{2,40}?) '+NO+' (?:aa?ve|aa?v[sh]+e|aa?vvan[aiou]|aayeg[aie]|aaeg[aie]|aane wal[aie]|આવે|આવશે|આવવાન[ીોુંા]+|आएगा|आएगी|आएंगे|आयेगा|आयेगी)(?: (?:che|chhe|hai|છે|है))?$','u'),1],[/^(.{2,40}?) (?:raja|rajaa|chh?utt?i|leave|રજા|છુટ્ટી|छुट्टी)(?: (?:par|pe|upar|પર|पर))? ?(?:che|chhe|hai|hase|rakhi|lidhi|li|છે|હશે|રાખી|લીધી|है|ली)$/u,0],
      [/^(?:the |my |our )?(.{2,40}?) (?:did not|didn[’']?t|has not|hasn[’']?t) (?:come|came|arrived?|turn(?:ed)? up|show(?:ed)? up)$/u,-1],[/^(?:the |my |our )?(.{2,40}?) (?:will not|won[’']?t|is not|isn[’']?t) (?:come|coming)$/u,1],[/^(?:the |my |our )?(.{2,40}?) (?:is |was )?(?:absent|on leave|on holiday)$/u,0],[/^(?:there (?:is|was) )?no (.{2,40}?)(?: came| delivery)?$/u,0]];
  function missed(text){
    const said=WHEN_AWAY.exec(text),left=text.replace(WHEN_AWAY,' ').replace(/\s+/g,' ').trim();
    for(const [one,past] of AWAY){const hit=one.exec(left);if(!hit||/^there|^no /u.test(one.source.slice(4,9))&&!said)continue;
      // "Three days off at college" is not about one who comes here.
      if(/\d|(?:^| )(?:ma|mein|માં|में)(?: |$)|માં(?: |$)/u.test(hit[1]))return null;
      const words=hit[1].split(' ').filter(item=>!SMALL.has(item)).map(item=>item.replace(/(?<=[\p{L}\p{M}]{2})(?:વાળા|વાળી)$/u,''));
      // "Kale" is yesterday for what did not happen and tomorrow for what will not.
      return words.length&&words.length<5&&!/(?:ungh|neend|nind|bhukh|light|current|pani|network|ઊંઘ|ઉંઘ|ભૂખ|લાઇટ|પાણી|नींद|भूख|बिजली|पानी)/u.test(words.join(' '))?{kind:'away',words,shift:!said||/^(?:today|aaje|aaj|aje|this|આજ|आज)/u.test(said[1])?0:/^(?:yesterday|gai|ગઈ)/u.test(said[1])?-1:/^(?:tomorrow|aavti|આવતી)/u.test(said[1])?1:past||-1}:null}
    return null;
  }
  // "Cancel my 5 pm meeting", "dentist friday par rakho". A plan changes, and what is already written changes with it.
  const MEET=/^(?:meetings?|mulakat|appointments?|મીટિંગ|મિટિંગ|મુલાકાત|एपॉइंटमेंट|अपॉइंटमेंट|मीटिंग)$/u,
    OFF=[/^(?:please )?(?:cancel|call off|remove|delete) (?:my |the |that )?(.{2,70})$/u,/^(.{2,70}?) (?:cancel|canceled|cancelled|radd?|રદ|કેન્સલ|रद्द|कैंसिल|कैंसल) (?:(?:kar(?:i|o|vu|vi|vo|na|ni|do)?|thai|thay|ho|થઈ|કરી|કરો|કરવું|કરવી|કર|कर|करो|करना|करनी|हो) ?)?(?:do|de|dyo|nakho|nakh|dejo|dena|diya|gay[aiou]|gai|che|hai|દો|નાખો|દેજો|ગઈ|ગયું|ગયો|છે|दो|दे|देना|गई|गया|है)?(?: (?:che|hai|છે|है))?$/u,/^(.{2,70}?) (?:is |has been |got )(?:cancell?ed|called off)$/u],
    MOVE=[/^(?:please )?(?:move|shift|postpone|reschedule|prepone|push|change) (?:my |the |that )?(.{2,60}?) (?:to|till|until) (.{1,30})$/u,/^(.{2,60}?) (?:is |has been )?(?:moved|shifted|postponed|rescheduled|preponed|pushed) (?:to|till|until) (.{1,30})$/u,/^(.{2,80}?)(?: (?:par|pe|upar)|(?<=[\u0A80-\u0AFF]) પર| पर)? (?:(?:shift|move|postpone|reschedule|change|શિફ્ટ|પોસ્ટપોન|शिफ्ट) (?:kar(?:o|i|va[iu])?|kari|thai|ho|કરો|કરી|થઈ|कर|करो|हो)(?: (?:do|de|dyo|nakho|dejo|dena|diya|gay[aiou]|gai|che|hai|દો|નાખો|ગઈ|ગયું|ગયો|दो|देना|गई|गया))?(?: (?:che|hai|છે|है))?|lai ja[oy]?|rakh(?:o|i do|i dejo| do| dena)|khase[dr]o|khasedi (?:do|nakho)|લઈ જાઓ|રાખો|રાખી દો|ખસેડો|ખસેડી દો|रखो|रख दो|खिसकाओ|खिसका दो)$/u];
  function plans(text,read){
    if(!read||/(?:^| )(?:subscription|order|booking|ticket|tickets|plan|connection|card|sim|account|policy)(?= |$)/u.test(text))return null;
    const named=title=>title.toLocaleLowerCase().split(/\s+/).filter(item=>item&&!SMALL.has(item)&&!/^(?:vali|valo|vala|wali|wala|waali|ની|નું|નો|ને|की|का|को|से)$/u.test(item)&&/[\p{L}\p{N}]/u.test(item)).map(item=>item.replace(/(?<=[\p{L}\p{M}]{2})(?:ને|નો|ની|નું|ના)$/u,''));
    for(const one of OFF){const hit=one.exec(text);if(!hit)continue;const g=read(hit[1]),said_=named(g.title||''),words=said_.length>1?said_.filter(item=>!/^(?:bills?|બિલ|बिल)$/u.test(item)):said_,names=words.filter(item=>!MEET.test(item)),of=names.length<words.length&&!names.length?'meeting':'';
      // A day or an hour that was said belongs to the thing meant.
      return (names.length||of)&&names.length<6?{kind:'off',words:names,...(of?{of}:{}),...(g.day&&g.dated?{day:g.day}:{}),...(g.clock?{clock:g.clock}:{})}:null}
    for(const one of MOVE){const hit=one.exec(text);if(!hit)continue;const g=read(hit[2]?hit[1]+' '+hit[2]:hit[1]);if(!g.day&&!g.clock||g.amount)return null;const words=named(g.title||''),names=words.filter(item=>!MEET.test(item)),of=names.length<words.length&&!names.length?'meeting':'';
      return (names.length||of)&&names.length<6?{kind:'move',words:names,...(of?{of}:{}),...(g.dated?{day:g.day}:{}),...(g.clock?{clock:g.clock}:{})}:null}
    return null;
  }
  /** What someone says they have done: {kind, words, amount}, or null when it is not that. */
  function did(raw,read){
    read??=typeof window!=='undefined'&&window.SaathiCapture?.parse?words=>window.SaathiCapture.parse(words,window.SaathiClock.input(new Date())):null;
    if(/[?\n¶]/.test(raw))return null;
    // "Office no message aavyo ke meeting 4 vage che" tells of something to come.
    if((typeof module!=='undefined'?require('./day-words.js'):window.SwasthiDays)?.inner(raw))return null;
    let text=digits(String(raw)).toLocaleLowerCase().replace(/(\d),(?=\d{2,3})/g,'$1').replace(/[₹"“”]/g,' ₹ ').replace(/[.,!।;:]+(?= |$)/gu,' ').replace(/[’']s(?![\p{L}])/gu,'').replace(/\s+/g,' ').trim();
    // "Udhar chukavyu Ravi ne 500" says it from the other end, and "meeting postpone thai gai somvar par" says the day last.
    text=text.replace(/^(?:udhar|udhari|karj|ઉધાર|उधार) (?:chuk[^ ]*|ચૂક[^ ]*|चुका[^ ]*)(?: (?:didh[^ ]*|diya|દીધું|दिया))? (.{2,24}?) (?:ne|ko|ને|को) (\d{2,7})$/u,'$1 ne $2 pacha aapya').replace(/^(.{2,24}?) (?:ne|ko|ને|को) (\d{2,7}) (?:chuk(?:v|av)y[^ ]*|ચૂકવ્યા|चुकाए)$/u,'$1 ne $2 pacha aapya')
      .replace(/^(.{2,40}?) (?:postpone|postponed|પોસ્ટપોન|पोस्टपोन) (?:thai gai|thai gayi|thayi|ho gai|ho gayi|થઈ ગઈ|હો ગઈ|हो गई|हो गयी) (.{2,20}?) (?:par|pe|પર|पर)$/u,'$1 $2 par rakho');
    // "Train no time 8 vage karo".
    text=text.replace(/^(.{2,40}?) (?:(?:no|nu|ka|નો|નું|का) )?(?:time|samay|સમય|ટાઇમ|समय|टाइम) (.{1,20}? (?:vage|vagye|baje|am|pm|વાગ્યે|વાગે|बजे)) (?:karo|kari do|kari nakho|rakho|kar do|કરો|કરી દો|રાખો|करो|कर दो|रखो)$/u,'$1 $2 rakho');
    // A book that was given back has a peg of its own, and no sum of money.
    const home=text&&(typeof module!=='undefined'?require('./peg-words.js'):window.SwasthiPegs)?.returned(raw);if(home)return {kind:'back',words:home};
    const bed=text&&(NIGHT.test(text)?'night':UP.test(text)?'morning':'');if(bed)return {kind:bed,words:[]};
    const sip=text&&drank(text);if(sip)return sip;
    const plan=text&&text.length<=100&&plans(text,read);if(plan)return plan;
    const gone=text&&text.length<=80&&missed(text);if(gone)return gone;
    if(!text||text.split(' ').length>10||NOT.test(text)||OTHER.test(text))return null;
    // "Aaje su rasoi banavu" asks. Nothing was cooked yet.
    if(/(?:^| )(?:su|shu|shun|kya|kaun|what|which|શું|कौन|क्या)(?= |$)/u.test(text))return null;
    // "Phone kharab thai gayo" and "cycle chori thai gai" are nothing anyone finished.
    if(/(?:^| )(?:kharab|khrab|band|bandh|chori|tuti|tooti|bagdi|bagadi|futi|khovai|gum|leak|late|cancel|ખરાબ|બંધ|ચોરી|તૂટી|બગડી|ખોવાઈ|ख़राब|खराब|बंद|चोरी|टूट|गुम)(?= (?:thai|thay|ho|gay|gai|થ|ગ|हो|ग))/u.test(text))return null;
    // A dream that came, a thing about to run out and milk that has run out are not work that was done.
    if(/(?:^| )(?:sapn[aou]|swapna|સપનું|सपना|thav?a+ aa?v[^ ]*|periods?|masik|maasik|hone wal[^ ]*|થવા આવ[^ ]*|होने वाल[^ ]*)(?= |$)/u.test(text))return null;
    if(/^(?:aaje |mara |mare |mere )?(?:paisa|paise|money|pocket money|salary|pagar|energy|patience|himmat|taakat|battery|balance|પૈસા|પગાર|શક્તિ|હિંમત|બેટરી|पैसे|पैसा|सैलरी|ताक़त|ताकत|हिम्मत|बैटरी) (?:khatam|khatm|khalas|puru|puri|pura|over|gone|finished|ખતમ|ખલાસ|પૂરા|પૂરી|खत्म|ख़त्म)(?= |$)/u.test(text))return null;
    const out=ranOut(text);if(out)return out;
    // "Dikra no phone aavyo hato" is a talk that happened, whoever began it.
    const rang=/^(?:(?:aaje|aaj|today|આજે|आज) )?(.{2,40}?)(?: (?:no|nu|ka)|નો| નો| का) (?:phone|call|fon|ફોન|फ़ोन|फोन|कॉल) (?:aavyo|avyo|aavi gayo|aaya|aa gaya|આવ્યો|આવી ગયો|आया|आ गया)(?: (?:hato|tha|che|chhe|hai|હતો|છે|था|है))?$/u.exec(text)||/^(.{2,40}?) called(?: me)?(?: today)?$/u.exec(text);
    if(rang){const words=rang[1].split(' ').filter(item=>!SMALL.has(item));return words.length&&words.length<4&&!/(?:^| )(?:bank|company|unknown|koi|someone|office)(?= |$)/u.test(rang[1])?{kind:'talked',words}:null}
    // "Maths nu chapter 3 puru" has no verb, and it is still done.
    const through=/^(.{3,60}?(?:chapter|unit|assignment|homework|syllabus|paper|project|ચેપ્ટર|પ્રકરણ|હોમવર્ક|चैप्टर|होमवर्क)(?: ?\d{1,3})?) (?:puru|puro|puri|pura|complete|done|over|પૂરું|પૂરો|પૂરી|पूरा|पूरी)$/u.exec(text);if(through){const words=through[1].split(' ').filter(item=>!SMALL.has(item));if(words.length&&words.length<7)return {kind:'finished',words}}
    for(const [kind,said] of DID){
      // "Goli lai lidhi" is a tablet that was taken, not one that was bought.
      if(kind==='more'&&/(?:^| )(?:lai|layi|le|લઈ|ले) (?:lidh|li|લીધ|लि|ली)/u.test(text)&&/(?:^| )(?:goli|golio|dava|dawa|dawai|tablets?|medicines?|ગોળી|દવા|गोली|दवा|दवाई|loan|ticket|admission|raja|appointment|decision|photo|number)(?= |$)/u.test(text))continue;
      if(!said.test(text)||kind==='eased'&&!PAINED.test(text)||kind==='more'&&/%|\d ?\/ ?\d|mathi|માંથી|में से|me se|(?:^| )(?:bills?|બિલ|बिल|marks?|results?|reports?|rent|bhadu|percent|late|ma (?:a+vy|a+vi)[^ ]*|pension|pagar|salary|stipend|scholarship|paisa|paise|rupiya|પેન્શન|પગાર|પૈસા|पेंशन|सैलरी|वेतन|पैसे|पैसा|માર્ક્સ|પરિણામ|नंबर|रिज़ल्ट)(?= |$)/u.test(text))continue;
      const left=text.replace(said,' ').replace(/(\d)(?=[\p{L}])/gu,'$1 ').split(/\s+/).filter(Boolean),number=left.find(item=>/^\d{1,8}(?:\.\d{1,2})?$/.test(item)),rupees=/₹|\b(?:rs|rupees?|rupiya|rupaye)\b|રૂપિયા|रुपये|रुपए/u.test(text);
      const named=left.filter(item=>!SMALL.has(item)&&item!=='₹'&&!/^\d/.test(item)).map(item=>item.replace(/(?<=[\p{L}\p{M}]{2})(?:ને|નો|ની|નું|ના|એ)$/u,'')),bill=named.some(item=>BILL.test(item));
      if(kind==='paid'){
        // "Paid 200 for the rickshaw" is money that went out, not a bill.
        if(number&&!bill)return null;const words=named.filter(item=>!PLAIN.test(item));if(!words.length&&!bill)return null;return {kind,words:words.slice(0,4)};
      }
      if(kind==='eased')return number||rupees?null:{kind,words:named.filter(item=>!PAIN.test(item)).slice(0,4)};
      const words=kind==='talked'?named.filter(item=>!/^(?:minutes?|mins?|minit|kalak|hours?|ghant[aeo]|મિનિટ|કલાક|मिनट|घंट[\p{M}]*)$/u.test(item)):kind==='more'||kind==='ate'?named.filter(item=>!UNIT.test(item)):named;if(!words.length||words.length>6)return null;
      if(kind==='back')return {kind,words:plainly(words.filter((item,n,list)=>list.length<2||!/^(?:paisa|paise|money|udhar|udhaar|પૈસા|ઉધાર|पैसे|पैसा|उधार)$/u.test(item))).slice(0,3),...(number?{amount:number}:{})};
      if(kind==='more')return rupees?null:{kind,words,...(number?{amount:number}:{})};
      // "Gave" and "did" with a sum of money is about money.
      if(number&&rupees)return null;
      return {kind,words:kind==='talked'?plainly(words):kind==='finished'&&number?[...words,number].slice(0,6):words};
    }
    return over(text);
  }
  // "Gas ka number laga diya", "yoga karyu", "doctor ko dikhaya": any work that is over. Looked for last, and only among work with that name.
  const PASTS='kary[aou]|kar(?:a|a?v)[iy][aou]?|kar(?:wa|va)ya|kara liy[ae]|lag[ai]?v?y[aou]|lagav[iy][aou]?|laga|batav[iy][aou]?|dikha|dikhaya|va+nch[iy][aou]?|padh[aie]|padha|likh[aiy]|likha|lakh[iy][aou]?|moka?l[iy][aou]?|bhej[aie]|bheja|mangav[iy][aou]?|manga|bolav[iy][aou]?|bula|kapav[iy][aou]?|kata|kadhav[iy][aou]?|nikalwa|nondhav[iy][aou]?|book|jama|bhega|read|wrote|sent|booked|ordered|posted|renewed|cleaned|did|કર્ય[ુોા]ં?|કરાવ્ય[ુોા]ં?|કરાવી|લગાવ્ય[ુોા]ં?|લગાવી|બતાવ્ય[ુોા]ં?|બતાવી|વાંચ્ય[ુોા]ં?|વાંચી|લખ્ય[ુોા]ં?|લખી|મોકલ્ય[ુોા]ં?|મોકલી|મંગાવ્ય[ુોા]ં?|મંગાવી|કપાવ્ય[ુોા]ં?|કપાવી|करवाया|करवाई|करवा|कराया|करा|लगाया|लगाई|लगा|दिखाया|दिखा|पढ़ा|पढ़े|पढ़ी|लिखा|लिखी|लिख|भेजा|भेजी|भेज|मँगवाया|मंगवाया|मंगवा|कटवाए|कटवा|बनवाया|बनवा|किया|की',
    TOOK='(?: (?:didh|lidh|nakhy|aavy)[aiou]| (?:diy|liy)[ae]| (?:di|li|kari|kar|aaya|che|chhe|hai|hata|hatu|tha|thi|દીધ[ુોાી]ં?|લીધ[ુોાી]ં?|નાખ્ય[ુોા]ં?|નાખી|છે|હતું|दिया|दी|दिए|लिया|ली|लिए|है|था|थी))*',
    OVER=new RegExp('^(.{3,60}?) (?:'+PASTS+')'+TOOK+'$','u'),OVER_EN=/^(?:i |we |have |just )*(?:read|wrote|sent|booked|ordered|posted|renewed|took|did) (.{3,50})$/u,
    VAGUE=/^(?:minutes?|kalak|hours?|thak|kaa?m|work|maja+|aa?raa?m|rest|vaa?t|baa?t|bov|bahu|bohot|khub|ghanu|thodu|thoda|kaik|kuch|kai|something|nothing|phone|message|call|time|yaad|yad|gusso|gussa|prem|pyar|maaf|madad|help|try|koshish|divas|day|aakho|aakhu|dava|dawa|dawai|goli|tablets?|medicines?|page|pages|paana|vastu|kharch|kharcho|nasto|lunch|dinner|breakfast|khana|nashta|mistake|bhul|fight|jhagdo|jagdo|કામ|મજા|આરામ|વાત|બહુ|ખૂબ|ઘણું|થોડું|કંઈક|ફોન|યાદ|ગુસ્સો|પ્રેમ|મદદ|દિવસ|દવા|ગોળી|પાના|પેજ|ખર્ચ|નાસ્તો|ભૂલ|ઝઘડો|काम|मज़ा|मजा|आराम|बात|बहुत|कुछ|थोड़ा|फ़ोन|फोन|याद|गुस्सा|प्यार|मदद|कोशिश|दिन|दवा|दवाई|गोली|पेज|पन्ने|खर्च|नाश्ता|खाना|गलती|झगड़ा)$/u;
  function over(text){
    const hit=OVER.exec(text)||OVER_EN.exec(text);if(!hit||/(?:^| )(?:ketl[aiou]|kitn[aei]|how|pachi|pachu|કેટલ[^ ]*|પછી|कितन[^ ]*|बाद)(?= |$)|₹|\b(?:rs|rupees?|rupiya|rupaye)\b|રૂપિયા|रुपये/u.test(text))return null;
    const words=hit[1].split(' ').filter(item=>!SMALL.has(item)&&!/^\d/.test(item)&&!/^(?:ja|jai|aavi|kari|kar|i|we|ma|minutes?|mins?|kalak|hours?|મિનિટ|કલાક|मिनट|માં|में)$/.test(item)).map(item=>item.replace(/(?<=[\p{L}\p{M}]{2})(?:ને|નો|ની|નું|ના)$/u,''));
    return words.length&&words.length<5&&words.some(item=>!VAGUE.test(item))?{kind:'finished',words,soft:true}:null;
  }
  /** "Light bill bhari didhu, ba sathe vaat thai" is two things. They are parted only when each is something that was done. */
  function didAll(raw){
    const parts=String(raw).split(/\s*(?:[\n¶;,]|\s(?:and|ane|aur|અને|और)\s)\s*/u).map(part=>part.trim()).filter(Boolean);if(parts.length<2||parts.length>6)return null;
    const all=parts.map(text=>({text,deed:did(text)}));
    // "Milk ane bread lai lidha", "bought milk and bread": one verb for all of them, as long as the others are things a shop sells.
    if(all.some(one=>one.deed?.kind==='more'))for(const one of all)if(!one.deed&&MARKET()?.known(one.text)&&one.text.split(' ').length<4)one.deed={kind:'more',words:one.text.toLocaleLowerCase().split(' ').filter(word=>!/^\d/.test(word)&&!UNIT.test(word)&&!SMALL.has(word))};
    return all.every(one=>one.deed&&!['off','move'].includes(one.deed.kind))?all:null;
  }
  if(typeof module!=='undefined'){module.exports={did,didAll};return}

  const t=value=>window.SaathiI18n?.t(value)||value,fill=(text,values)=>Object.entries(values).reduce((line,[key,value])=>line.replaceAll('{'+key+'}',value),t(text));
  const lang=()=>document.documentElement.lang||'en',rupees=value=>new Intl.NumberFormat(lang()+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(value)%1?2:0}).format(value);
  const date=day=>window.SaathiClock.say(day+'T00:00Z',{weekday:'long',day:'numeric',month:'long'},'UTC');
  const PAGE={lived:['someday','Someday'],paid:['bills','Bills'],talked:['people','Your people'],more:['supplies','What runs out'],out:['supplies','What runs out'],ate:['food','Food'],back:['debts','Lent and borrowed'],finished:['tasks','Planner'],off:['calendar','Calendar'],move:['calendar','Calendar'],eased:['body','Health'],drank:['habits','Habits'],away:['daily','Comes every day']},OF={peg:['pegs','Who has what'],wish:['someday','Someday'],bring:['bring','To bring'],daily:['daily','Comes every day'],meeting:['meetings','Meetings'],reminder:['reminders','Reminders'],task:['tasks','Planner'],thing:['home','Home'],habit:['habits','Habits']},place=(deed,item)=>OF[item?.of]||PAGE[deed.kind];
  const ALREADY={out:'{title} is already marked as run out.',paid:'{title} is already marked as paid.',talked:'Your talk with {title} is already written for today.',ate:'{title} is already written for today.',finished:'{title} was already done today.',lived:'{title} was already done today.'};
  const lasted=days=>t(days===1?'It was there for 1 day.':'It was there for {count} days.').replace('{count}',new Intl.NumberFormat(lang()+'-IN').format(days));
  const node=(tag,text,name)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(name)el.className=name;return el};
  /** One thing that was done: how to mark it, how to take that back, and the sentence that says it. */
  function steps(deed,item){
    const send=(path,method,body)=>({path,method,body});
    if(deed.kind==='paid')return {now:send('/api/bills/'+item.id+'/payment','POST',{due_date:item.day,paid:true}),undo:()=>send('/api/bills/'+item.id+'/payment','POST',{due_date:item.day,paid:false}),line:()=>fill('{title} is paid.',{title:item.title}),more:()=>[(item.amount?rupees(item.amount)+', ':'')+fill('for {day}',{day:date(item.day)})]};
    if(deed.kind==='talked')return {now:send('/api/people/'+item.id+'/talk','POST',{answer:'talked'}),undo:()=>send('/api/people/'+item.id+'/talk','POST',{answer:'undo'}),line:()=>fill('Your talk with {title} is written for today.',{title:item.title}),more:()=>[]};
    if(deed.kind==='ate'){
      const clock=window.SaathiClock.input(new Date()),hour=Number(clock.slice(11,13)),meal={on:clock.slice(0,10),meal:hour<11?'morning':hour<17?'noon':'evening'};
      return {now:send('/api/food/'+item.id+'/eaten','POST',meal),undo:()=>send('/api/food/'+item.id+'/eaten','DELETE',meal),line:()=>fill('{title} is written for today.',{title:item.title}),more:()=>[]};
    }
    if(deed.kind==='move'){
      // What was not said stays: a new day keeps the hour, and a new hour keeps the day.
      const today=window.SaathiClock.date(),day=deed.day||item.day||today,clock=deed.clock||item.time||(item.of==='task'?'23:59':'20:00'),at=(day,clock)=>window.SaathiClock.fromInput(day+'T'+clock);
      if(item.of==='thing')return !deed.day?null:{now:send('/api/home/'+item.id,'PATCH',{next_on:deed.day}),undo:()=>send('/api/home/'+item.id,'PATCH',{next_on:item.day}),line:()=>fill('{title} is now on {day}.',{title:item.title,day:date(deed.day)}),more:()=>[]};
      const path='/api/'+item.of+'s/'+item.id,as=(day,clock)=>item.of==='meeting'?{starts_at:at(day,clock)}:item.of==='task'?{due_at:day?at(day,clock||'23:59'):null}:{action:'update',next_run_at:at(day,clock)},when=item.of==='task'&&clock==='23:59'?date(day):window.SaathiClock.say(day+'T'+clock+'Z',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'},'UTC');
      return {now:send(path,'PATCH',as(day,clock)),undo:()=>send(path,'PATCH',as(item.day,item.time)),line:()=>fill('{title} is now on {day}.',{title:item.title,day:when}),more:()=>item.every==='weekly'?[t('Every week from then on.')]:[]};
    }
    if(deed.kind==='drank'){const many=Number(deed.amount),glasses=(text,value)=>fill(value===1?text[0]:text[1],{count:new Intl.NumberFormat(lang()+'-IN').format(value)});return {now:send('/api/water','POST',{glasses:many,name:item.title}),undo:()=>send('/api/water','POST',{glasses:-many}),line:()=>glasses(['One glass of water is written.','{count} glasses of water are written.'],many),more:got=>got.today>many?[glasses(['1 glass so far today.','{count} glasses so far today.'],got.today)]:[]}}
    if(deed.kind==='eased')return {now:send('/api/body/aches/'+item.id,'PUT',{ended:true}),undo:()=>send('/api/body/aches/'+item.id,'PUT',{ended:false}),line:()=>fill('{title}: it stopped today.',{title:item.title}),more:got=>[lasted(got.ache.days)]};
    if(item.of==='daily'){
      const on=new Date(window.SaathiClock.date()+'T00:00:00Z');on.setUTCDate(on.getUTCDate()+(deed.shift||0));const day=on.toISOString().slice(0,10),path='/api/daily/'+item.id+'/mark',number=value=>new Intl.NumberFormat(lang()+'-IN',{maximumFractionDigits:2}).format(value),amount=deed.kind==='away'?'0':deed.amount;
      if(deed.kind==='more'&&item.monthly)return null;
      return {now:send(path,'POST',{day,amount}),undo:got=>send(path,'POST',{day,amount:got.was}),line:()=>deed.kind==='away'?fill('{title}: did not come. {day} is marked.',{title:item.title,day:date(day)}):fill('{title}: {amount} is written for {day}.',{title:item.title,amount:[number(amount),item.unit].filter(Boolean).join(' '),day:date(day)}),
        more:got=>[item.monthly?fill(got.comer.away===1?'1 day missed this month.':'{count} days missed this month.',{count:number(got.comer.away)}):fill('{amount} so far this month.',{amount:rupees(got.comer.total)})]};
    }
    if(item.of==='wish')return {now:send('/api/someday/'+item.id+'/lived','POST',{lived:true}),undo:()=>send('/api/someday/'+item.id+'/lived','POST',{lived:false}),line:()=>fill('{title}. You did it.',{title:item.title}),more:()=>[t('If it was good, tell me. I will keep it with your good moments.')]};
    if(item.of==='bring')return {now:send('/api/bring/'+item.id+'/brought','POST',{brought:true}),undo:()=>send('/api/bring/'+item.id+'/brought','POST',{brought:false}),line:()=>fill('{title} is off the list.',{title:item.title}),more:()=>[]};
    if(deed.kind==='more'){
      const added=Number(deed.amount)>0?deed.amount:item.bought;
      return {now:send('/api/supplies/'+item.id+'/more','POST',{amount:added,ends_on:item.ends_on}),undo:got=>send('/api/supplies/'+item.id,'PUT',{name:item.title,unit:item.unit,amount:item.left,filled:item.filled,bought:item.bought,used:item.used,every_days:item.every_days,remind_days:item.remind_days,brought:got.brought||null}),
        line:()=>fill('{title}: {amount} more is added.',{title:item.title,amount:[new Intl.NumberFormat(lang()+'-IN').format(added),item.unit].filter(Boolean).join(' ')}),more:got=>[fill('Enough until {day}.',{day:date(got.supply.ends_on)})]};
    }
    if(deed.kind==='out')return {now:send('/api/supplies/'+item.id+'/gone','POST',{}),undo:()=>send('/api/supplies/'+item.id,'PUT',{name:item.title,unit:item.unit,amount:item.left,filled:item.filled,bought:item.bought,used:item.used,every_days:item.every_days,remind_days:item.remind_days}),
      line:()=>fill('{title} is marked as run out.',{title:item.title}),more:()=>[fill('When you bring more, say “bought {title}”.',{title:item.title})]};
    if(item.of==='peg')return {now:send('/api/pegs/'+item.id+'/back','POST',{back:true}),undo:()=>send('/api/pegs/'+item.id+'/back','POST',{back:false}),line:()=>item.way==='out'?fill('{title} is home again.',{title:item.title}):fill(item.who?'{title} has gone back to {who}.':'{title} has gone back.',{title:item.title,who:item.who}),more:()=>[]};
    if(deed.kind==='back'){
      const rest=Math.round((Number(item.amount)-Number(item.returned))*100)/100,sum=Number(deed.amount||rest),total=(Math.round((Number(item.returned)+sum)*100)/100).toFixed(2);if(sum>rest)return null;
      return {now:send('/api/debts/'+item.id+'/returned','PUT',{total,seen:item.returned,closed:null}),undo:got=>send('/api/debts/'+item.id+'/returned','PUT',{total:item.returned,seen:got.debt.returned,closed:got.debt.closed}),
        line:()=>fill(item.way==='lent'?'{amount} came back from {title}.':'{amount} went back to {title}.',{amount:rupees(sum),title:item.title}),more:()=>[rest>sum?fill(item.way==='lent'?'{amount} is still to come back.':'{amount} is still to be given back.',{amount:rupees(rest-sum)}):t('Nothing is left between you.')]};
    }
    // What comes round again: the house says when it is next, a habit gets its moon for today.
    if(item.of==='thing')return {now:send('/api/home/'+item.id+'/done','POST',{next_on:item.next_on}),undo:()=>send('/api/home/'+item.id,'PATCH',{next_on:item.next_on,every_months:item.every_months,every_days:item.every_days,remind_days:item.remind_days,done_on:item.done_on}),
      line:()=>fill('{title} is taken care of.',{title:item.title}),more:got=>got.thing.next_on?[fill('Swasthi will bring it back on {date}.',{date:date(got.thing.next_on)})]:[]};
    if(item.of==='habit'){const on=window.SaathiClock.date();return {now:send('/api/habits/'+item.id+'/entries','POST',{completed:true,date:on}),undo:()=>send('/api/habits/'+item.id+'/entries','POST',{completed:false,date:on}),line:()=>fill('{title} is done for today.',{title:item.title}),more:()=>[]}}
    return {now:send('/api/tasks/'+item.id,'PATCH',{completed:true}),undo:()=>send('/api/tasks/'+item.id,'PATCH',{completed:false}),line:()=>fill('Finished: {title}',{title:item.title}),more:()=>[t('One thing less to carry.')]};
  }
  /** One large sentence, smaller lines and what can be pressed, in the place where answers stand. */
  const drawer=(said,{notify,aloud})=>(text,more,acts)=>{
    const box=document.getElementById('captureAnswer');
    const line=node('p',text,'answer-line'),list=node('ul',null,'answer-more'),row=node('div',null,'answer-acts'),asked=node('p',said,'answer-asked');for(const el of [asked,line,list])el.setAttribute('data-user-content','');
    line.tabIndex=-1;list.append(...more.map(item=>node('li',item)));row.append(...acts.map(([label,run,own])=>{const el=node('button',label,'sky-link');el.type='button';if(own)el.setAttribute('data-user-content','');el.onclick=async()=>{for(const one of row.children)one.disabled=true;try{await run()}catch(error){notify(t(error.message),'error');for(const one of row.children)one.disabled=false}};return el}));
    box.replaceChildren(asked,line,...(more.length?[list]:[]),row);box.hidden=false;line.focus({preventScroll:true});box.scrollIntoView({block:'nearest',behavior:window.SaathiSky?.calm.matches?'auto':'smooth'});
    const voice=aloud&&window.SaathiHub?.voice?.();if(voice){const words=new SpeechSynthesisUtterance([text,...more].join(' \n'));words.voice=voice;words.lang=voice.lang;words.rate=.92;speechSynthesis.cancel();speechSynthesis.speak(words)}
  };
  const look=async(deed,api)=>{if(['night','morning'].includes(deed.kind))return [];if(deed.kind==='drank')return [{title:t('Drink water')}];const query=new URLSearchParams({about:'done',kind:deed.kind});if(deed.words.length)query.set('words',deed.words.join(' '));if(deed.kind==='more'&&deed.amount)query.set('amount',deed.amount);if(deed.of)query.set('of',deed.of);return (await api('/api/answer?'+query)).items};
  /** "Su jau chu" begins the night and "uthi gayo" ends it. Said at noon, or with no night begun, it is only answered kindly. */
  async function bed(deed,said,tools){
    const {api,changed}=tools,draw=drawer(said,tools),now=new Date(),hour=Number(window.SaathiClock.input(now).slice(11,13)),going=(await api('/api/sleep')).nights.find(item=>!item.woke_at),hours=going?(now-Date.parse(going.slept_at))/36e5:0;
    window.SaathiAnswers.hush();const open=[fill('Open {page}',{page:t('Sleep')}),()=>{window.SaathiAnswers.hush();if(window.openView)window.openView('sleep');else location.href='/dashboard#sleep'}];
    const back=(path,method,body)=>async()=>{await api(path,{method,...(body?{body:JSON.stringify(body)}:{})});tools.forget?.();draw(t('It is as it was before.'),[],[open]);await changed('sleep')};
    if(deed.kind==='night'){
      if(going||hour>=6&&hour<19){draw(t('Sleep well.'),[],[open]);return true}
      const got=await api('/api/sleep',{method:'POST',body:JSON.stringify({client_id:crypto.randomUUID(),slept_at:now.toISOString()})}),undo=back('/api/sleep/'+got.night.id,'DELETE');
      draw(t('Sleep well.'),[t('The night has begun. When you wake, say “I am up”.')],[[t('Undo'),undo],open]);await changed('sleep');return true;
    }
    if(!going||hours>16||hours<.5){draw(t('Good morning.'),going&&hours>16?[t('A night was left open. Its hour of waking can be written on the Sleep page.')]:[],[open]);return true}
    await api('/api/sleep/'+going.id,{method:'PUT',body:JSON.stringify({slept_at:going.slept_at,woke_at:now.toISOString()})});
    const all=Math.round(hours*60),number=value=>new Intl.NumberFormat(lang()+'-IN').format(value);
    draw(fill('Last night you slept {time}.',{time:fill(all%60?'{hours} hours {minutes} minutes':'{hours} hours',{hours:number(Math.floor(all/60)),minutes:number(all%60)})}),[t('Good morning.')],[[t('Undo'),back('/api/sleep/'+going.id,'PUT',{slept_at:going.slept_at,woke_at:null})],open]);await changed('sleep');return true;
  }
  const whenOf=item=>!item.day?'':item.time?window.SaathiClock.say(item.day+'T'+item.time+'Z',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'},'UTC'):date(item.day);
  /** "Cancel my 5 pm meeting" means the one at five. To move, the day and hour said are the new ones, so they choose nothing. */
  const fits=(deed,all)=>deed.kind==='move'?all:all.filter(item=>(!deed.day||item.day===deed.day)&&(!deed.clock||item.time===deed.clock||item.time&&Math.abs(Number(item.time.slice(0,2))-Number(deed.clock.slice(0,2)))===12&&item.time.slice(3)===deed.clock.slice(3)));
  /** Finds what was meant and marks it. Returns false when nothing by that name is kept, so the words can be saved as they are. */
  async function tell(deed,said,tools){
    if(['night','morning'].includes(deed.kind))return bed(deed,said,tools);
    const {api,notify,changed}=tools,draw=drawer(said,tools),seen_=new Set(),whole=await look(deed,api).then(async items=>{
      // "I called dad" and "returned the library book" can also be a task that was written down.
      if(items.length||!deed.words.length||deed.amount||!['back','talked'].includes(deed.kind))return items;const tasks=(await look({kind:'finished',words:deed.words},api).catch(()=>[])).filter(item=>deed.kind==='back'||/call|phone|talk|vaat|baat|ફોન|કૉલ|કોલ|વાત|फ़?ोन|कॉल|बात/iu.test(item.title));if(tasks.length)deed={...deed,kind:'finished'};return tasks}),
      // Two that are the same in name and hour are one to the person, so they are not asked about.
      all=whole.filter(item=>{const mark=[item.of,item.title.trim().toLocaleLowerCase(),item.day,item.time,item.amount,item.way].join('|');return !seen_.has(mark)&&seen_.add(mark)}),near=!['off','move'].includes(deed.kind)?all:fits(deed,all),found=near.filter(item=>item.already||deed.kind==='off'||steps(deed,item));if(!found.length&&all.length&&['off','move'].includes(deed.kind))return false;if(!found.length){if(all.length)notify(t('That is more than what was left.'),'info');return all.length?'more':false}
    window.SaathiAnswers.hush();
    const door=item=>{const [view,page]=place(deed,item);return {view,open:[fill('Open {page}',{page:t(page)}),()=>{window.SaathiAnswers.hush();if(window.openView)window.openView(view);else location.href='/dashboard#'+view}]}};
    const go=({path,method,body})=>api(path,{method,body:JSON.stringify(body)});
    const mark=async item=>{
      const {view,open}=door(item);
      // Taking something off cannot be taken back, so it is asked once, by name and hour.
      if(deed.kind==='off')return draw(fill('Take {title} off?',{title:item.title}),[whenOf(item),item.every==='weekly'?t('It comes every week. All of them will go.'):item.every==='daily'?t('It comes every day. All of them will go.'):item.every==='monthly'?t('It comes every month. All of them will go.'):''].filter(Boolean),[[t('Yes, take it off'),async()=>{await api('/api/'+item.of+'s/'+item.id,{method:'DELETE'});draw(fill('{title} is off.',{title:item.title}),[],[open]);await changed(view)}],[t('Let it stay'),()=>window.SaathiAnswers.hush()]]);
      if(item.already)return draw(fill(ALREADY[deed.kind],{title:item.title}),[],[open]);
      const step=steps(deed,item),got=await go(step.now);
      tools.remember?.(()=>go(step.undo(got)),[view],step.line());draw(step.line(),step.more(got),[[t('Undo'),async()=>{await go(step.undo(got));tools.forget?.();draw(t('It is as it was before.'),[],[open]);await changed(view)}],open]);await changed(view);
    };
    if(found.length===1)await mark(found[0]);
    else draw(t('Which one?'),[],found.map(item=>[item.title+(deed.kind==='paid'?', '+date(item.day):['off','move'].includes(deed.kind)&&item.day?', '+whenOf(item):''),()=>mark(item),true]));
    return true;
  }
  /** Several things at once. Each that is surely one thing is marked; the words of the others are given back. */
  async function tellAll(list,said,tools){
    const {api,changed}=tools,done=[],left=[];let failed=null;
    for(const {text,deed} of list)try{
      const found=(await look(deed,api)).filter(item=>item.already||steps(deed,item));if(found.length!==1){left.push(text);continue}
      const [item]=found;if(item.already){done.push({line:fill(ALREADY[deed.kind],{title:item.title})});continue}
      const step=steps(deed,item),got=await api(step.now.path,{method:step.now.method,body:JSON.stringify(step.now.body)});done.push({line:step.line(),undo:step.undo(got),view:place(deed,item)[0]});
    }catch(error){left.push(text);failed=error}
    if(!done.length){if(failed)throw failed;return left}
    const fresh=done.filter(one=>one.undo),takeAll=async()=>{while(fresh.length){const {path,method,body}=fresh.at(-1).undo;await api(path,{method,body:JSON.stringify(body)});fresh.pop()}},views=[...new Set(fresh.map(one=>one.view))],count=new Intl.NumberFormat(lang()+'-IN').format(fresh.length),draw=drawer(said,tools),refresh=async()=>{for(const view of new Set(fresh.map(one=>one.view)))await changed(view)};window.SaathiAnswers.hush();if(fresh.length)tools.remember?.(takeAll,views,fresh.map(one=>one.line).join(' '));
    draw(fresh.length===1?fresh[0].line:fresh.length?fill('{count} things are marked.',{count}):done[0].line,(fresh.length===1?done.filter(one=>one!==fresh[0]):fresh.length?done:done.slice(1)).map(one=>one.line),fresh.length?[[t('Undo'),async()=>{
      // The last one first, and one that was taken back is not tried twice.
      await takeAll();tools.forget?.();for(const view of views)await changed(view);draw(t('It is as it was before.'),[],[]);
    }]]:[]);
    // The box is emptied at once; the pages catch up by themselves.
    refresh().catch(()=>{});return left;
  }
  window.SaathiDeeds={did,didAll,tell,tellAll};
})();
