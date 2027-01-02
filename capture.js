/* One box for whatever comes to mind. It runs on the device with plain rules: nothing is sent until the person saves. */
(function(){
  'use strict';
  const DAY=864e5;
  // Words in English, Gujarati, Hindi, and Gujarati or Hindi typed in Latin letters.
  const W={
    now:'today|tonight|aaje|aje|aaj|આજે|आज',
    next:'tomorrow|tmrw|aavti ?kale|avti ?kale|kaale|kale|kal|આવતી ?કાલે|કાલે|कल',
    after:'day after tomorrow|para?m ?di?va?se?|parso|પરમ ?દિવસે|परसों',
    morning:'in the morning|morning|savare|savaare|subah|સવારે|सुबह',
    noon:'in the afternoon|afternoon|bapore|dopahar|બપોરે|दोपहर',
    evening:'in the evening|evening|sanje|saanje|shaam|sham|સાંજે|शाम',
    night:'at night|tonight|night|ratre|raatre|raate|raat|rate(?= ?\\d{1,2}(?::\\d\\d| ?(?:vage|vagye|vagya|baje)))|રાત્રે|रात',
    oclock:'vagye|vage|baje|vagya|o.?clock|વાગ્યે|વાગે|बजे',
    daily:'(?:every|each)(?= (?:single )?(?:morning|evening|night|afternoon|noon)(?![\\p{L}]))|(?:dar|har|દર|हर)(?= (?:sava+re?|sa+nje|sa+nj|ra+te|ra+tre|ra+t|bapore|subah|sha+m|dopahar|સવારે|સાંજે|રાત્રે|રાતે|બપોરે|सुबह|शाम|रात|दोपहर)(?![\\p{L}\\p{M}]))|every ?day|daily|darroj|dar roj|har roj|roj|har roz|roz|har din|હર રોજ|हर दिन|દરરોજ|રોજ|हर रोज़|हर रोज|रोज़|रोज',
    weekly:'every week|weekly|dar athvadiye|har hafte|દર અઠવાડિયે|हर हफ़्ते|हर हफ्ते',
    monthly:'every month|monthly|dar mahine|har mahine|દર મહિને|हर महीने',
    yearly:'every year|yearly|dar varshe|har saal|દર વર્ષે|हर साल',
    every:'every|dar|har|દર|हर',
    bill:'bill|bills|recharge|rent|emi|premium|subscription|netflix|spotify|hotstar|sip|loan|insurance(?: premium)?|(?:vima no |lic no |loan no )?(?:hapto|hafto)|kist|kisht|vimo|વીમો|बीमा|fee|fees|pay|bhadu|bhaadu|bharvu|bharvanu|bharvani|bharva|kiraya|bharna|બિલ|રિચાર્જ|ભાડું|ભાડુ|ફી|હપ્તો|ભરવાનું|ભરવાની|ભરવું|बिल|रिचार्ज|किराया|फीस|फ़ीस|क़?ि[सश]्त|भरना',
    meeting:'meeting|presentation|seminar|webinar|meet(?! (?:ne|e|no|ni|nu|na|sathe|saathe|ko|ka|ki|ke|se|pase))|viva|practical|class|lecture|tuition|interview|appointment|doctor|dentist|mulakat|મીટિંગ|મુલાકાત|ક્લાસ|ટ્યુશન|ઇન્ટરવ્યુ|એપોઇન્ટમેન્ટ|ઍપોઇન્ટમેન્ટ|એપોઈન્ટમેન્ટ|अपॉइंटमेंट|अपॉइन्टमेंट|ડૉક્ટર|ડોક્ટર|मीटिंग|मुलाकात|क्लास|ट्यूशन|इंटरव्यू|डॉक्टर',
    spent:'spent|paid(?= (?:₹|rs|\\d))|debited|kharch(?:o|ya|yo)?(?: (?:karyo|karya|thayo|thaya|kiya|kiye|hua|hue))?|vaprya|vaparya|vapraya|ખર્ચ(?:ો|્યા|્યો)?(?: (?:કર્યો|કર્યા|થયો|થયા))?|વાપર્યા|વપરાયા|ख़?र्च(?:ा|े)?(?: (?:किया|किए|किये|हुआ|हुए))?',
    before:'yesterday|gai ?kaale?|gaikal|ગઈ ?કાલે|बीते कल',
    talk:'call|phone|talk to|talk with|speak to|vaat|vat|baat|ફોન|કોલ|વાત|फ़ोन|फोन|कॉल|बात',
    owed:'lent|loaned|borrowed|udha+r(?: (?:aapya|apya|aapyu|lidha|lidhu|diye|diya|liye|liya))?|uchh?h?ina(?: (?:aapya|apya|lidha))?|(?:ઉધાર|ઉછીના)(?: (?:આપ્યા|આપ્યું|લીધા|લીધું))?|उधार(?: (?:दिए|दिये|दिया|लिए|लिये|लिया))?',
    note:'note|notes|nondh|નોંધ|नोट',
    remind:'please remind me|remind me|reminder|remind|yaad karavje|yaad karavjo|yaad karav|yaad (?:apav|devdav)(?:je|jo|i deje)?|yaad dilana|યાદ કરાવજે|યાદ કરાવજો|યાદ કરાવ|याद दिलाना|याद दिला देना',
    task:'task|to ?do|kaam|કામ|काम'
  };
  const MONTHS=['jan(?:uary)?|જાન્યુઆરી|जनवरी','feb(?:ruary)?|ફેબ્રુઆરી|फ़रवरी|फरवरी','mar(?:ch)?|માર્ચ|मार्च','apr(?:il)?|એપ્રિલ|अप्रैल','may|મે|मई','june?|જૂન|जून','july?|જુલાઈ|जुलाई','aug(?:ust)?|ઑગસ્ટ|ઓગસ્ટ|अगस्त','sep(?:t(?:ember)?)?|સપ્ટેમ્બર|सितंबर|सितम्बर','oct(?:ober)?|ઑક્ટોબર|ઓક્ટોબર|अक्टूबर|अक्तूबर','nov(?:ember)?|નવેમ્બર|नवंबर|नवम्बर','dec(?:ember)?|ડિસેમ્બર|दिसंबर|दिसम्बर'].map(names=>names.replace(/[\u0A80-\u0AFF]+/g,'$&(?:એ|ના|ની|નું|માં)?'));
  const NUMBERS=[[1,'ek|one|એક|एक'],[2,'be|do|two|બે|दो'],[3,'tran|teen|three|ત્રણ|तीन'],[4,'char|chaar|four|ચાર|चार'],[5,'panch|paanch|five|પાંચ|पाँच|पांच'],[6,'chha|chhah|chhe|six|છ|छह|छः'],[7,'sat|saat|seven|સાત|सात'],[8,'aath|ath|eight|આઠ|आठ'],[9,'nav|nau|nine|નવ|नौ'],[10,'das|dus|ten|દસ|दस'],[11,'agiyar|agyar|agiar|gyarah|eleven|અગિયાર|ग्यारह'],[12,'bar|baar|barah|twelve|બાર|बारह'],[15,'pandar|pandrah|fifteen|પંદર|पंद्रह|पन्द्रह'],[20,'vis|vees|bees|twenty|વીસ|बीस'],[30,'tris|trees|tees|thirty|ત્રીસ|तीस']];
  const UNIT='minutes?|mins?|hours?|hrs?|days?|weeks?|months?|minit|kalak|divas|athvadiy[aou]|mahin[ao]|ghante|din|haft[ae]|mahine|મિનિટ|કલાક|દિવસ|અઠવાડિય[\\u0ABE\\u0AC1\\u0A82]*|મહિન[\\u0ABE\\u0ACB]|मिनट|घंटे|दिन|हफ़्ते|हफ्ते|महीने',LATER='pachi|ma|baad|mein|પછી|માં|बाद|में|from now|later';
  const FROM='(?:(?: ?(?:thi|થી)| (?:se|से))(?= |$))?';
  // The word, the pieces of an hour in front of it, and "dodh" and "adhi", which are hours and a half by themselves.
  const CLOCK='(?: (?:vage|vagye|vagya|vaage|vaagye|baje|o.?clock)|(?: )?(?:વાગ્યે|વાગે|વાગ્યા|बजे))';
  const SPOKEN=new RegExp('(^|[^\\p{L}\\p{M}\\p{N}])((?:sad[aeh]+|saad[aeh]+|sav?a|sawa|pon[ae]|paun[ae]|સાડા|સવા|પોણા|साढ़े|साढे|सवा|पौने) )?('+NUMBERS.map(n=>n[1]).join('|')+'|(?<=[aeાેा] )\\d{1,2})('+CLOCK+')(?![\\p{L}\\p{M}])','iu');
  const ODD=new RegExp('(^|[^\\p{L}\\p{M}\\p{N}])(dodh|dedh|adhi|dhai|adhai|દોઢ|અઢી|डेढ़|डेढ|ढाई|अढ़ाई)('+CLOCK+')(?![\\p{L}\\p{M}])','iu');
  const HALVES=new RegExp('(^|[^\\p{L}\\p{M}\\p{N}])(half past|quarter past|quarter to) ('+NUMBERS.map(n=>n[1]).join('|')+'|\\d{1,2})(?![\\p{L}\\p{M}\\p{N}])','iu');
  const COUNTED=new RegExp('(^|[^\\p{L}\\p{M}\\p{N}])('+NUMBERS.map(n=>n[1]).join('|')+')( (?:'+UNIT+')(?: (?:'+LATER+'))(?![\\p{L}\\p{M}])|(?<=(?:in|after) [a-z]+) (?:'+UNIT+')(?![\\p{L}\\p{M}]))','iu');
  const DAYS=['sunday|sun(?= \\d)|ravivare?|રવિવારે?|रविवार','monday|mon|somvare?|સોમવારે?|सोमवार','tuesday|tue|mangalvare?|મંગળવારે?|मंगलवार','wednesday|wed|budhvare?|બુધવારે?|बुधवार','thursday|thurs?|guruvare?|ગુરુવારે?|गुरुवार','friday|fri|shukravare?|shukrvare?|શુક્રવારે?|शुक्रवार','saturday|sat(?= \\d)|shanivare?|શનિવારે?|शनिवार'];
  // What should not be kept waiting while it is written down.
  const OVER=/(?:^| )(?:\p{L}*(?:gay[aoiu]|gai|thay[aoiu]|aavy[aoiu]|kary[aoiu]|mal[yi][aou]?|lakhy?[iuoa]|padi|pady[aou]|aavdy[uoa]|aapy[aou]|aapi|lidh[aiou]|didh[aiou]|banavy[aou]|banavi|joy[aou]|vanchy[aou]|vanchi|ramy[aou]|shikhy[aou]|chuky[aou]|bhuly[aou]|hasy[aou]|sambhaly[aou]|vavy[aou])|(?:ho gay[aie]|ki|kiya|likha|likhi|mila|mili|aaya|aayi|dekha|padha)|ગયો|ગયું|ગઈ|ગયા|થયું|થયો|થઈ|આવ્યો|આવ્યું|આવી|કર્યું|કર્યો|કરી|મળ્યું|મળ્યો|મળી|લખ્યું|લખી|આપ્યું|આપ્યા|લીધું|દીધું|જોયું|વાંચ્યું|गया|गई|गए|हुआ|हुई|आया|आई|किया|मिला|मिली|लिखा|लिखी|दिया|देखा|पढ़ा)(?: (?:che|chhe|hai|chu|maja padi|maja aavi|aaje|kale|છે|છું|है|हूँ))?[.!।]?$/iu,
    // What broke or ran out still asks for something.
    UNDONE=/haju |nathi (?:kar|tha|bhar|apav|aapy)|nahi[n]? (?:kiy|hu)|નથી (?:કર|થ|ભર|આપ)|હજી|नहीं (?:किय|हु)|अभी तक|khatam|khalas|kharab|bagd|tut[iy]|tut gay|phut|faat|fati|bandh? (?:th|pad)|utr[iy]|pankch|puncture|ખતમ|ખલાસ|ખરાબ|બગડ|તૂટ|ફૂટ|ફાટ|બંધ|खत्म|ख़त्म|खराब|ख़राब|बिगड़|टूट|फट|फूट|बंद/iu,
    STANDS=/(?:^| )(?:bandh|chalu|slow|dhim[uio]|kharab|bagdel[uoi]|khull[uoi]|dhilu|bhar(?:elu|chak)|khali|stuck|off|on|down|બંધ|ચાલુ|ધીમું|ખરાબ|ખુલ્લું|ખાલી|बंद|चालू|धीमा|खराब|ख़राब|खुला|खाली)(?: (?:chal[ei]|thai gay[uoi]|પડ્યું|ચાલે|चल रहा))? (?:che|chhe|hai|is|છે|है)[.!।]?$|(?:^| )(?:\d{1,3} ?(?:%|percent|taka|ટકા|प्रतिशत)) (?:che|chhe|hai|છે|है)[.!।]?$|(?: no| nu|નો|નું| का) (?:bhav|ભાવ|भाव) (?:\d+ )?(?:che|chhe|hai|છે|है)[.!।]?$|^(?:(?:aaje|aaj|આજે|आज) )?(?:light|lights|paani|pani|internet|net|wifi|network|લાઇટ|પાણી|નેટ|बिजली|पानी|नेट) (?:nathi|nahi|nai|નથી|नहीं)(?: .{2,20} (?:thi|se)|થી| से)?(?: (?:che|hai))?[.!।]?$/iu;
  /** "Mathu dukhe che", "my knee hurts since yesterday": what hurts in the person's own words, and the day it began. */
  function hurts(raw,today){
    let text=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[.!।]+$/u,'').replace(/\s+/g,' ').trim(),began=today;if(!text||text.length>100||/[?\n¶,;]/.test(text))return null;
    const back=days=>{const d=new Date(today+'T00:00Z');d.setUTCDate(d.getUTCDate()-days);return d.toISOString().slice(0,10)},take=(pattern,days)=>{const hit=pattern.exec(text);if(!hit)return;began=back(days(hit));text=(text.slice(0,hit.index)+' '+text.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim()};
    take(/(?:^| )(?:since |from )?(?:yesterday|last night)$|(?:^| )(?:gai ?)?(?:kal|kaal|kale|raat|rat)(?: (?:raat|rat))? ?(?:thi|se)(?= |$)|(?:^| )(?:ગઈ ?)?કાલ(?:થી| થી)(?= |$)|(?:^| )कल से(?= |$)/iu,()=>1);
    take(/(?:^| )(?:since |from )(?:morning|the morning)$|(?:^| )(?:since |from )?(?:this morning|today)$|(?:^| )(?:aaj|aje|aaje|savar|sawar|subah) ?(?:thi|se)?(?= |$)|(?:^| )(?:આજે|આજથી|સવારથી)(?= |$)|(?:^| )(?:आज|सुबह)(?: से)?(?= |$)/iu,()=>0);
    take(/(?:^| )(?:for |since |from )?(?:the (?:last|past) )?(\d{1,2}|be|do|tran|teen|two|three|four|five|a|one|ek|એક|બે|ત્રણ|एक|दो|तीन) (days?|weeks?|months?|divas|din|dino|athvadiy[aou]|hapt[ae]|hafte|mahin[aoe]|દિવસ|અઠવાડિયા|અઠવાડિયું|મહિના|दिन|दिनों|हफ़्ते|हफ्ते|महीने)(?: ?(?:thi|se|થી|से))?(?= |$)/iu,([,n,unit])=>(Number(n)||{be:2,do:2,two:2,'બે':2,'दो':2,tran:3,teen:3,three:3,'ત્રણ':3,'तीन':3,four:4,five:5}[n.toLowerCase()]||1)*(/^(?:week|athv|hapt|haft|અઠ|हफ)/iu.test(unit)?7:/^(?:month|mahin|મહિ|मही)/iu.test(unit)?30:1));
    if(/(?:^| )(?:nathi|nahi|nahin|not|no|dava|davao|medicine|tablet|goli|doctor|syrup|buy|when|how|what|why|kem|kya+r|kyaa?re|kyarthi|kab|shu|ketla|if|jo|dil|heart|like|નથી|ક્યાર|ક્યારથી|કેમ|કેટલા|कब|क्यों|कितने|દવા|नहीं|दवा|दवाई|दिल)(?= |$)/iu.test(text))return null;
    const very='(?:(?:bahu|bahut|bov|khub|thod[uioa]|very|a|the|bad|slight|terrible|ખૂબ|બહુ|થોડું|बहुत|थोड़ा) )*',whom='^(?:(?:i|me|mane|maru|maro|mari|mara|mujhe|mera|mere|meri|my|મને|મારું|મારો|મારી|મારા|मुझे|मेरा|मेरे|मेरी) )?',end='(?: (?:aa?vyo|aa?vyu|aa?vi|aa?ve|thay[aou]?|thai|thayi|lagi|lage|gay[aiou]|raha|rahi|rahe|ho|hai|hain|che|chhe|again|now|too|આવ્યો|આવે|આવી|થાય|થઈ|ગઈ|ગયો|ગયું|છે|है|हैं|हो|रहा|रही|रहे|आ|गई|गया))*$';
    const known=new RegExp(whom+'(?:(?:have|had|got|am having|feel|feeling|am feeling|am) )*'+very+'(?:head ?ache|migraine|(?:stomach|tummy|tooth|back|ear) ?ache|sore throat|sh?ir ?dard|sar ?dard|sardarad|pet ?dard|kamar ?dard|da+nt ?dard|सिर ?दर्द|सरदर्द|पेट ?दर्द|कमर ?दर्द|માથાનો દુખાવો|fever|cough(?: and cold)?|cold(?: and cough)?|flu|nausea|vomiting|loose motions?|zada|jhada|dizzy|dizziness|acidity|cramps|period pain|tav|taav|sh?ardi(?: (?:ane )?(?:udhras|khansi))?|udhras|khaa?nsi|zukaa?m|jukaa?m|bukhaa?r|chakkar|ulti|shwas|saans|gas|તાવ|શરદી|ઉધરસ|ખાંસી|ચક્કર|ઊલટી|ઉલટી|એસિડિટી|बुख़?ार|बुख़ार|सर्दी|ज़ुकाम|जुकाम|खाँसी|खांसी|चक्कर|उल्टी|एसिडिटी)'+end,'iu').test(text)&&!/^(?:cold|gas|flu)$/iu.test(text);
    const sore=new RegExp(whom+'.{2,60}?(?: (?:hurts?|aches?|is (?:hurting|paining|aching|sore|swollen)|are (?:hurting|paining|sore|swollen)|pain|paining|dukhe|dukhay|dukhav[oa](?: (?:bahu |bov )?(?:vadhi|vadhyo|vadhto))?|ma (?:soja|sojo|soji|sujan)|dard|balva|balatra|bale(?= (?:che|chhe))|ma bale|mein jalan|jalan|બળે|जलन|sujan|soji|sojo|સોજો|દુખે|દુખાય|દુખાવો|બળતરા|दर्द|दुख|दुखता|दुखती|सूजन))'+end,'iu').test(text)||/^(?:(?:i have|i.ve got|there is) )?(?:an? )?(?:bad |slight )?pain in (?:my |the )?.{2,40}$/iu.test(text);
    const both=text.split(/ (?:and|ane|aur|અને|और) /iu);
    if(!known&&!sore&&!(both.length===2&&both.every(part=>hurts(part,today))))return null;
    text=text.replace(/^(?:i(?: am|.m|.ve| have| feel| got)*(?: having| feeling| got)?|me|mane|mujhe|my|maru|maro|mari|mara|mera|mere|meri|મને|મારું|મારો|મારી|મારા|मुझे|मेरा|मेरे|मेरी) (?:(?:a|an|got|have) )*/iu,'');return text.length>1?{words:(text[0].toLocaleUpperCase()+text.slice(1)).slice(0,120),began}:null;
  }
  // "Savare 8 bus": a bare number beside the part of the day is its hour, unless it counts something.
  const PART_HOUR=/(?:^|\s)(?:savare|savaare|bapore|sanje|saanje|raate|ratre|subah|shaam|dopahar|raat|સવારે|બપોરે|સાંજે|રાત્રે|રાતે|सुबह|दोपहर|शाम|रात)(?: ko| को)? (\d{1,2})(?=\s+(?:bus|train|flight|class|gym|yoga|walk|meeting|doctor|tuition|exam|call|બસ|ટ્રેન|ક્લાસ|બસની|बस|ट्रेन|क्लास)(?![\p{L}\p{M}])|\s*$)/iu;
  const FEAST=typeof module!=='undefined'?require('./festivals.js'):window.SwasthiFestivals;
  const BANK=typeof module!=='undefined'?require('./bank-words.js'):window.SwasthiBankWords;
  const PLACE=typeof module!=='undefined'?require('./places.js'):window.SwasthiPlaces;
  const MARKET=typeof module!=='undefined'?require('./market.js'):window.SwasthiMarket,DAYOFF=typeof module!=='undefined'?require('./day-words.js'):window.SwasthiDays,KIN=typeof module!=='undefined'?require('./kin-words.js'):window.SwasthiKin,PEGS=typeof module!=='undefined'?require('./peg-words.js'):window.SwasthiPegs,NIGHTS=typeof module!=='undefined'?require('./night-words.js'):window.SwasthiNights,MOVE=typeof module!=='undefined'?require('./move-words.js'):window.SwasthiMove,CYCLE=typeof module!=='undefined'?require('./cycle-words.js'):window.SwasthiCycle,WISH=typeof module!=='undefined'?require('./wish-words.js'):window.SwasthiWishes,CARE=typeof module!=='undefined'?require('./care-words.js'):window.SwasthiCareWords,TROUBLE=typeof module!=='undefined'?require('./trouble.js'):window.SwasthiTrouble;
  const pad=value=>String(value).padStart(2,'0');
  const plus=(date,days)=>new Date(Date.parse(date)+days*DAY).toISOString().slice(0,10);
  const real=(y,m,d)=>{const at=new Date(Date.UTC(y,m-1,d));return at.getUTCMonth()===m-1&&at.getUTCDate()===d?at.toISOString().slice(0,10):null};

  const COUNT={};for(const list of ['one two three four five six seven eight nine ten eleven twelve','એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ એકવીસ બાવીસ ત્રેવીસ ચોવીસ પચીસ છવ્વીસ સત્તાવીસ અઠ્ઠાવીસ ઓગણત્રીસ ત્રીસ એકત્રીસ','एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस'])list.split(' ').forEach((word,index)=>{COUNT[word]=index+1});
  Object.assign(COUNT,{'પચ્ચીસ':25,'દશ':10,'पांच':5,'छः':6,'छ':6,'पन्द्रह':15});
  /** Spoken clock times and dates come back as words. They become digits only beside a word that needs a number, so names stay as they were said. */
  function spoken(raw){
    const number='('+Object.keys(COUNT).sort((a,b)=>b.length-a.length).join('|')+'|\\d{1,2})',edge='(?<![\\p{L}\\p{M}\\p{N}])',end='(?![\\p{L}\\p{M}\\p{N}])',value=word=>COUNT[word.toLowerCase()]||Number(word),at=(hour,minute)=>(hour<1?12:hour)+':'+pad(minute);
    let text=raw.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966);
    const clock=(source,change)=>{text=text.replace(new RegExp(edge+source+end,'giu'),change)},hour='(?= (?:વાગ્યે|વાગે|बजे))';
    clock('(?:દોઢ|डेढ़|डेढ)'+hour,'1:30');clock('(?:અઢી|ढाई)'+hour,'2:30');
    clock('(?:સાડા|साढ़े|साढे) '+number+hour,(_,n)=>at(value(n),30));clock('(?:સવા|सवा) '+number+hour,(_,n)=>at(value(n),15));clock('(?:પોણા|पौने) '+number+hour,(_,n)=>at(value(n)-1,45));
    clock('half past '+number,(_,n)=>at(value(n),30));clock('quarter past '+number,(_,n)=>at(value(n),15));clock('quarter to '+number,(_,n)=>at(value(n)-1,45));
    clock('at '+number+'(?= *(?:$|[,.]|a\\.?m|p\\.?m|(?:in|on|tomorrow|today|tonight)(?![\\p{L}])))',(_,n)=>'at '+value(n));clock(number+"(?= (?:વાગ્યે|વાગે|बजे|o.?clock|a\\.?m|p\\.?m|તારીખે?|तारीख़?|દિવસે?|दिन|days?|કલાક|घंटे|hours?|મિનિટ|मिनट|minutes?|"+MONTHS.join('|')+'))',(_,n)=>value(n));
    return text;
  }

  /** "500 put aside for the laptop", in the words people use for it. Returns the amount and what it is for. */
  function putAside(text){
    const sum='(?:₹|rs\\.?)? ?(\\d[\\d,]*(?:\\.\\d{1,2})?)(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?',done='(?:bachav(?:ya|yu|i|e|va)|bacha(?:ye|ya|yi|e)|bacha liye|(?:alag|baju ?(?:par|e|ma)) (?:mu[ck]+(?:ya|yu|i|va)|ra[ck]?kh(?:ya|yu|e|a|i))|jama (?:karya|karyu|kiye|kiya)|બચાવ્યા|બચાવ્યું|બચાવી|(?:અલગ|બાજુ ?(?:પર|એ|માં)) (?:મૂક્યા|મૂક્યું|મુક્યા|રાખ્યા|રાખ્યું)|જમા (?:કર્યા|કર્યું)|बचाए|बचाये|बचाया|बचा लिए|अलग (?:रखे|रखा|किए|किये)|जमा (?:किए|किये|किया))(?: (?:che|chhe|hai|hain|છે|है|हैं))?',mate=' ?(?:ne mate|na mate|mate|maate|ke liye|ના માટે|માટે|के लिए)',lead='^(?:i(?: have|.ve)? |me |mein |maine |aaje |aje |aaj |today,? |મેં |આજે |मैंने |आज )*';
    const tail='[\\s.!।]*$',said=pattern=>new RegExp(pattern,'iu').exec(text);let hit,name,amount;
    if(hit=said(lead+'(?:put|set|keep|kept) '+sum+' (?:aside|away) (?:for|towards) (.+?)'+tail)||said(lead+'(?:put|set|keep|kept) (?:aside|away) '+sum+' (?:for|towards) (.+?)'+tail)||said(lead+'saved? '+sum+' (?:for|towards) (.+?)'+tail))[,amount,name]=hit;
    else if(hit=said(lead+'(.+?)'+mate+' '+sum+' '+done+tail))[,name,amount]=hit;
    else if(hit=said(lead+sum+' '+done+' (.+?)'+mate+tail)||said(lead+sum+' (.+?)'+mate+' '+done+tail))[,amount,name]=hit;
    if(!hit||/\d/.test(name))return null;
    name=name.replace(/^(?:the|my|our|a|an|maro|mara|mari|mere|mera|meri|મારા|મારી|મારું|मेरे|मेरी) /iu,'').replace(/(?: (?:today|aaje|aaj|now)|[,.;])+$/iu,'').trim().slice(0,80);
    return name&&Number(amount.replace(/,/g,''))>0?{name,amount:amount.replace(/,/g,'')}:null;
  }
  /** "Goa trip mate 15000 bhega karva che" is a wish for money that is not there yet. Returns what it is for and how much. */
  function toSave(text){
    const sum='(?:₹|rs\\.?)? ?(\\d[\\d,]*)(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?',mate='(?: ?(?:mate|maate|ke liye|na mate|માટે|ના માટે|के लिए))',
      want='(?:(?:bhega|bhegu|jama|save|alag|ભેગા|જમા|સેવ|जमा|सेव|इकट्ठे|इकट्ठा) (?:karva|karvana|karvanu|karne|karna|કરવા|કરવાના|करने|करना)|bachavva|bachavvana|bachavanu|bachane|bachana|jodva|jodvana|બચાવવા|બચાવવાના|જોડવા|बचाने|बचाना|जोड़ने)(?: (?:che|chhe|hai|hain|છે|है|हैं))?',tail='[\\s.!।]*$',said=pattern=>new RegExp('^(?:(?:mare|maare|mujhe|amare|hume|મારે|અમારે|मुझे|हमें) )?'+pattern+tail,'iu').exec(text);let hit,name='',amount;
    if(hit=said('(?:i )?(?:want to|need to|have to|must|will|plan to)? ?save(?: up)? '+sum+'(?: (?:for|towards) (.+?))?'))[,amount,name='']=hit;
    else if(hit=said('(?:([^\\d]{2,80}?)'+mate+' )?'+sum+' '+want))[,name='',amount]=hit;
    else if(hit=said(sum+' ([^\\d]{2,80}?)'+mate+' '+want))[,amount,name]=hit;
    if(!hit||!(Number(amount.replace(/,/g,''))>=10))return null;
    return {name:(name||'').replace(/^(?:the|my|our|a|an|new|maro|mara|mari|mere|mera|meri|navu|navo|navi|મારા|મારી|મારું|मेरे|मेरी) /iu,'').trim().slice(0,80),amount:amount.replace(/,/g,'')};
  }
  /** Money that must last, and its last day: the end of this week or of this month. */
  function budgetOf(raw,now){
    const text=String(raw).trim().replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d),(?=\d{2,3})/g,'$1').replace(/[.!।]+$/u,'').replace(/\s+/g,' ');
    const sum='(?:₹ ?|rs\\.? ?)?(\\d{2,7})(?: ?(?:₹|rs|rupees?|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?',be='(?: (?:is|che|chhe|hain|hai|हैं|rakhvu che|rakhyu|rakhvanu che|છે|રાખવું છે|है))?',own='(?:(?:my|mara|maru|maro|mera|mere|મારું|મારા|मेरा) )?',
      month='(?:(?:aa|is|this|aakho|pu?ro|pura|આ|આખો|इस|पूरा) )?(?:month|mahin[aoe]|mahine|week|athvadi[yu]\\p{L}*|hafte|hafta|મહિન[\\p{M}]*|અઠવાડિય[\\p{M}]*|महीन[\\p{M}]*|हफ़्त[\\p{M}]*|हफ्त[\\p{M}]*)',of="(?: ?(?:nu|no|ni|na|ka|ki|ke|'s|’s|નું|નો|ના|का|के))?",word='(?:budget|bajet|બજેટ|बजट)';
    let hit;for(const line of [own+'(?:'+month+of+' )?'+own+word+be+' '+sum+be+'(?: (?:for |ma )?'+month+of+')?'+be,own+month+of+' '+sum+of+' '+word+be,sum+of+' '+word+'(?: (?:for )?'+month+')?'+be,
      sum+' ?(?:ma|mein|માં|में) '+month+' (?:kadh(?:vano|vo|va)|chalav(?:vano|vo|va)|nikalna|chalana|કાઢવાનો|કાઢવો|ચલાવવાનો|ચલાવવો|निकालना|चलाना)'+be,'(?:mari pase|maari pase|mere paas|i have|મારી પાસે|मेरे पास) '+sum+be+' (?:for |till the end of |until the end of )?(?:the rest of |this )?(?:the )?'+month+of+'(?: (?:ant |end )?(?:sudhi|tak|mate|ke liye|સુધી|માટે|तक|के लिए))?'+be])if(hit=new RegExp('^'+line+'$','iu').exec(text))break;
    // "Mari pase 6000 che 31 january sudhi": the last day is named outright.
    if(!hit){
      const till=new RegExp('^(?:(?:mari|maari|mara) pase|mere paas|i have|મારી પાસે|मेरे पास) '+sum+'(?: (?:left|bachya|baki))?'+be+' (?:(?:and )?(?:it )?(?:must |has to )?(?:last )?(?:till|until|up to) )?(.{2,24}?)(?: (?:sudhi|tak|સુધી|तक)(?: (?:chalav[^ ]*|chalana|ચલાવ[^ ]*|चलाना|kadhva|na|ના|mate))*'+be+')?$','iu').exec(text);
      if(!till||!/ (?:sudhi|tak|till|until|up to|સુધી|तक)(?= |$)/iu.test(text))return null;
      const last=parse('dentist '+till[2],now);return last.day&&last.title.toLowerCase()==='dentist'&&last.day>=now.slice(0,10)?{amount:till[1],ends:last.day}:null;
    }
    const [y,m,d]=now.slice(0,10).split('-').map(Number),week=/week|athvad|haft|અઠવાડિય|हफ़्त|हफ्त/iu.test(text),at=new Date(Date.UTC(y,m-1,d)),end=week?new Date(Date.UTC(y,m-1,d+(7-at.getUTCDay())%7)):new Date(Date.UTC(y,m,0));
    return {amount:hit[1],ends:end.toISOString().slice(0,10)};
  }
  /** "Slept at 11, woke at 6:30" becomes two times. A bare hour lying down is a night hour and a bare hour getting up is a morning one. */
  function asleep(text,now){
    const at='(?:at |around )?(\\d{1,2})(?:[:.]([0-5]\\d))? ?(a\\.?m\\.?|p\\.?m\\.?)?(?: ?(?:vagye|vage|baje|વાગ્યે|વાગે|बजे))?',lay='(?:slept|went to (?:bed|sleep)|suty[ao]|sut[oaiu]|suti|suto|suyo|soya|soyi|soye|સૂતો|સૂતી|સૂતા|સૂઈ ગયો|સૂઈ ગઈ|सोया|सोयी|सोई|सोए|सोये)(?: (?:hato|hati|hata|tha|thi|the))?',rise='(?:woke(?: up)?|got up|up|uth(?:yo|ya|yi|i|a|e)|utthyo|utthi|uthi|ઊઠ્યો|ઊઠી|ઊઠ્યા|ઉઠ્યો|ઉઠી|ઉઠ્યા|उठा|उठी|उठे)',part='(?:(?:raa?t na|raa?t ke|raa?te|ratre|raat ko|raa?t|રાતના|રાતે|रात के|savare|subah|રાત્રે|સવારે|रात को|रात|सुबह) )?',gap='[ ,]*(?:and |ane |aur |અને |और )?(?:i )?';
    const said=pattern=>new RegExp('(?:^|[^\\p{L}\\p{M}])'+pattern+'(?![\\p{L}\\p{M}\\d])','iu').exec(text);
    const hit=said(lay+' (?:from )?'+at+gap+rise+' '+at)||said(part+at+' '+lay+gap+part+at+' '+rise)||said('slept (?:from )?'+at+' ?(?:to|till|until|-) ?'+at)||said(part+at+' (?:thi|se|થી|से) '+part+at+' (?:sudhi |tak |સુધી |तक )?(?:'+lay+'|ungh|ngh|ઊંઘ|ઊંઘ્યો|ઊંઘી|ઊંઘ્યા|neend|नींद)');if(!hit)return null;
    const hour=(h,half,night)=>{h=Number(h);if(h>23)return null;if(half)return h<1||h>12?null:h%12+(/^p/i.test(half)?12:0);return night?h>=7&&h<12?h+12:h===12?0:h:h===12?12:h};
    const from=hour(hit[1],hit[3],true),to=hour(hit[4],hit[6],false);if(from===null||to===null)return null;
    // The night that ended last: getting up is today, or yesterday when that hour has not come yet.
    const rose=pad(to)+':'+pad(hit[5]||0),lain=pad(from)+':'+pad(hit[2]||0);let day=now.slice(0,10);if(day+'T'+rose>now)day=plus(day,-1);
    return rose===lain?null:{from:(lain<rose?day:plus(day,-1))+'T'+lain,to:day+'T'+rose};
  }
  /** The tree that was meant: the same name first, then the only one that shares it. */
  function treeFor(name,dreams){
    const plain=value=>value.toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim(),wanted=plain(name),same=dreams.filter(item=>plain(item.name)===wanted);if(same.length)return same.length===1?same[0]:null;
    const near=dreams.filter(item=>{const own=' '+plain(item.name)+' ';return own.includes(' '+wanted+' ')||(' '+wanted+' ').includes(own)});return near.length===1?near[0]:null;
  }

  /** now is the person's local "YYYY-MM-DDTHH:MM". Returns a guess; the person confirms it. */
  const whereabouts=text=>/(?:^| )(?:kya+n?|kaha+n?|kidhar|where|ક્યાં|कहाँ|कहां|किधर)(?= |$)/iu.test(text);
  const DOSE=/(?<![\p{L}\p{M}])(?:goli|golio|goliyo|tablets?|capsules?|dawa|dava|dawai|davai|medicines?|insulin|syrup|drops|tipa|metformin|thyroid|calcium|vitamin|inhaler|ગોળી|ગોળીઓ|દવા|દવાઓ|ઇન્સ્યુલિન|ટીપાં|गोली|गोलियाँ|दवा|दवाई|इंसुलिन)(?![\p{L}\p{M}])|\d ?mg(?![\p{L}])/iu,
    PART='(?:(?:in the )?(?:morning|noon|afternoon|evening|night)|at (?:noon|night)|savare|bapore|sanje|sanjhe|raa?te|subah|dopahar|shaam|sham|raa?t|સવારે|બપોરે|સાંજે|રાત્રે|રાતે|सुबह|दोपहर|शाम|रात)',PARTS=new RegExp('(?<![\\p{L}\\p{M}])'+PART+'(?![\\p{L}\\p{M}])','iu'),
    NOT_DOSE=/\d ?(?:vage|vagye|baje|am|pm|:|વાગ્યે|વાગે|बजे)|(?<![\p{L}\p{M}])(?:aaje|aaj|kale|kal|today|tonight|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|(?:som|mangal|budh|guru|shukra?|shani|ravi)va?a?re?|buy|get|bring|order|refill|kharid\p{L}*|lavv?\p{L}*|lai a+v\p{L}*|laan\p{L}*|lana|band|stop|check|doctor|આજે|કાલે|લાવ[\p{L}\p{M}]*|ખરીદ[\p{L}\p{M}]*|બંધ|आज|कल|लान[\p{L}\p{M}]*|ख़?रीद[\p{L}\p{M}]*|बंद)(?![\p{L}\p{M}])/iu;
  // "Mahina na chhella divase rent" falls on the 31st, the 30th or the 28th, whichever the month has.
  const MONTH_END=/(?<![\p{L}\p{M}])(?:(?:on )?(?:the )?last day of (?:the|every|each|this) month|(?:(aa|this|आ|इस) )?(?:dar |har )?mahina ?na chhell?[ae] divas[ea]?|(?:(?:dar|har|दर|हर|દર) )?(?:મહિનાના છેલ્લા દિવસે|महीने के (?:आख़िरी|आखिरी) दिन|mahine ke aakhri din)|(?:every |at |at the )?month ?end)(?![\p{L}\p{M}])/iu;
  /** What people say in a shape of their own, put in the shape the rest already understands. Null when nothing needed it. */
  function eased(raw,now){
    const line=String(raw).trim();if(!line||line.length>200||/[\n¶?]/.test(line))return null;let hit;
    // "Apyu" and "apvanu" are how many people write "aapyu" and "aapvanu".
    if(/(?<![\p{L}])ap(?:y[aou]|van[aiou]|vu|vi)(?![\p{L}])/iu.test(line))return line.replace(/(?<![\p{L}])ap(?=(?:y[aou]|van[aiou]|vu|vi)(?![\p{L}]))/giu,'aap');
    // What the road and the bank took is money gone, and so are a worker's wages.
    if(hit=/^(?:aaje |aaj |kale |gaikale )?((?:toll|parking|rickshaw|riksha|auto|taxi|cab|bus|metro|ticket|bhadu|chai|nasto|ટોલ|રિક્ષા|टोल|रिक्शा)(?: (?:nu|no|ka|ki|na))?) (\d{1,5}) (?:thay[aou]|lagy[aou]|hua|hue|laga|lage|થયો|થયું|થયા|हुआ|हुए|लगे)[.!]?$/iu.exec(line))return 'spent '+hit[2]+' '+hit[1];
    if(hit=/^((?:[\p{L}]+ )?(?:emi|hapto|installment|kist|હપ્તો|क़?ि[सश]्त)) (?:(\d{2,7}) )?(?:na |no |nu )?(?:kat(?:y[aou]|ayo|ayu|i gay[aou])|kapa(?:y[aou]|i gay[aou])|kata|kat gay[aie]|debit thay[aou]|cut thay[aou]|કપાયો|કપાયા|कटी|कटा|कट गई)(?: (\d{2,7}))?[.!]?$/iu.exec(line)){const sum=hit[2]||hit[3];if(sum)return 'spent '+sum+' '+hit[1]}
    if(hit=/^(?:aaje |aaj |me |maine )?((?:majur|majoor|mazdoor|mazdur|labou?r|karigar|mistri|kadiyo|kadiya|sutar|suthar|plumber|electrician|rickshaw ?w?ala|coolie|dhobi|મજૂર|કારીગર|કડિયા|मज़दूर|मजदूर|मिस्त्री)) ?(?:ne|ko|ને|को) (\d{2,6}) (?:aapy[aou]|aapi didha|diye|diya|de diye|chukvya|આપ્યા|ચૂકવ્યા|दिए|दे दिए)[.!]?$/iu.exec(line))return 'spent '+hit[2]+' '+hit[1];
    // "June sudhi" and "by June end" mean its last day, not its first.
    const month='('+MONTHS.map(names=>'(?:'+names+')').join('|')+')',edge='(?![\\p{L}\\p{M}])',till='(?: (?:sudhi(?: ?ma| ?me)?|sudhima|tak|સુધી|સુધીમાં|तक))',close='(?: (?:na |ni |ke |no )?(?:end|ant|aakhar|akhar)| ?ના અંત| के अंत)';
    hit=new RegExp('(?<!\\d ?|\\d(?:st|nd|rd|th) )(?<![\\p{L}\\p{M}])(?:'+month+'(?:'+close+'(?: ?ma| ?me|માં| में)?'+till+'?|'+till+')|(?:by |before |till |until )?(?:the )?end of '+month+'|(?:till|until) '+month+')'+edge+'(?! ?\\d)','iu').exec(line);
    if(hit){const at=MONTHS.findIndex(names=>new RegExp('^(?:'+names+')$','iu').test(hit[1]||hit[2]||hit[3])),y=+now.slice(0,4)+(at+1<+now.slice(5,7)?1:0),last=new Date(Date.UTC(y,at+1,0)).getUTCDate();
      const names=['January','February','March','April','May','June','July','August','September','October','November','December'],before=line.slice(0,hit.index).replace(/ (?:by|before|till|until)\s*$/iu,' ');return before+last+' '+names[at]+' '+y+line.slice(hit.index+hit[0].length)}
    const sum='((?:₹ ?|rs\\.? ?)?[\\d૦-૯०-९]{2,6}(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?)';
    // "Ravi pase thi 200 lidha pizza na": the reason may come after.
    if(hit=new RegExp('^(.{2,40}?(?: ?(?:pase|paase) ?thi| પાસેથી| ?પાસે થી| se| से)) '+sum+' (lidh[aiou]|liye|લીધા|लिए|लिये) ([\\p{L}\\p{M} ]{2,30}?) (?:na|no|ni|nu|ka|ke|ki|mate|maate|ke liye|ના|માટે|के|के लिए)[.!।]?$','iu').exec(line))return [hit[1]+' '+hit[2]+' '+hit[3],hit[4]];
    if(hit=new RegExp('^(.{2,40}?(?: (?:ne|ko)|ને| को)) '+sum+' (aa?py[aou]|diye|diya|આપ્યા|दिए|दिये) ([\\p{L}\\p{M} ]{2,30}?) (?:na|no|ni|nu|ka|ke|ki|mate|maate|ke liye|ના|માટે|के|के लिए)[.!।]?$','iu').exec(line))return [hit[1]+' '+hit[2]+' '+hit[3],hit[4]];
    // "Mummy ne 500 dedha" is how many homes say "aapya".
    if(hit=new RegExp('^(.{2,60}?(?: (?:ne|ko)|ને)) '+sum+' (?:dedh[aou]|didh[aou]|દીધા|દીધું)[.!]?$','iu').exec(line))return hit[1]+' '+hit[2]+' aapya';
    // "200 auto ma Meet sathe": a ride shared with someone is still a ride paid for.
    if(hit=new RegExp('^'+sum+' ((?:auto|rickshaw|riksha|cab|taxi|ola|uber|bus|train|petrol|chai|nasto|nashta|hotel|movie|film|pizza|cafe|canteen|restaurant|mess|રિક્ષા|ટેક્સી|હોટલ|નાસ્તા|રિક્ષામાં|रिक्शा|टैक्सी|होटल))(?: ?(?:ma|me|mein)|માં| में)(?: [\\p{L}\\p{M} ]{2,30} (?:sathe|saathe|jode|ke sa+th|સાથે|જોડે|के साथ))?[.!।]?$','iu').exec(line))return hit[2]+' '+hit[1];
    if(hit=new RegExp('^((?:[\\p{L}\\p{M}]+ ){0,3}(?:xerox|zerox|photocopy|printout|ઝેરોક્ષ|ज़ेरॉक्स|जेरॉक्स)) '+sum+'[.!]?$','iu').exec(line))return 'spent '+hit[2]+' '+hit[1];
    if(hit=new RegExp('^((?:[\\p{L}\\p{M}]+ )?(?:pension|pagar|salary|પેન્શન|પગાર|पेंशन|वेतन)) (?:aavi gay?[iou]|aavi gai|aavy[ou]|aa gay[ai]|આવી ગયું|આવી ગયો|આવ્યું|आ गई|आ गया) '+sum+'[.!]?$','iu').exec(line))return hit[1]+' '+hit[2]+' aavyo';
    // "Saree 3000 ni lidhi lagna mate", "school fee 6000 bhari": bought or paid, whatever the order.
    if(hit=new RegExp('^([^\\d]{2,50}?) '+sum+' (?:(?:no|nu|ni|na|ka|ki|ke|ની|નો|નું|ના|का|की|के) )?(?:lidh[aiou]|liy[ae]|kharid[yie]\\p{L}*|bhar[yi]\\p{L}{0,2}|bhari|લીધી|લીધું|લીધો|લીધા|ખરીદ્યું|ભરી|ભર્યું|ભર્યા|लिया|ली|ख़?रीदा|भरी|भरा)((?: [\\p{L}\\p{M}]+){1,3} (?:mate|maate|ke liye|માટે|के लिए))?[.!]?$','iu').exec(line))if(!/(?: |^)(?:pase|paase) ?thi$|(?:^| )(?:dolo|crocin|calpol|pcm|paracetamol|combiflam|azithro\p{L}*|metformin|goli|dava|tablet|ગોળી|દવા|गोली|दवा)(?= |$)|પાસેથી$| (?:se|से)$/iu.test(hit[1]))return 'spent '+hit[2]+' '+hit[1]+(hit[3]||'');
    // "Roommate e mara 200 levana che" and "roommate pase mara 200 baki che" are one debt.
    if(hit=new RegExp('^(.{2,30}?)(?: ?(?:pase|paase)(?: ?thi)?| ae| e| પાસે(?:થી)?|એ) (?:mara|mare|mere|મારા|મારે|मेरे) '+sum+' (?:levana|baki|baaki|lene|લેવાના|બાકી|लेने|बाकी)(?: (?:che|chhe|hai|છે|है))?[.!]?$','iu').exec(line))return hit[1]+' pase thi '+hit[2]+' levana che';
    if(hit=/^(?:i|we) ((?:just )?(?:spent|paid) .+)$/iu.exec(line))return hit[1];
    if(/koi (?:vaa?t|baat) (?:karva|karwa|karne) ?(?:mate |ke liye )?(?:wala|vala|vada|wala|nahi|nathi)|(?:no ?one|nobody) to talk to|કોઈ વાત કરવા(?: માટે|વાળું|વાળા)? ?નથી|कोई बात करने (?:वाला )?नहीं/iu.test(line))return 'aaje ekla lage che';
    if(/koi(?:ni)? ?(?:sathe|se) (?:vaa?t|baat) (?:pan |bhi )?(?:nathi|nahi)|કોઈ(?:ની)? સાથે વાત નથી|किसी से बात नहीं/iu.test(line))return 'aaje ekla lage che';
    // "Kamvali ne 500 upad aapyo": wages given early are still money that went.
    if(hit=new RegExp('^(.{2,40}?)(?: (?:ne|ko)|ને| को) '+sum+' (upad|advance|ઉપાડ|एडवांस) (?:aa?p[yi]\\p{L}*|didh\\p{L}*|diy[ae]|આપ્યો|આપ્યા|दिया|दिए)[.!]?$','iu').exec(line))return 'spent '+hit[2]+' '+hit[1]+' '+hit[3];
    // "Ek kilo tameta 40 rupiya": an amount of something and its price is a purchase.
    if(hit=/^((?:\d+(?:\.\d+)?|ek|be|tran|char|panch|adho|half|do|teen|એક|બે|અડધો|एक|दो|आधा) ?(?:kilo|kg|liter|litre|litar|dozen|packet|કિલો|લિટર|ડઝન|પેકેટ|किलो|लीटर|दर्जन|पैकेट) [\p{L}\p{M} ]{2,30}?)(?: (?:na|nu|ka|ke)| ના)? (?:₹|rs\.? ?)?(\d{1,5}) ?(?:rs|rupiya|rupees|rupaye|રૂપિયા|रुपये)(?: (?:ma|ના|માં))?(?: (?:lidh\p{L}*|liya|liye|aapya|લીધા|लिए))?[.!]?$/iu.exec(line))return 'spent '+hit[2]+' '+hit[1];
    // The weather and a quarrel at home are told, not planned. Yesterday and tomorrow share one word, and the verb says which.
    if(/^(?:(?:aaje|aaj|today|kale|આજે|કાલે|आज|कल) )?(?:(?:bahu|bov|khub|બહુ|बहुत) )?(?:thandi|garmi|varsad|barish|વરસાદ|ઠંડી|ગરમી|ठंड|गर्मी|बारिश)(?: (?:bahu|bov|khub|che|chhe|hai|pade|padi|padyo|aave|ho|rahi|rahyo|બહુ|છે|પડે|बहुत|है|हो|रही)){1,4}[.!]?$/iu.test(line))return 'aaje bahu thandi hati';
    if(hit=/^(?:kale|કાલે|कल) ((?:varsad|barish|વરસાદ|बारिश) (?:pad\p{L}*se|padshe|aavse|hogi|પડશે|આવશે|होगी))[.!]?$/iu.exec(line))return hit[1]+' kale';
    if(/(?:jhagd[oa]|zaghd[oa]|zagad[oa]|ઝઘડો|ઝઘડા|झगड़ा|झगड़े)(?: (?:thay|thai|thaya|kare|kar\p{L}*|hota|hote|ho|થાય|કરે|होता))(?: (?:kare|che|hai|છે|है|roj|daily|roz|રોજ|रोज़|रोज))*[.!]?$/iu.test(line))return 'ghare jhagdo thayo';
    // A day long gone and an age are something to know, not something to do.
    if(!/^note/i.test(line)&&(/(?:umar|umra|ઉંમર|उम्र)(?: (?:che|is|hai))? \d{1,3}(?: (?:varas|varsh|years?|saal|વર્ષ|साल))?(?: (?:che|ni che|hai|છે|है))?[.!]?$/iu.test(line)||/(?:tarikh|date|તારીખ|तारीख़?)(?: (?:che|is|hai))? \d{1,2}[ \/.-][\p{L}\p{M}\d]+[ \/.-](?:19|20)\d\d(?: (?:che|hai|છે|है))?[.!]?$/iu.test(line)&&Number(/(\d{4})\D*$/.exec(line)[1])<+now.slice(0,4)))return 'note: '+line;
    // "Light jase 10 thi 2" has an hour.
    if(hit=/^(.*(?:light|lights|power|pani|paani|water|લાઇટ|પાણી|बिजली|पानी) (?:jase|jashe|nahi aave|nai aave|nahi hoy|cut|bandh|જશે|નહીં આવે|जाएगी|बंद)(?: (?:rahese|rese|રહેશે|रहेगी))?) (\d{1,2})(?: ?(?:thi|to|se|થી|से) ?\d{1,2})(?: (?:vagya|vage|વાગ્યા|बजे))?[.!]?$/iu.exec(line))return hit[1]+' '+hit[2]+' vage';
    // "Mandir ma 51 chadhavya" left the pocket, whatever it was given for.
    if(hit=new RegExp('^((?:mandir|temple|derasar|gurudwara|masjid|dargah|church|haveli|મંદિર|દેરાસર|मंदिर)) ?(?:ma|me|mein|માં|में) '+sum+' (?:chadhavy[aou]|chadhaye?|muky[aou]|daan (?:kary[aou]|kiy[ae])|ચઢાવ્યા|મૂક્યા|चढ़ाए|चढ़ाये)[.!।]?$','iu').exec(line))return 'spent '+hit[2]+' '+hit[1];
    // "Gadi ma petrol 500 nu nakhavyu", "petrol puravyu 500": fuel, whichever way round it is said.
    if(hit=new RegExp('^(?:(?:mari |meri |my )?[\\p{L}\\p{M}]+ ?(?:ma|me|mein|માં|में) )?(petrol|diesel|cng|પેટ્રોલ|ડીઝલ|पेट्रोल|डीज़ल)(?: (?:pura?v[yi][aou]?|bharav[yi][aou]?|nakhav[yi][aou]?|dalva?ya|bharva?ya|પુરાવ્યું|ભરાવ્યું|નખાવ્યું|डलवाया|भरवाया))? '+sum+'(?: (?:nu|ka|નું|का))?(?: (?:pura?v[yi][aou]?|bharav[yi][aou]?|nakhav[yi][aou]?|dalva?ya|bharva?ya|પુરાવ્યું|ભરાવ્યું|નખાવ્યું|डलवाया|भरवाया))?[.!।]?$','iu').exec(line))if(line!==hit[1]+' '+hit[2])return hit[1]+' '+hit[2];
    // "Petrol 300 aaje" and "aaje petrol 300" are one line.
    if(hit=/^([^\d]{2,30}) (\d{2,6}) (aaje|aaj|today|આજે|आज)[.!।]?$/iu.exec(line))return hit[3]+' '+hit[1]+' '+hit[2];
    // "Card thi 500 no petrol", "500 petrol by card": how it was paid is not what it was for.
    const way='(?:(?:debit |credit )?card|upi|gpay|google pay|phonepe|paytm|cash|rokda|કાર્ડ|રોકડા|कार्ड|नकद)';
    if(!/(?:bill|limit|block|udha+r|cashback|recharge)/iu.test(line)){
      if(hit=new RegExp('^'+way+'(?: ?(?:thi|se|ma|mein|થી|માં)| से| में)? '+sum+' (?:(?:no|nu|ni|na|ka|ki|ke|નો|નું|ની|ના|का|की|के) )?([\\p{L}\\p{M}][\\p{L}\\p{M} ]{1,30}?)(?: (?:kary[aou]|lidh[aiou]|liya|kiya|lidho|લીધું|લીધી|लिया))?[.!।]?$','iu').exec(line))return 'spent '+hit[1]+' '+hit[2];
      if(hit=new RegExp('^'+sum+' (?:for )?([\\p{L}\\p{M}][\\p{L}\\p{M} ]{1,30}?) (?:(?:by|with|on|in|using) (?:my )?'+way+'|'+way+'(?: ?(?:thi|se|થી)| से)?)[.!।]?$','iu').exec(line))return 'spent '+hit[1]+' '+hit[2];
    }
    // "Aavta adhvadiye mumbai jav chu" is next week, which the rest already knows.
    const week='(?<![\\p{L}\\p{M}])(?:aa?vta|agle|આવતા|अगले) (?:adhvadiy[ae]|athvadiy[ae]|week|hafte|અઠવાડિયે|हफ़्ते|हफ्ते)(?: ?(?:ma|me|mein)| માં| में)?(?![\\p{L}\\p{M}])';
    if((hit=new RegExp(week,'iu').exec(line))&&!new RegExp('(?<![\\p{L}\\p{M}])(?:'+DAYS.join('|')+')(?![\\p{L}\\p{M}])','iu').test(line)){const rest=(line.slice(0,hit.index)+' '+line.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();if(rest)return rest+' next week'}
    // "Bike service 3 mahine karavvi" comes round again, even without the word "every".
    if(hit=/^((?:[\p{L}\p{M}]+ ){1,4}(?:service|servicing|checkup|check up|સર્વિસ|सर्विस)) (\d{1,2} (?:mahine|મહિને|महीने)) (?:karav?v[aiu]|karavvan[aiu]|karv[aiu]|karvan[aiu]|karana|karani|કરાવવી|કરાવવાની|करानी|करवानी)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.exec(line))return hit[1]+' dar '+hit[2];
    // "Monday is a holiday": the day has a name, and the name is Holiday.
    if(hit=/^(.{3,30}?) (?:is|will be) (?:a |an )?((?:public |bank |school |college )?holiday)[.!]?$/iu.exec(line))return hit[1]+' '+hit[2];
    return null;
  }
  /** "Maths ma 38/50 aavya", "got 18 out of 20 in physics", "sem 3 sgpa 8.2": what a paper brought. */
  const PAPER='mid ?sem(?:ester)?|mid ?term|end ?sem|internals?|externals?|unit test(?: ?\\d)?|class test|quiz(?: ?\\d)?|viva|practicals?|assignment(?: ?\\d)?|lab|finals?|prelims?|test(?: ?\\d)?|paper|exam|ઇન્ટર્નલ|ટેસ્ટ|પરીક્ષા|टेस्ट|परीक्षा';
  function marksOf(raw){
    let line=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[.!।]+$/u,'').replace(/\s+/g,' ').trim().replace(/^(?:(?:aaje|aaj|today|mane|mne|mujhe|mere|i|આજે|મને|आज|मुझे) )+/iu,'');
    line=line.replace(/^([^\d]{2,30}?) marks? (\d{1,4}(?:\.\d{1,2})?) ?\/ ?(\d{1,4}) (?:in|for) ([^\d]{2,40})$/iu,'$4 $1 $2/$3 marks');
    if(!line||line.length>90||/[?\n¶:]/.test(line)||/(?<![\p{L}])(?:bp|pressure|sugar|attendance|hajri|battery|goal|score ?card|cricket|match|run|runs|overs?|vage|vagye|baje|am|pm|aavse|aavshe|joie|joiye|need|chahiye|lavva|હાજરી|મેચ|मैच)(?![\p{L}])/iu.test(line))return null;
    const num='(\\d{1,4}(?:\\.\\d{1,2})?)',of='(?: ?\\/ ?| out of | of | mathi | me se | mein se |માંથી | માંથી | में से )',got='(?:marks? |માર્ક્સ |ગુણ |अंक |मार्क्स )?(?:aa?vy[aou]|aaye|aaya|aae|mile|mila|malya|malyu|thay[aou]|lavy[ao]|scored|આવ્યા|આવ્યું|મળ્યા|आए|आये|मिले)(?: (?:che|chhe|hai|hain|છે|है|हैं))?|marks?|માર્ક્સ|ગુણ|अंक|मार्क्स',inside='(?: ?(?:ma|me|mein)|માં| માં| में| no| na| ka)?';let hit,name,one,all,sure;
    if(hit=new RegExp('^(?:(?:my|maro|maru|mari|mera|meri) )?(?:((?:sem(?:ester)?|year) ?\\d{1,2}|\\d(?:st|nd|rd|th) (?:sem(?:ester)?|year))(?: ?(?:ma|me|nu|no|ni|na|ka|ki))? )?(cgpa|sgpa|spi|cpi|gpa)(?: (?:is|of))? '+num+'(?: ?\\/ ?(\\d{1,2}))?(?: (?:'+got+'|che|chhe|hai|છે|है))?(?: in ((?:sem(?:ester)?|year) ?\\d{1,2}))?$','iu').exec(line)){
      const full=Number(hit[4]||10);return Number(hit[3])<=full&&full<=10?{subject:hit[2].toUpperCase(),title:hit[1]||hit[5]||'',got:hit[3],out:String(full)}:null}
    // "50 mathi 38" says the whole first.
    if(hit=new RegExp('^(?:(.{2,50}?)'+inside+' )?'+num+' ?(?:mathi|me se|mein se|માંથી|में से) '+num+'(?: (?:'+got+'))?$','iu').exec(line)){name=hit[1];all=hit[2];one=hit[3];sure=true}
    else if(hit=new RegExp('^(.{2,50}?)'+inside+' '+num+of+num+'( (?:'+got+'))?$','iu').exec(line)){name=hit[1].replace(/ (?:got|scored)$/iu,'');one=hit[2];all=hit[3];sure=!!hit[4]||/ (?:got|scored)$/iu.test(hit[1])||/ out of | of /i.test(line)}
    else if(hit=new RegExp('^(?:(got|scored|secured) )?'+num+'(?: marks?)?'+of+num+'(?: marks?)? (?:in|for) (?:my |the )?(.{2,50})$','iu').exec(line)){name=hit[4];one=hit[2];all=hit[3];sure=true}
    else if(hit=new RegExp('^(.{2,50}?)'+inside+' '+num+' ?(?:percent|per ?cent|%|taka|ટકા|प्रतिशत) (?:'+got+')$','iu').exec(line)){name=hit[1];one=hit[2];all='100';sure=true}
    else if(hit=new RegExp('^(?:got|scored|secured) '+num+' ?(?:percent|%)(?: marks?)? in (?:my |the )?(.{2,50})$','iu').exec(line)){name=hit[2];one=hit[1];all='100';sure=true}
    // "Physics 24/30" alone is a result only when it cannot be a day of the year.
    if(!name||Number(one)>Number(all)||!Number(all)||!sure&&(Number(all)<13||Number(all)%5)||/\d{3}|(?:^| )(?:bill|rent|fees?|phone|emi|class|room|page|chapter|on|by|water|sleep)(?= |$)/iu.test(name))return null;
    const paper=new RegExp('(?<![\\p{L}\\p{M}])(?:'+PAPER+')(?![\\p{L}\\p{M}])','iu').exec(name),subject=(paper?name.replace(paper[0],' '):name).replace(/ (?:na|no|ni|nu|ka|ki|ke|ma|me|mein)(?= |$)/giu,' ').replace(/\s+/g,' ').trim()||name.trim();
    return {subject,title:paper&&subject!==name.trim()?paper[0]:'',got:one,out:all};
  }
  /** "12 thi 15 january goa trip", "going home from 10 to 14 january", "kale thi 3 divas surat": days away from home, with a first and a last day. */
  const AWAY='trip|tour|pravas|yatra|jatra|vacation|holidays?|picnic|farva|ફરવા|પ્રવાસ|યાત્રા|ટ્રિપ|ટૂર|વેકેશન|યાત્રા|यात्रा|ट्रिप|टूर|घूमने|छुट्टियाँ|छुट्टियां|वेकेशन',GOES='jav(?:a|aa)?(?:nu|nun|no|ni|na)|jvanu|jav chh?u|jau chh?u|ja+ish|ja+ishu|jaiye chh?iye|jaye chh?iye|ja+na|jaane|ja rah[aei]|ja+unga|ja+ungi|ja+yenge|going|go|goes|travell?ing|leaving|visiting|visit|away|જવાનું|જવાનો|જવાની|જાઉં છું|જઈશ|જઈએ છીએ|जाना|जा रह[ाेी]|जाऊ[ँं]गा|जाऊ[ँं]गी|जाएंगे|जाएँगे';
  function tripOf(raw,now){
    const line=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[.!।]+$/u,'').replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])',word=words=>new RegExp(start+'(?:'+words+')'+edge,'iu');
    if(!line||line.length>110||/[?\n¶₹]|\d{3}/.test(line)||word('kharch|exams?|paper|test|class|classes|office|school|college|payment|bill|fees?|booking|book|budget|sale|offer|course|bhega|save|saving|cancel|photos?|yaad|remind|medicine|dava|goli|doctor|meeting|interview|ticket levani|પરીક્ષા|ઓફિસ|સ્કૂલ|કોલેજ|બિલ|परीक्षा|दफ़्तर|स्कूल|कॉलेज|बिल|last|gaya|gai|ગયા|पिछले|hato|hata|hatu|hati|went|was|were|enjoyed|yesterday|gaikale|maja|majja|maza|saru|saras|mast|aavi gay[aou]|mood|man|miss|nathi|not|no|nahi|cancelled|fear|dar|ગઈકાલે|મજા|હતી|હતા|નથી|मज़ा|मजा|नहीं').test(line))return null;
    const named=word(AWAY).test(line),goes=word(GOES).test(line)||word('chh?uttio|ghare|home|gaam|native|ઘરે|ગામ|घर|गाँव|गांव').test(line);if(!named&&!goes)return null;
    const month='('+MONTHS.join('|')+')',nth='(?:st|nd|rd|th)?',tarikh='(?: ?(?:tarikhe?|tarik|date|તારીખે?|तारीख़?))?',through='(?: ?(?:-|–) ?| ?(?:થી|से) ?| (?:to|till|until|thi|se) )',pad=value=>String(value).padStart(2,'0'),today=now.slice(0,10),shift=(day,count)=>new Date(Date.parse(day)+count*864e5).toISOString().slice(0,10);
    const monthOf=words=>MONTHS.findIndex(names=>new RegExp('^(?:'+names+')$','iu').test(words))+1,real=(y,m,d)=>{const day=y+'-'+pad(m)+'-'+pad(d);return new Date(day+'T00:00Z').toISOString().slice(0,10)===day?day:null};
    // A day without a month is the next one that comes. A day with a month is this year, or the next when it has passed.
    const fix=(d,m,least)=>{try{if(m){for(const y of [+now.slice(0,4),+now.slice(0,4)+1]){const day=real(y,m,d);if(day&&day>=least)return day}return null}let y=+least.slice(0,4),n=+least.slice(5,7);for(let turn=0;turn<3;turn++){const day=real(y,n,d);if(day&&day>=least)return day;n++;if(n>12){n=1;y++}}}catch(_){}return null};
    let hit,first=null,last=null,rest=line;const cut=()=>{rest=(line.slice(0,hit.index)+' '+line.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim()};
    if(hit=new RegExp('(?<![\\d:])(?:from )?(\\d{1,2})'+nth+'(?: '+month+')?'+tarikh+through+'(\\d{1,2})'+nth+'(?: '+month+')?'+tarikh+'(?: (?:sudhi|tak|સુધી|तक))?(?! ?(?:vage|vagye|vaage|baje|am|pm|o.?clock|વાગ|बजे))'+edge,'iu').exec(line)){
      const end=hit[4]?monthOf(hit[4]):hit[2]?monthOf(hit[2]):0,begin=hit[2]?monthOf(hit[2]):Number(hit[1])<=Number(hit[3])?end:end?(end+10)%12+1:0;first=fix(+hit[1],begin,today);last=first&&fix(+hit[3],end,first);cut();
    }else if(hit=new RegExp('(?:from )?'+month+' (\\d{1,2})'+nth+through+'(?:'+month+' )?(\\d{1,2})'+nth+edge,'iu').exec(line)){first=fix(+hit[2],monthOf(hit[1]),today);last=first&&fix(+hit[4],monthOf(hit[3]||hit[1]),first);cut()}
    else{
      // "Kale thi 3 divas", "3 days from 12 january": one day to begin with, and how many.
      const count={one:1,ek:1,two:2,be:2,do:2,three:3,tran:3,teen:3,four:4,char:4,five:5,panch:5,six:6,chh:6,seven:7,saat:7,ten:10,das:10,'એક':1,'બે':2,'ત્રણ':3,'ચાર':4,'પાંચ':5,'સાત':7,'एक':1,'दो':2,'तीन':3,'चार':4,'पाँच':5,'पांच':5,'सात':7};
      let length=1,long=new RegExp(start+'(?:for |a )?(\\d{1,2}|'+Object.keys(count).join('|')+') ?-?(divas|days?|din|દિવસ|दिन|week|weeks|athvadiyu?|athvadiya|hafte|hafta|અઠવાડિયું|અઠવાડિયા|हफ़्ते|हफ्ते)(?: ?(?:mate|maate|for|ke liye|ni|no|nu|ki|ka|માટે|ની|નો|के लिए|की|का))?'+edge,'iu').exec(line);
      if(long){length=(Number(long[1])||count[long[1].toLowerCase()]||1)*(/week|athv|haft|અઠ|हफ/iu.test(long[2])?7:1);rest=(line.slice(0,long.index)+' '+line.slice(long.index+long[0].length)).replace(/\s+/g,' ').trim()}
      if(!long&&(!named||/(?<![\p{L}])(?:holidays?|vacation)(?![\p{L}])/iu.test(line))||length>120)return null;
      if(hit=new RegExp('(?:from |on |starting )?(?<!\\d)(\\d{1,2})'+nth+'(?: '+month+tarikh+'| ?(?:tarikhe?|તારીખે?|तारीख़?))(?: ?(?:thi|se|થી|से|ni|ki|ની|की))?'+edge,'iu').exec(rest)){first=fix(+hit[1],hit[2]?monthOf(hit[2]):0,today)}
      else if(hit=new RegExp('(?:from |on |starting )?'+start+'(?:(tomorrow|kale|kaale|kal|કાલે|કાલ|कल)|(today|aaje|aaj|આજે|આજ|आज)|(day after tomorrow|parso|param ?divase|પરમદિવસે|परसों))(?: ?(?:thi|se|થી|से))?'+edge,'iu').exec(rest))first=shift(today,hit[1]?1:hit[2]?0:2);
      if(!first)return null;last=shift(first,length-1);rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();
    }
    if(!first||!last||Date.parse(last)-Date.parse(first)>200*864e5)return null;
    // A time in the same breath is when it leaves.
    let clock=null;if(/\d/.test(rest)||/(?:vage|baje|વાગ|बजे)/iu.test(rest)){const got=parse('x '+rest,now);clock=got.clock||null;rest=rest.replace(/(?:at |savare |sawar |subah |sanje |shaam |bapore |raate |raat |rate |સવારે |સાંજે |રાત્રે |બપોરે |सुबह |शाम |रात )?\d{1,2}(?:[:.]\d{2})? ?(?:vage|vagye|vaage|baje|am|pm|વાગ્યે|વાગે|बजे)?/giu,' ')}
    const home=/(?<![\p{L}\p{M}])(?:home|ghare?|gaam|native(?: place)?|ઘરે|ઘર|ગામ|घर|गाँव|गांव)(?![\p{L}\p{M}])/iu.exec(rest)?.[0];
    let place=rest.replace(new RegExp(start+'(?:'+GOES+'|trip|tour|pravas|ટ્રિપ|ટૂર|પ્રવાસ|ट्रिप|टूर|farva|ફરવા|घूमने|i am|i.?m|am|i|we are|we|will|be|hu|hun|mare|maare|ame|amare|amaru|main|mai|mujhe|hum|hume|hamein|my|maro|maru|mari|our|have|a|an|the|to|for|in|on|at|from|and|chh?e|chh?u|chh?iye|hai|hain|hoon|hun|ma|mate|maate|ni|no|nu|ki|ka|ke|liye|tarikhe?|family sathe|હું|મારે|અમે|અમારે|મારી|મારો|છે|છું|છીએ|માટે|ની|નો|નું|मैं|मुझे|हम|हमें|मेरी|मेरा|है|हैं|हूँ|हूं|के लिए|की|का|में|ga?ya|plan)'+edge,'giu'),' ').replace(/^[\s,:-]+|[\s,:-]+$/gu,'').replace(/\s+/g,' ');
    if(!/\p{L}\p{M}*\p{L}/u.test(place))place=home||(/(?<![\p{L}])(?:vacation|holidays?|picnic|yatra)(?![\p{L}])/iu.exec(line)||[''])[0];
    if(!place||place.split(' ').length>6||/\d/.test(place))return null;
    return {place:(place[0].toLocaleUpperCase()+place.slice(1)).slice(0,80),first,last,clock};
  }
  /** "TCS ma internship mate apply karyu", "apply to IIT Bombay by 20 january", "selected at Infosys", "rejected by Wipro": where it was asked, and how far it has come. */
  function chanceOf(raw,now){
    const line=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[.!।]+$/u,'').replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])',word=words=>new RegExp(start+'(?:'+words+')'+edge,'iu');
    if(!line||line.length>110||/[?\n¶₹,;]|\d{5}/.test(line)||word('leave|raja|rajaa|cream|lotion|sunscreen|makeup|mehndi|mehendi|coupon|code|paint|oil|tel|ointment|balm|polish|brakes?|pressure|filter|discount|not|nathi|nahi|nahin|na|if|jo|agar|haju|scared|dar|fear|sad|dukh|cry|રજા|નથી|જો|छुट्टी|नहीं|अगर').test(line))return null;
    const ASK='apply|appl(?:y|ied|ying)|application|arji|arjee|resume|cv|form|અરજી|એપ્લાય|ફોર્મ|आवेदन|अप्लाई|अर्जी|फॉर्म|फ़ॉर्म',ROLE='internship|intern|job|nokri|naukri|scholarship|admission|fellowship|masters?|mba|phd|b\\.?tech|m\\.?tech|bca|mca|degree|diploma|course|placement|visa|ઇન્ટર્નશિપ|નોકરી|સ્કોલરશિપ|એડમિશન|પ્રવેશ|इंटर्नशिप|नौकरी|स्कॉलरशिप|छात्रवृत्ति|एडमिशन|प्रवेश',IN='ma|maa|me|mein|main|માં|में';
    let stage='',hit;const take=pattern=>{hit=new RegExp(start+'(?:'+pattern+')'+edge,'iu').exec(rest);if(hit)rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();return !!hit};let rest=line;
    const WENT='(?: ?(?:thai|thay|ho|થઈ|हो) ?)?(?:gay[aeiou]|gai|thay[aou]|thai|hua|hui|ગયો|ગઈ|ગયું|ગયા|થયો|થઈ|થયું|गया|गई|गए|हुआ|हुई)(?: (?:chu|chhu|che|chhe|hu|hoon|hun|hai|છું|છે|हूँ|हूं|है))?';
    if(take('(?:select|selected|selection|સિલેક્ટ|સિલેક્શન|પસંદગી|सेलेक्ट|सिलेक्ट|चयन) '+WENT)||take('(?:i )?(?:(?:got|was|am|have been|been|is) )*(?:selected|accepted|hired|placed)(?: (?:at|by|in|into|to|for))?')||take('(?:i )?got (?:in|into|(?:a |an |the |my )?(?:job |internship )?offer (?:from|at))')||take('(?:(?:'+ROLE+') )?(?:offer(?: letter)?|ઓફર|ऑफर|ऑफ़र) (?:aa?v[iy][aou]?|aa?vi gai|aa?vy[ou]|aayi|aaya|aa gay[ai]|mali|maly[ou]|mili|mila|આવી|આવ્યો|મળી|મળ્યો|आई|आया|मिली|मिला)(?: (?:gai|gayi|gayo|gayu|che|chhe|hai|ગઈ|છે|है))?')||take('(?:'+ROLE+') (?:mali|maly[ou]|mili|mil|lagi|lag|મળી|મળ્યું|મળ્યો|લાગી|मिल|मिली|मिला|लग)(?: (?:gai|gayi|gay[aou]|che|chhe|hai|ગઈ|ગયું|ગયો|છે|गई|गया|है))?'))stage='yes';
    else if(take('(?:reject|rejected|rejection|રિજેક્ટ|रिजेक्ट) (?:'+WENT+'|kary[aou]|kari didh[aou]|kar diya|aa?vy[ou]|aaya|mil[ai]|maly[ou]|કર્યો|કરી|કર્યું|कर दिया|मिला)')||take('(?:i )?(?:(?:got|was|am|have been|been|is) )*(?:rejected|turned down)(?: (?:by|from|at|in|for))?')||take('(?:got )?(?:a )?rejection (?:from|by)'))stage='no';
    else if(take('(?:i )?(?:(?:have|just|already) )*(?:applied|sent (?:my |an |the )?(?:application|resume|cv))(?: (?:to|at|in|with|for))?')||take('(?:'+ASK+')(?: (?:pan|pn|bhi))? (?:kary[aou]|kari(?: (?:didh|lidh|nakhy)[aiou])?|kar (?:diy[ae]|liya|di)|kiya|ki|mokl[iy][aou]?(?: (?:didh)[aiou])?|bhej[ai]|bhej di(?:ya)?|bhary[ou]|bhari(?: didh[aiou])?|bhara|bhar diya|કર્યું|કરી|કરી દીધી|કરી દીધું|મોકલી|મોકલ્યું|ભર્યું|ભરી દીધું|किया|की|कर दिया|कर दी|भेजा|भेज दिया|भरा|भर दिया)(?: (?:che|chhe|hai|છે|है))?'))stage='sent';
    else if(take('(?:i )?(?:(?:have to|need to|want to|must|should|will) )?apply (?:to|at|in|with|for)')||take('(?:'+ASK+') (?:karva?(?:nu|ni|no|vu|vi)?|karvu|karvi|karna|karni|moklva?(?:ni|nu|vi)?|mokalva(?:ni|nu)|bhejna|bhejni|bharva(?:nu|ni)|bharvu|bharna|કરવાનું|કરવાની|કરવું|કરવી|મોકલવાની|ભરવાનું|करना|करनी|भेजना|भेजनी|भरना)(?: (?:che|chhe|hai|hase|છે|है))?'))stage='ready';
    if(!stage)return null;if(/^(?:form|ફોર્મ|फॉर्म|फ़ॉर्म)/iu.test(hit[0])&&!word(ROLE+'|college|university|company|કોલેજ|યુનિવર્સિટી|कॉलेज|यूनिवर्सिटी').test(rest))return null;
    // What it is for stands beside the place, or is the whole of it: "applied for a scholarship".
    const roles=new RegExp(start+'((?:[\\p{L}\\p{M}.+&]+ ){0,2}?(?:'+ROLE+'))(?: (?:mate|maate|ke liye|માટે|के लिए|for|no|ni|nu|ka|ki))?'+edge,'iu');let role='',day=null;
    if(/\d|(?:kale|kal|today|tomorrow|aaje|aaj|sudhi|tak|by |next|week|day|vare|વારે|કાલે|આજે|સુધી|कल|आज|तक|वार)/iu.test(rest)){const got=parse('zz '+rest.replace(/^(?:for|to|at) /iu,''),now);if(got.amount||got.danger)return null;if(got.day){day=got.day;rest=got.title.replace(/^zz\b ?/iu,'')}}
    const clean=value=>value.replace(new RegExp('^(?:(?:i|me|mane|maine|main|mujhe|mare|maare|aaje|aaj|today|finally|for|to|at|in|from|by|with|a|an|the|my|maro|mari|maru|meri|mera|મેં|મારે|આજે|मैंने|मुझे|आज)(?: |$))+','iu'),'').replace(new RegExp('(?:(?:^| )(?:'+IN+'|thi|se|e|ne|ae|for|to|at|in|from|by|mate|maate|ke liye|no|ni|nu|ka|ki|tarikhe?|today|aaje|aaj|sudhi|sudhima|tak|થી|એ|ને|માટે|સુધી|से|ने|के लिए|की|का|तक)|(?<=\\p{L}\\p{M}?)(?:માંથી|માંથી|માં))+$','iu'),'').trim();
    const at=new RegExp('^(.{2,60}?)(?: (?:'+IN+'| at|in)(?= )|માં(?= )) ?(.{2,60})$','iu').exec(clean(rest)),back=/^(.{2,50}?) (?:at|in|to|from|with|for) (.{2,60})$/iu.exec(clean(rest));let place=clean(rest);
    if(at&&roles.test(at[2])){place=at[1];role=clean(at[2])}else if(back&&roles.test(back[1])){place=back[2];role=clean(back[1])}else if(back&&roles.test(back[2])&&/ for /iu.test(clean(rest))){place=back[1];role=clean(back[2])}
    place=clean(place).replace(/ (?:mathi|ma thi|mein se|me se)$/iu,'');if(!/\p{L}/u.test(place)||place.length<2||place.length>60||place.split(' ').length>6||/^(?:job|nokri|naukri|નોકરી|नौकरी|online|form|application|arji|resume|all|it|them|there|tya|todo)$/iu.test(place))return null;
    const big=value=>value&&value[0].toLocaleUpperCase()+value.slice(1);return {place:big(place).slice(0,80),role:big(role).slice(0,80),stage,day:stage==='ready'?day:null};
  }
  /** "Ramesh na lagan ma 1100 chandlo aapyo", "kaka taraf thi 501 shagun aavyu", "gave 2000 at Priya's wedding": what went from one home to another, and for what. */
  const HELD=[['Wedding',/^(?:lag|marr|wedd|shaa?di|લગ્ન|शादी|विवाह)/iu],['Reception',/^(?:recep|રિસે)/iu],['Engagement',/^(?:engag|sagaa?i|સગાઈ|सगाई)/iu],['Birthday',/^(?:birth|જન્મ|जन्म)/iu],['New home',/^(?:vaa?stu|gr|house|વાસ્તુ|ગૃહ|गृह)/iu],['Janoi',/^(?:jan|જનો|जने)/iu],['Baby shower',/^(?:simant|shrimant|baby|સીમંત|શ્રીમંત)/iu]];
  function giftOf(raw,now){
    const whole=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d),(?=\d{2,3})/g,'$1').replace(/[.!।]+$/u,'').replace(/[’]/g,"'").replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])';
    if(!whole||whole.length>110||/[?\n¶;]/.test(whole)||(whole.match(/\d+/g)||[]).length!==1)return null;
    const GIFT='chandlo|chandla|chandlu|chaandlo|chaandla|vyavahar|vyavhar|vevar|shagun|shagan|sagan|gift|ચાંદલો|ચાંદલા|ચાંલ્લો|ચાંલ્લા|વ્યવહાર|શગુન|ગિફ્ટ|ભેટ|शगुन|चांदला|व्यवहार|गिफ्ट|गिफ़्ट|भेंट',OCC='lagan|lagna|marriage|wedding|shaa?di|reception|engagement|sagaa?i|janoi|vastu|vaastu|gruh ?pravesh|griha ?pravesh|house ?warming|simant|shrimant|baby shower|birthday|anniversary|mameru|munda?n|લગ્ન|રિસેપ્શન|સગાઈ|જનોઈ|વાસ્તુ|ગૃહપ્રવેશ|સીમંત|શ્રીમંત|જન્મદિવસ|મામેરું|शादी|विवाह|सगाई|जनेऊ|गृह ?प्रवेश|जन्मदिन|मुंडन';
    const has=words=>new RegExp(start+'(?:'+words+')'+edge,'iu').test(whole),gift=has(GIFT),event=has(OCC);if(!gift&&!event||has('kharch|kharcho|budget|booking|book|loan|udhar|levani|levanu|apvani|aapvano|aapvani|aapvana|aapvanu|apvanu|karvano|karvanu|joie|joiye|need|buy|card|cards|hall|catering|dress|ticket|km|vage|baje|am|pm|tarikhe?|january|february|march|april|june|july|august|september|october|november|december|આપવાનો|આપવાનું|ખર્ચ|देना है|ख़?र्च|ख़?र्च'))return null;
    const sum=/(?:₹ ?|rs\.? ?)?(\d{2,8})(?: ?(?:\/-|rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?/iu.exec(whole);if(!sum||Number(sum[1])<11)return null;
    let rest=(whole.slice(0,sum.index)+' '+whole.slice(sum.index+sum[0].length)).replace(/\s+/g,' ').trim(),hit,way='',occasion='',name='',day=now.slice(0,10);
    const cut=source=>{hit=new RegExp(start+'(?:'+source+')'+edge,'iu').exec(rest);if(hit)rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();return hit};
    if(cut('aaje|aaj|today|આજે|आज'));else if(cut('kale|kaale|gaikale|yesterday|kal|કાલે|ગઈકાલે|कल'))day=plus(day,-1);
    const OURS='mara|maara|mari|maru|amara|amaru|amari|aapda|aapna|our|my|ghar na|mere|hamare|hamari|meri|મારા|મારી|અમારા|આપણા|मेरे|मेरी|हमारे|हमारी';
    // Whose day it was. At someone else's, the gift went to them, unless another name says who gave it.
    if(hit=new RegExp(start+"(?:(?:at|in|on|for) )?(?:(.{1,40}?)(?:'s| (?:na|ni|no|nu|ke|ki|ka)|ના|ની|નું| के| की| का) )?("+OCC+')(?: ?(?:ma|maa|mein|me|par|ne din|માં| માં|में| में| पर|માટે| માટે|mate))?'+edge,'iu').exec(rest)){
      const whose=(hit[1]||'').trim(),word=hit[2];rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();
      const verb=new RegExp('^(?:(?:i|me|we|maine|hamne|ame|have) )*(?:gave|given|received|got|from|'+GIFT+')(?: |$)','iu'),lead=verb.exec(whose+' ');if(lead)rest=(lead[0]+rest).trim();const person=whose.replace(verb,'').replace(/^(?:at|in|for|to) /iu,'').trim();
      if(person&&!new RegExp('^(?:'+OURS+')$','iu').test(person)){name=person;way='gave'}occasion=(HELD.find(one=>one[1].test(word))||[word[0].toLocaleUpperCase()+word.slice(1)])[0];
    }
    const FROM='(.{2,40}?)(?: (?:e|ae)|(?<=[\\p{L}\\p{M}]{2})એ| એ| ?(?:na |ni )?taraf ?(?:thi|se)| ?(?:ના )?તરફથી| की तरफ़? से| की तरफ से| pase ?thi| પાસેથી)'+edge;
    if(hit=new RegExp('(?:^|(?<= ))'+FROM,'iu').exec(rest)){name=hit[1];way='got'}
    else if(hit=/(?:got|received)(?: .*?)? from (.{2,40})$/iu.exec(rest)||/^(.{2,40}) gave(?: (?:us|me))?(?= |$)/iu.exec(rest.replace(/^(?:i|we) gave/iu,''))){name=hit[1];way='got'}
    else if(hit=/^(.{2,40}?)(?: ne| ने)(?: .*?)? (?:diy[ae]|diye|दिया|दिए|दिये)(?: |$)/iu.exec(rest)){name=hit[1];way='got'}
    else if(hit=/^(.{2,40}?)(?: ne| ko|(?<=[\p{L}\p{M}]{2})ને| ને| को)(?= |$)/iu.exec(rest)||/(?:gave|given)?(?: .*?)?(?:^| )(?:to|for) (.{2,40})$/iu.exec(rest)){name=name||hit[1];way='gave'}
    const drop=new RegExp(start+'(?:'+GIFT+'|'+OCC+'|'+OURS+'|aapy[aou]|apy[aou]|aapel[aou]?|kary[aou]|lakhavy[aou]|lakhy[aou]|bhary[aou]|muky[aou]|aavy[aou]|avy[aou]|maly[aou]|diy[ae]|diye|aaya|aaye|mila|mile|kiya|gave|given|got|received|from|us|me|we|i|of|as|at|in|cash|ne|no|na|ni|nu|e|ma|che|chhe|hato|hata|hatu|hai|tha|the|a|an|આપ્યો|આપ્યા|આપ્યું|કર્યો|કર્યા|લખાવ્યો|લખાવ્યા|આવ્યો|આવ્યા|મળ્યા|છે|હતો|હતા|દીધા|दिया|दिए|दिये|आया|आए|मिला|मिले|किया|है|था|थे)'+edge,'giu');
    const clean=value=>value.replace(drop,' ').replace(/\s+/g,' ').replace(/^[\s,.:-]+|[\s,.:-]+$/g,'').trim();name=clean(name);if(!way)return null;
    if(!/\p{L}\p{M}*\p{L}/u.test(name)||name.split(' ').length>5||!gift&&!new RegExp(start+'(?:aapy[aou]|apy[aou]|kary[aou]|lakhavy[aou]|bhary[aou]|aavy[aou]|maly[aou]|diy[ae]|diye|gave|received|got|આપ્ય[ાો]|કર્ય[ાો]|લખાવ્ય[ાો]|આવ્ય[ાો]|दिया|दिए|दिये|आए|मिले)'+edge,'iu').test(whole))return null;
    return {name:(name[0].toLocaleUpperCase()+name.slice(1)).slice(0,80),way,amount:sum[1],occasion:occasion.slice(0,80),day};
  }
  /** "Bike ni service karavi 1200", "fridge bagdi gayu", "gadi 15200 km chali", "kutra ne rasi apavi": what happened to something at home that serves, or is looked after. */
  const AT_HOME='car|gadi|gaadi|bike|motorcycle|scooter|scooty|activa|cycle|bicycle|rickshaw|riksha|tractor|truck|van|jeep|ac|a\\.c\\.|fridge|freezer|refrigerator|washing machine|machine|tv|t\\.v\\.|television|geyser|gizer|ro|water purifier|purifier|water filter|aquaguard|cooler|fan|pankho|pankha|mixer|mixi|grinder|ghanti|gharghanti|oven|microwave|chulo|gas stove|stove|chimney|laptop|computer|pc|printer|phone|mobile|tablet|ipad|inverter|ups|battery|generator|motor|pump|lift|door ?bell|bell|camera|cctv|router|wifi|modem|speaker|earphones?|headphones?|heater|iron|istri|press|cooker|tubelight|tube ?light|bulb|light|switch|tap|nal|flush|toilet|pipe|tanki|door|darvajo|lock|taalu|talu|window|bari|chair|khurshi|table|bed|watch|ghadiyal|clock|chasma|specs|kutro|kutra|kutri|dog|puppy|biladi|biladu|bilado|cat|kitten|gaay|gay|cow|bhens|buffalo|bakri|goat|ghodo|horse|parrot|popat|કાર|ગાડી|બાઇક|બાઈક|સ્કૂટર|એક્ટિવા|સાઇકલ|રિક્ષા|ટ્રેક્ટર|એસી|ફ્રિજ|ફ્રીજ|વોશિંગ મશીન|મશીન|ટીવી|ગીઝર|આરઓ|કૂલર|પંખો|પંખા|મિક્સર|ઘંટી|ઓવન|ચૂલો|લેપટોપ|કમ્પ્યુટર|પ્રિન્ટર|ફોન|મોબાઇલ|ઇન્વર્ટર|બેટરી|મોટર|પંપ|લિફ્ટ|હીટર|ઇસ્ત્રી|કૂકર|લાઇટ|નળ|પાઇપ|ટાંકી|દરવાજો|તાળું|ઘડિયાળ|કૂતરો|કૂતરા|કૂતરી|બિલાડી|ગાય|ભેંસ|બકરી|પોપટ|कार|गाड़ी|गाडी|बाइक|स्कूटर|एक्टिवा|साइकिल|रिक्शा|ट्रैक्टर|एसी|फ्रिज|फ़्रिज|वॉशिंग मशीन|मशीन|टीवी|गीज़र|गीजर|आरओ|कूलर|पंखा|मिक्सर|चक्की|ओवन|चूल्हा|लैपटॉप|कंप्यूटर|प्रिंटर|फ़ोन|फोन|मोबाइल|इन्वर्टर|बैटरी|मोटर|पंप|लिफ्ट|हीटर|इस्त्री|कुकर|लाइट|नल|पाइप|टंकी|दरवाज़ा|दरवाजा|ताला|घड़ी|कुत्ता|कुत्ते|कुतिया|बिल्ली|गाय|भैंस|बकरी|तोता',
    MOVES=/^(?:car|gadi|gaadi|bike|motorcycle|scooter|scooty|activa|rickshaw|riksha|tractor|truck|van|jeep|કાર|ગાડી|બાઇક|બાઈક|સ્કૂટર|એક્ટિવા|રિક્ષા|ટ્રેક્ટર|कार|गाड़ी|गाडी|बाइक|स्कूटर|एक्टिवा|रिक्शा|ट्रैक्टर)$/iu;
  const WORKED=[['Oil change',/oil|ઓઇલ|ऑयल/iu],['Battery',/battery|બેટરી|बैटरी/iu],['Tyre',/ty[ri]re?s?|ટાયર|टायर/iu],['Vaccination',/rasi|vaccin|injection|રસી|ટીકો|टीका|टीके|इंजेक्शन/iu],['Filter',/filter|ફિલ્ટર|फ़िल्टर|फिल्टर/iu],['Gas',/gas|ગેસ|गैस/iu],['Cleaning',/clean|saa?f|dhoy|dhov|wash(?!ing m)|સાફ|ધોવ|ધોય|साफ|साफ़|धुल/iu],['Service',/serv[ie]|સર્વિસ|सर्विस/iu]];
  function careOf(raw,now){
    const whole=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d),(?=\d{2,3})/g,'$1').replace(/[!।]+$|(?<!\.\p{L})\.$/u,'').replace(/[’]/g,"'").replace(/\s+/g,' ').trim(),edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])',is=(words,text=whole)=>new RegExp(start+'(?:'+words+')'+edge,'iu').test(text);
    if(!whole||whole.length>100||/[?\n¶;:]/.test(whole)||(whole.match(/\d+/g)||[]).length>2)return null;
    const JOIN="(?: ?(?:'s|ni|nu|no|na|ne|ma|ki|ka|ke|ko|mein)| ?(?:ની|નું|નો|ના|ને|માં|की|का|के|को|में))?",thing=new RegExp('^(.*?)'+start+'((?:'+AT_HOME+'))'+JOIN+edge+'(.*)$','iu').exec(whole);if(!thing)return null;
    // Work still to be done, a wish, a worry or a plan is not something that happened.
    const far=/(?<!\d)(\d{3,7}) ?(?:km|kms|k\.m\.|kilometers?|kilometres?|કિમી|કિ\.?મી\.?|કિલોમીટર|किमी|किलोमीटर)(?![\p{L}\p{M}])/iu.exec(whole);
    const ahead=is('kara?v(?:v)?a(?:ni|nu|no|na)?|karavvi|karavvu|karvu|karvi|apav?va(?:ni|nu)|apavvi|lagavva(?:ni|nu)|badalva(?:ni|nu)|badlavva(?:ni|nu)|karana|karani|karwana|karwani|lagwana|joie|joiye|joiae|joishe|baki|baaki|due|next|need|needs|should|must|will|want|have to|has to|to be|tomorrow|aavti ?kale|remind|book|call|bolavo|bolavvo|levu|levanu|kharidvu|buy|sell|vechvu|park|insurance|warranty|guarantee|rent|bill|emi|loan|recharge|charging|charge|if|jo|thay to|કરાવવાની|કરાવવાનું|કરાવવી|અપાવવાની|બદલવાની|બદલવાનું|કરવાની|કરવાનું|જોઈએ|બાકી|જો|करानी|कराना|करवानी|करवाना|लगवाना|लगवानी|चाहिए|बाकी|बाक़ी|अगर');
    let day=now.slice(0,10),rest=whole;const cut=source=>{const hit=new RegExp(start+'(?:'+source+')'+edge,'iu').exec(rest);if(hit)rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();return hit};
    let hit;if(hit=cut('(\\d{1,2}|ek|be|tran|two|three|a|do|teen|એક|બે|ત્રણ|एक|दो|तीन) (?:divas|din|days?|દિવસ|दिन) (?:p[ae]?he?la|pehle|ago|પહેલા|પહેલાં|पहले)'))day=plus(day,-({ek:1,a:1,be:2,do:2,two:2,tran:3,teen:3,three:3,'એક':1,'બે':2,'ત્રણ':3,'एक':1,'दो':2,'तीन':3}[hit[1].toLocaleLowerCase()]||Number(hit[1])));
    else if(cut('kale|kaale|gaikale|gai kale|yesterday|kal|last night|કાલે|ગઈકાલે|कल'))day=plus(day,-1);else if(hit=cut('last week|last month|last year|gaya (?:mahine|athvadiye|varshe)|pichh?le (?:mahine|hafte)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december|jan|feb|ગયા મહિને|ગયા અઠવાડિયે|पिछले महीने|पिछले हफ्ते'))return null;
    else cut('aaje|aaj|today|hamna|just now|now|abhi|આજે|હમણાં|आज|अभी');
    const BROKE='(?:kharab|khrab|band|bandh|bagdi|bagadi|tuti|tooti|futi|fati|atki|leak|jam|hang) ?(?:thai|thayi|thay|padi|ho|pad)? ?(?:gay[aiou]|gai|gya|gayi|gyu|gyo)(?: (?:che|chhe|hai))?|(?:kharab|bandh?|bagdel[iuo]?|tutel[iuo]?) (?:che|chhe|hai|pad[yi][aou]? ?(?:che|hai)?|padi (?:che|hai)|thay[aou]|hua|hui)|bagdy[aou]|bagady[aou]|tuty[aou]|bagad(?:i)? (?:che|chhe)|kharab ?(?:thay[aou])?$|puncture(?: (?:padyu|thayu|che|hai|ho gay[ai]|gay[aei]|thai gay[aiou]))?|leak (?:thay|thai rahyu|kare|karta|kar rah[aei]|ho rah[aei]) ?(?:che|hai)?|(?:nathi|nthi|nahi|nahin) (?:chalt[aiou]|chaltu|chal rah[aei]|thatu|thati|thato|kam kartu|kaam kartu|kaam karta|kam karti)(?: (?:hai|che))?|chalt[aiou] (?:nathi|nthi|nahi)|(?:kam|kaam) (?:nathi|nahi) (?:kart[aiou]|kar rah[aei])(?: hai)?|chalu (?:nathi|nahi) (?:thatu|thati|thato|ho rah[aei])(?: hai)?|(?:is |has |have |got )?(?:broken|broke)(?: down)?|(?:is |has )?(?:stopped|not) working|(?:does|do|will|is)(?: not|n\'t) (?:working|work|start|starting|turn on)|(?:is )?leaking|(?:has )?(?:died|conked out)|ખરાબ (?:થઈ ગયું|થઈ ગયો|થઈ ગઈ|છે|થયું)|બગડી (?:ગયું|ગયો|ગઈ)|બગડ્યું|બગડ્યો|બગડી|બંધ (?:થઈ ગયું|થઈ ગયો|થઈ ગઈ|પડી ગયું|પડી ગઈ|છે)|તૂટી (?:ગયું|ગયો|ગઈ)|ચાલતું નથી|ચાલતી નથી|ચાલતો નથી|નથી (?:ચાલતું|ચાલતી|ચાલતો)|ख़राब (?:हो गया|हो गई|है)|खराब (?:हो गया|हो गई|है)|बंद (?:हो गया|हो गई|पड़ गया|पड़ गई)|टूट (?:गया|गई)|नहीं चल (?:रहा|रही)(?: है)?|काम नहीं कर (?:रहा|रही)(?: है)?|बिगड़ (?:गया|गई)';
    const FIXED='(?:repair|ripair|riper|ripe+r|thik|theek|saru|sara|samu|sam[iu]|sarkhu|fix) (?:karav(?:y[aou]|i|i (?:didh|lidh)[aiou])|kar(?:y[aou]|i|i (?:didh|nakhy|lidh|aapy)[aiou])|thai (?:gay[aiou]|gai)|thay[aou]|kar(?:va|wa)(?:ya|yi|i|ye)|kara(?:ya|yi)|ho (?:gay[aei])|kar diy[ae]|kiy[ae])|(?:pachu |pachi |pacho |fari |wapas |phir se )+(?:chalu|chalva|chalne) (?:thay[aou]|thai gay[aiou]|laagy[aou]|lag[aiey]+|ho gay[ai])|chalu thai (?:gay[aiou]|gai)|sudharav?y[aou]|sudharavi|sudharva(?:ya|yi)|(?:got |was |is |has been |have |i |we )*(?:repaired|fixed|mended)|(?:is )?working again|works again|(?:રિપેર|ઠીક|સારું|સમું|સરખું) (?:કરાવ્યું|કરાવ્યો|કરાવી|કર્યું|કર્યો|કરી|થઈ ગયું|થઈ ગઈ|થઈ ગયો)|(?:ठीक|रिपेयर|सही) (?:करवाया|करवाई|कराया|कराई|हो गया|हो गई|किया|कर दिया)';
    const DONE='(?:service|servicing|servis|sarvis|saa?f ?safai|safai|cleaning|oil change|tyre change|battery change|filter change|gas filling) (?:karav(?:y[aou]|i(?: (?:didh|lidh)[aiou]?)?)|kar(?:y[aou]|i(?: (?:didh|nakhy|lidh)[aiou]?)?)|thai(?: (?:gay[aiou]|gai))?|thay[aou]|kar(?:va|wa)(?:ya|yi|i|ye)|kara(?:ya|yi)|ho gay[aei]|hui|hua|ki|kiya|done)|(?:rasi|vaccine|injection|tika|teeka) (?:apav[iy][aou]?|aapi|api|mukav[iy][aou]?|muki|lagav[iy][aou]?|lagvay[ai]|lagwa(?:ya|yi|i)?|laga(?:ya|yi)?|di|diya|lidhi)(?: (?:didhi|gai|diya|di))?|(?:battery|tyres?|tires?|filter|oil|screen|display|belt|chain|brake|brakes|coil|motor|lock|cell|gas) (?:badl[aie]?v?(?:y[aou]|i|i (?:didh|nakhy|lidh)[aiou])|badl(?:va|wa)(?:ya|yi|i|ye)|badal diy[ae]|badla|badli|naa?khavy[aou]|nakhav[iy][aou]?|bharav[iy][aou]?|bhar(?:va|wa)(?:ya|yi|i))|(?:got |was |is |has been |have |had |i |we )*(?:serviced|vaccinated)|(?:changed|replaced|refilled) (?:the )?(?:\\w+ )?(?:\\w+ )?(?:battery|tyres?|tires?|filter|oil|screen|gas|belt|chain|brakes?)|service done|(?:સર્વિસ|સફાઈ) (?:કરાવી|કરી|થઈ ગઈ|કરાવી લીધી|કરાવ્યું)|રસી (?:અપાવી|મુકાવી|આપી|લગાવી)|(?:બેટરી|ટાયર|ફિલ્ટર|ઓઇલ) (?:બદલાવી|બદલાવ્યું|બદલાવ્યા|બદલી|બદલ્યું|બદલ્યા)|(?:सर्विस|सफाई|सफ़ाई) (?:करवाई|कराई|की|हो गई|करवा ली|करा ली)|(?:टीका|इंजेक्शन) (?:लगवाया|लगाया|लग गया)|(?:बैटरी|टायर|फिल्टर|फ़िल्टर|ऑयल) (?:बदलवाई|बदलवाया|बदलवाए|बदली|बदला|बदले)';
    let kind=ahead?'':is(FIXED)?'fixed':is(DONE)?'done':is(BROKE)?'broke':/(?<![\p{L}\p{M}])(?:repair(?:ing)?|રિપેર|रिपेयर) (?:₹ ?|rs\.? ?)?\d{2,6}(?: ?(?:rs|rupees|rupiya|રૂપિયા|रुपये))?$/iu.test(whole)?'fixed':/(?<![\p{L}\p{M}])(?:servic(?:e|ing)|સર્વિસ|सर्विस) (?:₹ ?|rs\.? ?)?\d{3,6}(?: ?(?:rs|rupees|rupiya|રૂપિયા|रुपये))?$/iu.test(whole)?'done':'';const moving=MOVES.test(thing[2]);
    if(far&&moving&&!kind){
      // "Bike ni service 18000 km e karavani che" is the next service; "gadi 15200 km chali" is where it has come to.
      if(is('servic\\p{L}*|servis|સર્વિસ|सर्विस'))kind=ahead||is('e|par|pachi|pachhi|at|after|પર|પછી|पर|बाद',whole.slice(far.index+far[0].length)+' '+whole.slice(0,far.index))?'plan':'';
      else if(!ahead&&is('chali|chalyu|chalyo|chalya|chali gai|thai|thay|thaya|thayu|thai gaya|thai gaya che|chali che|chale[l]?i?|chalelu|chalelo|che|chhe|hai|reading|meter|is at|at|has done|has run|done|run|ho gay[aei]|ho gaye|ચાલી|ચાલ્યું|ચાલ્યો|ચાલી ગઈ|થયા|છે|चली|चला|चल चुकी|चल चुका|हो गए|है|हुए'))kind='km';
    }
    // "My phone is broken" and no more is enough; a light that is "off" is not broken.
    if(!kind||kind!=='plan'&&kind!=='km'&&is('tabiyat|mood|man|mind|pet|stomach|scheduled?'))return null;
    if(kind==='broke'&&/^(?:light|lights|લાઇટ|लाइट|wifi|door|bari|window|darvajo|દરવાજો|दरवाजा|दरवाज़ा)$/iu.test(thing[2])&&!is('kharab|bagdi|bagadi|tuti|tooti|futi|broken|broke|not working|stopped working|ખરાબ|બગડી|તૂટી|खराब|ख़राब|टूट',whole))return null;
    // An animal is looked after. It is never "not working", and its bad day is not a fault to be repaired.
    if(kind!=='done'&&/^(?:kutr|dog|pupp|bila|cat|kitt|gaay|gay|cow|bhens|buff|bakri|goat|ghodo|horse|parrot|popat|કૂતર|બિલાડી|ગાય|ભેંસ|બકરી|પોપટ|कुत्|बिल्ली|गाय|भैंस|बकरी|तोता)/iu.test(thing[2]))return null;
    // The name: what stands before the thing says whose it is, unless it is a verb.
    let before=thing[1];const lead=new RegExp('^(?:(?:aaje|aaj|today|yesterday|kale|kaale|gaikale|kal|hamna|abhi|me|mein|maine|i|we|got|have|had|changed|replaced|serviced|repaired|fixed|vaccinated|refilled|took|gave|finally|mari|maro|maru|mara|my|our|the|a|amari|amaro|amaru|apni|apna|meri|mera|mere|hamari|hamara|battery|tyres?|oil|filter|of|in|for|\\d+|divas|din|days?|p[ae]?he?la|pehle|ago|આજે|કાલે|ગઈકાલે|હમણાં|મેં|અમે|મારી|મારો|મારું|મારા|અમારી|અમારું|आज|कल|अभी|मैंने|मेरी|मेरा|मेरे|हमारी|हमारा) )+','iu');
    before=(before+' ').replace(lead,'').trim();if(before.split(' ').length>3||/\d/.test(before))return null;
    const self={kutra:'kutro',gaadi:'gadi',pankha:'pankho','કૂતરા':'કૂતરો','પંખા':'પંખો','कुत्ते':'कुत्ता'}[thing[2].toLocaleLowerCase()]||thing[2],named=(before+' '+self).trim().replace(/\s+/g,' ');
    const other=far?whole.replace(far[0],' '):whole,sum=/(?:₹ ?|rs\.? ?)?(?<![\d.])(\d{2,7})(?:\.\d{1,2})?(?: ?(?:\/-|rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?(?![\d.])/iu.exec(hit&&/\d/.test(hit[0])?other.replace(hit[0],' '):other);
    if(sum&&!['done','fixed'].includes(kind))return null;
    const work=kind==='done'?(WORKED.find(one=>one[1].test(whole.replace(thing[2],' ')))||['Service'])[0]:'';
    return {name:/^(?:ac|tv|ro|pc|ups|cctv)$/iu.test(named)?named.toLocaleUpperCase():(named[0].toLocaleUpperCase()+named.slice(1)).slice(0,120),kind,words:work,cost:sum?sum[1]:null,km:far&&moving?Number(far[1]):null,day};
  }
  /* "2 lakh", "45 hajar", "12.5k" and "dodh lakh" are sums said the way people say them. Each becomes plain digits before the line is read,
     and its own words come back in the title. "5k run", "1 lakh steps" and "hajar var kidhu" are no money. */
  const LAB_FIGURE=/(?<![\p{L}\p{M}\d])(?:ha?emoglobin|hemo|hb|hba1c|creatinine|tsh|t3|t4|ldl|hdl|vldl|triglycerides?|cholesterol|uric acid|urea|bilirubin|sgpt|sgot|calcium|sodium|potassium|albumin|esr|crp|wbc|rbc|platelets?|psa|inr|ferritin|b ?12|vitamin|હિમોગ્લોબિન|ક્રિએટિનિન|हीमोग्लोबिन|क्रिएटिनिन)(?![\p{L}\p{M}]).{0,24}\d/iu;
  const SUM_TIMES='(?:lakhs?|lacs?|lakhh?|લાખ|लाख|cr|crores?|karod|kror|કરોડ|करोड़|करोड|haja?a?r|haza+r|thousand|હજાર|હઝાર|हज़ार|हजार)',
    SUM_WORTH=word=>/^(?:la[ck]|લ|ल)/iu.test(word)?1e5:/^(?:c|k[ar]r?o|ક|क)/iu.test(word)?1e7:1e3,
    SUM_COUNT={ek:1,one:1,be:2,two:2,do:2,tran:3,three:3,teen:3,tin:3,char:4,chaar:4,four:4,paanch:5,panch:5,five:5,chh:6,chha:6,chhe:6,six:6,saat:7,sat:7,seven:7,aath:8,ath:8,eight:8,nav:9,nau:9,nine:9,das:10,dus:10,ten:10,pandar:15,pandrah:15,fifteen:15,vis:20,vees:20,bees:20,twenty:20,pachis:25,pachchis:25,tris:30,tees:30,thirty:30,chalis:40,forty:40,pachas:50,fifty:50,dodh:1.5,dedh:1.5,adhi:2.5,adhai:2.5,dhai:2.5,
      'એક':1,'બે':2,'ત્રણ':3,'ચાર':4,'પાંચ':5,'છ':6,'સાત':7,'આઠ':8,'નવ':9,'દસ':10,'પંદર':15,'વીસ':20,'પચીસ':25,'પચ્ચીસ':25,'ત્રીસ':30,'ચાલીસ':40,'પચાસ':50,'દોઢ':1.5,'અઢી':2.5,'एक':1,'दो':2,'तीन':3,'चार':4,'पांच':5,'पाँच':5,'छह':6,'सात':7,'आठ':8,'नौ':9,'दस':10,'पंद्रह':15,'बीस':20,'पच्चीस':25,'तीस':30,'चालीस':40,'पचास':50,'डेढ़':1.5,'ढाई':2.5},
    SUM_PART={sava:.25,savva:.25,sada:.5,sadha:.5,saade:.5,sade:.5,pona:-.25,paune:-.25,'સવા':.25,'સાડા':.5,'પોણા':-.25,'सवा':.25,'साढ़े':.5,'पौने':-.25},
    SUM_COUNTED='(?:\\d{1,4}(?:\\.\\d{1,3})?|(?:(?:'+Object.keys(SUM_PART).join('|')+') )?(?:'+Object.keys(SUM_COUNT).sort((a,b)=>b.length-a.length).join('|')+')|sava|savva|સવા|सवा)',
    SUM_NOT_MONEY='(?!\\+?[ -]?(?:va+r |va+r$|times?|steps?|pagla|dagla|kadam|lo[gk]o?|people|manas|students?|followers?|views?|likes?|subscribers?|words?|shabdo?|km|meters?|run|race|marathon|jog|walk|dod|doudh?|video|tv|resolution|var(?:as|sh|so)|years?|saal|વાર|પગલ|લોક|માણસ|વર્ષ|बार|कदम|लोग|साल)(?![\\p{L}\\p{M}]))',
    SUM_SUMS=new RegExp('(?<![\\p{L}\\p{M}\\d.,/:+-])'+SUM_COUNTED+'(?: ?'+SUM_TIMES+'(?![\\p{L}\\p{M}])(?: (?:ne |ane |and |અને |और )?\\d{1,3}(?:\\.\\d+)? ?'+SUM_TIMES+'(?![\\p{L}\\p{M}]))?(?: \\d{3}(?![\\d.,/:\\p{L}]))?|(?<=\\d) ?k(?![\\p{L}\\p{M}]))'+SUM_NOT_MONEY,'giu');
  const EACH_FEW=new RegExp('(?<![\\p{L}\\p{M}])(dar|har|every|દર|हर) ('+Object.keys(SUM_COUNT).filter(word=>SUM_COUNT[word]>1&&SUM_COUNT[word]%1===0).sort((a,b)=>b.length-a.length).join('|')+') (divas(?:e)?|din|days?|athvadiy[ae]|haft[ae]|weeks?|mahina|mahine|months?|દિવસે?|અઠવાડિયે|મહિને|दिन|हफ़्ते|हफ्ते|महीने)(?![\\p{L}\\p{M}])','giu'),
    // How things stand is told, and nothing in it waits to be done: "wifi band che", "mara vaal khare che", "vaal kapavya".
    TOLD_AS_IT_IS=/(?:^| )(?:(?:late|band|bandh|pregnant|hospital ma|hospital me|icu ma|busy|down|slow|nabl[iu]|(?:vitamin(?: [a-z]\d{0,2})?|iron|lohi|calcium|vajan|weight|વિટામિન|આયર્ન|લોહી|विटामिन|आयरन|खून) (?:ochu|ochi|ocho|vadhare|kam|ઓછું|વધારે|कम)|kharab|બંધ|મોડી|મોડો|હોસ્પિટલમાં|बंद|लेट|अस्पताल में) (?:che|chhe|hai|છે|है)(?: \d+ (?:kalak|min|minute|ghante|hours?))?|(?:aave|lage|thay|khare|vapara+y|jay|rahe|bole|male|chale|pade|bagde|khavay|ra+de|ladhe|આવે|લાગે|થાય|ખરે|રહે|મળે) (?:che|chhe|છે)|(?:aati|aata|lagti|lagta|hota|hoti|jhadte|girte|rehta|rehti|आती|आता|लगती|लगता|होता|होती|झड़ते) (?:hai|hain|है|हैं)|(?:karavy[aou]|kapavy[aou]|kapy[aou]|lagavy[aou]|badlavy[aou]|dhoy[aou]|madad kari|mangavy[aou]|shikhy[aou]|મંગાવ્ય[\p{L}\p{M}]+|શીખ્ય[\p{L}\p{M}]+|मंगवाया|मंगवाए|सीखा|કરાવ્યા|કપાવ્યા|મદદ કરી|करवाया|कटवाए|मदद की)|pregnant|no appetite|(?:sar[uoia]|gamt[uoia]|saras|theek|સાર[\p{L}\p{M}]+|ગમત[\p{L}\p{M}]+) (?:nathi|nthi|નથી)|(?:achh?[aei]|theek|अच्छ[\p{L}\p{M}]+|ठीक) (?:nahi|nahin|नहीं) (?:hai|lagta|lagti|है|लगता|लगती)|(?:chalu|sharu|શરૂ|ચાલુ|शुरू) (?:kary[uoa]|kari|કર્ય[\p{L}\p{M}]+|કરી|किया|की)|(?:thai gay[uoa]|thai gai|થઈ ગય[\p{L}\p{M}]+|થઈ ગઈ|हो गया|हो गई) (?:sar[uo] che|have sar[uo] che|સારું છે|ठीक है))(?: aaje| today| aaje thi| aajthi)?$|(?:^| )(?:nathi|nthi|નથી) [\p{L}\p{M}]+(?:t[aiou]|ત[ીુંોા]+)(?= |$)|^(?:mane |મને )?(?:pregnant|no appetite|(?:i have|ive|i've) no appetite)(?= |$)/iu,
    WAITS=/(?:^| )(?:kevi rite|kem|kaise|how|why|કેવી રીતે|કેમ|कैसे|क्यों|haju|hju|hji|baki|bill|homework|assignment|khovai|order|book|exam|class|lecture|office|હજુ|હજી|બાકી|अभी|बाकी)(?= |$)/iu;
  const SUM_NEAR=new RegExp('\\dk|\\d k|'+SUM_TIMES,'iu'),PARTLY=/(?<![\p{L}\p{M}\d.])(?:(in |after ))?(\d{1,2}\.(?:5|25|75)|dodh|dedh|adhi|adhai|dhai|sava|savva|દોઢ|અઢી|સવા|डेढ़|ढाई|सवा) ?(?:kalak|kallak|hours?|hrs?|ghant[ae]|કલાક|घंटे|घंटा)(?![\p{L}\p{M}])/giu;
  function sums(raw){
    const was=[];let text=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966);
    // "1.5 kalak pachi" is ninety minutes from now.
    text=text.replace(PARTLY,(said,lead,count,at,all)=>{if(!lead&&!/^ (?:pachi|ma|baad|mein|me|from|later|પછી|માં|बाद|में)/iu.test(all.slice(at+said.length)))return said;const hours=/^\d/.test(count)?Number(count):SUM_COUNT[count.toLocaleLowerCase()]||1.25,to=Math.round(hours*60)+' minutes';was.push([to,said.slice((lead||'').length)]);return (lead||'')+to});
    // "Dar be divase" is every two days.
    text=text.replace(EACH_FEW,(said,each,count,unit)=>{const to=each+' '+SUM_COUNT[count.toLocaleLowerCase()]+' '+unit;was.push([to,said]);return to});
    if(!SUM_NEAR.test(text))return was.length?{text,was}:{text:raw,was};
    const count=words=>{const bits=words.trim().toLocaleLowerCase().split(' ');if(/^\d/.test(words))return Number(bits[0]);const last=SUM_COUNT[bits.at(-1)];return last===undefined?1.25:last+(bits.length>1?SUM_PART[bits[0]]:0)};
    text=text.replace(SUM_SUMS,said=>{
      let left=said,total=0;const step=new RegExp('^(?:ne |ane |and |અને |और )?('+SUM_COUNTED+') ?('+SUM_TIMES+'|k)(?![\\p{L}\\p{M}]) ?','iu');
      for(let hit;hit=step.exec(left);left=left.slice(hit[0].length))total+=count(hit[1])*(/^k$/iu.test(hit[2])?1e3:SUM_WORTH(hit[2]));
      total=Math.round((total+Number(left||0))*100)/100;if(!(total>0)||total>=1e9)return said;was.push([String(total),said]);return String(total)});
    return was.length?{text,was}:{text:raw,was};
  }
  /** The person's own words for a sum go back into what will be read later. A number that stands alone is the sum itself. */
  function worded(value,was){
    if(typeof value==='string')return /^\d+(?:\.\d+)?$/.test(value)?value:was.reduce((text,[digits,said])=>text.replace(new RegExp('(?<![\\d.])'+digits.replace('.','\\.')+'(?![\\d.])'),()=>said),value);
    if(Array.isArray(value))return value.map(one=>worded(one,was));
    return value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,one])=>[key,worded(one,was)])):value;
  }
  /** A loan that came has to go back, fees already paid are money gone, and a cost still to come is only a note. */
  // Who gave and who took is in the small words: "Ravi e mane", "Ravi e mari pase thi". Turned round, a debt would be a wrong said about a friend.
  function lender(text){
    const line=String(text).replace(/\s+/g,' ').trim().replace(/[.!।]+$/u,'').replace(/^(?:aaje|aaj|kale|kal|today|yesterday|આજે|કાલે|आज|कल) /iu,''),sum=line.match(/(?<![\p{L}\d.])\d[\d,]*(?:\.\d{1,2})?(?![\d.]|[\p{L}])/gu);
    if(!sum||sum.length!==1||line.length>90||/[?\n¶]/.test(line))return null;
    const amount=sum[0].replace(/,/g,''),end='(?= |$)',give=(who,way)=>{who=who.trim();return !who||who.split(' ').length>3||/^(?:me|mai|main|maine|mene|hu|i|we|he|she|they|you|who|koi|kon|someone|bank|મેં|હું|કોઈ|કોણ|मैं|मैंने|हम|कोई|किसी)$/iu.test(who)||/\d/.test(who)?null:{who:who[0].toLocaleUpperCase()+who.slice(1),way,amount}};
    let hit;
    if(hit=/^(.{2,30}?)(?: (?:e|ae)| ?એ| ने) (.+)$/iu.exec(line)||/^(.{2,30}?) ne (?=.*(?:diy[aei]|liy[aei]|di|li)(?: (?:hai|hain|the))?$)(.+)$/iu.exec(line)){
      const rest=' '+hit[2],loan=/ (?:udh?a+r|udhaar|karj|ઉધાર|उधार|कर्ज़?)(?= )/iu.test(rest),took=new RegExp(' (?:lidh[aeiou]+|liy[aei]|li|લીધ[\\p{M}]+|लिए|लिये|लिया|ली)(?: (?:che|chhe|hata|hai|hain|the|છે|હતા|है|हैं|थे))?$','iu').test(rest),gave=new RegExp(' (?:aa?py[aou]|didh[aeiou]+|diy[aei]|di|આપ્ય[\\p{M}]+|દીધ[\\p{M}]+|दिए|दिये|दिया|दी)(?: (?:che|chhe|hata|hai|hain|the|છે|હતા|है|हैं|थे))?$','iu').test(rest);
      if(took&&(loan||/ (?:(?:mari|mara|mere) (?:pa+se ?(?:thi|se)?|pa+s se|se)|mujh ?se|મારી પાસેથી|मुझसे|मेरे से|मेरे पास से)(?= )/iu.test(rest)))return give(hit[1],'lent');
      if(gave&&/ (?:mane|mne|mujhe?|મને|मुझे)(?= )/iu.test(rest)&&(loan||/^ (?:mane|mne|mujhe?|મને|मुझे) (?:₹ ?|rs\.? ?)?[\d,.]+(?: (?:rs|rupiya|rupees|રૂપિયા|रुपये|रुपए))? [^ ]+(?: [^ ]+)?$/iu.test(rest)))return give(hit[1],loan?'took':'came');
    }
    if(hit=/^(.{2,30}?) (?:pa+se|પાસે|के पास) (?:₹ ?|rs\.? ?)?[\d,.]+(?: (?:rs|rupiya|rupees|રૂપિયા|रुपये))? (?:baki|baaki|બાકી|बाकी)(?: (?:che|chhe|hai|છે|है|हैं))?$/iu.exec(line)||/^(.{2,30}?) (?:mane|mne|mujhe|મને|मुझे) (?:₹ ?|rs\.? ?)?[\d,.]+(?: (?:rs|rupiya|rupees|રૂપિયા|रुपये))? (?:(?:pa+chh?a|wapas|પાછા|वापस) )?(?:aa?ps?h?e|aapshe|dega|degi|denge|આપશે|देगा|देगी|देंगे)$/iu.exec(line)||/^(.{2,30}?) (?:(?:still )?has to|will|should|needs to|must) (?:give|pay|return)(?: back)? me [^ ]+(?: (?:rs|rupees|back))*$/iu.exec(line))return give(hit[1],'lent');
    if(hit=/^(?:i )?(?:need to|have to|must|should|will) (?:return|pay back|give back|repay) (?:₹ ?|rs\.? ?)?[\d,.]+(?: (?:rs|rupees))?(?: back)? to (.{2,30}?)$/iu.exec(line))return give(hit[1],'took');
    return null;
  }
  function settled(got,now){
    const loan_=['task','debt','came','page','spent'].includes(got.kind)&&!got.danger&&!got.urgent&&!got.trouble&&!got.clock&&!got.repeats?lender(got.text):null;
    if(loan_?.way==='came')return {...got,kind:'came',amount:loan_.amount,title:loan_.who,name:loan_.who,owed:null};
    if(loan_)return {...got,kind:'debt',amount:loan_.amount,title:loan_.who,name:loan_.who,owed:{way:loan_.way,note:got.owed?.note||''}};
    // "Doctor ne batavyu" has happened already.
    if(['task','meeting','reminder'].includes(got.kind)&&!got.clock&&!got.danger&&!got.urgent&&/ (?:ne|ને|को) (?:batavy[uoa]|batavi (?:didh[ui]|aavy\p{L}+)|dikhaya|dikha diya|બતાવ્યું|બતાવ્યા|दिखाया) ?[.!]?$/iu.test(got.text)){const told=got.text.replace(/^(?:aaje|aaj|today|આજે|आज) /iu,''),title=told[0].toLocaleUpperCase()+told.slice(1);return {...got,kind:'page',title,name:title}}
    const shoes=/^(?:i )?bought ([\p{L} ]{2,40}?) (?:for|at) (?:₹ ?|rs\.? ?)?(\d{2,7})(?: (?:rs|rupees))?(?: (?:on|from|at) [\p{L} ]{2,30})?[.!]?$/iu.exec(got.text);if(shoes&&got.kind==='task'&&!got.danger){const title=shoes[1][0].toLocaleUpperCase()+shoes[1].slice(1);return {...got,kind:'spent',amount:shoes[2],title,name:title}}
    const ate=/^(?:aaje |aaj |kale |gaikale )?([\p{L} ]{3,40}?) (?:gay[aoiu]|gai) (?:₹ ?|rs\.? ?)?(\d{2,6})(?: (?:rs|rupiya))? (?:thay[aou]|lagy[aou]|gay[aou])[.!]?$/iu.exec(got.text);
    if(ate&&['task','page'].includes(got.kind)&&!got.danger&&!got.urgent){const title=ate[1][0].toLocaleUpperCase()+ate[1].slice(1);return {...got,kind:'spent',amount:ate[2],title,name:title}}
    // What weighs on a person is heard as it is said. It is never a job, and no bell rings for it.
    if(['task','reminder'].includes(got.kind)&&!got.danger&&!got.urgent&&/^(?:i |i just )?(?:can(?:'|’)?t|cannot|could ?n(?:'|’)?t|am not able to) (?:sleep|stop crying|focus|concentrate|cope|breathe easy)(?= |$)|^(?:i )?(?:feel like |want to )(?:crying|cry|nobody|no one|giving up|running away|screaming)(?= |$)|^(?:i feel (?:like |that )?)?(?:nobody|no one|no-one) (?:cares|loves|likes|understands|listens|talks|calls)(?= |$)|^i (?:have|have got|'ve got) (?:no|nobody|no one)(?: real| good)?(?: friends?| one| body| to talk.*)?$/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title,clock:null,repeats:null,day:null}}
    if(got.kind==='task'&&!got.danger&&!got.urgent&&!got.day&&!/[?\n¶]/.test(got.text)){
      // "Mummy gave me 2000", "got a parking fine 500", "watch Lagaan someday", "took blood pressure medicine".
      const gave=/^(?:my )?([\p{L}][\p{L} .]{1,30}?) (?:gave|sent|lent|returned|paid) me (?:₹ ?|rs\.? ?)?(\d{1,7})(?: (?:rs|rupees|back|today))*[.!]?$/iu.exec(got.text),fine=/^(?:got |paid |had to pay )(?:a |an |the )?([\p{L} ]{0,30}?(?:fine|challan|penalty))(?: of)? (?:₹ ?|rs\.? ?)?(\d{1,7})(?: rs| rupees)?[.!]?$/iu.exec(got.text);
      if(gave&&!/ lent me /iu.test(got.text)&&!/^(?:he|she|they|who|someone)$/iu.test(gave[1])){const title=gave[1][0].toLocaleUpperCase()+gave[1].slice(1);return {...got,kind:'came',amount:gave[2],title,name:title}}
      const took=/^(?!i )([\p{L} .]{2,30}?) (?:has )?(?:took|taken|borrowed) (?:₹ ?|rs\.? ?)?(\d{1,7})(?: rs| rupees)? from me[.!]?$/iu.exec(got.text);if(took)return {...got,kind:'debt',amount:took[2],title:took[1],name:took[1],owed:{way:'lent',note:''}};
      const due=/^([\p{L} ]{2,30}?) (?:₹ ?|rs\.? ?)?(\d{2,6})(?: (?:rs|rupiya|rupees))?(?: no| nu)? (fine|dand|challan) (?:aavyo|aavyu|lagyo|thayo|bharyo)[.!]?$/iu.exec(got.text);
      if(due){const name=due[1].replace(/ (?:ma|no|ni)$/iu,'')+' '+due[3],title=name[0].toLocaleUpperCase()+name.slice(1);return {...got,kind:'spent',amount:due[2],title,name:title}}
      // What someone said, and what one is in the middle of, is told. It is not a job.
      if(/(?:^| )(?:bol(?:y[aou]|i)|lad(?:y[aou]|i)|chillay[aou]|gusse (?:thay[aou]|thai)|rad(?:y[aou]|i)|hasy[aou]) *[.!]?$|^[\p{L}\p{M} ]{2,30}(?:માં| ma|માં| में| mein) \d{1,3}(?:\.\d+)? ?(?:માર્ક્સ?|ગુણ|ટકા|marks?|percent|अंक|नंबर|मार्क्स) (?:આવ્યા|મળ્યા|આવ્યો|aavya|aaye|आए|आये|मिले)[.!।]?$|(?:^| )(?:taiyari|prayatna|koshish|mehnat) kar(?:u|ie|i) (?:chh?u|chh?iye)[.!]?$|(?:^| )(?:taiyari|koshish|mehnat) kar (?:raha|rahi) (?:hu|hoon|hun)[.!]?$/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title}}
      if(fine){const title=fine[1][0].toLocaleUpperCase()+fine[1].slice(1);return {...got,kind:'spent',amount:fine[2],title,name:title}}
      if(/^(?:i )?(?:got|scored|secured) \d{1,3}(?:\.\d+)? ?(?:%|percent|marks)?(?: marks)? in [\p{L} ]{2,30}[.!]?$/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title}}
      if(/^(?:watch|read|visit|see|learn|try|go to) .{2,60} (?:some ?day|one day)[.!]?$/iu.test(got.text)){const wish=read('i want to '+got.text,now);if(wish.kind==='wish')return {...wish,text:got.text}}
      if(/^(?:i )?(?:took|have taken|had) (?:my |the )?(?:[\p{L}]+ ){0,4}(?:medicines?|tablets?|pills?|syrup|insulin)(?: today| now)?[.!]?$/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title}}
    }
    if(got.kind==='bill'&&/^(?:cancel|stop|unsubscribe)(?= )/iu.test(got.text))return {...got,kind:'task',amount:null};
    if(got.kind==='debt'&&got.owed?.way==='took'&&/^(?!i ).{1,30} (?:has )?(?:borrowed|took|taken) .*\d.* from me(?= |$)/iu.test(got.text))return {...got,owed:{...got.owed,way:'lent'}};
    if(got.kind==='debt'&&got.owed?.way==='lent'&&/^(?!i ).{1,30} (?:has )?(?:lent|loaned) me (?=.*\d)/iu.test(got.text))return {...got,owed:{...got.owed,way:'took'}};
    if(got.kind==='debt'&&/^(?:maine|mene|me|mai|main|मैंने|मैने|મેં)$/iu.test(got.title)){const title=/[\u0A80-\u0AFF]/.test(got.title)?'ઉધાર':/[\u0900-\u097F]/.test(got.title)?'उधार':'Udhar';return {...got,title,name:title}}
    if(got.kind==='debt'&&/^(?:.* )?(?:store|dukan|shop|kirana|kariyana|દુકાન|दुकान|किराना)(?: ma| me| mein|માં| માં| में)$/iu.test(got.title)){const title=got.title.replace(/(?: ma| me| mein|માં| માં| में)$/iu,'');return {...got,title,name:title,owed:{...got.owed,way:'took'}}}
    if(got.kind==='result'&&/^(?:dikr[aio]|bet[aei]|chh?okr[aio]|son|daughter|દીકર[\p{M}]+|છોકર[\p{M}]+|बेटे|बेटी) ?(?:e|ne|એ|ને|ने)$/iu.test(got.title)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...parse('aaje thakelo chu',now),text:got.text,title,name:title.slice(0,80)}}
    if(got.kind==='debt'&&/ ने$/u.test(got.title)){const title=got.title.slice(0,-3).trim();return {...got,title,name:title}}
    // "I cry every night" is told to someone, and no bell should ring for it.
    if(got.kind==='reminder'&&/(?:^| )(?:i cry|i(?:'m| am) crying|crying|hurts?|aches?|(?:radu|rovu|rdu|radvu) (?:aave|aavi|chu|chhu)|(?:roti|rota) (?:hu|hoon|rehti|rehta)|dukhe|dukhta|રડું|રડવું|દુખે|रोती|रोता|रोना आता|दुखता)(?= |$)/iu.test(got.text)&&!/(?:^| )(?:goli|dava|tablet|medicine|cream|balm|ગોળી|દવા|दवा|गोली)(?= |$)/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title,clock:null,repeats:null,day:null}}
    const found=['task','page'].includes(got.kind)&&/^(?:aaje |aaj |આજે |आज )?(\d{2,8}) ?(?:rs|rupiya|rupees|રૂપિયા|रुपये|रुपए)? ?(malya|mile|aavya|મળ્યા|આવ્યા|मिले|आए)$/iu.exec(got.text);if(found)got={...got,kind:'came',amount:found[1],title:/[\u0A80-\u0AFF]/.test(found[2])?'મળ્યા':/[\u0900-\u097F]/.test(found[2])?'मिले':'malya'};
    if(got.kind==='came'&&/^(?:malya|malyu|mila|mile|mali|મળ્યા|મળ્યું|मिले|मिला)$/iu.test(got.title)){const title=/[\u0A80-\u0AFF]/.test(got.title)?'પૈસા':/[\u0900-\u097F]/.test(got.title)?'पैसे':'Paisa';return {...got,title,name:title}}
    if(got.kind==='came'){const title=got.title.replace(/ (?:aa gay[aie]|आ गई|आ गयी|आ गया|में)$/iu,'');if(title!==got.title)return {...got,title,name:title}}
    // "Gold 1 tola lidhu 75000": bought, with its price.
    const price=['task','page'].includes(got.kind)&&!got.danger&&!got.amount&&!got.clock&&!got.repeats&&(got.text.match(/(?<![\d.])\d{3,8}(?![\d.])/g)||[]),today_=!got.day||/(?:^| )(?:aaje|aaj|today|આજે|आज)(?= |$)/iu.test(got.text);
    if(price&&price.length===1&&today_&&got.text.length<80&&/(?:^| )(?:lidh[iuoa]|khari?dy[uoa]|khari?di|order kary[uoa]|order kiya|લીધ[\p{M}]+|ખરીદ્ય[\p{M}]+|ખરીદી|ख़?रीदा|ख़?रीदी|ख़?रीदा|लिया|order karyu)(?: (?:₹ ?)?\d+)?$/iu.test(got.text)&&!/(?:^| )(?:pase|paase|pasethi|udhar|lon|loan|photo|test|exam|admission|પાસે|उधार)/iu.test(got.text)&&!asks(got.text)){
      const title=got.text.replace(/^(?:aaje|aaj|today|આજે|आज) /iu,'').replace(price[0],' ').replace(/ (?:lidh[iuoa]|khari?dy[uoa]|khari?di|order kary[uoa]|order kiya|લીધ[\p{M}]+|ખરીદ્ય[\p{M}]+|ખરીદી|ख़?रीदा|ख़?रीदी|ख़?रीदा|लिया)(?= |$)/iu,' ').replace(/ (?:thi|nu|no|ni|na|se|ka|ki|થી|નું|નો|ની|से|का|की)(?= *$)/iu,'').replace(/\s+/g,' ').trim().replace(/ (?:thi|se|થી|से)$/iu,'');if(title.length>1)return {...got,kind:'spent',amount:price[0],title,name:title}}
    // "Goli jamya pachi" is a tablet of every day. Only its hour is missing, and that is asked.
    if((got.kind==='task'&&!got.day&&!got.clock||got.kind==='reminder'&&got.clock&&!got.repeats&&!/(?<![\p{L}\p{M}])(?:aaje|aaj|kaa?le?|today|tomorrow|tonight|parmdivse|parso|\d{1,2} ?(?:tarikh\p{L}*|jan\p{L}*)|આજે|કાલે|પરમદિવસે|आज|कल|परसों)(?![\p{L}\p{M}])/iu.test(got.text))&&!got.danger&&!got.urgent&&DOSE.test(got.text)&&/(?<![\p{L}\p{M}])(?:jam(?:ya|va|van|vana)|nasta|nashta|khana|khane|khaya|breakfast|lunch|dinner|meals?|food|જમ્યા|જમવાના|નાસ્તા|खाने|खाना|नाश्ते)(?![\p{L}\p{M}])/iu.test(got.text)&&/(?<![\p{L}\p{M}])(?:pehla|pehle|pahela|pela|pachhi|pachi|baad|before|after|પહેલાં|પહેલા|પછી|બાદ|पहले|बाद)(?![\p{L}\p{M}])/iu.test(got.text)&&!/(?:lavv|kharid|buy|order|doctor|lidhi|lidhu|khadhi|ली |\?)/iu.test(got.text))return {...got,kind:'reminder',repeats:'daily'};
    // "Kirana 1250 upi thi": how it was paid says that it was paid.
    const paid=got.kind==='task'&&!got.danger&&!got.clock&&!got.repeats&&today_&&/^(?:aaje |aaj |today |આજે |आज )?(\D{2,40}?) (?:na |no |nu |ni |માં |में )?(?:₹ ?)?(\d{1,6})(?: ?(?:rs|rupiya|rupees|રૂપિયા|रुपये))? (?:(?:by|via|on|from|through) )?(?:upi|gpay|google pay|phonepe|paytm|cash|rokda|card|યુપીઆઈ|રોકડા|यूपीआई|नकद)(?: (?:thi|ma|par|se|me|થી|માં|से|में))?(?: (?:aapya|apya|didha|karya|kary[ou]|diye|kiya|આપ્યા|કર્યા|दिए|किए))?$/iu.exec(got.text);
    // "Boss shouted at me in front of everyone" is told, and is nobody's work.
    if(got.kind==='task'&&!got.danger&&!got.urgent&&!got.clock&&!/^(?:ask|tell|call|talk|speak|why|if|report|complain)(?= )/iu.test(got.text)&&/(?<![\p{L}])(?:(?:shouted|yelled|screamed|snapped|laughed|swore) (?:at|on)|(?:was|were|is|are|got) (?:so |very |really )?(?:rude|mean|unfair|cold|nasty|angry|upset|kind|nice|sweet) (?:to|with)|scolded|insulted|blamed|ignored|humiliated|mocked|praised|appreciated|thanked|hugged|cheated|betrayed|hurt|bullied|lied to|left|dumped|blocked) (?:me|us)(?![\p{L}])|^i (?:had|have had|got into) (?:an? )?(?:big |small |bad |huge |stupid )?(?:fight|argument|bad day|good day|long day|rough day|hard day|breakdown|panic attack)(?![\p{L}])/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title.slice(0,80)}}
    // "Team lunch was fun", "too much work these days", "got promoted today": English that looks back, or says how it is.
    if(got.kind==='task'&&!got.danger&&!got.urgent&&!got.clock&&!got.amount&&(!got.day||got.day===String(now).slice(0,10)&&/(?<![\p{L}])today(?![\p{L}])/iu.test(got.text))&&got.text.length<160&&TOLD_IN_ENGLISH.test(got.text)&&!/[,;]/.test(got.text)&&!ERRAND.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title.slice(0,80)}}
    // "Aakho divas kaam karu chu, koi kadar nathi" is said by someone who is tired of not being seen.
    if(got.kind==='task'&&!got.danger&&!got.urgent&&!got.clock&&/(?:koi(?:ne| ne|ko)? (?:(?:mari|meri|mane|mujhe) )?(?:kadar|samaj\p{L}*|puch\p{L}*|help|madad|value)[^,]{0,14}(?:nathi|nahi|nahin)(?: (?:kart[iuao]|karta|karti|hai))?|nobody (?:cares|understands|helps|listens)|no one (?:cares|understands|helps|listens)|કોઈ(?:ને)? (?:મારી )?(?:કદર|સમજતું|પૂછતું|મદદ)[^,]{0,14}નથી(?: કરતું)?|कोई (?:मेरी )?(?:कद्र|क़द्र|समझता|पूछता|मदद)[^,]{0,14}नहीं(?: करता)?)(?: (?:che|hai|છે|है))?[.!।]?$/iu.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title.slice(0,80),day:null}}
    // "Dikra ni height 110 cm" is a figure to keep.
    if(got.kind==='task'&&!got.day&&!got.clock&&/(?:^| )(?:height|uncha+i|ઊંચાઈ|लंबाई|shoe size|size|waist|kamar nu map) (?:is )?\d{1,3}(?:\.\d)? ?(?:cm|inch(?:es)?|feet|ft|number|સેમી|ઇંચ|सेमी|इंच)?(?: (?:che|hai|છે|है))?$/iu.test(got.text))return {...got,kind:'note'};
    // "Mane udhar 2000 joie che" is a wish for money, and nobody has lent any yet.
    if(got.kind==='debt'&&/^(?:joi[ey]?[ae]?|joiye|chahiye|chaiye|જોઈએ|चाहिए)/iu.test(got.title)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'task',owed:null,amount:null,title,name:title.slice(0,80)}}
    // "Client ne mana kar diya", "kal meeting thi", "bahut kaam hai aaj": Hindi that looks back, or says how it is.
    if(got.kind==='task'&&!got.danger&&!got.urgent&&!got.clock&&!got.amount&&got.text.length<160&&!/[,;?]/.test(got.text)&&TOLD_IN_HINDI.test(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1),far=/^(?:kal|कल)(?= )/iu.test(got.text)?-1:/^(?:parso|परसों)(?= )/iu.test(got.text)?-2:0;return {...got,kind:'page',title,name:title.slice(0,80),day:far?plus(String(now).slice(0,10),far):null}}
    if(got.kind==='bill'&&!got.amount&&/(?:^| )(?:agreement|contract|કરાર|समझौता)(?= |$)/iu.test(got.text))return {...got,kind:'task'};
    if(paid){const title=paid[1];return {...got,kind:'spent',amount:paid[2],title,name:title}}
    // "FD 5 lakh ni 12 march 2028 pake che": a date worth keeping, years away.
    if(got.kind==='task'&&got.day&&/^(?:(?:my|mari|maru|meri|મારી) )?(?:fd|rd|nsc|ppf|kvp|fixed deposit|lic|policy|deposit|એફડી|एफडी)(?= )/iu.test(got.text)&&/(?:^| )(?:pak[ei]|pakse|pakshe|pakti|matur[a-z]+|પાકે|પાકશે|पकेगी|mature)(?= |$)/iu.test(got.text)){const title=got.text.replace(/^(?:my|mari|maru|meri|મારી) /iu,'').split(' ')[0].toLocaleUpperCase();return {...got,kind:'thing',title,name:title}}
    if(got.kind==='task'&&!got.danger&&!got.urgent&&!got.clock&&!got.repeats&&!got.amount&&(!got.day||/(?:^| )(?:aaje|aaj|today|આજે|आज)(?= |$)/iu.test(got.text))&&!/[?\n¶]/.test(got.text)&&got.text.length<90&&TOLD_AS_IT_IS.test(got.text.replace(/[.!।]+$/u,''))&&!WAITS.test(got.text)&&!asks(got.text)){const title=got.text[0].toLocaleUpperCase()+got.text.slice(1);return {...got,kind:'page',title,name:title}}
    if(!got.amount||got.dated||got.danger||!['bill','spent','task'].includes(got.kind))return got;
    const line=got.text,loan=/(?:^| )((?:(?:home|personal|gold|car|bike|education|study|business|ghar|hom) )?loan|લોન|लोन)(?= |$)/iu.exec(line);
    if(loan&&!/emi|hapt|hafto|installment|interest|vyaj|bhar|chukav|paid|repa|હપ્ત|ભર|ચૂકવ|क़?ि[सश]्त|भर|चुका/iu.test(line)){if(/(?:^| )(?:lidh[iuoae]+|levi pad[iy]\S*|mal[iy]\S*|manjur|pass|approved|took|taken|got|li|mili|aavi|લીધી|મળી|મંજૂર|ली|मिली|मंजूर)(?= |$)/iu.test(line)){const name=loan[1][0].toLocaleUpperCase()+loan[1].slice(1);return {...got,kind:'debt',owed:{way:'took',note:''},title:name,name}}return got}
    if(got.kind==='spent'&&/(?:kharch|ખર્ચ|ख़?र्च)[^ ]* (?:thase|thashe|thse|thavano|thay em|lagse|hoga|honge|થશે|થવાનો|होगा)(?: (?:che|chhe|છે))?$/iu.test(line)){const title=line[0].toLocaleUpperCase()+line.slice(1);return {...got,kind:'note',amount:null,title,name:title}}
    if(got.kind==='bill'&&/(?:^| )(?:paid|bhari|bharyu|bharya|bharyo|chukavi|chukavyu|chukavya|ભરી|ભર્યું|ભર્યા|ચૂકવ્યા|ચૂકવી|भरी|भरा|भर दी|चुकाई|चुका दी)(?: (?:didh[iuoa]|didha|nakh[iy]\S*|lidh[iua]|dini|di|દીધી|દીધું|દીધા|નાખી))?(?: (?:che|chhe|hai|છે|है))?(?: \d+)?$/iu.test(line)){
      const title=got.title.replace(/ (?:paid|bhari|bharyu|bharya|bharyo|chukavi|chukavyu|chukavya|ભરી|ભર્યું|ભર્યા|ચૂકવ્યા|ચૂકવી|भरी|भरा|चुकाई)(?: (?:didh[iuoa]|nakh[iy]\S*|lidh[iua]|દીધી|દીધું|દીધા|નાખી|दी))?(?: (?:che|chhe|hai|છે|है))?$/iu,'');return {...got,kind:'spent',title,name:title}}
    return got;
  }
  // "Somvare nahi, mangalvare" takes back the first day, and "roj sivay ravivar" is Monday to Saturday.
  const DAYWORD='(?:kaa?le|kal|aaje|aaj|today|tomorrow|parso|parmdi\\p{L}*|'+DAYS.join('|')+'|કાલે|આજે|પરમદિવસે|कल|आज|परसों)',TAKEN=new RegExp('(?<![\\p{L}\\p{M}])(?:not )?(?:on )?(?:'+DAYWORD+'|\\d{1,2} ?(?:vage|vagye|baje|am|pm|વાગ્યે|વાગે|बजे)) ?(?:nahi|nahin|nai|nhi|નહીં|નહિ|नहीं),? (?:pan |but |balki |પણ )?(?=(?:on |at )?(?:'+DAYWORD+'|\\d{1,2}(?:[:.]\\d\\d)? ?(?:vage|vagye|baje|am|pm|વાગ્યે|વાગે|बजे))(?![\\p{L}\\p{M}]))','iu'),
    SUN='(?:ravivare?|sunday|રવિવારે?|रविवार)',SIX=new RegExp('(?<![\\p{L}\\p{M}])(?:(?:roj|daily|every ?day|har ?roj|har din|દરરોજ|રોજ|रोज़?|हर दिन)(?: \\p{L}+)? (?:sivay|except|sivay na|સિવાય|सिवाय) '+SUN+'|'+SUN+' (?:sivay|chhod ?(?:ke|kar|ne)|સિવાય|छोड़कर|के सिवाय?)(?: na| ના)? (?:badha divas|roj|daily|har ?roj|har din|રોજ|દરરોજ|रोज़?|हर दिन))(?![\\p{L}\\p{M}])','iu');
  // "20 mi e", "biji tarikhe" and "monday ma" are a date and a day, said the way people say them.
  const SAID_DATE=/(?<![\p{L}\p{M}\d])(?:(\d{1,2}) ?mi ?(?:e|ae|ne|na|mate|par|tarikhe?)|(pahel|bij|trij|choth|pehl|dusr|tisr|chauth|પહેલ|બીજ|ત્રીજ|ચોથ|पहल|दूसर|तीसर|चौथ)(?:i|ી|ी) ?(?:e|ae|એ|tarikhe?|tare+kh(?: ko)?|તારીખે?|तारीख़?(?: को)?))(?![\p{L}\p{M}])/giu,
    DAY_IN=new RegExp('(?<![\\p{L}\\p{M}])((?:'+DAYS.join('|')+')) (?:ma|na|no|ni|nu|ne|ko|માં|ના|ને|को)(?= [\\p{L}\\p{M}])','giu'),NTH_DATE=word=>/^(?:pah|peh|પહ|पह)/iu.test(word)?1:/^(?:bij|dus|બીજ|दूस)/iu.test(word)?2:/^(?:tr|ti|ત્ર|ती)/iu.test(word)?3:4;
  // "Kal raat ka khana accha tha" is about the night that has gone. "Biji january" is a date, "aa shanivare" is this Saturday, and a sum may be said after the one it is owed to.
  const ORD_MONTH=/(?<![\p{L}\p{M}\d])(pahel|bij|trij|choth|panchm|pehl|dusr|tisr|chauth|paanchv|પહેલ|બીજ|ત્રીજ|ચોથ|પાંચમ|पहल|दूसर|तीसर|चौथ|पाँचव|पांचव)(?:i|ી|ी|ीं|e)? (?=(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|જાન્યુ|ફેબ્રુ|માર્ચ|એપ્રિલ|મે |જૂન|જુલાઈ|ઓગસ્ટ|સપ્ટે|ઓક્ટો|નવે|ડિસે|जन|फ़?र|मार्च|अप्रै|मई|जून|जुला|अगस्त|सित|अक्टू|अक्तू|नव|दिस))/giu,
    GONE=/^((?:aaje |aaj )?)(?:kaa?le?|કાલે?|कल)(?= (?:[^?]* )?(?:hat[uoia]|hatun|tha|હતું|હતો|હતી|હતા|હતાં|था|थे|थी|थीं)[.!।]?$| ra?a?t (?:ka|ki|ke|no|ni|nu) [^?]* (?:thi|the)[.!]?$)/iu,
    settle=text=>(text=text.replace(/(\d{1,2} ?(?:જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|જૂન|જુલાઈ|ઑગસ્ટ|ઓગસ્ટ|સપ્ટેમ્બર|ઑક્ટોબર|ઓક્ટોબર|નવેમ્બર|ડિસેમ્બર))(?:ે|એ| ?ના રોજ)(?![\p{L}\p{M}])/gu,'$1'),/(?:bill|fees?|emi|hapt|rent|bhad|premium|form|બિલ|ફી|ફોર્મ|बिल|फ़?ीस|फ़?ॉर्म)/iu.test(text)?text.replace(/(?<![\p{L}])(?:last|due) date (?:is |che )?(\d{1,2})(?= ?(?:che|hai)?$)/iu,'$1 tarikhe').replace(/(?<= )(?:last|due) date (?:is |che )?(?=\d{1,2} [\p{L}\p{M}]{3,}$)/iu,'').replace(/ (\d{1,2}) (sudhi|sudhima|tak|pehla|સુધી|સુધીમાં|तक)$/iu,' $1 tarikhe'):text).replace(ORD_MONTH,(all,word)=>(/^(?:pan|paa|પાં|पा)/iu.test(word)?5:NTH_DATE(word))+' ').replace(new RegExp('^(?:aa|is|આ|इस) (?='+'(?:'+DAYS.join('|')+')(?= ))','iu'),'').replace(/(?<![\p{L}])(next (?:week|month)) thi (?=\S)/iu,'$1 ')
      .replace(/^(?:hisab|udhar|udhari|હિસાબ|ઉધાર|हिसाब|उधार) (?:baki|baaki|બાકી|बाकी|बाक़ी)(?: (?:che|chhe|hai|છે|है))? ([\p{L}\p{M} ]{2,30}?) (?:n[oaiue] |ના |નો |का |के )?(\d[\d,]*)$/iu,'$1 na $2 baki che').replace(/(hapt[aoe]|emis?|installments?|હપ્તા) (\d{1,3})(?= (?:baki|baaki|left|remaining|બાકી))/iu,'$2 $1')
      .replace(/^(?:kaa?le|કાલે) (?:ane|ne|અને|ને) (?:parso|parmdivse|પરમદિવસે)(?= .*(?:raja|chh?utti|રજા|છુટ્ટી))/iu,'kale thi parmdivse sudhi').replace(/^(?:कल|kal) (?:aur|और) (?:परसों|parso)(?= .*(?:chh?utti|छुट्टी))/iu,'kale thi parmdivse sudhi');
  // "Paanch tarikhe" and "પંદર તારીખે" are the 5th and the 15th.
  const DATE_COUNT={...COUNT};for(const row of ['ek','be do','tran teen','char chaar','panch paanch','chha chhah chhe','sat saat','aath ath','nav nau','das dus','agiyar agyar gyarah','bar baar barah','ter tera terah','chaud chaudah','pandar pandrah','sol sola solah','sattar satrah','adhar athrah','ognis unnis','vis vees bees','ekvis ekvees ikkis','bavis bavees bais','trevis trevees teis','chovis chovees chaubis','pachis pachees','chhavis chhavees chhabbis','sattavis sattavees sattais','aththavis aththavees atthais','ogantris ogantrees untis','tris trees tees','ekatris ekatrees ikattis'].entries())for(const word of row[1].split(' '))DATE_COUNT[word]=row[0]+1;
  const DATE_WORD=new RegExp('(?<![\\p{L}\\p{M}])('+Object.keys(DATE_COUNT).sort((a,b)=>b.length-a.length).join('|')+')(?:mi|મી)? ?(?:tarikhe?|tarik|તારીખે?|तारीख़?)(?:(?: को| ko)(?![\\p{L}\\p{M}]))?(?![\\p{L}\\p{M}])','giu');
  const TOLD_IN_ENGLISH=/^(?:[\p{L}’']+ ){0,4}(?:was|were|wasn[’']?t|weren[’']?t|felt|forgot|rejected|approved|ignored|missed|passed|failed|won|lost|broke|cried|laughed|didn[’']?t|couldn[’']?t)(?= |$)|^i (?:hate|love|loved|hated|miss|feel|am (?:so |very |really |too )?(?:tired|sad|happy|bored|busy|stressed|lonely|proud|scared|angry|upset|worried|anxious|exhausted|burnt))(?= |$)|^(?:feeling|too much|too many|so much|so many|so (?:tired|bored|busy|stressed|happy|sad|proud)) |^(?:i )?got (?!to |a? ?(?:milk|bread) )(?:\p{L}+ ){0,2}(?:promoted|selected|fired|sick|stuck|scolded|appreciated|rejected|shortlisted|placed|hired|angry|late|praise)(?= |$)/iu,
    ERRAND=/^(?:ask|tell|call|check|find|see|email|mail|send|write|fix|finish|complete|submit|read|review|look|buy|get|bring|book|pay|return|remind|message|msg|text|talk|speak|clean|go|make|do|redo|prepare|update|report|apply|cancel|renew|pick|take|give|order|replace|learn|watch|need|must|should|why|who|what|when|where|how|did|is|are|if)(?= )/iu;
  const TOLD_IN_HINDI=/^.{3,} (?:(?:kar|de|le|bol|keh|bhej|ban|ho|mar|gir|bata|rok|nikal) (?:diya|liya|gaya|gayi|gai|gaye)|nahi (?:hua|hui|hue|mila|mili|kiya|aaya|aayi|gaya|gayi|hota|hoti|aata|aati)|(?:bahar|ghar) se (?:mangaya|mangwaya|aaya)|(?:कर|दे|ले|बोल|कह|भेज|बन|हो|बता|रोक|निकाल) (?:दिया|लिया|गया|गई|गए)|नहीं (?:हुआ|हुई|हुए|मिला|मिली|किया|आया|आई|गया|गई|होता|होती|आता|आती)|बाहर से (?:मंगाया|मँगाया|मंगवाया))[.!।]?$|^(?:kal|parso|aaj|कल|परसों|आज) .{3,}(?<!(?:^| )(?:aaj|kal|kale|se)) (?:tha|thi|the|था|थी|थे)[.!।]?$|^(?:aaj |aaje |आज |આજે )?(?:bahut|bohot|bahu|bov|itna|ketlu badhu|बहुत|इतना|બહુ) (?:sara |zyada |vadhare |saara |सारा |ज़्यादा )?(?:kaam|kam|stress|tension|pressure|काम|तनाव|टेंशन|કામ|ટેન્શન) (?:hai|che|chhe|tha|hatu|है|था|છે|હતું)(?: (?:aaj|aaje|आज|આજે|office me|office ma))?$/iu;
  const WORK=[
    [/^(?:i )?paid (?:to )?(?!for )(?:the |my )?(\D{2,40}?) (?:₹ ?|rs\.? ?)?(\d{2,7})(?: (?:rs|rupees|today))?$/iu,hit=>'spent '+hit[2]+' '+hit[1],'spent'],
    [/^(?:i )?(?:bought|purchased|ordered) (?:an? |the |some |new )*(\D{2,40}?) (?:for |at |worth )?(?:₹ ?|rs\.? ?)?(\d{2,7})(?: (?:rs|rupees|today))?$/iu,hit=>'spent '+hit[2]+' '+hit[1],'spent'],
    [/^(?:the )?birthday of (?:my )?(\D{2,40}?)(?: is)?(?: on)? (\d{1,2}\S* \p{L}{3,9}|\p{L}{3,9} \d{1,2}\S*|\p{L}{5,9}day|tomorrow|today)$/iu,hit=>hit[1]+' birthday '+hit[2],'birthday'],
    [/^(?:(?:aaje|aaj|આજે|आज) )?(?:(?:ghar|kharch|ghar ?kharch|rasoda|kariyana|ઘર|ઘરખર્ચ|ખર્ચ|घर|घर ?खर्च|खर्च)(?: ?(?:na|no|ke|ना|ના|के))? ?)+(?:mate |ke liye |માટે |के लिए )?(\d{3,7}) (?:malya|malyu|mile|mila|aavya|aaye|મળ્યા|આવ્યા|मिले|आए)(?: (?:che|hai|છે|है|हैं))?$/iu,hit=>hit[1]+' malya','came'],
    [/^(.{2,30}?(?:va+l[aio]|wa+l[aei]|વાળા|વાળી|वाला|वाले|वाली)) ?(?:ne|ko|ને|को) (\d{2,6})$/iu,hit=>'spent '+hit[2]+' '+hit[1],'spent'],
    [/^((?:\d{1,3} )?(?:kapda|kapde|clothes|saree?s?|sadi|shirts?|કપડાં|कपड़े))(?: ?(?:ne|ko))? (istri|iron|press|laundry|dhobi|dry ?clean(?:ing)?|ઇસ્ત્રી|ધોબી|इस्त्री|धोबी)(?: ?(?:ma|ne|me|mein|ko|માં|ને|में|को))? (?:aapy[aou]|didh[aou]|diye|di|given|આપ્યાં|આપ્યા|दिए)(?: (?:che|hai|છે|हैं|है))?(?: (\d{1,3}))?$/iu,hit=>{const n=hit[3]||/^\d+/.exec(hit[1])?.[0];return n?'laundry given '+n+' clothes':'kapda dhobi ne aapya che'},'peg'],
    [/^(?:कपड़े|कपड़ा|सूट|ब्लाउज़?) (?:सिलने|सिलाई के लिए) (?:को |के लिए )?(?:दिए|दिया|दी) (?:हैं|है)(?: दर्जी को)?$|^(?:कपड़े|सूट|ब्लाउज़?) दर्जी को (?:सिलने )?(?:दिए|दिया)(?: हैं| है)?$/iu,()=>'कपड़े दर्जी को दिए हैं','peg'],
    [/^(?:aaje |aaj |kale |આજે |आज )?(\D{2,30}?)(?: (?:ma ?thi|ma|na|no|ni|se|me|mein|ka|ke|ki)|માંથી|માં|ના|ની| में| से| के| की)? (\d{2,7}) (?:kamay[aoiu]|kama+ya|kama+i|kamaye|kama+ye|કમાયો|કમાયા|કમાઈ|कमाए|कमाया|कमाई)(?: (?:che|hai|aaje|aaj|છે|આજે|हैं|आज))*$/iu,hit=>hit[2]+' came from '+hit[1],'came'],
    [/^(?:aaje |aaj |આજે |आज )?(dairy|doodh|dudh|majuri|majoori|dahadi|dihadi|mazdoori|dukan|auto|rickshaw|khet(?:i|ar)?|kapas|fasal|pak|mandi|tiffin|tuition|silai|order|orders|bhad[au]|ડેરી|દૂધ|મજૂરી|દુકાન|ખેતી|કપાસ|પાક|ટ્યુશન|ભાડા|डेयरी|दूध|मज़?दूरी|दिहाड़ी|दुकान|खेती|फ़?सल|ट्यूशन|किराए)(?: (?:ma ?thi|ma|na|no|ni|nu|se|ka|ke|ki)|માંથી|માં|ના|ની|નું| से| के| की| का)? (?:paisa |paise )?(\d{2,7}) (?:aavya|malya|mali|malyu|mile|mila|mili|aaye|આવ્યા|મળ્યા|મળી|आए|मिले|मिली)(?: (?:aaje|aaj|che|hai))*$/iu,hit=>hit[2]+' came from '+hit[1],'came'],
    [/^(supplier|vendor|staff|worker|workers|majur|majdoor|karigar|mistri|contractor|landlord|ghar ?malik|makan ?malik|school|college|hospital|doctor|dukandar|સપ્લાયર|મજૂર|કારીગર|મકાનમાલિક|मज़?दूर|कारीगर|मकान मालिक)(?: ?(?:ne|ko|ma|ને|को)) (\d{2,7}) (?:aapya|aapyu|didha|diye|diya|આપ્યા|દીધા|दिए)(?: (?:che|hai|છે|हैं))?$/iu,hit=>'spent '+hit[2]+' '+hit[1],'spent'],
    [/^owe (?:to )?(.{2,30}?) (?:₹ ?|rs\.? ?)?(\d{2,7})$/iu,hit=>'i owe '+hit[1]+' '+hit[2],'debt'],
    [/^(.{2,30}?) (?:paid|gave|returned|sent)(?: me)?(?: back)? (?:₹ ?|rs\.? ?)?(\d{2,7})(?: to me| back)?$/iu,hit=>/^(?:i|we|he|she|they|have|just|already)$/i.test(hit[1])||!/ me | back|to me/i.test(hit[0])?'':hit[2]+' came from '+hit[1],'came'],
    [/^((?:my )?(?:parents|mummy|papa|mom|dad|mother|father|in-?laws|friends?|cousins?|guests?|relatives|brother|sister|family)(?: (?:is|are))?) (?:visiting|coming(?: over)?|arriving|staying)(?: (?:us|me|from))? (?!home )(\S.{2,20})$/iu,hit=>hit[1]+' coming home '+hit[2].replace(/^(\d{1,2})\S* ?(?:to|till|-|–) ?\d{1,2}\S* /i,'$1 '),'task'],
    [/^(?:got |received )?(?:a )?(refund|reimbursement|cashback)(?: of)? (?:₹ ?|rs\.? ?)?(\d{2,7})(?: (?:rs|rupees))?(?: (?:from|by) (.{2,30}))?$/iu,hit=>hit[2]+' came from '+(hit[3]||hit[1]),'came'],
    [/^(?:an? |my )?(?:invoice|payment|bill)(?: of)? (?:₹ ?|rs\.? ?)?(\d{3,8}) (?:is |still )?(?:pending|due|unpaid|stuck) (?:from|with) (.{2,40})$/iu,hit=>hit[2]+' owes me '+hit[1],'debt'],
    [/^(?:my )?((?:(?:home|personal|gold|car|bike|education) )?loan)(?: ?(?:ma|of|na|ka|is))? (\d{4,8}) (?:is )?(?:left|remaining|baki|baaki)(?: (?:che|hai))?$/iu,hit=>'i owe '+hit[1]+' '+hit[2],'debt'],
    [/^(.*?)(?:leave|raja|chh?utti) (?:lidh[iou]|le ?li|li)(?: (?:che|chhe|hai))?(?: (.+?) (?:ni|ki|ne|ko))?$/iu,hit=>(hit[1]+' '+(hit[2]||'')).trim()+' raja che','rest'],
    [/^((?:back|neck|shoulder|eye|knee|head|wrist|stomach|leg) ?(?:pain|ache)) (?:from|due to|because|after|while) .{3,50}$/iu,hit=>hit[1],'ache'],
    [/^((?:kamar|peeth|pith|gardan|dok|ghutan|ghutno|aankh|sir|matha|कमर|पीठ|गर्दन|घुटन[\p{L}\p{M}]*|सिर) (?:dard|dukhavo|me dard|ma dukhavo|दर्द|में दर्द)) (?!ki |ni |ka |no |ke |की |का |के )[^\d?]{3,40}$/iu,hit=>hit[1],'ache'],
    [/^(.{3,40}?) (?:is |was |got |has been )?(?:moved|shifted|postponed|rescheduled|preponed) to (.{3,40})$/iu,hit=>hit[1]+(/meeting|appointment|interview/i.test(hit[1])?' ':' meeting ')+hit[2],'meeting'],
    [/^(.{2,40}? (?:insurance|policy|warranty|licen[cs]e|passport|puc|subscription|pass|visa)) (.{3,20}?) (?:ko |ne )?(?:khatam|khatm|expire|poori|puri)(?: (?:ho raha|ho rahi|ho rha|thay|hoga|hogi|thase))?(?: (?:hai|che))?$/iu,hit=>hit[1]+' expires '+hit[2],'thing'],
    [/^(.{2,30}?) (?:sathe |ke sath )?(?:1|one)[ :-]?(?:on|:)[ :-]?(?:1|one) (.{3,40})$/iu,hit=>hit[1]+' sathe meeting '+hit[2],'meeting']];
  const NOTES=/^(?:meeting|call|lecture|class|client) (?:notes?|points|minutes|mom) ?[:\-] ?./iu;
  function plainWork(text){if(/[?\n¶]/.test(text)||text.length>90)return null;for(const [rule,say,kind] of WORK){const hit=rule.exec(text);const line=hit&&say(hit);if(line)return [line,kind]}return null}
  const plainDays=raw=>settle(String(raw).replace(DATE_WORD,(all,word)=>DATE_COUNT[word.toLowerCase()]+' tarikhe')).replace(/(?<![\d:])(0\d:[0-5]\d)(?![\d:]| ?(?:am|pm|a\.m|p\.m))/giu,'$1 am').replace(TAKEN,'').replace(SIX,'monday to saturday').replace(SAID_DATE,(all,n,word)=>(n||NTH_DATE(word))+' tarikhe').replace(DAY_IN,'$1');
  function parse(said,now){
    // What an account holds today is a line to remember, and nothing to do.
    if(/^(?:mara |mari |my |bank |mere |मेरे |મારા )?(?:bank |pension |salary |savings? |પેન્શન |बैंक |पेंशन |બેંક )?(?:khaa?t[ae]|account|bank|ખાતા|ખાતામાં|बैंक|खाते)(?: (?:ma|me|mein|માં|में))? (?:₹ ?|rs\.? ?)?\d[\d,]*(?: (?:rs|rupiya|rupees|રૂપિયા|रुपये))?(?: (?:baki|baaki|left|bachya|બાકી|બચ્યા|बाकी|बचे))?(?: (?:che|chhe|hai|છે|है|हैं))[.!।]?$/iu.test(said)){const words=String(said).replace(/\s+/g,' ').trim(),title=words[0].toLocaleUpperCase()+words.slice(1);return {...parse('aaje thakelo chu',now),kind:'note',day:null,text:words,title,name:title}}
    // "Vajan 2 kilo ghatyu" is a change and not a weight, so it must never stand on the scale as 2 kilos.
    if(/(?:weight|vajan|વજન|वज़?न)/iu.test(said)&&/(?<![\p{L}\p{M}])(?:gh?at\p{L}*|vadh\p{L}*|badh\p{L}*|gained|lost|gain|down|up|utar\p{L}*|ઘટ[\p{L}\p{M}]*|વધ[\p{L}\p{M}]*|ઊતર[\p{L}\p{M}]*|घट[\p{L}\p{M}]*|बढ़[\p{L}\p{M}]*|कम (?:हुआ|हो))(?![\p{L}\p{M}])/iu.test(said)&&!/v(?:u|un|anu|anun) (?:che|chhe)|वाना|(?:વું|વાનું) છે|na hai|ना है|karv|want|need|goal|[?]|[3-9]\d/iu.test(said)&&String(said).length<70&&!CARE.urgent(said)&&!CARE.heavy(said)){const words=String(said).replace(/\s+/g,' ').trim(),title=words[0].toLocaleUpperCase()+words.slice(1);return {...parse('aaje thakelo chu',now),text:words,title,name:title}}
    // "Savare 5 vage uthvu che exam mate": the hour is for waking up, whatever it is for.
    const wake=/^(.*?(?:uthvu|uthvanu|uthna|wake up|ઊઠવું|ઉઠવું|ઊઠવાનું|उठना))(?: (?:che|chhe|hai|છે|है))? (?:for (?:the |my )?)?([\p{L}\p{M} ]{3,30}?)(?: (?:mate|ke liye|માટે|के लिए))?$/iu.exec(String(said).trim());if(wake&&/exam|paper|test|class|meeting|interview|પરીક્ષા|પેપર|ક્લાસ|परीक्षा|पेपर/iu.test(wake[2])&&!/\d/.test(wake[2])){const got=parse(wake[1],now);if(got.clock&&got.kind==='reminder')return {...got,text:String(said).replace(/\s+/g,' ').trim()}}
    // "Kale interview che 11 vage, Infocity ma": the place comes after a comma, and "che" stands in the middle.
    const split_=/^(.*\b(?:interview|meeting|appointment|viva|class)) (?:che|chhe|hai) (.*\d{1,2}(?::\d\d)? ?(?:vage|vagye|baje|am|pm)), ?([\p{L}\p{M} ]{2,30} (?:ma|me|mein|par|pe))$/iu.exec(String(said).trim());if(split_)return {...parse(split_[1]+' '+split_[3]+' '+split_[2],now),text:String(said).replace(/\s+/g,' ').trim()};
    // "Maid kale nahi aave" is about tomorrow: someone will not come.
    const away_=/^([\p{L}\p{M} ]{2,30}?) (kaa?le|kal|aaje|aaj|parmdivse|parso|કાલે|આજે|પરમદિવસે|कल|आज|परसों) (nahi|nahin|nai|nathi|નહીં|નહિ|નથી|नहीं) (aave|aavse|aavshe|aavvana|aavvano|aavvani|aayega|aayegi|aayenge|આવે|આવશે|આવવાના|આવવાનો|આવવાની|आएगा|आएगी|आएंगे|आएँगे)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.exec(String(said).trim());
    if(away_&&!/(?:^| )(?:ungh|neend|bhukh|man|hu|main|light|lights|power|pa+ni|water|ઊંઘ|લાઇટ|પાણી|नींद|बिजली|पानी)$/iu.test(away_[1])){const name=away_[1]+' '+away_[3]+' '+away_[4],title=name[0].toLocaleUpperCase()+name.slice(1);return {...parse('dentist '+away_[2],now),kind:'task',talk:false,clock:null,title,name:title,text:String(said).replace(/\s+/g,' ').trim()}}
    const told=String(said).replace(/\s+/g,' ').trim().replace(/[.!।]+$/u,''),asPage=(kind='page')=>({...parse('aaje thakelo chu',now),kind,text:told,title:told[0].toLocaleUpperCase()+told.slice(1),name:told[0].toLocaleUpperCase()+told.slice(1),...(kind==='note'?{day:null}:{})});
    // Hours already slept, a chapter that is finished, a pulse: each is a fact, and none of them is a thing to do.
    if(/^(?:(?:hu|i|main|aaje|aaj|kale|kal|gai|gaikale|raate|raat ko|ra?a?t|last night|હું|ગઈકાલે|રાત્રે|मैं|रात को) ){0,3}(?:fakt |only |just |ફક્ત |सिर्फ़? )?\d{1,2}(?:\.5)? ?(?:kalak|hours?|hrs?|ghant[ae]|કલાક|घंटे) (?:j |જ |ही )?(?:sut[oaiu]|suth[oaiu]|sui|slept|soya|soyi|soi|ungh (?:aavi|thai|kari)|neend (?:aayi|li)|સૂતો|સૂતી|સૂતા|ઊંઘ (?:આવી|થઈ|કરી)|सोया|सोई|नींद (?:आई|ली))(?: (?:che|chu|hu|hun|hai|છું|છે|हूँ|है))?$/iu.test(told))return asPage();
    if(/^[\p{L}\p{M} ]{2,30}? ?(?:chapter|ch|unit|lesson|path|પાઠ|ચેપ્ટર|યુનિટ|अध्याय|पाठ|चैप्टर) ?\d{1,2} (?:puru|puro|pura|purn|done|finished|complete|completed|khatam|પૂરું|પૂરો|पूरा|ख़?त्म)(?: (?:thayu|thayo|thai gayu|thai gayo|karyu|karyo|ho gaya|hua|kiya|થયું|થયો|કર્યું|કર્યો|हुआ|किया|हो गया))?$/iu.test(told))return asPage();
    if(/^(?:my |mari |maru )?(?:pulse|heart ?rate|hr|nadi|પલ્સ|ધબકારા|नाड़ी|पल्स) (?:is |rate )?\d{2,3}(?: ?(?:bpm|che|chhe|hai|છે|है))?$/iu.test(told))return asPage('note');
    // "Petrol ma 500 nakhavya" and "500 nu petrol puravyu" are paid; "mari pase Ravi na 1000 che" is Ravi's money in my hand.
    const pump=/^((?:aaje |aaj |kale |kal |આજે |आज )?)((?:bike|car|scooter|activa|gadi) ma )?(petrol|diesel|cng|પેટ્રોલ|ડીઝલ|पेट्रोल|डीज़?ल)(?: ?(?:ma|nu|ka|માં|का|में))? (\d{2,5}) ?(?:nu |rs |rupiya )?(?:nakh\p{L}*|purav\p{L}*|bharav\p{L}*|dalvaya|dala|bharwaya|bharvaya|નખાવ[\p{L}\p{M}]*|પુરાવ[\p{L}\p{M}]*|ભરાવ[\p{L}\p{M}]*|डलवाया|भरवाया)$/iu.exec(told)||/^((?:aaje |aaj |kale |kal |આજે |आज )?)((?:bike|car|scooter|activa|gadi) ma )?(\d{2,5}) (?:rs |rupiya )?(?:nu |ka |નું |का )?(petrol|diesel|cng|પેટ્રોલ|ડીઝલ|पेट्रोल|डीज़?ल) (?:nakh\p{L}*|purav\p{L}*|bharav\p{L}*|dalvaya|dala|bharwaya|નખાવ[\p{L}\p{M}]*|પુરાવ[\p{L}\p{M}]*|ભરાવ[\p{L}\p{M}]*|डलवाया|भरवाया)$/iu.exec(told);
    if(pump&&!/v[ou] che$|vanu/iu.test(told)){const [first,second]=/\d/.test(pump[3])?[pump[4],pump[3]]:[pump[3],pump[4]];return {...parse('spent '+(/^k/i.test(pump[1])?'yesterday ':'')+first+' '+second,now),text:told}}
    const holds=/^(?:mari|mara|મારી|mere|मेरे) (?:pa+se|પાસે|paas|पास) ([\p{L}\p{M}]{2,20}) ?(?:na|ના|ke|के) (\d[\d,]*)(?: (?:rs|rupiya|rupees|રૂપિયા|रुपये))?(?: (?:che|chhe|hai|hain|છે|है|हैं))?$/iu.exec(told);if(holds)return {...parse(holds[1]+' ne '+holds[2]+' aapvana che',now),text:told};
    // Work money, said the way a shop or an office says it.
    const due=/^([\p{L}\p{M}]{3,20}(?: ?(?:bhai|ben|sir|ભાઈ))?) ?(?:pa+se ?thi|pa+se|taraf ?thi|પાસેથી|પાસે|से|के पास से) (\d[\d,]*)(?: (?:rs|rupiya|રૂપિયા|रुपये))? (?:nu |no |ka )?(?:payment|paisa|પેમેન્ટ|પૈસા|पेमेंट|पैसे) (?:baki|baaki|levanu|levana|pending|બાકી|લેવાના|बाकी|लेना|लेने)(?: (?:che|chhe|hai|hain|છે|है|हैं))?$/iu.exec(told);if(due)return {...parse(due[1]+' pase thi '+due[2]+' levana che',now),text:told};
    const wage=/^((?:aaje |aaj |kale |kal )?)([\p{L}\p{M} ]{2,24}?) ?(?:ne|ko|ને|को) (pagar|salary|tankha|પગાર|तनख़?्वाह|सैलरी) (?:aapy[aou]|api|aapi|didh[aou]|di|diya|આપ્યો|આપ્યા|આપી|दी|दिया) (\d[\d,]*)$/iu.exec(told);if(wage)return {...parse(wage[1]+wage[2]+' pagar '+wage[4]+' aapya',now),kind:'spent',title:wage[2]+' '+wage[3],name:wage[2]+' '+wage[3],amount:wage[4].replace(/,/g,''),text:told};
    const at_=/^(petrol pump|dukan|medical|hotel|restaurant|canteen|market|bazaa?r|kirana|mall|dmart|પેટ્રોલ પંપ|દુકાન|હોટલ|पेट्रोल पंप|दुकान|होटल) (?:par|pe|ma|me|પર|માં|पर|में) (\d{2,5})$/iu.exec(told);if(at_)return {...parse('spent '+at_[1]+' '+at_[2],now),text:told};
    // Money that fell, milk already given and a fast that is on are said, not asked for.
    if(/^(?:i )?lost (?:₹ ?)?\d+(?: ?(?:rs|rupees|rupiya))?$|^(?:aaje |aaj |today |આજે |आज )?(?:mare |mane |maro |મારે |मेरा )?(?:roz[oa]|upva+s|vrat|ekta?nu|fast|રોજો|રોઝો|ઉપવાસ|વ્રત|रोज़ा|रोजा|उपवास|व्रत)(?: (?:che|chhe|hai|rakhyo|rakhyu|rakha|છે|રાખ્યો|રાખ્યું|है|रखा)){1,2}$/iu.test(told))return asPage();
    if(/^(?:baby|babu|balak|bachch?[aou]|munno|munni|son|daughter|બાળક|બાબા|बच्चे|बेबी)(?: ne| ko|ને| को) .{2,30} (?:aapyu|aapi|aapyo|pivdavyu|khavdavyu|diya|di|pilaya|khilaya|આપ્યું|આપી|પીવડાવ્યું|ખવડાવ્યું|दिया|दी|पिलाया|खिलाया) (?:at )?\d{1,2}(?::\d\d)?(?: ?(?:vage|vagye|baje|am|pm|વાગ્યે|વાગે|बजे))$/iu.test(told))return asPage();
    const papers=/^((?:[\p{L}\p{M}]+ ){0,3}?(?:papers?|documents?|dastavej|file|passport|aadhaa?r(?: card)?|pan card|marksheet|chaa?vi|keys?|daagina|dagina|jewell?ery|sonu|પેપર|દસ્તાવેજ|ફાઇલ|ચાવી|દાગીના|પાસપોર્ટ|काग़?ज़?ात|दस्तावेज़?|चाबी|गहने)) ((?:bank|locker|kabat|tijori|drawer|almari|cupboard|bag|office|ghar|બેંક|લોકર|કબાટ|તિજોરી|बैंक|लॉकर|अलमारी|तिजोरी)(?: ?(?:na|ke) [\p{L}\p{M}]+)?)(?: ma| me| mein|માં| માં| में) (?:che|chhe|hai|hain|છે|है|हैं)$/iu.exec(told);if(papers)return {...parse('chavi kabat ma muki che',now),title:papers[1],name:papers[1],place:told.slice(papers[1].length).replace(/ (?:che|chhe|hai|hain|છે|है|हैं)$/iu,'').trim(),text:told};
    const again=(line,extra={})=>({...parse(line,now),...extra,text:told}),called_=(name)=>({title:name[0].toLocaleUpperCase()+name.slice(1),name:name[0].toLocaleUpperCase()+name.slice(1)});let hit_;
    // "Dava nu reminder muko roj 9 vage": the asking is not a part of the name.
    if(hit_=/^(.{2,80}?) ?(?:nu|no|ni|ka|ki|નું|નો|का|की) (?:reminder|alarm|રિમાઇન્ડર|અલાર્મ|रिमाइंडर|अलार्म) (?:aapj[eo]|aapo|aapi dejo|muko|mukjo|muki do|set kar(?:o|i do|jo|je| do)?|rakho|rakhjo|lagavo|laga do|laga de|dena|de dena|આપજે|આપજો|મૂકો|મૂકજો|સેટ કરો|રાખો|લગાવો|लगा दो|दे देना|देना|सेट करो|रखो)(?: (.{2,60}))?$/iu.exec(told.replace(/[.!।]+$/u,'')))return again('yaad karavje '+hit_[1]+(hit_[2]?' '+hit_[2]:''));
    // A form, a bottle or a tank is filled. Only what is owed is a bill.
    if(!/\d{3,}|fee|ફી|फ़?ीस|फीस|bill|બિલ|बिल/iu.test(told)&&/(?:^| )(?:forms?|pani|paani|bottles?|botal|tanki|taanki|matku|hawa|ફોર્મ|પાણી|બોટલ|ટાંકી|હવા|फॉर्म|फ़ॉर्म|पानी|बोतल|टंकी|हवा) (?:bharv[^ ]*|bharn[^ ]*|ભરવ[^ ]*|भरन[^ ]*)(?= |$)/iu.test(told)){
      const got=again(told.replace(/bharv|bharn/iu,'karv').replace(/ભરવ/u,'કરવ').replace(/भरन/u,'करन')),back=word=>word.replace(/karv/u,/bharn/iu.test(told)?'bharn':'bharv').replace(/કરવ/u,'ભરવ').replace(/करन/u,'भरन');return {...got,title:back(got.title),name:back(got.name||got.title)}}
    // Money or strength that is at an end is a line of the day. It is no work, and nothing to buy.
    if(/^(?:aaje |mara |mare |mere |મારા |मेरे )?(?:paisa|paise|money|pocket money|salary|pagar|energy|patience|himmat|taakat|battery|balance|પૈસા|પગાર|શક્તિ|હિંમત|બેટરી|पैसे|पैसा|सैलरी|ताक़त|ताकत|हिम्मत|बैटरी) (?:khatam|khatm|khalas|puru|puri|pura|over|gone|finished|ખતમ|ખલાસ|પૂરા|પૂરી|खत्म|ख़त्म)(?: (?:thai|ho|થઈ|हो))?(?: (?:gay[aiou]|gai|gaye|gayi|ગયા|ગઈ|ગયું|गए|गई|गया))?(?: (?:che|hai|છે|है|हैं))?[.!।]*$/iu.test(told))return asPage();
    // "Dada pase thi 200 malya", "12500 came from the shop", "aaje 12500 no vakro thayo": money that came in, with where from.
    if(hit_=/^(?:mane |mujhe |મને |मुझे )?(?:aaje |aaj |આજે |आज )?([\p{L}\p{M} ]{2,24}?)(?: pa+se ?thi| paas ?se| se|પાસેથી| પાસેથી| से| के पास से) (\d{2,7})(?: (?:rs|rupiya|rupaye|rupees|રૂપિયા|रुपये|रुपए))? (?:malya|mila|mile|મળ્યા|मिले|मिला)$/iu.exec(told))return again(hit_[2]+' malya',called_(hit_[1]));
    if(hit_=/^(?:mane |mujhe |મને |मुझे )?(\d{2,7})(?: (?:rs|rupiya|rupaye|rupees|રૂપિયા|रुपये))? (?:malya|mile|mila|મળ્યા|मिले) ([\p{L}\p{M} ]{2,24}?)(?: pa+se ?thi| paas ?se| se|પાસેથી| પાસેથી| से)$/iu.exec(told)||/^(?:i )?(?:got|received) (\d{2,7}) from (?:the |my )?([\p{L} ]{2,24})$/iu.exec(told))return again(hit_[1]+' malya',called_(hit_[2]));
    if(hit_=/^(?:mari |maro |my |meri |aaje |મારી |મારો |मेरी )?(salary|pagar|pension|stipend|scholarship|bonus|pocket money|પગાર|પેન્શન|શિષ્યવૃત્તિ|वेतन|पेंशन|सैलरी|छात्रवृत्ति) (\d{2,7}) (?:aavi|aavyo|aavyu|aayi|aaya|came|credited|mili|mila|malyo|malyu|આવી|આવ્યો|આવ્યું|મળ્યો|મળ્યું|आई|आया|मिली|मिला)(?: (?:gai|gayi|gayo|gayu|gaya|ગઈ|ગયો|ગયું|गई|गया))?$/iu.exec(told))return again(hit_[2]+' malya',called_(hit_[1]));
    if(hit_=/^(\d{2,7}) (?:came|received) from (?:the |my )?([\p{L} ]{2,24})$/iu.exec(told))return again(hit_[1]+' malya',called_(hit_[2]));
    if(hit_=/^(?:aaje |aaj |today |આજે |आज )?(\d{2,7})(?: (?:rs|rupiya|રૂપિયા|रुपये))? ?(?:no |nu |ni |નો |ની |की |का )?(vakro|vakra|dhandho|kamani|kamai|વકરો|ધંધો|કમાણી|कमाई|धंधा)(?: (?:thayo|thai|thayi|hui|hua|થયો|થઈ|हुई|हुआ))?$/iu.exec(told))return again(hit_[1]+' malya',called_(hit_[2]));
    if(hit_=/^(?:aaje |aaj |today |આજે |आज )?(?:i )?(?:(?:earned|made) (\d{2,7})|(\d{2,7}) (kamaya|kamayo|kamayi|kamaye|કમાયા|કમાયો|કમાઈ|कमाए|कमाया))(?: today)?$/iu.exec(told))return again((hit_[1]||hit_[2])+' malya',called_(hit_[1]?'Earnings':/[\u0a80-\u0aff]/.test(told)?'કમાણી':/[\u0900-\u097f]/.test(told)?'कमाई':'Kamani'));
    // "Bike levi che diwali sudhi 90000 ni": a thing to buy, with a sum and a day, is something to save for.
    if(hit_=/^(?:mare |mujhe |મારે |मुझे )?([\p{L}\p{M} ]{2,24}?) (?:lev[iuoa]|kharidv[iuoa]|leni|lena|kharidna|kharidni|લેવી|લેવું|લેવો|ખરીદવી|ખરીદવું|लेनी|लेना|खरीदना|खरीदनी) (?:che|hai|છે|है)(?: ([\p{L}\p{M}]{3,12}) (sudhi(?:ma)?|tak|સુધી(?:માં)?|तक))? (\d{4,8}) ?(?:ni|no|nu|na|wali|vali|ki|ka|ની|નો|નું|की|का)?$/iu.exec(told))return again((hit_[2]?hit_[2]+' sudhi ':'')+hit_[1]+' mate '+hit_[4]+' bhega karva che');
    // "Har mahine 500 bachavu chu": put aside each month, so it comes up with the bills under its own name.
    if(hit_=/^(?:mare |mujhe |મારે |मुझे )?(?:(?:har|dar|every|દર|हर) ?(?:mahine|month|મહિને|महीने) (\d{2,7}) (?:(?:ni |ki )?(?:bachat|saving|savings|બચત|बचत) kar[^ ]*|bach(?:av|aan)[^ ]*|save|બચાવ[^ ]*|बचा[^ ]*)|(?:saving|savings|bachat|બચત|बचत) kar[^ ]* (?:che |hai )?(?:mahine|har mahine|dar mahine|મહિને|महीने) (\d{2,7})|save (\d{2,7}) (?:every|each|a) month)(?: (?:chu|chhu|che|hai|hu|hoon|છું|છે|हूँ|है))?$/iu.exec(told))return again('har mahine savings '+(hit_[1]||hit_[2]||hit_[3]),called_(/[\u0a80-\u0aff]/.test(told)?'બચત':/[\u0900-\u097f]/.test(told)?'बचत':/bach/i.test(told)?'Bachat':'Savings'));
    if(hit_=/^([\p{L}\p{M} ]{2,24}? (?:repair|servicing|રિપેર|सर्विस|रिपेयर))(?: ?(?:ma|me|mein|માં|में)) (?:aapy[aou]|aapi|diya|di|diye|આપ્યા|આપ્યું|આપ્યો|આપી|दिया|दी|दिए)(?: (?:che|hai|છે|है|kale|aaje))?$/iu.exec(told))return again(hit_[1]+' ma che');
    if(/^(?:mari |my )?(?:attendance|hajri|haajri|હાજરી|हाज़?िरी) \d{1,3}(?:\.\d+)? ?(?:%|percent|per ?cent|taka|ટકા|प्रतिशत)(?: [^\d]{2,40})?$/iu.test(told))return asPage();
    // What was eaten, and what ended, is a line of the day. "Ate rice and dal" is not a shopping list.
    if(/^(?:i |we )?(?:just )?(?:ate|had (?:my )?(?:breakfast|lunch|dinner|snacks?))(?: |$)/iu.test(told)&&!/(?:tablets?|pills?|medicines?|capsules?|poison|\?|\d{2})/iu.test(told)||/^(?:we |i )?broke ?up(?: |$)|(?<![\p{L}])break ?up (?:thay[uo]|thai ga|ho ga)/iu.test(told)||/^[\p{L}\p{M} ]{2,24}(?:માં|में)? ?\d{1,3} (?:માર્ક્?સ?|ગુણ|अंक|नंबर) (?:આવ્યા|આવ્યાં|મળ્યા|आए|मिले)$/iu.test(told))return asPage();
    if(hit_=/^(?:laundry|dhobi|લોન્ડ્રી|ધોબી) (?:given|gave|aapya|ne aapya|ma aapya|diye|ને આપ્યા) (\d{1,3}) ?(clothes|kapda|kapde|કપડાં|कपड़े)$/iu.exec(told)){const got=again('6 kapda dhobi ne aapya',called_(hit_[1]+' '+hit_[2]));return got.peg?{...got,peg:{...got.peg,name:hit_[1]+' '+hit_[2]}}:got}
    if(hit_=/^(.*(?:pa+se ?thi|પાસેથી|से) .* (?:lidh[iou]|lidha|lavy[ouia]|લીધી|લીધો|લીધું|લીધાં?|ली|लिया)) (?:che|chhe|hai|છે|है)$/iu.exec(told)){const got=again(hit_[1]);if(got.kind==='peg')return got}
    // "Gym from tomorrow 6 am" begins tomorrow and goes on.
    if(hit_=/^(gym|yoga|walk(?:ing)?|running|jogging|exercise|diet|meditation|study) (?:from|starting(?: from)?) (.{3,30})$/iu.exec(told))return again(hit_[1]+' '+hit_[2]+' daily',called_(hit_[1]));
    const say_=(kind,title)=>({...asPage(),kind,title,name:title});
    // "Phone ocho vaparvo che", "junk food bandh karvu che": a change of days, so it is a habit and not one thing to tick off.
    const less=/^(?:(?:mare|mane|mujhe|i (?:want|need) to|મારે|મને|मुझे) )?((?:(?:phone|mobile|screen ?time|instagram|insta|reels|social media|youtube|tv|junk ?food|outside food|bahar nu|mithai|sugar|khand|chai|coffee|gusso|gussa|overthinking|procrastination|ફોન|મોબાઇલ|જંક ફૂડ|ચા|ગુસ્સો|फ़?ोन|जंक फूड|चाय|ग़?ुस्सा)(?: no| nu| ka)? (?:och[ouia]|kam|thod[ouia]|bandh?|ઓછ[ોુા]ં?|બંધ|कम|बंद) ?(?:vaparv[oua]n?|karv[oua]n?|khav[oua]n?|piv[oaui]n?|jov[oua]n?|karn[aie]|khana|pina|peena|dekhna|use karna|વાપરવો|કરવો|કરવું|કરવી|ખાવું|પીવી|करना|करनी|खाना|पीना))|(?:use (?:my )?(?:phone|mobile|instagram) less|less screen time|(?:stop|quit|eat less) (?:junk food|sugar|scrolling|overthinking))|(?:pani|water|પાણી|पानी) (?:vadhare|vadhu|jyada|more|વધારે|વધુ|ज़्यादा|ज्यादा) (?:pivu|pivanu|pina|peena|પીવું|પીવાનું|पीना)|drink more water)(?: (?:che|chhe|joie|joiye|hai|chahiye|છે|જોઈએ|है|चाहिए))?$/iu.exec(told);if(less)return {...say_('habit',less[1][0].toLocaleUpperCase()+less[1].slice(1)),repeats:'daily',day:null};
    if(/^(?:mane |mujhe |મને |मुझे )?(?:confidence|himmat|dhiraj|patience|આત્મવિશ્વાસ|હિંમત|ધીરજ|हिम्मत) (?:nathi|nahi|nahin|નથી|नहीं)(?: (?:rahyo|raheti|hai|aavto|રહ્યો|है))?$|^(?:aaje |aaj |today |આજે |आज )?(?:ghare |ghar par |ઘરે |घर पर )?(?:ekl[aoi]+|akel[aei]|એકલ[ાોી]|अकेल[ाेी]) (?:chie|chhie|chu|chhu|hu|hun|hai|hain|છીએ|છું|हूँ|हूं|हैं)$|^(?:garden ma |bagicha ma |kunda ma )?(?:pehlu |navu )?(?:phool|ful|gulab|mogra|jasud|ફૂલ|ગુલાબ|फूल|गुलाब) (?:khily[uoa]|aavy[uoa]|khila|aaya|khile|ખીલ્યું|આવ્યું|खिला|आया)$/iu.test(told))return asPage();
    const alms=/^((?:aaje |kale )?)(\d{2,6}) (?:rs |rupiya )?(?:donate|daan|dan|દાન|दान) (?:kary[aou]|kiya|kiye|didh[aou]|diya|કર્યા|કર્યું|किया|किए|दिया)(?: ([\p{L}\p{M}]{3,20}) ?(?:ma|me|mein|ne|ko|માં|ને|में|को))?$/iu.exec(told);if(alms)return {...parse('spent '+(alms[3]?alms[3]+' ':'')+'donation '+alms[2],now),text:told};
    if(GONE.test(said)&&!/\d/.test(said)){
      const words=String(said).replace(GONE,'').replace(/\s+/g,' ').trim(),got=words?parse(words,now):null;
      if(got&&['task','reminder','meeting','note','page'].includes(got.kind)&&!/(?<!\p{L})\p{L}+v(?:anu|ani|ano|ana|u|i) hat/iu.test(words)){const title=words[0].toLocaleUpperCase()+words.slice(1);return {...got,kind:'page',title,name:title.slice(0,80),clock:null,repeats:null,dated:true,day:plus(String(now).slice(0,10),-1),text:String(said).replace(/\s+/g,' ').trim()}}
    }
    const raw=plainDays(said);if(raw!==String(said))return {...parse(raw,now),text:String(said).replace(/\s+/g,' ').trim()};
    const {text,was}=sums(raw);if(!was.length)return settled(read(raw,now),now);
    const got=settled(read(text,now),now);return {...worded(got,was),text:String(raw).replace(/\s+/g,' ').trim()};
  }
  function read(raw,now){
    const tended=careOf(raw,now);if(tended)return {...parse('spent 10 tea',now),kind:'care',text:String(raw).replace(/\s+/g,' ').trim(),amount:tended.cost,title:tended.name,name:tended.name,day:tended.day,clock:null,care:tended};
    // "Hemoglobin 10.2" is a figure from a laboratory: kept as it was said, and never a day of the year.
    if(LAB_FIGURE.test(raw)&&/\d/.test(raw)&&!/[?\n¶]/.test(raw)&&String(raw).length<90&&!CARE.urgent(raw)&&!CARE.heavy(raw)&&!/(?:test|check|tapas|karav|kadhav|report lev|sample|doctor|dr|appointment|\d ?(?:rs|rupees|rupiya|₹|vage|am|pm)(?![\p{L}])|₹|kale|tomorrow|dar |roj|every|goli|tablet|injection|ટેસ્ટ|કરાવ|કાલે|ગોળી|टेस्ट|करव|कल|गोली)/iu.test(raw)){const words=String(raw).replace(/\s+/g,' ').trim();return {...read('mari policy no number 12345 che',now),text:words,title:words,name:words}}
    // "Chasma no number 1.5" is a fact about the glasses, and no day of the year. A forgetful day and a clean report are lines about the day.
    if(/(?:chasma|chashma|specs|glasses|aankh|ankh|eye|ચશ્મા|આંખ|चश्मे|चश्मा|आँख).{0,12}(?:number|nambar|power|નંબર|नंबर)/iu.test(raw)&&/[-+]?\d\.\d/.test(raw)&&!/[?\n¶]/.test(raw)&&String(raw).length<80){const words=String(raw).replace(/\s+/g,' ').trim();return {...parse('mari policy no number 12345 che',now),text:words,title:words,name:words}}
    if(/^(?:(?:mane|mne|mujhe|મને|मुझे) )?(?:(?:kai|kaai|kuch|badhu|કંઈ|કશું|कुछ) )?(?:yaad|yad|યાદ|याद) (?:nathi|nthi|nahi|નથી|नहीं) (?:re[h]?tu|rehta|raheta|rahetu|rahta|aavtu|aata|રહેતું|આવતું|रहता|आता)(?: (?:hai|che))?[.!।]?$|^(?:(?:my |maro |mara |papa n[ao] |mummy n[ao] |ba n[ao] )?(?:[\p{L}]+ )?(?:reports?|રિપોર્ટ|रिपोर्ट)) (?:normal|saro|sara|clear|negative|nil|નોર્મલ|સારો|સારા|नॉर्मल|ठीक) (?:aavy[aou]|aaya|aaye|che|hai|is|આવ્યો|આવ્યા|છે|आया|आए|है)[.!।]?$/iu.test(String(raw).trim())){const words=String(raw).trim();return {...parse('aaje thakelo chu',now),title:words,name:words,text:words}}
    // A death is never something to do.
    if(/^(?!.*(?:if|phone|laptop|battery|plant))(?:(?:my|our|mara|mari|maro|amara|amaro|mere|meri|mera|hamare|મારા|મારી|મારો|मेरे|मेरी|मेरा) )?[\p{L}\p{M} ']{2,40}?(?: (?:has |have )?(?:died|passed away|expired|is no more)| (?:gujri|guzar|mari|mar|dhaam ma|off thai) (?:gay[aeiou]|gai|gaye)| ?(?:ગુજરી|મરી|અવસાન પામ્યા) ?(?:ગયા|ગયો|ગઈ|ગયું)?| (?:गुज़र|गुजर|मर) (?:गए|गया|गई)| (?:nathi|nahi) rahy[aou]| (?:nahi|nahin) rah[ei])(?: (?:today|yesterday|aaje|kale|che|hai|chhe))?[.!।]?$/iu.test(String(raw).trim())&&!/(?:card|food|milk|medicine|passport|licen[cs]e|dava|paisa)/iu.test(raw)&&!/\d/.test(raw)){const words=String(raw).trim();return {...parse('aaje thakelo chu',now),title:words,name:words,text:words}}
    // "Dudh, bread ane batata lavvana che" is a list for the market, and not one thing to do.
    const need=MARKET?.wanted(raw);if(need){const all=need.map(item=>item.name).join(', ');return {...parse('spent 10 tea',now),kind:'bring',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:all.slice(0,120),name:all.slice(0,80),day:null,clock:null,bring:need}}
    // "Ravi ne mari book aapi": a thing is away, and the wall at home should remember who has it.
    const peg=PEGS&&!CARE.urgent(raw)&&!CARE.heavy(raw)?PEGS.said(raw,String(now).slice(0,10),words=>parse('dentist '+words,now).day):null;if(peg)return {...parse('spent 10 tea',now),kind:'peg',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:peg.name,name:peg.name,day:peg.due_on,clock:null,peg};
    // "Aaje 2 kalak physics vanchyu" lights a window on the Study time page.
    const lamp=NIGHTS&&!CARE.urgent(raw)&&!CARE.heavy(raw)?NIGHTS.said(raw,String(now).slice(0,10),words=>parse('dentist '+words,now).day):null;if(lamp)return {...parse('spent 10 tea',now),kind:'learnt',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:lamp.subject||'Study time',name:lamp.subject||'Study time',day:lamp.day,clock:null,lamp};
    // "Aaje 3 km chalyo" is a road already walked, and not a page or a task.
    const road=MOVE&&!CARE.urgent(raw)&&!CARE.heavy(raw)?MOVE.said(raw,String(now).slice(0,10),words=>parse('dentist '+words,now).day):null;if(road)return {...parse('spent 10 tea',now),kind:'move',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:road.what||'Movement',name:road.what||'Movement',day:road.day,clock:null,road};
    // "Dadi ne sugar 180 aavyu" belongs to dadi, never to one's own numbers. What cannot wait is told below first.
    const near=KIN&&!CARE.urgent(raw)&&!CARE.heavy(raw)&&!TROUBLE?.read(raw)?KIN.said(raw,now,words=>parse(words,now)):null;if(near)return {...parse('spent 10 tea',now),kind:'kin',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:near.name,name:near.name,day:near.born||near.day,clock:null,near};
    // How people at work say it: each line is the same as one that is already understood.
    if(/^(?:fridge|freez|kitchen|rasoda|ghar|store ?room|ફ્રિજ|રસોડા|ઘર|फ्रिज|रसोई|घर) ?(?:ma|me|mein|માં|में) .*[,].* (?:che|chhe|hai|hain|છે|है|हैं)[.!।]?$/iu.test(String(raw).trim())&&!/lavv|lena|lana|levan|joie|chahiye|khalas|khatam|nathi|nahi|લાવ|ખલાસ|નથી|लाना|नहीं|ख़?त्म/iu.test(raw)){const words=String(raw).replace(/\s+/g,' ').trim(),title=words[0].toLocaleUpperCase()+words.slice(1);return {...parse('mari policy no number 12345 che',now),text:words,title,name:title.slice(0,80)}}
    const again_=plainWork(String(raw).replace(/\s+/g,' ').trim().replace(/[.!।]+$/u,''));if(again_){const got=parse(again_[0],now);if(got.kind===again_[1])return {...got,text:String(raw).trim()}}
    // What someone else asked for is kept as the thing itself, without "sir e kahyu ke".
    const asked_=DAYOFF?.inner(raw);if(asked_){const got=parse(asked_,now);if(!['page','good','note','wish'].includes(got.kind)&&(got.kind!=='task'||got.day))return got}
    // "Raate 3 vage sudhi jagyo" is a night that has passed, whatever hour it names.
    if(/(?:sudhi|tak|સુધી|तक) (?:jagy[aou]|jagi|jaga|jaage|જાગ્ય[\p{M}]+|જાગી|जागा|जागी|जागे)$|^(?:light|bijli|lights|paani|pani|net|internet|wifi|વીજળી|લાઇટ|પાણી|बिजली|पानी) (?:nathi|nahi|nahin|નથી|नहीं)(?: [^ ]+){0,3} (?:savar ?thi|subah se|sanj ?thi|raat ?thi|raat se|kal ?thi|kal se|સવારથી|રાતથી|કાલથી|सुबह से|रात से|कल से)$/iu.test(String(raw).trim())&&!/[?\n]/.test(raw)){const words=String(raw).replace(/\s+/g,' ').trim(),title=words[0].toLocaleUpperCase()+words.slice(1);return {...parse('aaje thakelo chu',now),title,name:title,text:words}}
    // "Goli khalas thava aavi" will soon be wanted from the shop. Two amounts in one breath are two things on the list.
    const ending=/^(?:mari |maro |maru |amari |my |ghar ?ma |મારી |મારું |ઘરમાં |मेरी |घर में )?(\p{L}[\p{L}\p{M} ]{1,30}?) (?:(?:khalas|khatam|puri|puru|puro|khali|ખલાસ|ખતમ|પૂરી|પૂરું|खत्म|ख़त्म) (?:thava aa?v[^ ]*|thavani|thavanu|hone wal[^ ]*|થવા આવ[^ ]*|થવાની|થવાનું|होने वाल[^ ]*|होने को|thai gay?[aiou]|thai gai|ho gay[aei]|થઈ ગય[\p{M}]+|થઈ ગઈ|हो गया|हो गई|हो गए)(?: (?:che|chhe|hain?|છે|हैं?))?|(?:is |are )(?:almost|nearly|about to be) (?:over|finished|gone|out))$/iu.exec(String(raw).trim());
    if(ending&&!/(?:^| )(?:time|balance|data|battery|validity|recharge|plan|exam|class|year|month|job|syllabus|chapter|course|raja|chh?utti|સમય|રજા|समय|छुट्टी)(?= |$)/iu.test(ending[1])){const got=parse(ending[1]+' lavvani che',now);if(got.kind==='bring')return {...got,text:String(raw).trim()}}
    // "Khand khalas", "chai patti puri thai", "milk is over": wanted from the shop, when it is a thing shops are known to sell.
    const ranOut=/^(?:(?:mari|maro|maru|amari|my|the|aaje|aaj|ghar ?ma|ghar me|મારી|મારું|ઘરમાં|આજે|मेरी|घर में|आज) )?(\p{L}[\p{L}\p{M} ]{1,30}?) (?:(?:khalas|khallas|khatam|puri|puru|puro|pura|khuti|ખલાસ|ખતમ|ખૂટી|પૂરી|પૂરું|પૂરો|खत्म|ख़त्म)(?: (?:thai|thayu|thayo|thaya|gai|gayu|gayo|gaya|ho|હો|થઈ|થયું|થયો|ગઈ|ગયું|हो|हुआ|हुई)(?: (?:gay?[aiou]|ગય[\p{M}]*|ગઈ|गया|गई|गए))?)?|(?:is|are) (?:over|finished|gone|empty)|finished|ran out|has run out)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.exec(String(raw).trim());
    if(ranOut&&ranOut[1].split(' ').length<5&&MARKET?.shelf(ranOut[1].replace(/(?<=\p{L}) (?:ni|no|nu|na|ki|ka|ke) /giu,' '))){const got=parse(ranOut[1]+' lavvani che',now);if(got.kind==='bring')return {...got,text:String(raw).trim()}}
    const AMOUNT='\\d+(?:\\.\\d+)? ?(?:kilo|kg|gm|gram|lit(?:re|er)s?|packets?|dozen|કિલો|ગ્રામ|લિટર|પેકેટ|ડઝન|किलो|ग्राम|लीटर|पैकेट|दर्जन) ',pair=new RegExp('^'+AMOUNT+'[^\\d,]+? (?='+AMOUNT+')','iu');
    if(pair.test(raw)&&/(?:lavv|lava|laav|lana|lane|levan|buy|bring|લાવ|લેવાન|लान)[^ ]*(?: (?:che|chhe|hai|છે|है))?$/iu.test(String(raw).trim())){const got=parse(String(raw).replace(new RegExp('(?<=[\\p{L}\\p{M}]) (?='+AMOUNT+')','giu'),', '),now);if(got.kind==='bring')return got}
    const line_=DAYOFF?.small(raw,String(now).slice(0,10));if(line_){
      const words=String(raw).replace(/\s+/g,' ').trim(),say=text=>text[0].toLocaleUpperCase()+text.slice(1);
      if(line_.as)return parse(line_.as,now);
      if(line_.page){const got=parse('aaje thakelo chu',now);return {...got,title:say(words),name:say(words),text:say(words),day:line_.day||got.day}}
      if(line_.note)return {...parse('mari policy no number 12345 che',now),text:words,title:say(words),name:say(words)};
      if(line_.runs&&line_.amount)return {...parse('spent '+line_.amount+' tea',now),text:words,title:line_.runs,name:line_.runs};
      if(line_.runs){const got=parse('light bill '+(line_.amount||100)+' bharvanu che 20 tarikhe',now);return {...got,text:words,title:say(line_.runs),name:say(line_.runs),amount:line_.amount||null,day:line_.day}}
      if(line_.ends){const day=/^20\d\d$/.test(line_.when)?line_.when+'-01-01':parse('puc expires on '+line_.when,now).day;if(day)return {...parse('puc expires on 5 may 2029',now),text:words,title:say(line_.ends),name:say(line_.ends),day}}
    }
    // "Kale raja che" is a day on which no class meets, and not something to do.
    const rest=DAYOFF?.off(raw,String(now).slice(0,10),words=>parse('dentist '+words,now).day);if(rest)return {...parse('spent 10 tea',now),kind:'rest',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:rest.words||'Day off',name:rest.words||'Day off',day:rest.from,clock:null,rest};
    // "Period aavyu" is not a task. It has its own place, and nothing on Today speaks of it again.
    const moon=CYCLE?.said(raw,String(now).slice(0,10));if(moon)return {...parse('spent 10 tea',now),kind:'cycle',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:'Cycle',name:'Cycle',day:moon.day,clock:null,cycle:moon};
    // "Interstellar movie jovi che" has no day, and nobody should be late for a film.
    const dream_=/^(?:maru|mera|my|mari|મારું|मेरा) (?:dream|sapnu|sapna|સપનું|सपना) (?:che|chhe|hai|is|છે|है) (?:ke |to )?([^\d?]{4,80})$/iu.exec(String(raw).replace(/\s+/g,' ').trim());
    const hope=CARE.heavy(String(raw))||CARE.urgent(String(raw))?null:dream_?{kind:'do',title:dream_[1][0].toLocaleUpperCase()+dream_[1].slice(1).replace(/vanu$/iu,'vu').replace(/વાનું$/u,'વું'),told_by:''}:WISH?.wish(raw);if(hope)return {...parse('spent 10 tea',now),kind:'wish',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:hope.title,name:hope.title,day:null,clock:null,wish:hope};
    // "Shopping 2000" is money that went, "ghar nu bhadu 9000 aavyu" is money that came, and two hours with the phone are a line about the day.
    {const line=String(raw).replace(/\s+/g,' ').trim().replace(/[.!।]+$/u,'');let hit;if(hit=/^(shopping|kharidi|ખરીદી|શોપિંગ|शॉपिंग|ख़?रीदारी|ख़?रीदारी)(?: (?:karyu|kari|karya|ki|kiya|કરી|કર્યું|की|किया))? (?:₹ ?|rs\.? ?)?([\d૦-૯०-९,]{2,8})$/iu.exec(line))return {...parse('spent '+hit[2]+' tea',now),title:hit[1][0].toLocaleUpperCase()+hit[1].slice(1),name:hit[1],text:line};
      if(hit=/^((?:.{2,30} )?(?:bhadu|bhada|rent|kiraya|ભાડું|किराया)) (?:₹ ?|rs\.? ?)?([\d૦-૯०-९,]{3,9}) ?(?:aavyu|aavyo|malyu|aaya|mila|received|આવ્યું|મળ્યું|आया|मिला)$/iu.exec(line)){const got=parse('pagar '+hit[2]+' aavyo',now);if(got.kind==='came')return {...got,title:hit[1][0].toLocaleUpperCase()+hit[1].slice(1),name:hit[1],text:line}}
      if(/^(?:aaje |aaj |today )?\d{1,2}(?:\.5)? (?:kalak|kallak|ghante|hours?) .{2,40} (?:vapary[aou]|joy[aou]|ramy[aou]|dekha|khela|chalaya|kary[aou])$/iu.test(line)){const felt=parse('aaje thakelo chu',now),words=line[0].toLocaleUpperCase()+line.slice(1);return {...felt,title:words,name:words,text:words}}}
    const shagun=giftOf(raw,now);if(shagun)return {...parse('spent 10 tea',now),kind:'gift',text:String(raw).replace(/\s+/g,' ').trim(),amount:shagun.amount,title:shagun.name,name:shagun.name,day:shagun.day,clock:null,gift:shagun};
    const chance=chanceOf(raw,now);if(chance)return {...parse('spent 10 tea',now),kind:'chance',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:chance.place,name:chance.place,day:chance.day,clock:null,chance};
    const trip=tripOf(raw,now);if(trip)return {...parse('spent 10 tea',now),kind:'trip',text:String(raw).replace(/\s+/g,' ').trim(),amount:null,title:trip.place,name:trip.place,day:trip.first,clock:trip.clock,trip};
    const scores=marksOf(raw);if(scores){const named=scores.subject[0].toLocaleUpperCase()+scores.subject.slice(1);return {...parse('spent 10 tea',now),kind:'result',text:String(raw).trim(),amount:null,title:named,name:named,day:null,marks:{...scores,title:scores.title&&scores.title[0].toLocaleUpperCase()+scores.title.slice(1)}}}
    const ease=eased(raw,now);if(ease){const got=parse(Array.isArray(ease)?ease[0]:ease,now);if(!Array.isArray(ease))return got.danger||got.urgent?got:{...got,text:String(raw).trim()};if(got.kind==='debt'&&got.owed)return {...got,text:String(raw).trim(),owed:{...got.owed,note:ease[1][0].toLocaleUpperCase()+ease[1].slice(1)}}}
    // "Aa mahine nu budget 5000" and "5000 ma mahino kadhvano che" say what must last, and until when.
    const purse=budgetOf(raw,now);if(purse)return {...parse('spent 10 tea',now),kind:'budget',text:String(raw).trim(),amount:purse.amount,title:'This money must last',name:'This money must last',day:purse.ends};
    // "Chavi table par muki" and "chavi table par muki che" say the same.
    if(/(?: (?:ma|par|upar|niche|mein|pe)|માં| પર| ઉપર| નીચે| में| पर) (?:muk(?:i|yu|yo|ya)|rakh(?:i|yu|yo|ya|a)|મૂકી|મૂક્યું|મૂક્યો|મૂક્યા|રાખી|રાખ્યું|રાખ્યો|रखी|रखा|रखे)[.!।]?$/iu.test(String(raw).trim())&&!/[\d?\n¶]/.test(raw))return parse(String(raw).trim().replace(/[.!।]$/,'')+(/[અ-હ]/.test(raw)?' છે':/[अ-ह]/.test(raw)?' है':' che'),now);
    // "Petrol 500 nu" is the same as "petrol 500".
    const of_it=/^((?:petrol|diesel|cng|recharge|dudh|milk|shaak|shakbhaji|sabzi|sabji|chai|nasto|nashta|rickshaw|auto|પેટ્રોલ|દૂધ|શાક|રિક્ષા|पेट्रोल|दूध|सब्ज़ी|सब्जी|रिक्शा) [\d૦-૯०-९]{1,6}) (?:nu|no|ni|na|ka|ki|ke|નું|નો|ની|ના|का|की|के)[.!]?$/iu.exec(String(raw).trim());if(of_it)return parse(of_it[1],now);
    // A PIN beside the name of its card is the one thing that should be written nowhere.
    if(/(?<![\p{L}])(?:upi|atm|net ?banking|mobile banking|debit|credit|card|bank|gpay|phonepe|paytm|sbi|hdfc|icici|axis)(?![\p{L}]).{0,24}(?<![\p{L}])(?:m?pin|cvv)(?![\p{L}]).{0,12}(?<!\d)\d{3,6}(?!\d)|(?<![\p{L}])(?:m?pin|cvv)(?![\p{L}]).{0,20}(?:upi|atm|card|bank).{0,12}(?<!\d)\d{3,6}(?!\d)/iu.test(raw)&&!/pin ?code/iu.test(raw))return {...parse('spent 1 tea',now),kind:'note',title:'•••',name:'•••',amount:null,code:true,text:String(raw)};
    // "Mutual fund ma 10000 nakhya" is money put away, and it has left the hand.
    {const put=/^((?:mutual fund|sip|fd|ppf|nps|rd|shares?|stocks?|gold|post office|મ્યુચ્યુઅલ ફંડ|શેર|म्यूचुअल फंड|शेयर)) ?(?:ma|mein|me|માં|में)? ?(?:₹ ?|rs\.? ?)?(\d[\d,]{2,8}) ?(?:rs |rupiya )?(?:nakhy[aou]|nakha|mukya|roky[aou]|invest (?:kary[aou]|kiy[ae])|daale|dale|lagaye|lagavy[aou]|નાખ્યા|રોક્યા|મૂક્યા|डाले|लगाए)[.!]?$/iu.exec(String(raw).trim());if(put)return {...parse('spent '+put[2]+' tea',now),title:put[1][0].toLocaleUpperCase()+put[1].slice(1),name:put[1],text:String(raw).trim()}}
    // How the day is, or what does not work, is not a task.
    if(/^(?:(?:aaje|aaj|mane|mujhe|maru|mara|maro|mera|today|આજે|મને|મારું|आज|मुझे|मेरा) )*(?:(?:focus|dhyan|man|mood|ફોકસ|ધ્યાન|મન|ध्यान|मन) (?:nathi|nahi|નથી|नहीं) (?:thatu|lagtu|rehtu|lag raha|ho raha|lagta|થતું|લાગતું|રહેતું|लग रहा|लगता)|bo+r (?:thai gay[aiou]|thai gai|thay|ho gay[aei]|ho raha)|(?:net|internet|wifi|network|app|phone|mobile|નેટ|ફોન|नेट|फ़ोन) (?:(?:bahu |bov |bahut )?(?:slow|dhimu|ધીમું|धीमा)|(?:nathi|nahi|નથી|नहीं) (?:chaltu|chal raha|aavtu|ચાલતું|આવતું|चल रहा))|(?:chaly[aou]|dody[aou]|chala|dauda|ચાલ્યો|ચાલ્યા|दौड़ा|चला) \d{1,2}(?:\.\d)? ?(?:km|kilomet(?:er|re)s?|કિમી|किमी)|(?:walk|yoga|gym|exercise|running|kasrat|cycling|meditation|વૉક|યોગ|કસરત|योग|कसरत|व्यायाम) (?:kary[aou]|kari|kiya|ki|kiye|gay[aiou]|કર્યું|કર્યા|કરી|किया|की))(?: .{0,24})?[.!।]?$|^(?:mane |maru |mujhe |મને |मुझे )?(?:job|naukri|nokri|admission|promotion|internship|scholarship|નોકરી|એડમિશન|नौकरी) (?:mali (?:gai|gay[iu])|mil gay[ai]|malyu|thai gayu|મળી ગઈ|મળી ગયું|मिल गई|मिल गया)[.!। 🎉]*$/iu.test(String(raw).trim())&&!/ kale | kaale |aavti/iu.test(raw)){const felt=parse('aaje thakelo chu',now),words=String(raw).replace(/\s+/g,' ').trim();return {...felt,title:words,name:words,text:words}}
    // "Loan na 12 hapta baki che" counts instalments, and no money is named.
    if(/(?<!\p{N})\d{1,3} (?:hapt[aoe]|emis?|installments?|instalments?|હપ્તા|क़?ि[सश]्त(?:ें|)|किश्तें) (?:baki|baaki|left|remaining|bachy[aou]|bache|rahya|બાકી|बाकी|बाक़ी)(?![\p{L}\p{M}])/iu.test(raw)&&!/\d{4}/.test(raw)){const all=String(raw).replace(/\s+/g,' ').trim();return {...parse('fridge warranty 5 january 2099',now),kind:'note',text:all,title:all,name:all,day:null,place:''}}
    // "Ravi no phone 98765 43210" is kept where "Ravi no number shu che?" will look for it.
    const ring=/^(?:(?:my|the|mara|mari|maro|મારા|मेरे) )?([^\d]{2,40}?)(?: (?:no|nu|na|ka|ki)|'s|’s|નો|નું| નો| નું| का)? (?:(?:phone|mobile|whatsapp|contact|ફોન|મોબાઇલ|फ़ोन|फोन|मोबाइल)(?: (?:number|no|nambar|નંબર|नंबर))?|number|nambar|નંબર|नंबर)(?: (?:is|che|chhe|hai|છે|है))?[ :=-]*(\+?\d[\d -]{8,15}\d)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.exec(String(raw).trim().replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966));
    if(ring&&/^\+?\d{10,13}$/.test(ring[2].replace(/[ -]/g,''))){const who=ring[1].trim().replace(/^(?:phone|mobile|whatsapp|maro|mari|maru|mera|my)$/iu,'My own'),name=who[0].toLocaleUpperCase()+who.slice(1)+' phone';return {...parse('fridge warranty 5 january 2099',now),title:name,name,day:null,place:ring[2].replace(/[ -]/g,'')}}
    // "Fridge bought today, warranty 2 years" ends two years from now.
    const kept_for=/^(.{2,40}?),? ?(?:(?:bought|lidh[aiou]|kharidy[aiou]|liya|kharida|લીધ[\p{L}\p{M}]*|ख़?रीदा|लिया) ?)?(?:(?:today|aaje|aaj|આજે|आज) ?)?(?:(?:bought|lidh[aiou]|kharidy[aiou]|liya|kharida|લીધ[\p{L}\p{M}]*|ख़?रीदा|लिया) ?)?,? ?(?:(?:ni|nu|ki|ની|की) )?(?:(?:with|and|ane|aur|અને|और) )?(?:(\d{1,2}) (years?|yrs?|months?|varas|varsh|saal|sal|mahin[aoe]|વરસ|વર્ષ|મહિના|साल|महीने) ?(?:ni|ki|of|ની|की)? (?:warranty|guarantee|વોરંટી|ગેરંટી|वारंटी|गारंटी)|(?:warranty|guarantee|વોરંટી|ગેરંટી|वारंटी|गारंटी) (?:for )?(\d{1,2}) (years?|yrs?|months?|varas|varsh|saal|sal|mahin[aoe]|વરસ|વર્ષ|મહિના|साल|महीने)(?: (?:ni|ki|ની|की))?)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.exec(String(raw).trim().replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966));
    if(kept_for&&!/\d|[?]/.test(kept_for[1])){
      const many=Number(kept_for[2]||kept_for[4])*(/^(?:mo|mah|મહ|मह)/iu.test(kept_for[3]||kept_for[5])?1:12),[y,m,d]=now.slice(0,10).split('-').map(Number),last=new Date(Date.UTC(y,m-1+many+1,0)).getUTCDate(),ends=new Date(Date.UTC(y,m-1+many,Math.min(d,last))).toISOString().slice(0,10),thing=kept_for[1].trim(),name=thing[0].toLocaleUpperCase()+thing.slice(1)+' warranty';
      if(many)return {...parse('fridge warranty 5 january '+(y+1),now),title:name,name,day:ends};
    }
    // "Chokha 5 kilo 300" and "bus ma 40 rupiya" are what was paid, though nobody says so.
    const bought=/^((?:[\p{L}\p{M}]+ ){1,3})(\d{1,3}(?:\.\d+)?|ek|be|adho|aadha|half|એક|અડધો|एक|आधा) ?(kg|kilo|gm|gram|g|litre|liter|ltr|l|dozen|packets?|કિલો|ગ્રામ|લિટર|ડઝન|પેકેટ|किलो|ग्राम|लीटर|दर्जन|पैकेट) (?:na |ના |के |ke )?(?:₹|rs\.? ?)?(\d{2,5})(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये))?[.!]?$/iu.exec(String(raw).trim()),fare=/^(bus|auto|rickshaw|riksha|rixa|taxi|cab|ola|uber|metro|train|parking|toll|canteen|nasto|nashto|lunch|dinner|petrol|diesel|cng|shakbhaji|sabji|kirana|hotel|બસ|ઓટો|રિક્ષા|રીક્ષા|નાસ્તા|પેટ્રોલ|શાકભાજી|बस|ऑटो|रिक्शा|नाश्ते|पेट्रोल|सब्ज़ी|सब्जी) ?(?:ma|mein|me|na|ke|માં|ના|में|के) (?:₹|rs\.? ?)?(\d{2,5})(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये))?[.!]?$/iu.exec(String(raw).trim());
    if((bought||fare)&&!everyDay(String(raw))){const got=parse('spent '+(bought?bought[4]:fare[2])+' '+(bought?bought[1].trim():fare[1]),now);if(got.kind==='spent'){const name=bought?bought.slice(1,4).map(part=>part.trim()).join(' '):fare[1];return {...got,title:name,name,text:String(raw).trim()}}}
    const end=MONTH_END.exec(raw);
    if(end){const [y,m]=now.split('-').map(Number),day=new Date(Date.UTC(y,m,0)).getUTCDate(),once=/^(?:aa|on the last day of this|the last day of this|last day of this|इस) /iu.test(end[0]),got=parse(String(raw).replace(end[0],(once?'':'dar mahine ')+day+' tarikhe'),now);if(got)return {...got,month_end:!once,text:String(raw).replace(/\s+/g,' ').trim()}}
    // A copied WhatsApp message starts with its time and sender. A note keeps them; everything else reads only the message.
    const whole=String(raw).replace(/\s+/g,' ').trim(),original=whole.replace(/^\[[^\]]*\d{1,2}[:.]\d{2}[^\]]*\] [^:]{1,60}: (?=\S)/u,'').replace(/^(remind me (?:(?:today|tomorrow|tonight) )?)(?=\d{1,2}(?::\d\d)? to [a-z])/iu,'$1at '),today=now.slice(0,10);
    const bank=BANK?.read(raw,today);if(bank)return {...parse('spent 1 tea',now),...(bank.code?{kind:'note',title:'•••',name:'•••',amount:null,code:true}:{...bank,name:bank.title,bank:true}),text:whole};
    // Same length as the original, so removed words can be cut from what the person typed.
    let text=original.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966),kept=original;
    const anyWords=words=>/[\p{L}\p{M}]{2}/u.test(words.replace(/(?<![\p{L}\p{M}])(?:no|na|nu|ni|ka|ki|ke|che|hai|aaje|aaj|નો|ના|છે|का|के|है)(?![\p{L}\p{M}])/giu,' '));
    const monthsOn=n=>{const [y,m,d]=today.split('-').map(Number),last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();return new Date(Date.UTC(y,m-1+n,Math.min(d,last))).toISOString().slice(0,10)};
    const find=(source,cut=true)=>{
      const match=new RegExp('(^|[^\\p{L}\\p{M}\\p{N}])((?:'+source+'))(?=$|[^\\p{L}\\p{M}\\p{N}])','iu').exec(text);if(!match)return null;
      if(cut){const start=match.index+match[1].length,end=start+match[2].length,blank=' '.repeat(end-start);text=text.slice(0,start)+blank+text.slice(end);kept=kept.slice(0,start)+blank+kept.slice(end)}
      return match.slice(2);
    };
    // "Pandar divas pachi" and "in two weeks": a number said as a word, where a stretch of time follows it.
    const counted=word=>(NUMBERS.find(([,names])=>new RegExp('^(?:'+names+')$','iu').test(word))||[])[0],spell=line=>line.replace(COUNTED,(all,edge,word,rest)=>edge+String(counted(word)).padStart(word.length)+rest)
      // "Sada panch vagye" is half past five, "sava" a quarter past, "pona" a quarter to.
      .replace(SPOKEN,(all,edge,bit,word,rest)=>{const hour=counted(word)??Number(word),mins=/^(?:sad|saad|સાડ|साढ)/iu.test(bit||'')?30:/^(?:sav|સવ|सव)/iu.test(bit||'')?15:/^(?:p|પ|प)/iu.test(bit||'')?-15:0;
        if(!(hour>=1&&hour<=12))return all;const at=mins<0?[hour===1?12:hour-1,45]:[hour,mins],said=(bit||'')+word;return edge+(at[0]+(at[1]?':'+at[1]:'')).padStart(said.length)+rest})
      .replace(ODD,(all,edge,word,rest)=>edge+(/^(?:d|દ|ड)/iu.test(word)?'1:30':'2:30').padStart(word.length)+rest);
    const halves=line=>line.replace(HALVES,(all,edge,bit,word)=>{const hour=counted(word)??Number(word);if(!(hour>=1&&hour<=12))return all;return edge+(/^quarter to/i.test(bit)?(hour===1?12:hour-1)+':45':hour+(/^half/i.test(bit)?':30':':15')).padEnd(all.length-edge.length)});
    text=halves(spell(text));kept=halves(spell(kept));
    const has=name=>find(W[name],false)!==null,danger=CARE.heavy(original),smell=TROUBLE?.read(original)==='gas'&&!CARE.urgent(original.replace(/gas|ગેસ|गैस/giu,'-'))||TROUBLE?.read(original)==='follow'&&!CARE.urgent(original.replace(/pi+chh?[oau]|follow\p{L}*|stalk\p{L}*|પીછો|पीछा|पीछे/giu,'-')),urgent=!smell&&CARE.urgent(original),trouble=danger||urgent?null:TROUBLE?.read(original)||null;
    const kindWord=has('note')&&/^(?:note|nondh|નોંધ|नोट)\s*[:\-]/iu.test(text)||NOTES.test(text)||/^(?:idea|thought|vichar|વિચાર|विचार)\s*[:\-]/iu.test(text)?'note':null;
    if(kindWord){find(W.note)}
    const asked=find(W.remind)!==null;
    // Money already gone is only read when a number comes with it. Then "kale" and "kal" can only mean the day before.
    // A short line such as "petrol 250" or "250 went on vegetables" is money gone, when the thing is one people pay for every day.
    const digits=original.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966),sum='(?:₹|rs\\.? ?)?(\\d[\\d,]*(?:\\.\\d{1,2})?)(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?';
    const goods='xerox|photocopy|dakshina|prasad|ઝેરોક્ષ|દક્ષિણા|પ્રસાદ|ज़ेरॉक्स|जेरॉक्स|दक्षिणा|प्रसाद|dmart|d.mart|bigbasket|jio ?mart|movie|film|laundry|zomato|swiggy|blinkit|zepto|instamart|amazon|flipkart|myntra|meesho|rapido|milk|dudh|doodh|bread|pa[vu]|fruits?|vegetables?|veggies|shakbhaji|shaakbhaji|dava|davao?|dawai|haircut|ice ?cream|juice|samosa|pizza|vada ?pav|દૂધ|બ્રેડ|ફળ|દવા|પાંઉ|दूध|ब्रेड|फल|दवा|दवाई|petrol|diesel|cng|chai|cha|tea|coffee|nasto|naasto|snacks?|breakfast|lunch|dinner|sabji|sabzi|shaak|shak|auto|rickshaw|riksha|rixa|taxi|cab|uber|ola|bus|metro|parking|grocery|groceries|kirana|kariyanu|medicines?|પેટ્રોલ|ડીઝલ|ચા|કૉફી|કોફી|નાસ્તો|શાક|શાકભાજી|રિક્ષા|બસ|કરિયાણું|पेट्रोल|डीज़ल|डीजल|चाय|कॉफ़ी|कॉफी|नाश्ता|सब्ज़ी|सब्जी|ऑटो|रिक्शा|बस|किराना',lead='^(?:(?:aaje|aje|aaj|today|kale|kal|આજે|आज) )?';
    const mates='(?: (?:with [\\p{L}\\p{M}]{2,20}|[\\p{L}\\p{M}]{2,20}(?: (?:sathe|saathe|jode|ke saath|ke sath|સાથે|જોડે|के साथ))))?';
    const brief=!asked&&!kindWord&&(new RegExp(lead+'(?:'+goods+')'+mates+' '+sum+mates+'[.!]?$','iu').exec(digits)||new RegExp(lead+sum+' (?:(?:ka|ki|ke|nu|no|ni|na|નું|નો|ની|का|की|के) )?(?:'+goods+')[.!]?$','iu').exec(digits)),went=!asked&&!kindWord&&new RegExp('(?:^| )'+sum+'(?! ?(?:vage|vagye|baje|tarikh|વાગ્યે|વાગે|बजे|तारीख़?))(?: .+?)? ?(?:ma|mein|માં|में)(?: '+sum+')? (?:gaya|gayu|gayi|lagya|lagi gaya|ગયા|ગયું|લાગ્યા|गए|गये|लगे|लग गए)(?: (?:che|hai|hain|છે|है|हैं))?[.!]?$|(?:ma|mein|માં|में) '+sum+' (?:gaya|gayu|gayi|lagya|lagi gaya|ગયા|ગયું|લાગ્યા|गए|गये|लगे|लग गए)(?: (?:che|hai|hain|છે|है|हैं))?[.!]?$','iu').test(digits);
    // "60 nu dudh lidhu", "recharge 299 karavyu" and "bought medicine for 340" say what was paid, for anything at all.
    const of='(?: ?(?:ka|ki|ke|nu|no|ni|na|નું|નો|ની|ના|का|की|के))',had='(?:li(?:dh|th)[aiou]|lai lidh[aiou]|kha(?:ridy|dh)[aiou]|pidh[aiou]|karavy[aiou]|karavi|mangavy[aiou]|mangavi|liya|li|liye|kharida|kharidi|khaya|khayi|piya|pi|karaya|karwaya|mangwaya|mangaya|લીધું|લીધી|લીધો|લીધા|ખરીદ્યું|ખરીદી|ખાધું|ખાધી|ખાધો|પીધું|પીધી|કરાવ્યું|કરાવ્યો|મંગાવ્યું|लिया|ली|लिए|ख़?रीदा|ख़?रीदा|ख़?रीदी|खाया|खाई|पिया|पी|कराया|करवाया|मँगाया|मंगाया)',took=' '+had+'(?: (?:che|chhe|hai|hain|છે|है|हैं))?[.!]?$';
    const priced=!asked&&!kindWord&&((m=>m&&[m[2],m[1]])(new RegExp(lead+'(?:i |we )?(?:bought|ordered|got|had|ate|drank) (.{1,60}?) for '+sum+'(?: today| yesterday)?[.!]?$','iu').exec(digits))||(m=>m&&[m[1],m[2]])(new RegExp(lead+'(?:me |maine |મેં |मैंने )?'+sum+of+' (.{1,60}?)(?:'+took+'| (?:karyo|karya|kiya|કર્યો|किया)[.!]?$)','iu').exec(digits))||(m=>m&&[m[2],m[1]])(new RegExp(lead+'(?:me |maine |મેં |मैंने )?([^\\d]{1,60}?) '+sum+of+'?'+took,'iu').exec(digits))
      // "Gas 950 no aavyo": what it came for is its price.
      ||(m=>m&&!/marks?|result|percent|માર્ક|परिणाम|अंक/iu.test(m[1])&&[m[2],m[1]])(new RegExp(lead+'([^\\d]{2,40}?) '+sum+of+' (?:aa?vy[aou]|aa?vi|aaya|aayi|aaye|આવ્યો|આવ્યું|આવી|आया|आई|आए)(?: (?:che|hai|છે|है))?[.!।]?$','iu').exec(digits))
      // "Chai pidhi 15 ni", "auto na 60 aapya", "petrol 500 bharavyu".
      ||(m=>m&&[m[2],m[1]])(new RegExp(lead+'(?:me |maine |મેં |मैंने )?([^\\d]{1,40}?) '+had+' '+sum+of+'?[.!]?$','iu').exec(digits))||(m=>m&&[m[2],m[1]])(new RegExp(lead+'(?:me |maine |મેં |मैंने )?([^\\d]{1,40}?)'+of+' '+sum+' (?:aa?pya|aa?pyu|aa?pi didha|didha|chukavya|diye|diya|de diye|આપ્યા|આપી દીધા|ચૂકવ્યા|दिए|दिये|दे दिए)[.!]?$','iu').exec(digits))||(m=>m&&[m[2],m[1]])(new RegExp(lead+'(petrol|diesel|cng|પેટ્રોલ|ડીઝલ|पेट्रोल|डीज़ल|डीजल) '+sum+of+'? (?:bhar[\\p{L}]+|pura[\\p{L}]+|nakh[\\p{L}]+|dal[\\p{L}]+|ભરા[\\p{L}\\p{M}]+|પુરા[\\p{L}\\p{M}]+|નખા[\\p{L}\\p{M}]+|भर[\\p{L}\\p{M}]+|डल[\\p{L}\\p{M}]+)[.!]?$','iu').exec(digits))),sent=!asked&&!kindWord&&(new RegExp(lead+'(?:me |i |maine |મેં |मैंने )?(.{1,40}?)(?: (?:ne|ko)|ને| ને| को) '+sum+' (?:mo[kc]l(?:ya|yu|i didha|aavya|avya)|bhej(?:e|a|i| diye| diya)|મોકલ્યા|મોકલ્યું|મોકલી દીધા|भेजे|भेजा|भेज दिए)(?: (?:che|chhe|hai|hain|છે|है|हैं))?[.!]?$','iu').exec(digits)||new RegExp(lead+'(?:i )?sent (.{1,40}?) '+sum+'(?: today| yesterday)?[.!]?$','iu').exec(digits)),worth=sent?[sent[2],sent[1]]:priced&&Number(priced[0].replace(/,/g,''))>=10&&!/(?:pase ?thi|paase ?thi|પાસેથી|udhar|udhaar|uchhina|ઉછીના|उधार)|(?: se| से)$/iu.test(priced[1])?priced:null;
    if(went)find('(?:(?:ma|mein|માં|में) )?(?:gaya|gayu|gayi|lagya|lagi gaya|ગયા|ગયું|લાગ્યા|गए|गये|लगे|लग गए)(?: (?:che|hai|hain|છે|है|हैं))?');
    const came=!asked&&!kindWord&&/\d/.test(text)&&!went&&find('(?:freelanc(?:e|ing)|client|order|commission|bonus|refund|tuition|interest|vyaj|dividend|ફ્રીલાન્સ|કમિશન|બોનસ|વ્યાજ|कमीशन|बोनस|ब्याज)(?= (?:(?:na|nu|no|ni|ke|ka|ki|ના|નું|के|का|की) )?(?:₹ ?)?\\d[\\d,]*(?: (?:rs|rupiya|rupees))? (?:malya|malyu|mali|aavya|aavyu|mile|mila|aaye|received|credited|મળ્યા|આવ્યા|मिले|आए))|(?:salary|pension|scholarship|પેન્શન|पेंशन|pagar|pocket ?money|stipend|પગાર|सैलरी|तनख्वाह|वेतन)(?= (?:.* )?(?:aa?vi|aa?vyo|aa?vyu|aa?vya|mali|malyu|malyo|malya|credited|came|received|aayi|aaya|mili|mila|aa gay[aie]|आ गई|आ गयी|आ गया|આવી|આવ્યો|આવ્યું|આવ્યા|મળી|મળ્યો|મળ્યું|આવી ગયું|आई|आया|मिली|मिला))|(?:i )?(?:got|received) (?:₹ ?|rs\\.? ?)?\\d[\\d,]*(?= (?:rs |rupees )?from )|credited|(?:aa?pi gay[aiou]|aa?pi gai|de gay[aie]|આપી ગયો|આપી ગઈ|આપી ગયા|दे गया|दे गई|दे गए)(?: (?:che|hai|છે|है))?',false)!==null;
    // In Gujarati "pappa ne" is to father. In Hindi "papa ne" is by father, and the word for sending tells them apart.
    const handed=!asked&&!kindWord&&!came&&!/^(?!mane |mne |મને ).{2,40}?(?: ne|ને| ને| ko| को) .*(?:mokaly[aou]|moklya|મોકલ્યા|transfer kary[aou]|send kary[aou])(?: che| chhe| છે)?[.!]?$/iu.test(digits)&&!/^(?!mujhe ).{2,40}? (?:ko|को) .*(?:bhej[aei]|भेजे|भेजा)/iu.test(digits)?new RegExp('^(?:(?:aaje|aaj|today|kale|kal|આજે|आज) )?(?:(?:mane|mne|mujhe|મને|मुझे) '+sum+'|(.{2,30}?)(?: (?:e|ne)|એ| ने) (?:(?:mane|mne|mujhe|મને|मुझे) )?'+sum+')(?: (?:raste|rasta ma|gift ma|inam ma|bhet|રસ્તે|ભેટ|रास्ते में|इनाम में))? (?:malya|malyu|mali|mile|mila|mokaly[au]|bheje|bheja|મળ્યા|મોકલ્યા|मिले|मिला|भेजे|भेजा)(?: (?:che|chhe|hai|hain|છે|है|हैं))?[.!।]?$','iu').exec(digits):null;
    // "I have to give Riya 300" and "300 to take from Riya" are money between two people, though nobody says lent.
    const due=!asked&&!kindWord&&(new RegExp('^(.{1,60}?)(?: (?:ne|ko)|ને| ને| को) '+sum+' (?:aapvana|aapvanu|apvana|apvanu|devana|dena|dene|આપવાના|देना|देने)(?: (?:baki|bakee|બાકી|बाकी))?(?: (?:che|chhe|hai|hain|છે|है|हैं))?[.!]?$','iu').exec(digits)||new RegExp('^i owe (.{1,60}?) '+sum+'[.!]?$','iu').exec(digits)),take=!asked&&!kindWord&&!due&&(new RegExp('^(.{1,60}?)(?: (?:pase(?: ?thi)?|paase(?: ?thi)?|se|ke paas)| પાસે(?:થી)?| के पास| से) '+sum+' (?:levana|levanu|lena|lene|લેવાના|लेना|लेने)(?: (?:baki|બાકી|बाकी))?(?: (?:che|chhe|hai|hain|છે|है|हैं))?[.!]?$','iu').exec(digits)||new RegExp('^(.{1,60}?) owes me '+sum+'[.!]?$','iu').exec(digits));
    // "Gave Ravi 500" is lent until the person says otherwise. The same words about the milkman or a shop are money gone.
    const gave=!asked&&!kindWord&&!due&&!take&&(new RegExp('^(?:(?:aaje|aaj|today|me|mein|maine|i|આજે|મેં|आज|मैंने) )*(.{1,40}?)(?: (?:ne|ko)|ને| ને| को) '+sum+' (?:aa?pya|aa?pyu|aa?pi didha|aa?pela|diye|diya|de diye|mokaly[aou]|moklya|mokli didha|bhej[aei]|bhej diye|transfer (?:kary[aou]|kiye|kiya)|આપ્યા|આપ્યું|આપી દીધા|મોકલ્યા|મોકલી દીધા|दिए|दिये|दिया|दे दिए|भेजे|भेजा|भेज दिए)(?: (?:che|hai|hain|છે|है|हैं))?[.!]?$','iu').exec(digits)||new RegExp('^(?:today )?(?:i )?gave (.{1,40}?) '+sum+'(?: today)?[.!]?$','iu').exec(digits)),shop=!!gave&&/(?:mokal|mokly|mokli|bhej|transfer|મોકલ|भेज)/iu.test(gave[0])||!!gave&&/(?:(?<!\p{L})(?:bai|kaki ?bai|kaamwali|kamwali|dhobi|watchman|guard|sweeper|gardener|mali|પ્લમ્બર|બાઈ|ધોબી|बाई|धोबी)(?= ?$|ne)|wal[aei]|milkman|barber|vendor|vala|vali|driver|bhaiya|shop|store|dukan|mechanic|plumber|electrician|maid|cook|doctor|hospital|school|college|landlord|વાળા|વાળી|દુકાન|ડ્રાઇવર|ડૉક્ટર|वाले|वाला|वाली|दुकान|ड्राइवर|डॉक्टर)(?![\p{L}\p{M}])/iu.test(gave[1]),got=!asked&&!kindWord&&!due&&!take&&!gave&&new RegExp('^(?:(?:aaje|aaj|me|maine|આજે|મેં|आज|मैंने) )*(.{1,40}?)(?: (?:pase ?thi|paase ?thi|se)| પાસેથી| से) '+sum+' (?:lidha|lidhela|liye|liya|લીધા|लिए|लिये)(?: (?:che|hai|hain|છે|है|हैं))?[.!]?$','iu').exec(digits),gift=gave&&/\d/.test(gave[1])?null:gave;
    // "Dolo 650 lidhi": the number is the strength of a tablet, never its price.
    const strength=/^(?:(?:aaje|aaj|hamna|abhi|me|maine|i|took|ba e|dada e|mummy e|papa e|આજે|હમણાં|મેં|आज|मैंने) )*(?:dolo|crocin|calpol|paracetamol|azithral|azee|augmentin|pan|pantop|rantac|metformin|glycomet|telma|amlong|ecosprin|thyronorm|eltroxin|atorva|rosuvas|combiflam|disprin|brufen|ibuprofen|cetirizine|cetzine|montair|shelcal|becosules|limcee|ડોલો|ક્રોસિન|પેરાસિટામોલ|डोलो|क्रोसिन|पैरासिटामोल)[ -]?(?:\d{1,4})(?: ?mg)?(?: (?:lidh[aiou]|lithi|khadh[aiou]|le li|li|kha li|taken|tablet|goli|લીધી|ખાધી|ली|ले ली|खाई))*[.!।]?$/iu.test(original);
    const spent=strength?false:shop||!!worth||(!!brief&&Number(brief[1].replace(/,/g,''))>=10||went)||!asked&&/\d/.test(text)&&find(W.spent)!==null,before=spent&&(find(W.before)||find(W.next))!==null;
    // A number that was measured. Only a word for it with a believable number next to it counts, so "sugar 2 kg" stays shopping.
    let reading=null;const aim=/(?<![\p{L}\p{M}])(?:lose|reduce|gain|ghat\p{L}*|vadhar\p{L}*|utar\p{L}*|kam karn\p{L}*|ઘટાડ[\p{L}\p{M}]*|ઉતાર[\p{L}\p{M}]*|વધાર[\p{L}\p{M}]*|घटा[\p{L}\p{M}]*|कम करन[\p{L}\p{M}]*|बढ़ान[\p{L}\p{M}]*)(?: (?:che|chhe|hai|છે|છે|है))?[.!।]?$/iu.test(original),measure=(kind,word,number,low,high,after='')=>{if(reading||asked||kindWord||aim)return;const said=new RegExp('(?:^|[^\\p{L}\\p{M}])(?:'+word+')(?: (?:is|was|level|high|low|vadhare|ochhu|ochhi|aave|aavi|aavyu|aavyo|aaya|aa?i|વધારે|ઓછું|આવે|આવ્યું|ज़्यादा|ज्यादा|कम|आया|fasting|random|pp|che|chhe|hai|ભૂખ્યા|खाली पेट|છે|है))*[ :]*'+number+after,'iu').exec(text);if(!said)return;const value=Number(said[1]),second=said[2]?Number(said[2]):null;if(value<low||value>high||second!==null&&(second<20||second>=value))return;reading={kind,value:said[1],second:said[2]||null}};
    measure('pressure','bp|b\\.p\\.|blood pressure|બીપી|બ્લડ પ્રેશર|बीपी|ब्लड प्रेशर','(\\d{2,3}) ?(?:/|over|by| (?=\\d)) ?(\\d{2,3})(?!\\d)',50,300);
    measure('sugar','sugar|blood sugar|diabetes|glucose|સુગર|શુગર|ડાયાબિટીસ|शुगर|ग्लूकोज','(\\d{2,3})(?![\\d.])',40,900,'(?! ?(?:kg|kilo|g|gm|gram|rs|rupees|rupiya|₹|કિલો|ગ્રામ|રૂપિયા|किलो|ग्राम|रुपये))');
    measure('temperature','fever|temperature|tav|taav|bukhar|તાવ|बुख़?ार','(\\d{2,3}(?:\\.\\d)?)(?![\\d.])',35,110);
    if(!reading&&!asked&&!kindWord){const heat=/^(?:(?:mane|mne|mujhe|i have|i got|aaje|aaj|today|મને|આજે|मुझे|आज) )*(?<![\d.])(\d{2,3}(?:\.\d)?) ?(?:°|degree|f|c)? ?(?:fever|temperature|tav|taav|bukhar|તાવ|बुख़?ार)(?![\p{L}\p{M}])/iu.exec(text);if(heat&&+heat[1]>=35&&+heat[1]<=110)reading={kind:'temperature',value:heat[1],second:null}}
    measure('weight','weight|wt|vajan|vajn|વજન|वज़न|वजन','(\\d{1,3}(?:\\.\\d{1,2})?)(?![\\d.])',2,300);
    // Nobody buys "72 kg" of nothing. Said alone, it is what the scale showed.
    if(!reading&&!asked&&!kindWord){const scale=/^(?:aaje |aaj |today )?(\d{2,3}(?:\.\d{1,2})?) ?(?:kg|kgs|kilo|કિલો|किलो)[.।]?$/iu.exec(text.trim());if(scale&&+scale[1]>=25&&+scale[1]<=250)reading={kind:'weight',value:scale[1],second:null}}
    measure('oxygen','oxygen|spo2|ઓક્સિજન|ऑक्सीजन','(\\d{2,3})(?!\\d)',50,100);
    if(reading)reading.meal=reading.kind!=='sugar'?'':/fasting|before food|khali pet|bhukhya|ભૂખ્યા|ખાલી પેટ|खाली पेट/iu.test(text)?'fasting':/after (?:food|lunch|dinner|breakfast|eating)|jamya pachi|khane ke baad|જમ્યા પછી|खाने के बाद/iu.test(text)?'after':'';
    // "Ba nu bp 150/90" is Ba's number. It must never stand among one's own, so it is kept as a note.
    const whom=reading&&/^([\p{L}\p{M}]+(?: (?:bhai|ben|kaka|kaki|masi|mama|mami|dada|dadi|ji|uncle|aunty))?)(?: (?:nu|no|ni|na|ne|ka|ki|ke|ko|નું|નો|ની|ના|ને|का|की|के|को)|નું|નો|ની|ને|['’]s|(?<=dad|mom|mum|mummy|papa|dadi|nani|ba|mother|father|baby|son|daughter) has) /iu.exec(original),hers=!!whom&&!/^(?:aaj|aaje|aajnu|kal|kale|gaikal|savar|savare|sanj|raat|rat|subah|shaam|dopahar|bapor|today|yesterday|morning|evening|night|my|mane|mne|mujh|મ|मुझ|maru|mara|mera|આજ|કાલ|સવાર|સાંજ|રાત|મારું|आज|कल|सुबह|शाम|रात|मेरा)$/iu.test(whom[1]);if(hers)reading=null;
    // Where something was put away, or the day it runs out.
    let place=null;const put=!reading&&!asked&&!kindWord?/^(?:i (?:have )?(?:kept|put) (?:the |my )?(.+?)|(?:the |my )?(.+?) (?:is|are) (?:kept|put away)) ((?:in|on|under|behind|inside|near|with) .+)$/iu.exec(original):null,stored=!!put||!reading&&!asked&&!kindWord&&/(?:muk(?:yu|yo|i|ya)|rakh(?:yu|yo|i|ya)|rakha|rakhi|મૂક્યું|મૂક્યો|મૂકી|મૂક્યા|રાખ્યું|રાખ્યો|રાખી|રાખ્યા|रखा|रखी|रखे) (?:che|chhe|hai|છે|है|हैं)[.!।]?$/iu.test(original);
    if(put)place=put[3].replace(/^(?:in|inside) /iu,'').replace(/[.!]$/,'').slice(0,120);
    const sits=!put&&!reading&&!asked&&!kindWord&&!/\d/.test(original)&&/^(?:my |maro |maru |mara |mari |mera |meri |mere |મારો |મારું |મારી |મારાં? |मेरा |मेरी |मेरे )?((?:[\p{L}\p{M}]+(?: (?:ni|no|nu|na|ki|ka|ke|ની|નો|નું|ના|की|का|के)|ની|નો|નું|ના) )?(?:passport|voter id|id card|hall ticket|admit card|medical file|insurance papers?|aadhaa?r(?: card)?|pan card|driving licen[cs]e|licen[cs]e|rc book|marksheets?|certificates?|ration card|chavi|chaavi|keys?|spare keys?|charger|cheque ?book|passbook|પાસપોર્ટ|આધાર(?: કાર્ડ)?|ચાવી|લાઇસન્સ|માર્કશીટ|પાસબુક|पासपोर्ट|आधार(?: कार्ड)?|चाबी|लाइसेंस|मार्कशीट|पासबुक|chashm[aiu]|gadi|gaadi|scooty|activa|ગાડી|गाड़ी|glasses|specs|spectacles|wallet|purse|umbrella|chhatri|earphones?|earbuds|remote|watch|ghadiyal|documents?|papers|file|ચશ્માં?|પાકીટ|પર્સ|છત્રી|રિમોટ|ઘડિયાળ|ફાઇલ|चश्मा|पर्स|बटुआ|छाता|रिमोट|घड़ी|फ़ाइल|फाइल)) (.+?(?: ?(?:ma|par|mein|pe)| (?:ni |ke |ki )?(?:niche|neeche|upar|andar|pachh?al|paachal|baju ?ma|paase|paas)|માં| પર| નીચે| ઉપર| અંદર| પાછળ| પાસે| में| पर| नीचे| ऊपर| अंदर| पीछे| पास)) (?:che|chhe|hai|છે|है)[.!।]?$/iu.exec(original)||!put&&!reading&&!asked&&!kindWord&&!/\d/.test(original)&&/^(?:my |the )?((?:[\p{L}]+ )?(?:passport|aadhaa?r(?: card)?|pan card|licen[cs]e|marksheets?|certificates?|ration card|keys?|charger|cheque ?book|passbook|glasses|specs|spectacles|wallet|purse|umbrella|earphones?|earbuds|remote|watch|documents?|papers|file)) (?:is|are) ((?:in|inside|on|under|behind|near|with) (?!(?:progress|repair|use|good|bad|danger|trouble|review|sale|time|my mind)(?:$|[ .!])).+?)[.!]?$/iu.exec(original);
    if(sits)place=sits[2].replace(/^(?:in|inside) /iu,'').slice(0,120);
    const expires=!reading&&/(?<![\p{L}\p{M}])(?:vimo|insurance|licen[cs]e|passport|puc|policy|visa|subscription|pass|card|વીમો|લાઇસન્સ|પાસપોર્ટ|પીયુસી|પૉલિસી|પોલિસી|बीमा|लाइसेंस|पासपोर्ट|पॉलिसी) .*(?:(?:pur[oi]|khatam|khalas) th[\p{L}]*|pat[ei] (?:che|chhe|jay|jashe)|khatam ho\p{L}*|પૂર[ોી] થ[\p{L}\p{M}]*|ખતમ થ[\p{L}\p{M}]*|खत्म हो|ख़त्म हो)/iu.test(original)||!reading&&/(?:^|[^\p{L}\p{M}])(?:expires?|expiry|warranty|guarantee|valid till|valid until|પૂરી થાય|વોરંટી|એક્સપાયર|वारंटी|एक्सपायर|समाप्त)(?![\p{L}\p{M}])/iu.test(text);
    let repeats=null;
    for(const name of ['daily','weekly','monthly','yearly'])if(!repeats&&find(W[name]))repeats=name;
    // A wedding day comes back every year, though nobody says so.
    if(!repeats&&!asked&&!/[₹?]|(?<![\d])\d{3}(?!\d)|(?<![\p{L}])(?:gift|party|cake|book|buy|plan|card|ભેટ|પાર્ટી|गिफ्ट)(?![\p{L}])/iu.test(original)&&/(?<![\p{L}\p{M}])(?:anniversary|lagna ?tithi|lagn ?tithi|punya ?tithi|shaadi ki saalgirah|saalgirah|salgirah|લગ્નતિથિ|લગ્ન તિથિ|પુણ્યતિથિ|એનિવર્સરી|सालगिरह|पुण्यतिथि)(?![\p{L}\p{M}])/iu.test(original)&&new RegExp('\\d{1,2}|(?:'+MONTHS.join('|')+')','iu').test(original))repeats='yearly';
    if(!repeats&&!asked&&find('(?:every|dar|har|દર|हर) \\d{1,2} (?:hours?|hrs?|kalake?|ghante|કલાકે?|घंटे)',false))repeats='daily';
    if(!repeats&&!asked){const weeks=find('(?:every|dar|har|દર|हर) (\\d{1,2}) (?:weeks?|athvadiy[ae]|haft[ae]|અઠવાડિયે|हफ़्ते|हफ्ते)');if(weeks&&+weeks[1]>=1&&+weeks[1]<=52)repeats=+weeks[1]*7}
    // "Goli divas ma 2 var" is every day.
    if(!repeats&&!asked&&/(?<![\p{L}\p{M}])(?:divas ?ma|din me|din mein|દિવસમાં|दिन में) (?:\d|be|ek|tran|do|teen|એક|બે|ત્રણ|एक|दो|तीन) (?:var|vaar|vakhat|baar|bar|વાર|વખત|बार)(?![\p{L}\p{M}])|(?<![\p{L}])(?:once|twice|(?:\d|two|three|four) times) (?:a|every) day(?![\p{L}])/iu.test(text))repeats='daily';
    let day=before?plus(today,-1):null,clock=null,moment=null,length=null,hit;
    // Something at home that comes round again after some months: a filter, a service.
    let months=null;if(!repeats&&!asked&&(hit=find('(?:every|dar|har|દર|हर) (\\d{1,2}) (?:months?|mahine|mahina|મહિને|महीने)'))&&+hit[1]>=1&&+hit[1]<=24)months=+hit[1];
    if(!repeats&&!asked&&find('(?:(?:every|on) )?alternate days?|every (?:other|second) day|(?:dar )?ek (?:divas|din) (?:chh?odi ?(?:ne)?|muki ?(?:ne)?|chh?od ?(?:kar|ke))|eka+ntar[ae]|એક દિવસ (?:છોડીને|મૂકીને)|એકાંતરે|एक दिन छोड़कर'))repeats=2;
    if(!repeats&&(hit=find('(?:every|dar|har|દર|हर) (\\d{1,3}) (?:days?|divase?|din|દિવસે?|दिन)')))repeats=Number(hit[1])||null;
    if(hit=find('(?:in |after )?(\\d{1,3}) ?('+UNIT+')(?: (?:'+LATER+'))')||find('(?:in|after) +(\\d{1,3}) ?('+UNIT+')')){
      const word=hit[2],n=Number(hit[1]);
      if(/^(?:mon|mah|મહ|मह)/iu.test(word))day=monthsOn(n);
      else{const unit=/^(?:w|ath|haf|અઠ|हफ)/iu.test(word)?10080:/^(?:d|દ|द)/iu.test(word)?1440:/^(?:h|k|g|ક|घ)/iu.test(word)?60:1;moment=new Date(Date.parse(now+'Z')+n*unit*60000).toISOString().slice(0,16);
        day=moment.slice(0,10);if(unit<1440)clock=moment.slice(11)}
    }
    if(!moment&&(hit=find('(?:in |after )?(?:half an hour|half hour|aadha ghanta|aadhe ghante|ardho kalak|addho kalak|અડધો કલાક|અડધા કલાક|आधा घंटा|आधे घंटे)(?: (?:pachi|ma|baad|mein|પછી|માં|बाद|में|from now|later))?')||(hit=find('(?:in|after) an hour|(?:ek kalak|ek ghanta|ek ghante|એક કલાક|एक घंटा|एक घंटे) (?:pachi|ma|baad|mein|પછી|માં|बाद|में)')))){
      const half=/half|aadh|ar?d?dho|અડધ|आध/iu.test(hit[0]);moment=new Date(Date.parse(now+'Z')+(half?30:60)*60000).toISOString().slice(0,16);day=moment.slice(0,10);clock=moment.slice(11);
    }
    // "2nd Saturday", "bija shanivare", "chhella ravivare": counted in this month, or in the next when it has gone.
    const NTH=[[1,'1st|first|pahel[aoe]|pehl[aoe]|પહેલા|पहल[ाे]'],[2,'2nd|second|bij[aoe]|dusr[ae]|બીજા|दूसर[ाे]'],[3,'3rd|third|trij[aoe]|tisr[ae]|ત્રીજા|तीसर[ाे]'],[4,'4th|fourth|chotha?[oe]?|chauth[ae]|ચોથા|चौथ[ाे]'],[0,'last|chh?ell[aoe]|aakhri|akhri|છેલ્લા|आख़?िरी']];
    if(!day&&!asked)for(const [n,words] of NTH)for(let d=0;d<7&&!day;d++)if(hit=find('(?:(?:next|aavta|aavti|agle|આવતા|अगले) (?:month|mahine|mahina|મહિને|મહિનાના|મહિના|महीने) (?:na |no |ni |ma |ke |the |ના |के )?)?(?:the |every )?(?:'+words+') (?:'+DAYS[d]+')(?: (?:of (?:the |this |next )?month|of next month))?'+FROM)){
      if(!n&&!/month/iu.test(hit[0])&&/^last/iu.test(hit[0].trim())){day=null;break}
      const base=new Date(today.slice(0,7)+'-01T00:00Z'),skip=/(?:next month|aavt[ai] mahin|agle mahin|આવતા મહિન|अगले महीन)/iu.test(hit[0])?1:0;
      for(let m=skip;m<skip+2&&!day;m++){const at=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+m,1)),first=(d-at.getUTCDay()+7)%7+1,last=new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth()+1,0)).getUTCDate(),date=n?first+(n-1)*7:first+Math.floor((last-first)/7)*7,got=at.toISOString().slice(0,8)+pad(date);if(got>=today)day=got}
    }
    // "Next month on the 5th" skips the 5th of this month. "Next week" alone is seven days from now.
    const ahead=find('(?:next|aavta|avta|aavti|agle|agla|આવતા|આવતી|अगले|अगला) (?:month|mahine|mahina|mahinani|મહિને|મહિના|મહિનાની|महीने|महीना)(?: (?:ma|ni|ki|na|ke|માં|की|के)(?= ))?',false),soon=find('(?:next|aavta|avta|aavti|agle|agla|આવતા|આવતી|अगले|अगला) (?:week|athvadiye|athvadiya|hafte|hafta|અઠવાડિયે|અઠવાડિયા|हफ़्ते|हफ्ते)(?: (?:ma|ni|ki|na|ke|માં|में)(?= ))?');
    // "10 to 14 May" begins on the 10th. The whole stretch stays in the name, so the last day is not lost.
    const through='(?: ?(?:-|–) ?|(?<=[\\u0A80-\\u0AFF])થી | (?:to|till|until|thi|se|થી|से) )',MONTH='('+MONTHS.map(names=>'(?:'+names+')').join('|')+')',monthOf=word=>MONTHS.findIndex(names=>new RegExp('^(?:'+names+')$','iu').test(word))+1;let stretch=null;
    if(!day&&(stretch=find('(\\d{1,2})(?:st|nd|rd|th)?(?: '+MONTH+')?'+through+'(\\d{1,2})(?:st|nd|rd|th)? '+MONTH+'(?: (?:sudhi|tak|સુધી|तक))?',false))&&+stretch[1]!==+stretch[3]){
      const first=named(+stretch[1],monthOf(stretch[2]||stretch[4]));if(first){day=first;const from=text.indexOf(stretch[0]);text=text.slice(0,from)+' '.repeat(stretch[0].length)+text.slice(from+stretch[0].length)}
    }
    if(!day&&(hit=find('(\\d{4})-(\\d{1,2})-(\\d{1,2})')))day=real(+hit[1],+hit[2],+hit[3]);
    if(!day&&!/(?<![\p{L}])(?:cgpa|sgpa|gpa|weight|vajan|height|temperature|taav|tav|fever|ha?emoglobin|hemo|hb|hba1c|creatinine|tsh|t3|t4|ldl|hdl|vldl|triglycerides?|cholesterol|uric acid|urea|bilirubin|sgpt|sgot|calcium|sodium|potassium|albumin|esr|crp|wbc|rbc|platelets?|psa|inr|ferritin|b ?12|vitamin|હિમોગ્લોબિન|ક્રિએટિનિન|हीमोग्लोबिन|क्रिएटिनिन|version|chapter|exercise|section|rating|magnitude)(?![\p{L}])/iu.test(original)&&(hit=find('(?<![-+])(\\d{1,2})[/.](\\d{1,2})(?:[/.](\\d{4}|\\d{2}))?(?! ?(?:kgs?|kilos?|kms?|cms?|mm|ft|feet|inch(?:es)?|lit(?:re|er)s?|l|ml|gms?|hours?|hrs?|kalak|am|pm|a\\.m|p\\.m|vage|vagye|baje|%|percent|cgpa|gpa|degrees?|lakhs?|crores?|કિલો|કલાક|વાગ્યે|किलो|घंटे|बजे)(?![\\p{L}]))')))day=named(+hit[1],+hit[2],hit[3]);
    // "Fees 5 Jan 2000" says how much, not which year.
    const YEAR=has('bill')?'(20[2-9]\\d)':'(\\d{4})';for(let m=0;!day&&m<12;m++){
      // "12 ane 13 jan" begins on the twelfth, and both numbers stay in the words.
      if(hit=find('(\\d{1,2}) ?(?:ane|ne|and|&|aur|to|thi|se|-|અને|ને|થી|और|से) ?\\d{1,2} (?:'+MONTHS[m]+')'+FROM,false))day=named(+hit[1],m+1);
      else if(hit=find('(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (?:'+MONTHS[m]+')(?:,? '+YEAR+')?'+FROM))day=named(+hit[1],m+1,hit[2]);
      else if(hit=find('(?:'+MONTHS[m]+') (\\d{1,2})(?:st|nd|rd|th)?(?:,? '+YEAR+')?'+FROM))day=named(+hit[1],m+1,hit[2]);
    }
    // "Passport march 2028 ma expire thase": a month with its year, and no day.
    for(let m=0;!day&&m<12;m++)if(hit=find('(?:(?:'+MONTHS[m]+'),? (20[2-9]\\d)|(20[2-9]\\d)(?: na| ni| ke| ના| के)? (?:'+MONTHS[m]+'))(?: (?:ma|mein|me|માં|में)(?= |$))?'+FROM)){const first=real(+(hit[1]||hit[2]),m+1,1);if(first>=today.slice(0,8)+'01')day=first<today?today:first}
    function named(d,m,year){if(year)return real(year.length===2?2000+Number(year):+year,m,d);const thisYear=real(+today.slice(0,4),m,d);return thisYear&&thisYear>=today?thisYear:real(+today.slice(0,4)+1,m,d)}
    if(!day&&(hit=find('(\\d{1,2})(?:st|nd|rd|th)(?! (?:drawer|floor|shelf|rack|cupboard|class|std|standard|semester|sem|year|grade|row|platform|gate|block|phase|dose|bench|unit|chapter|part|round|term|edition|hand|prize|rank|birthday|time)(?![\\p{L}]))')||find('(\\d{1,2}) ?(?:tarikhe?|taarikh|તારીખે?|तारीख़?)'+FROM)||repeats==='monthly'&&find('on (\\d{1,2})(?![:.]\\d| ?(?:am|pm))'))){
      let y=+today.slice(0,4),m=+today.slice(5,7);if(ahead){find('(?:next|aavta|avta|aavti|agle|agla|આવતા|આવતી|अगले|अगला) (?:month|mahine|mahina|mahinani|મહિને|મહિના|મહિનાની|महीने|महीना)(?: (?:ma|ni|ki|na|ke|માં|की|के)(?= ))?');if(++m>12){m=1;y++}}for(let n=0;n<12&&!day;n++){const guess=real(y,m,+hit[1]);if(guess&&guess>=today)day=guess;if(++m>12){m=1;y++}}
    }
    const tonight=/\btonight\b/i.test(text);
    if(!day){if(find('(?:'+W.after+')'+FROM))day=plus(today,2);else if(find('(?:'+W.next+'|kaal)'+FROM))day=plus(today,1);else if(find(W.now))day=today}
    // "Maths mon wed fri 9 am" meets on all of them, as a timetable does.
    let meets=null,many=false;if(!day&&!asked){
      const timed=/\d/.test(text)||['morning','noon','evening','night'].some(has);
      const DAYS_SHORT=DAYS.map((names,d)=>'(?:'+names+'|'+['sun','mon','tues?','wed','thu(?:rs)?','fri','sat'][d]+')'),one='('+DAYS_SHORT.join('|')+')',which=word=>DAYS_SHORT.findIndex(names=>new RegExp('^'+names+'$','iu').test(word)),lead_='(?:(?:every|on|dar|har|દર|हर) )?';
      // "Mangal thi shukra": the short names are safe only when two of them make a stretch, since Ravi and Som are people too.
      const AREA=['ravi|રવિ|रवि','som|સોમ|सोम','mangal|મંગળ|मंगल','budh|બુધ|बुध','guru|ગુરુ|गुरु','shukra?|શુક્ર|शुक्र','shani|શનિ|शनि'],wide='('+DAYS_SHORT.map((names,d)=>names.slice(0,-1)+'|'+AREA[d]+')').join('|')+')',whose=word=>DAYS_SHORT.findIndex((names,d)=>new RegExp('^(?:'+names+'|'+AREA[d]+')$','iu').test(word));
      if(hit=find(lead_+wide+through+wide,timed)){const a=whose(hit[1]),b=whose(hit[2]),all=[];for(let n=0;n<7;n++){const d=(a+n)%7;all.push(d);if(d===b)break}meets=all}
      else if(hit=find(lead_+one+'(?:(?: ?, ?(?:and )?| ?& ?| (?:and|ane|aur|અને|और) | )'+one+'(?![\\p{L}\\p{M}]))+',timed))meets=[...new Set(hit[0].split(/[ ,&]+/u).map(which).filter(d=>d>=0))];
      else if(hit=find('(?:on )?(?:week ?days)',timed))meets=[1,2,3,4,5];
      // Without a time nothing can meet, and choosing one of the days would lose the others.
      if(meets&&!timed){many=true;meets=null}
      if(meets){const week=new Date(today).getUTCDay();day=plus(today,Math.min(...meets.map(d=>(d-week+7)%7||7)));repeats??='weekly'}
    }
    if(!day&&!many)for(let d=0;d<7;d++)if(hit=find('(?:(?:every|dar|har|દર|हर|next|this|on|from|starting|aavta|avta|aavti|agle|આવતા|આવતી|अगले) )?(?:'+DAYS[d]+')'+FROM)){
      const week=new Date(today).getUTCDay();day=soon?plus(today,(8-week)%7+(week===1?7:0)+(d+6)%7):plus(today,(d-week+7)%7||7);if(repeats===null&&/^(?:every|dar|har|દર|हर) /iu.test(hit[0]))repeats='weekly';break}
    if(!day&&find('(?:(?:on |this |aa |is |આ |इस )?(?:the )?|(?:next|aavta|agle|આવતા|अगले) )(?:weekend|વીકએન્ડ|वीकेंड)(?: (?:ma|par|pe|me|mein|માં|पर|में))?')){const week=new Date(today).getUTCDay();day=plus(today,((6-week+7)%7||(week===6?0:7))+(/(?:next|aavta|agle|આવતા|अगले) +(?:weekend|વીકએન્ડ|वीकेंड)/iu.test(original)?week===0?0:7:0))}
    if(!day&&soon)day=plus(today,7);
    if(day){find('(?<= {3})(?:sudhi ?ma|sudhi|pehla|pahela|tak|સુધીમાં|સુધી|પહેલાં|तक|से पहले)');find('(?:on|by|before)(?= {4})')}
    const text0=text,journey=/(?<![\p{L}\p{M}])(?:train|bus|flight|gadi|ટ્રેન|બસ|ગાડી|ફ્લાઇટ|ट्रेन|बस|गाड़ी|फ़्लाइट|फ्लाइट)(?![\p{L}\p{M}])/iu.test(original);
    // Nobody asks to be woken at five in the evening.
    const waking=/(?<![\p{L}\p{M}])(?:w[ao]ke(?: me)?(?: up)?|get up|alarm|alaram|ut+h(?:vu|vanu|vani|vana|ad|na|ana|ao|u )\p{L}*|jaga(?:d|na|o)\p{L}*|(?:ઉઠ|ઊઠ|જગાડ|એલાર્મ|उठ|जगा|अलार्म)[\p{L}\p{M}]*)(?![\p{L}\p{M}])/iu.test(original),early=/(?<![\p{L}\p{M}])(?:early|ve?he?l[aiou]|vahel[aiou]|jaldi|વહેલ[\p{L}\p{M}]*|जल्दी)(?![\p{L}\p{M}])/iu.test(original);
    let part=null;for(const name of ['morning','noon','evening','night'])if(!part&&find(W[name]))part=name;
    // "Crocin after lunch" has its hour in the meal. The words stay, because the order matters.
    if(!part&&!repeats&&(DOSE.test(original)||PILL.test(original)))part=/(?:lunch|bapor[ \p{L}]*jam)/iu.test(original)?'noon':/(?:dinner|supper|ra+te? [ \p{L}]*jam)/iu.test(original)?'night':/(?:breakfast|nast[ao]|nasht[ae]|નાસ્ત|नाश्त)/iu.test(original)?'morning':null;
    if(tonight)part='night';
    if(!clock){
      let h=null,m=0,half=null;
      // "3 to 5 pm" and "9 thi 11" are one stretch of time. It begins at the first and its length is kept.
      const span=find('(?:from )?(\\d{1,2})(?::([0-5]\\d))? ?(a\\.?m\\.?|p\\.?m\\.?)? ?(?:to|till|until|thi|se|-|–|થી|से) ?(\\d{1,2})(?::([0-5]\\d))? ?(a\\.?m\\.?|p\\.?m\\.?|'+W.oclock+')?(?: ?(?:sudhi|tak|સુધી|तक))?',false),timed=span&&+span[1]>=1&&+span[1]<=12&&+span[4]>=1&&+span[4]<=12&&(span[3]||span[6]||has('meeting')||repeats||/(?:^|[^\p{L}\p{M}])(?:study|padhvu|padhai|gym|practice|shift|test|exam|paper|lab|lecture|office|job|ઑફિસ|ઓફિસ|ऑफिस|ऑफ़िस|વાંચવું|पढ़ाई)(?![\p{L}\p{M}])/iu.test(original));
      if(timed){
        find('(?:from )?\\d{1,2}(?::[0-5]\\d)? ?(?:a\\.?m\\.?|p\\.?m\\.?)? ?(?:to|till|until|thi|se|-|–|થી|से) ?\\d{1,2}(?::[0-5]\\d)? ?(?:a\\.?m\\.?|p\\.?m\\.?|'+W.oclock+')?(?: ?(?:sudhi|tak|સુધી|तक))?');
        const begins=+span[1]%12*60+ +(span[2]||0),ends=+span[4]%12*60+ +(span[5]||0);length=(ends-begins+720)%720||720;
        h=+span[1];m=+(span[2]||0);half=/^[ap]/i.test(span[3]||'')?span[3][0].toLowerCase():null;
        if(!half&&/^[ap]/i.test(span[6]||'')){const late=/^p/i.test(span[6]);half=(begins<ends)===late?'p':'a'}
      }
      else if(hit=find('(?:at )?(\\d{1,2})(?:[:.]([0-5]\\d))? ?(a\\.?m\\.?|p\\.?m\\.?)')){h=+hit[1];m=+(hit[2]||0);half=hit[3][0].toLowerCase()}
      else if(hit=find('(?:at )?(\\d{1,2})(?::([0-5]\\d))? ?(?:'+W.oclock+')')||find('(?:at )?(\\d{1,2}):([0-5]\\d)')||find('at (\\d{1,2})()')||day&&has('meeting')&&find('(\\d{1,2})()(?= at \\p{L}|\\s*[.!]?\\s*$)')||(part||journey)&&find('(\\d{1,2})() ?(?:ni|no|nu|vali|wali|ki|ની|નો|નું|વાળી|की|वाली)(?= )')||part&&(hit=PART_HOUR.exec(text0))&&+hit[1]<=12&&find('('+hit[1]+')()')){h=+hit[1];m=+(hit[2]||0)}
      if(h!==null&&h<24&&!(half&&(h<1||h>12))){
        if(half)h=h%12+(half==='p'?12:0);
        else if(h>=1&&h<=12){
          if(part==='morning')h%=12;else if(part==='noon')h=h>=10?h:h+12;else if(part==='evening')h=h%12+12;
          else if(part==='night')h=h>=6&&h<12?h+12:h===12?0:h;
          else if(waking&&!part&&h<12);
          else if(h>=6&&/(?<![\p{L}\p{M}])(?:school|college|office|yoga|nishal|શાળા|સ્કૂલ|કૉલેજ|કોલેજ|ઓફિસ|યોગ|स्कूल|कॉलेज|ऑफ़?िस|योग)(?![\p{L}\p{M}])/iu.test(original)&&!/(?:thi|from|se|chhut|pachh?i|after|function|party|leave|nikal)/iu.test(original));
          else if(journey&&hit?.[2]);// A timetable says 18:45 when it means the evening.
          else h=h<=7||h<12&&/(?<![\p{L}\p{M}])(?:dinner|supper|party|movie|garba|ડિનર|પાર્ટી|ગરબા|डिनर|पार्टी|गरबा)(?![\p{L}\p{M}])/iu.test(original)?h+12:h; // Dinner at 8 is never in the morning.
          if(part==='night'&&h<5&&day)day=plus(day,1);
        }
        clock=pad(h)+':'+pad(m);
      }else if(part||waking&&early)clock={morning:waking||early?'06:00':'09:00',noon:'14:00',evening:'18:00',night:'21:00'}[part||'morning'];
    }
    // "Diwali pehla" and "by Holi" are days everyone at home knows without a number.
    if(!day&&!asked&&!kindWord){const feast=FEAST?.around(text,today,/(?:^| )(?:\p{L}+(?:vu|vanu|vani|vana|vo|av|na|ni|ne)|[\p{L}\p{M}]+(?:વું|વાનું|વાની|વાના|ना|नी|ने)) (?:che|chhe|hai|છે|है)(?= |$)|(?:^| )(?:want to|going to|have to|need to|plan to|will)(?= )/iu.test(original));if(feast&&find('('+feast.words.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')'))day=feast.day}
    if(months&&!day)day=monthsOn(months)
    const dated=!!day;if(clock&&!day)day=today+'T'+clock>now?today:plus(today,1);
    let amount=null;
    if(hit=find('(?:₹|rs\\.?|inr) ?(\\d[\\d,]*(?:\\.\\d{1,2})?)')||find('(\\d[\\d,]*(?:\\.\\d{1,2})?) ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए)'))amount=hit[1].replace(/,/g,'');
    else if(/₹/.test(text)&&(hit=/₹ ?(\d[\d,]*(?:\.\d{1,2})?)/.exec(text))){amount=hit[1].replace(/,/g,'');const at=hit.index;text=text.slice(0,at)+' '.repeat(hit[0].length)+text.slice(at+hit[0].length);kept=kept.slice(0,at)+' '.repeat(hit[0].length)+kept.slice(at+hit[0].length)}
    const bill=has('bill');
    if(bill&&!amount&&(hit=find('(\\d[\\d,]{1,9}(?:\\.\\d{1,2})?)')))amount=hit[1].replace(/,/g,'');
    if(spent&&!amount&&(hit=find('(\\d[\\d,]{0,9}(?:\\.\\d{1,2})?)')))amount=hit[1].replace(/,/g,'');
    // Money between two people needs a word for it and a number. Which way it went is in the same words.
    let owed=null;if(!asked&&(amount||/\d/.test(text))&&(hit=find(W.owed))){owed=/borrow|lidh|liye|liya|લીધ|लिए|लिये|लिया/iu.test(hit[0])||/(?:^|\s)(?:pase ?thi|paase ?thi|પાસેથી)(?=\s)/iu.test(original)?'took':'lent';if(!amount&&(hit=find('(\\d[\\d,]{0,9}(?:\\.\\d{1,2})?)')))amount=hit[1].replace(/,/g,'')}
    if(!owed&&(due||take||gift&&!shop||got)&&(!day||day===today)&&!clock){const said=due||take||gift||got;owed=due||got&&said===got?'took':'lent';amount=said[2].replace(/,/g,'');kept=said[1].replace(/^(?:aaje|aaj|today|i|me|mare|મારે|मुझे) /iu,'')}
    if(handed){amount=(handed[1]||handed[3]).replace(/,/g,'');kept=handed[2]||original.replace(/^(?:(?:aaje|aaj|today|kale|kal|mane|mne|mujhe|આજે|મને|आज|मुझे) )+/iu,'').replace(/[\d૦-૯०-९,]+ ?/u,'').replace(/^(?:rs|rupees?|rupiya|rupaye|રૂપિયા|रुपये|रुपए) /iu,'');owed=null;day=null}
    if(shop){amount=gave[2].replace(/,/g,'');kept=gave[1]}
    if(worth){amount=worth[0].replace(/,/g,'');owed=null;kept=worth[1]}
    if(came&&!amount&&(hit=find('(\\d[\\d,]{0,9}(?:\\.\\d{1,2})?)')))amount=hit[1].replace(/,/g,'');
    const exam=/(?:^|[^\p{L}\p{M}])(?:exam|paper|test|pariksha|parixa|પરીક્ષા|પેપર|परीक्षा|पेपर)(?![\p{L}\p{M}])/iu.test(original)&&!/stud|prepar|taiyari|padh|revis|vanch|વાંચ|તૈયારી|पढ़|तैयारी|blood|result/iu.test(original);
    // A birthday belongs to a person, and comes back every year by itself.
    const born=!asked&&!kindWord&&!amount&&day&&/(?:^|[^\p{L}\p{M}])(?:birth ?day|janmdivas|janamdivas|janmadivas|janamdin|janmdin|જન્મદિવસ|જન્મ દિવસ|जन्मदिन|जन्म दिन)(?![\p{L}\p{M}])/iu.exec(original),whose=born&&original.slice(0,born.index+1).replace(/^(?:my|mara|mari|maro|મારા|મારી|મારો|मेरे|मेरी|मेरा) /iu,'').replace(/(?: (?:ne|ko)|ને| को)? (?:happy|હેપી|हैप्पी)\s*$/iu,'').replace(/(?:'s|’s| no| nu| na| ni| ka| ki| ke|નો|ના|ની|નું| का| की| के)?\s*$/iu,'').trim(),birthday=whose&&whose.length<=40&&!/\d/.test(whose)&&!/^(?:happy|wish|buy|gift|party)(?: |$)/iu.test(whose)&&!/(?:gift|party|cake|ભેટ|પાર્ટી|કેક|गिफ्ट|पार्टी|केक)/iu.test(original)?{name:whose,day:day.slice(5)}:null;
    // A katha from the 3rd to the 10th, told on the 5th, is going on now. It is not next year's.
    if(day&&!clock&&!asked){const span=new RegExp('(?<!\\d)(\\d{1,2}) ?(?:-|–|to|thi|se|થી|से) ?(\\d{1,2}) '+MONTH,'iu').exec(original),at=span&&MONTHS.findIndex(names=>new RegExp('^(?:'+names+')$','iu').test(span[3]))+1,on=n=>today.slice(0,4)+'-'+String(at).padStart(2,'0')+'-'+n.padStart(2,'0');if(at&&on(span[1])<=today&&on(span[2])>=today)day=today}
    // How a person feels is a page for themselves, never a thing to be ticked off.
    // These carry a whole evening in them, whatever else the line says. "At night" in them is no reminder.
    const low=!asked&&!kindWord&&!amount&&(!day||day<=today)&&!/\d/.test(text)&&/(?<![\p{L}\p{M}])(?:ekl[aiou] (?:padi|lag)|(?:thak|kantalo|tension|stress|bor|gabhraman|chinta|dar|bik|unghh?) (?:lag|laag|thay|aav|ho rah)|(?:bahu|khub|bohot|bahut|very|so|feeling) (?:thak\p{L}*|tired|sad|low|stressed|anxious|lonely|bored|udaas|dukhi)|(?:mood|man|mann|મૂડ|મન|मूड) (?:saras|saru|saro|thik|theek|fresh|સારો|ઠીક|ठीक|kharab|off|good|bad|achh?a|khush|udaas|સારો|સારું|ખરાબ|ઉદાસ|अच्छा|खराब|ख़राब|उदास)|(?:થાક|કંટાળો|ચિંતા|ટેન્શન|બીક) (?:લાગ|થાય)|(?:थकान|चिंता|टेंशन|डर) (?:लग|हो)|akela (?:lag|ho)|(?:man|mann) (?:nathi|nahi|nahin) (?:lag|tha|kar|hot|ho )|(?:kai|kashu|kuch|kuchh) (?:j )?(?:kari|kar) (?:sak\p{L}*|na sak\p{L}*|nahi[n]?) |(?:kai|kashu|kuch|kuchh) gamtu nathi|koi (?:mane |mujhe )?samaj\p{L}* (?:nathi|nahi|nahin)|(?:neend|nind|u+n?gh(?:at)?) (?:nahi|nahin|nathi) a|nobody understands me|cannot sleep|એકલ[\p{L}\p{M}]* (?:પડી|લાગ)|મન નથી (?:લાગ|થ)|કંઈ (?:જ )?કરી (?:શક|ન શક)[\p{L}\p{M}]* |કંઈ ગમતું નથી|કોઈ (?:મને )?સમજ[\p{L}\p{M}]* નથી|ઊંઘ નથી આવ|अकेला (?:लग|हो)|मन नहीं (?:लग|कर|हो)|कुछ नहीं कर पा|कोई (?:मुझे )?नहीं समझ|नींद नहीं आ)/iu.test(original);
    const worry=/(?<![\p{L}\p{M}])(?:nervous|scared|afraid|worried|anxious|stressed|chinta|tension|stress(?= (?:che|chhe|hai|thay|lage|ho|feel))|b[ie]+k lag\p{L}*|dar lag\p{L}*|gabh?ra\p{L}*|ચિંતા|ટેન્શન|બીક|ડર લાગ|ગભરા|चिंता|टेंशन|डर लग|घबरा)/iu.test(original),rested=!asked&&!kindWord&&!amount&&/^(?:(?:hu|me|i|main|maine|aaje|aaj|kale|kal|gai kale|last night|ra+te|ra+tre|mane|મને|હું|આજે|કાલે|રાત્રે|मैं|आज|कल|रात) |(?:ko|ને|को) )*(?:(?:khali|fakt|only|just|mand|ફક્ત|માંડ|सिर्फ|सिर्फ़) )?(?:\d{1,2}(?:\.\d)? (?:kalak|kallak|ghante|ghanta|hours?|hrs?|કલાક|घंटे|घंटा) (?:(?:ni |ki |ની |की )?(?:j )?(?:ungyo|ungyi|unghyo|unghyi|sut[oi]|sutyo|soya|soyi|slept|ungh|neend|nind|ઊંઘ્યો|ઊંઘી|ઊંઘ|ઉંઘ|સૂતો|સૂતી|सोया|सोई|नींद))|slept (?:for |only )*\d{1,2}(?:\.\d)? (?:hours?|hrs?))/iu.test(original),heavy=low||rested||!asked&&!kindWord&&!clock&&!amount&&(!day||day<=today)&&/(?<![\p{L}\p{M}])(?:(?:tension|chinta|stress|guilt(?:y)?|sharam|ટેન્શન|ચિંતા|શરમ|टेंशन|चिंता|शर्म) (?:che|chhe|thay (?:che|chhe)|lag[ei] (?:che|chhe)|hai|ho raha hai|છે|થાય છે|લાગે છે|है|हो रही है|हो रहा है)$|(?:i )?feel(?:ing)? guilty|(?:atkt|a\.?t\.?k\.?t|kt|back ?log) (?:aavi|aavyo|aavyu|aa gayi|lagi)(?: gai)?|(?:boli ?chali|bola ?chali|bolachali|બોલાચાલી) (?:thai|thay|ho)(?: gai| gayi)?|nathi kaa?m (?:kart[aiou]|kare)|kaa?m (?:j )?(?:nathi|nahi) (?:kart[aiou]|karta|karti))(?![\p{L}\p{M}])/iu.test(original)||worry&&!asked&&!kindWord&&!has('talk')&&!clock&&!amount&&!/\d/.test(text)&&/(?<![\p{L}\p{M}])(?:stress|tension|chinta|ટેન્શન|ચિંતા|टेंशन|चिंता) (?:che|chhe|hai|thay|lage|ho|થાય|છે|है|हो)/iu.test(original)||!asked&&!kindWord&&!has('talk')&&!clock&&!amount&&(!day||day<=today||worry)&&!/\d/.test(text)&&(/^(?:(?:aaje|aaj|today|mane|mujhe|i(?: am|.m| feel)?|આજે|મને|आज|मुझे) )*(?:(?:very|so|really|bahu|bahut|bov|khub|ખૂબ|બહુ|बहुत) )?(?:angry|furious|homesick|miss(?:ing)? (?:home|ma|ba|mummy|papa|dad|mom)|(?:ghar|gharni|mummy|ba|ma|papa)(?: (?:ni|ki))? yaad|ઘરની યાદ|घर की याद|guss[aoe]|radvu|rad(?:u|vanu)|rona|kantal[aoi]|ગુસ્સો|રડવું|કંટાળો|गुस्सा|ग़ुस्सा|रोना)(?: (?:aa?ve|aa|aa?vyo|aavyu|aaya|raha|rahi|rha|hai|che|chhe|today|આવે|આવ્યો|છે|आ|रहा|आया|है))*[.!]?$/iu.test(original)||/^(?:aaje |aaj |today |આજે |आज )?(?:i(?: am|.m| feel| was)|i(?= can.?t sleep| cannot sleep)|feeling|mood|mane|maru man|man|mera man|mujhe|મને|મારું મન|મન|મૂડ|मुझे|मेरा मन|मन|मूड|bahu|bahut|bov|ખૂબ|બહુ|बहुत)(?: .*)? ?(?:sad|low|lonely|alone|anxious|worried|stressed|tired|upset|exhausted|kharab|thaki gay[oiau]|thakela|udaas|udas|ekl[uo]|akela|chinta|tension|dar lag|b[ie]+k lag|gabh?ra[\p{L}]*|nervous|scared|afraid|બીક લાગ|ડર લાગ|ગભરા|डर लग|घबरा|nathi lagtu|nahi lag|(?:uu?n?gh|uundh|undh|neend|nind) (?:nathi|nahi|nahin) aa?|can.?t sleep|cannot sleep|ઊંઘ નથી|नींद नहीं|ખરાબ|થાકી ગય|ઉદાસ|એકલ|ચિંતા|ટેન્શન|ગમતું નથી|લાગતું નથી|खराब|ख़राब|थक गय|उदास|अकेल|चिंता|टेंशन|नहीं लग)/iu.test(original));
    // A month alone means its first day, for something to be done. What is over, felt or only planned is left as it was said.
    if(!day&&!spent&&!came&&!owed&&!clock&&!reading&&!heavy&&!danger&&!/^(?:plan|think|book|idea|[^ ]+ (?:told|said))(?: |$)/iu.test(original)&&(hit=find('(?:(?:in|by|next) )'+MONTH+'(?: (\\d{4}))?')||find(MONTH+'(?: (\\d{4}))? (?:ma|mein|sudhi|tak|માં|સુધી|में|तक)')||find('(?=[^ ]+માં)'+MONTH+'()')||find(MONTH+' (\\d{4})'))){
      const m=monthOf(hit[1]),y=+today.slice(0,4);if(hit[2])day=real(+hit[2],m,1);else if(m!==+today.slice(5,7))day=real(m<+today.slice(5,7)?y+1:y,m,1);if(day&&day<today)day=null;
    }
    const talk=has('talk'),meeting=has('meeting')||exam;
    const rhythm=typeof repeats==='number'?repeats:{daily:1,weekly:7,monthly:30,yearly:365}[repeats];
    // A good thing is kept only when the words say so, and never when they also ask for something or carry pain.
    const begun=/^(?:good(?: thing| moment)?|saru|sari (?:vaat|vat|kshan)|acch?a|acch?i baat|સારું|સારી (?:વાત|ક્ષણ)|अच्छा|अच्छी बात|अच्छा पल)\s*[:\-–]\s*(\S.*)$/iu.exec(original),felt=/^(?:aabhar|abhar|thank(?:s| you)|shukriya|dhanyavaad|dhanyavad|આભાર|शुक्रिया|धन्यवाद) (?!card|note|gift|letter|mail|message|msg)\S.{1,80}$/iu.test(original)||/^(?:i am |i'm |i feel |so |very |aaje |aje |aaj |આજે |आज )*(?:grateful|thankful|happy|glad) (?:for|that|because) \S|(?:^|[^\p{L}\p{M}])(?:maja aa?vi|majja aa?vi|maza aaya|saru lagyu|acch?a laga|khush thay(?:o|i|a)|મજા આવી|સારું લાગ્યું|ખુશી થઈ|मज़ा आया|मजा आया|अच्छा लगा|खुशी हुई)(?![\p{L}\p{M}])(?! (?:jaa?y|jaa?se|jashe|જાય|જશે))/iu.test(original)||
      /^(?:(?:it|today|yesterday|aaje|aaj|aajno|aaj ka|kale|kal|આજે|આજનો|કાલે|आज|आज का|कल) )*(?:was |had )?(?:a |such a |the )?(?:very |really |so |bahu |bahut |bov |khub |ખૂબ |બહુ |बहुत )?(?:good|great|lovely|nice|wonderful|beautiful|best|sar[aou]|saras|mast|acc?hh?[aio]|badhiya|સારો|સરસ|મસ્ત|अच्छा|बढ़िया) (?:day|divas|din|દિવસ|दिन)(?: (?:today|hato|gayo|rahyo|tha|gaya|raha|હતો|ગયો|રહ્યો|था|गया|रहा))?(?: (?:che|hai|છે|है))?(?: with .{1,60}?)?[.!]?$/iu.test(original)||
      /^(?:(?:aaj ka|aajno|aaje|aaj|maro|mera|આજનો|મારો|आज का|मेरा) )*(?:din|divas|દિવસ|दिन) (?:(?:bahu|bahut|bov|khub|kaafi|ખૂબ|બહુ|बहुत) )?(?:acc?hh?a|saro|saras|mast|best|badhiya|સારો|સરસ|મસ્ત|अच्छा|बढ़िया) ?(?:tha|gaya|raha|gayo|rahyo|hato|હતો|ગયો|રહ્યો|था|गया|रहा)?$/iu.test(original)||
      /^(?:(?:i|hu|main|aaje|aaj|today|હું|આજે|मैं|आज) )*(?:am |feel |feeling )?(?:so |very |really |bahu |bahut |bov |khub |ખૂબ |બહુ |बहुत )?(?:happy|khush|ખુશ|खुश|ख़ुश)(?: (?:today|chu|chhu|hu|hoon|hun|છું|हूँ|हूं))?[.!]?$/iu.test(original);
    // Joy already felt can only belong to the day before, though "kale" and "kal" also mean tomorrow.
    if((begun||felt)&&day===plus(today,1)&&/(?:^|[^\p{L}\p{M}])(?:kale|kaale|kal|કાલે|ગઈકાલે|कल)(?![\p{L}\p{M}])/iu.test(original))day=plus(today,-1);
    const glad=!danger&&!asked&&!kindWord&&!clock&&original.length<=280&&(!day||day<=today)&&!reading&&(begun?begun[1]:felt?original:null)||null;
    // Something a person told them. It is a story by itself only when it speaks of a time gone by; "Mummy told me that the milk is over" stays a thing to do.
    const heard=/^(?:my )?(.{1,60}?) (?:told me|used to tell me|used to say)(?: that)?[:,]? (?!to )(\S.*)$/iu.exec(original)||/^(.{1,60}?)(?: ?(?:e|ae)|એ| એ| ?ne|ने| ने) (?:mane |મને |mujhe |मुझे )?(?:kahyu|kahyun|kidhu|bataya|kaha|batai|કહ્યું|કીધું|बताया|कहा)(?: (?:hatu|હતું|tha|था))?(?: (?:ke|ki|કે|कि))?[:,]? (\S.*)$/iu.exec(original);
    const past=!!heard&&/(?:^|[^\p{L}\p{M}])(?:when (?:she|he|they|i) (?:was|were)|as a (?:child|girl|boy)|used to|years ago|in those days|long ago|hata|hati|hatu|hatun|nanpan(?: ma)?|bachpan(?: mein)?|tha|thi|હતા|હતાં|હતી|હતું|હતો|નાનપણમાં|था|थे|थी|थीं|बचपन)(?![\p{L}\p{M}])/iu.test(original);
    const told=heard&&!danger&&!asked&&!kindWord&&(past||!clock&&!amount&&(!day||day<=today))&&!/[\d?]/.test(heard[1])?{who:heard[1].trim().slice(0,80),words:heard[2][0].toLocaleUpperCase()+heard[2].slice(1)}:null;
    const aside=!danger&&!asked&&!kindWord&&!clock&&(!day||day<=today)&&!repeats?putAside(original.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966)):null;if(aside)amount=aside.amount;
    const wish=!danger&&!asked&&!kindWord&&!clock&&!repeats&&(!day||day>today)?toSave((day?kept:original).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/\s+/g,' ').replace(/ (?:by|until|till)$/iu,'').trim()):null;
    const night=!danger&&!asked&&!kindWord?asleep(original.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966),now):null;
    const lasts=!danger&&!asked&&!kindWord?usedUp(original):null;
    const ache=!danger&&!asked&&!kindWord&&(!clock||/(?:since (?:the )?morning|(?:savar|sawar|subah) ?(?:thi|se)|સવારથી|सुबह से)/iu.test(original)&&!/\d ?(?:vage|baje|am|pm|વાગ|बजे)/iu.test(original))&&!reading&&!spent&&!owed?hurts(original.replace(/ (?:no|ni|nu) (?=dukhav)/iu,' ').replace(/(?<![\p{L}\d])\d{1,2} ?(?:vaar|var|vakhat|times|baar|bar|વાર|વખત|बार) /iu,''),today):null;
    const comes=!danger&&!asked&&!kindWord?everyDay(original):null;
    let kind=kindWord||(ache?'ache':comes?'comer':lasts?'supply':night?'sleep':aside?'dream':birthday?'birthday':past&&told?'story':glad&&(begun||!amount)?'good':owed&&amount?'debt':reading?'reading':sits||months&&!clock||stored&&!clock||expires&&day?'thing':(came||handed)&&amount&&(!day||day<=today)?'came':spent&&amount&&(!day||day<=today)?'spent':heavy&&!danger?'page':bill&&(day||amount||repeats)&&!(!amount&&/(?<![\p{L}\p{M}])(?:pani|tanki|matl[uai]|kooler|cooler|hava|dol|પાણી|ટાંકી|કૂલર|पानी|टंकी|कूलर)(?![\p{L}\p{M}]).*(?:bhar[vn]|ભર|भर)/iu.test(original)&&!/(?<![\p{L}\p{M}])(?:bill|બિલ|बिल)(?![\p{L}\p{M}])/iu.test(original))?'bill':talk&&repeats&&!clock?'person':meets&&clock?'class':meeting&&clock?'meeting':clock||(asked&&day)?'reminder':original.length>140?'note':'task');
    // What has already happened is a line about the day, never something left to do. "Kale" can then only be yesterday.
    const unwell=/^(?:(?:aaje|aaj|mari|maru|maro|meri|my|mummy|papa|ba|dada|dadi|ni|ki|no|આજે|મારી|બા|ની|आज|मेरी|की) )*(?:tabiyat|tabiat|health|તબિયત|तबीयत|तबियत) (?:(?:bahu|bov|thodi|khub|બહુ|થોડી|बहुत) )?(?:saa?ri nathi|thik nathi|barabar nathi|kharab|bagdi|narm|theek nahi[n]?|thik nahi[n]?|acc?hi nahi[n]?|is (?:not good|bad)|સારી નથી|ઠીક નથી|ખરાબ|બગડી|ठीक नहीं|ख़राब|खराब)/iu.test(original)||/^(?:(?:maru|maro|mera|my|મારું|मेरा) )?(?:bp|sugar|બીપી|સુગર|बीपी|शुगर) (?:(?:bahu|bov|khub|બહુ|बहुत) )?(?:vadh\p{L}*|ghat\p{L}*|high|low|badh\p{L}*|વધી|ઘટી|बढ़|घट)(?: (?:gay[\p{L}]*|gai|che|hai|ગયું|ગઈ|છે|गया|गई|है))*[.!।]?$/iu.test(original);
    const dark=unwell||/^(?:(?:aaje|aaj|pachi|fari|આજે|ફરી|आज|फिर) )*(?:light|lights|power|current|vijli|bijli|લાઇટ|વીજળી|लाइट|बिजली)(?: (?:fari|pachi|ફરી|फिर(?: से)?))? (?:gai|gayi|gone|chali gai|chali gayi|jati rahi|ગઈ|જતી રહી|गई|चली गई)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.test(original);
    const sky=/^(?:(?:aaje|aaj|kale|kal|today|bahu|khub|bahut|bov|આજે|બહુ|ખૂબ|आज|बहुत|it is|it's|very|so) )*(?:varsad|varsaad|baarish|barish|thandi|thand|garmi|raining|hot|cold|વરસાદ|ઠંડી|ગરમી|बारिश|ठंड|गर्मी)(?: (?:pad[\p{L}]*|aavyo|ho rahi|today|પડે|પડ્યો|આવ્યો|हो रही))?(?: (?:che|chhe|hai|hato|hati|tha|thi|છે|હતો|હતી|है|थी))?[.!।]?$/iu.test(original),scored=/^\d{1,3}(?:\.\d+)? (?:marks? )?(?:out of|\/) ?\d{1,3}(?: in .{2,40})?[.!]?$|^\d{1,3} marks out of \d{1,3}(?: in .{2,40})?[.!]?$/iu.test(original),wentWell=/(?<![\p{L}\p{M}])(?:exam|paper|test|viva|interview|પેપર|પરીક્ષા|ટેસ્ટ|पेपर|परीक्षा|टेस्ट) (?:(?:bahu|bov|khub|bahut|બહુ|ખૂબ|बहुत) )?(?:sar[uoi]|saras|mast|kharab|thik|acc?hh?[aiu]|સારું|સારો|સારી|સરસ|ખરાબ|अच्छा|अच्छी|खराब) (?:gay[uoia]|gai|ગયું|ગયો|ગઈ|गया|गई)(?![\p{L}\p{M}])/iu.test(original);
    // "Yoga karyu aaje", "aaje kai khadhu nathi", "mummy na report aavi gaya": said of the day, not to be done. "Haju" and "baki" still wait.
    const state=kind==='task'&&!asked&&!danger&&!amount&&!repeats&&(!day||day<=today)&&!/(?<![\p{L}\p{M}])(?:haju|hju|hji|baki|bhadu|bill|homework|assignment|khovai|kho|bagdi|tuti|lost|હજુ|હજી|બાકી|अभी|बाकी)(?![\p{L}\p{M}])/iu.test(original)&&(/(?<![\p{L}\p{M}])(?:karyu|khadhu|ramya|chalya|bhanya|vanchyu|aavi gay[aou]|aavi gai|pahochi gay[aou]|pahochi gai|sojai gay[aou]|sojai gai|aa gay[aei]|pahunch gay[aei]|khaya|kiya|કર્યું|ખાધું|વાંચ્યું|આવી ગયા|આવી ગયો|આવી ગઈ|પહોંચી ગયા|પહોંચી ગયો|પહોંચી ગઈ|સોજાઈ ગયા|आ गए|आ गया|आ गई|पहुँच गया|पहुँच गई|पहुंच गया|पहुंच गई)(?: (?:che|chhe|hai|hain|છે|है|हैं))?(?: (?:aaje|aaj|nathi|nahi|nahin|આજે|નથી|आज|नहीं))?[.!।]?$/iu.test(original)||/(?<![\p{L}\p{M}])(?:bhukh|bhook|taras|unghh?|light|current|pani|paani|net|internet|network|ભૂખ|ઊંઘ|લાઇટ|પાણી|भूख|नींद|लाइट|पानी) (?:nathi|nahi|nahin|નથી|नहीं)(?: (?:lagti|lagtu|lag rahi|aavti|aavtu|aa raha|aa rahi|લાગતી|આવતી|આવતું|लग रही|आ रही|आ रहा))?(?: (?:che|hai|है))?[.!।]?$/iu.test(original)||/(?<![\p{L}\p{M}])(?:nathi|નથી) (?:javanu|જવાનું)[.!]?$|^(?:aaje |aaj )?overtime \d{1,2} (?:kalak|hours?|ghante)[.!]?$|^(?:doctor|dr\.? ?[\p{L}]+|ડૉક્ટર|ડોક્ટર|डॉक्टर)(?: saheb| sahib)?(?: (?:e|ne)|એ| ने) .+ (?:kahyu|kidhu|kaha|કહ્યું|કીધું|कहा)(?: (?:che|hai|છે|है))?[.!।]?$/iu.test(original));
    const mine=/^(?:(?:today |it is |it's |it’s )+my birthday(?: today)?|(?:aaje|aaj) (?:maro|mera) (?:janmdivas|janamdivas|birthday|janamdin|janmdin)(?: (?:che|hai))?|આજે મારો જન્મદિવસ(?: છે)?|आज मेरा जन्मदिन(?: है)?)[.!।]?$/iu.test(original),dosed=/^(?:i )?(?:just )?(?:took|had|have taken) (?:my |the )?(?:pills?|medicines?|tablets?|insulin|meds|dose)(?: (?:today|now|already))?[.!]?$/iu.test(original),rose=/^(?:i )?(?:woke|got) up at \d{1,2}(?::\d\d)?(?: ?am)?(?: today)?[.!]?$/iu.test(original);
    // Someone who did not come today is a line about the day.
    const missing=kind==='task'&&!asked&&!danger&&new RegExp('(?<![\\p{L}\\p{M}])'+HELPER+'(?![\\p{L}\\p{M}]).* (?:nathi|nahi|nahin|nai|નથી|नहीं) (?:aa?v\\p{L}+|aay[aei]|આવ[\\p{L}\\p{M}]+|आ[\\p{L}\\p{M}]+)[.!।]?$|(?:maid|cook|driver|milkman|nurse) (?:did not|didn.?t) come','iu').test(original);
    const worn=/^(?:(?:mane|mne|mujhe|aaje|aaj|i am|i'm|i feel|મને|આજે|मुझे|आज) )*(?:(?:bov|bahu|bahut|khub|so|very|બહુ|ખૂબ|बहुत) )*(?:dar+|bik|beek|tension|chinta|gabhraman|ghabrahat|scared|nervous|anxious|worried|ડર|બીક|ટેન્શન|ચિંતા|ગભરામણ|डर|टेंशन|चिंता|घबराहट)(?: (?:lage|laage|thay|lag raha|lagta|ho rahi|ho raha|che|chhe|hai|today|લાગે|થાય|છે|लग रहा|लगता|हो रही|हो रहा|है))*[.!।]?$/iu.test(original)||/^(?:(?:aaje|aaj|hu|bahu|bov|khub|main|today|i am|i'm|so|very|આજે|હું|બહુ|ખૂબ|आज|मैं|बहुत) )*(?:thakel[aiou]|thaki gay[aiou]|thaki gai|thak gay[aei]|thaka hua|thaki hui|tired|exhausted|થાકેલ[ોીુંા]+|થાકી ગય[ોા]|થાકી ગઈ|थक गया|थक गई|थका हुआ|थकी हुई)(?: (?:chu|chhu|hu|hoon|today|aaje|છું|हूँ|हूं))*[.!।]?$/iu.test(original),
      // The car was serviced last month, and nobody is at home today. Neither is work to do.
      given=!asked&&!/\?/.test(original)&&/^(?:(?:aaje|aaj|hamna|abhi|me|maine|i|આજે|હમણાં|મેં|आज|अभी|मैंने) )*(?:gave )?(?:\p{L}|\p{M}|[ .'])*?(?:dava|dawa|dawai|goli|medicines?|tablets?|injection|દવા|ગોળી|ઇન્જેક્શન|दवा|दवाई|गोली) (?:(?:aapi|apavi|apaavi|pivdavi|khavdavi|de|lagavi|lagavyu)(?: (?:didhi|di|didhu))?|di|આપી|આપી દીધી|અપાવી|પીવડાવી|दी|दे दी|दिलाई)[.!।]?$/iu.test(original),
      unwilling=/^(?:(?:aaje|aaj|today|mare|mane|mujhe|i|આજે|મારે|आज|मुझे) )+(?:kai|kaai|kuch|kaam|kam|anything|કંઈ|કામ|कुछ|काम)(?: (?:j|પણ|pn|pan|bhi))? ?(?:nathi|nahi|નથી|नहीं) (?:karvu|karvanu man|karna|કરવું|करना)(?: (?:aaje|hai|है))?[.!।]?$|^i (?:do not|don't|dont) (?:want to|feel like) (?:work|working|do anything|doing anything|study|studying)(?: today)?[.!]?$/iu.test(original),
      advised=/^(?:(?:aaje|aaj|today|આજે|आज) )?(?:the )?(?:doctor|dr\.? ?[\p{L}]*|vaidya|ડૉક્ટર|ડોક્ટર|डॉक्टर)(?: ?(?:e|ne|એ|ે|ને|ने))? (?:mane |mne |mujhe |me )?(?:kahyu|kidhu|kaha|bolya|said|told|કહ્યું|કીધું|कहा)(?= ).{4,}$/iu.test(original),
      over=/(?:^| )(?:last (?:week|month|year)|gay[aei] (?:mahine|athvadiye|varshe|varse)|pichhle (?:mahine|hafte|saal)|ગયા (?:મહિને|અઠવાડિયે|વર્ષે)|पिछले (?:महीने|हफ़्ते|हफ्ते|साल))(?: [\p{L}\p{M}]+){0,5} (?:kar[ai]v[iy][aou]?|karavi|kary[aou]|kari|lidh[aiou]|gay[aou]|gaya ta|karvayi|karvaya|kiya|ki|કરાવી|કરાવ્યું|કર્યું|કરી|લીધું|करवाई|करवाया|किया)[.!।]?$/iu.test(original),
      alone=/(?:^|[^\p{L}])(?:ghar ?(?:ma|e|mein|pe|par)|at home|ઘરમાં|ઘરે|घर (?:में|पर))(?: .{0,20})? ?(?:koi (?:nathi|nahi|nai)(?: hai)?|કોઈ નથી|कोई नहीं(?: है)?)[.!।]?$|^(?:nobody|no one) is (?:at )?home(?: today)?[.!]?$/iu.test(original),
      fitted=/(?<![\p{L}\p{M}])(?:bottle|batlo|baatlo|cylinder|battery|bulb|બાટલો|બોટલ|બલ્બ|सिलेंडर|बल्ब)(?: (?:aaje|aaj|kale|આજે|आज))? (?:lagavy[aou]|lagavi didh[aiou]|chadhavy[aou]|lagaya|laga diya|લગાવ્યો|ચડાવ્યો|लगाया|लगा दिया)[.!।]?$/iu.test(original),
      feverish=/^[\p{L}\p{M} ]{2,30}(?: (?:ne|ko)|ને| को) (?:9[89]|10[0-5])(?:\.\d)? (?:tav|taav|fever|bukhaa?r|તાવ|बुख़?ार)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.test(original),
    // Money out of the machine is still their own money. It is not spent, and nothing is left to do.
      drawn=!asked&&/^(?:(?:i|today|aaje|aaj|આજે|आज) )*(?:atm|bank|એટીએમ|એટીએમમાંથી|બેંકમાંથી|एटीएम)(?: ?(?:ma ?thi|mathi|se|માંથી)| से)? (?:₹ ?|rs\.? ?)?\d[\d,]*(?: (?:rs|rupees|rupiya|રૂપિયા|रुपये))? (?:upadya|upaadya|kadhya|kaadhya|nikal[ey]|nikale|ઉપાડ્યા|કાઢ્યા|निकाले)[.!।]?$|^(?:i )?(?:withdrew|took out) (?:₹ ?|rs\.? ?)?\d[\d,]*(?: from (?:the )?(?:atm|bank))?[.!]?$/iu.test(original);
    const happened=drawn||missing||worn||over||given||unwilling||advised||alone||fitted||feverish||strength||state||mine||dosed||rose||dark||sky||scored||wentWell||/^(?:(?:aaje|aaj|kale|kal|ra?a?te|last night) )*(?:(?:khara?b|saru|bura|accha|ek|bad) )*(?:sapn[aou]|sapnu|swapna|(?:a|bad|had|saw|my|nice) dream|dream(?:t|ed)?(?= (?:about|that|ma|aa?v))|સપનું|સપનામાં|सपना|सपने) /iu.test(original)||/(?<![\p{L}\p{M}])(?:sharu|chalu|shuru|start) (?:kari|karyu|karyo|karya|kiya|ki|kar di|kar diya)[.!]?$|(?:શરૂ|ચાલુ) (?:કરી|કર્યું|કર્યો)[.!]?$|शुरू (?:किया|की|कर दी|कर दिया)[.!।]?$/iu.test(original)||/^(?:mar[aio] |mer[aei] )?[\p{L}\p{M}]{2,}(?: (?:ne|ko)|ને| को) (?:tav|taav|bukhar|sardi|khansi|udharas|ulti|zada|તાવ|શરદી|ઉધરસ|ઊલટી|बुख़?ार|सर्दी|खाँसी|उल्टी)(?: (?:che|chhe|hai|aavyo|thai|છે|है))*[.!।]?$/iu.test(original)||!danger&&!asked&&!repeats&&['task','reminder','meeting'].includes(kind)&&(!day||day<=plus(today,2))&&!/(?:^| )(?:khatam|khatm|puru|pura|puro|khali|over|haju|hju|હજુ|હજી|kho|khovai|light|lights|bagdi|tuti|lost|खो|ખોવાઈ|ખતમ|પૂરું|ખાલી|खत्म|ख़त्म|खाली)(?= |$)/iu.test(original)&&
      (/^(?:(?:today|yesterday|finally) )?had (?!to |better )/iu.test(original)||/(?<![\p{L}\p{M}])(?:goli|golio|dava|davao|dawa|dawai|tablets?|insulin|ગોળી|ગોળીઓ|દવા|દવાઓ|गोली|दवा|दवाई)(?: .{1,12})? (?:lidh[aiou]|lai lidh[aiou]|kha?dh[aiou]|pidh[aiou]|le li|kha li|lithi|લીધી|લઈ લીધી|ખાધી|પીધી|ले ली|ली|खा ली|li|le lidhi|खाई)(?: (?:che|chhe|hai|છે|है))?[.!।]?$/iu.test(original)||/(?<![\p{L}\p{M}])(?:bhuli gay[aiou]|bhuli gai|bhul gay[aie]|ભૂલી ગયો|ભૂલી ગઈ|ભૂલી ગયા|भूल गया|भूल गई|i forgot)(?![\p{L}\p{M}])/iu.test(original)||/^(?:(?:today|yesterday|finally) )?(?:(?:i|we) (?:read|made|did|had|got|went|met|[a-z]+ed|ran|drank|saw|wrote|learnt|swam|won|lost|slept|woke)|studied|walked|ran|drank|went|met|saw|played|learned|learnt|wrote|cooked|visited|watched|swam|exercised|meditated)(?= )/iu.test(original)||/^\d+(?:\.\d+)? [a-z]+ (?:studied|walked|ran|drank|played|slept|exercised)(?= |$)/iu.test(original)||
      /(?:^| )(?:marks?|results?) aa?vy[ua] .{1,12}$/iu.test(original)||new RegExp('(?:^| )(?:(?:exam|paper|test|viva|interview|pariksha|parixa|પરીક્ષા|પેપર|ટેસ્ટ|परीक्षा|पेपर|टेस्ट)(?: .{1,20})? (?:saru|saro|sari|saras|mast|kharab|thik|theek|acc?hh?[aiu]|bura|સારું|સારી|સારો|સરસ|ખરાબ|अच्छा|अच्छी|खराब|ख़राब) (?:gay[aiou]|gai|rahyu|rahyo|rahi|hua|hui|ગયું|ગઈ|ગયો|રહ્યું|રહી|गया|गई|हुआ|हुई)|(?:exam|paper|test|viva|interview) went (?:well|badly|bad|ok|okay|fine|great)|saa?f kar(?:i|yu|yo|ya)|dhoy[aou]|dhoi (?:nakhy|lidh|didh)[aiou]|badl(?:y|avy)[aou]|pani (?:a?apy[aou]|a?api didh[aiou])|સાફ (?:કરી|કર્યું|કર્યો|કર્યા)|ધોયા|ધોયું|ધોયો|ધોઈ નાખ્યા|બદલ્યું|બદલ્યો|પાણી આપ્યું|(?:साफ़|साफ) (?:किया|की|किए)|धोए|धोया|bhany[ao]|vanch(?:yu|yo|ya)|chaly[ao]|dod[iy]?y[ao]|pidh[ua]|ramy[ao]|joyu|joyi|sikhy[aou]|lakhyu|malyo|malya|kary[uoa]|thay[uo]|sut[ao]|suti|uthy[ao]|hat[uoia]|(?:marks?|result|percent|%)(?: .{1,12})? aa?vy[ua]|(?<![iI] )gay[ao]|(?<![iI] )gai|padha|padhi|chala|dauda|piya|mila|dekha|seekha|kiya|hua|soya|ભણ્યો|ભણ્યા|વાંચ્યું|ચાલ્યો|ચાલ્યા|દોડ્યો|પીધું|રમ્યો|રમ્યા|જોયું|શીખ્યો|લખ્યું|મળ્યો|મળ્યા|કર્યું|કર્યો|થયું|સૂતો|ઊઠ્યો|હતો|હતી|હતું|હતા|(?<!ઈ )ગયો|(?<!ઈ )ગયા|पढ़ा|चला|दौड़ा|पिया|मिला|देखा|सीखा|लिखा|खेला|किया|हुआ|सोया|था|थी|थे)(?: (?:che|chhe|hat[uoia]|hai|tha|thi|છે|હતો|હતી|હતું|હતા|है|था|थी|थे))?[.!।]?$','iu').test(original));
    if(low&&kind==='page')clock=null;
    if(heavy&&kind==='page'&&day>today)day=null;
    // "Ghana divas thi kaka sathe vaat nathi thai": someone who has gone quiet belongs among the people to keep near.
    const quiet=!danger&&!asked&&!kindWord&&!clock?(new RegExp('^(?:(?:ghan[aiou]|bahu|khub|ketlay|kai|kafi|bahut|ઘણા|કેટલાય|બહુ|कई|बहुत|काफ़ी|काफी) (?:divas|time|samay|vakhat|din|દિવસ|સમય|વખત|दिन|समय)(?: ?(?:thi|se|થી)| से)?(?: (?:thaya|thai gaya|ho gaye|થયા|થઈ ગયા|हो गए))? )?(.{2,40}?)(?: ?(?:sathe|saathe|સાથે)| (?:jode|se|જોડે|से)) (?:(?:ghan[aiou] (?:divas|time) ?thi|ઘણા (?:દિવસ|સમય)થી) )?(?:vaat|vat|baat|વાત|बात) (?:nathi|nahi|nahin|નથી|नहीं) (?:thai|thayi|kari|hui|huyi|ki|થઈ|થઇ|કરી|हुई|की)(?: (?:che|hai|है))?[.!।]?$','iu').exec(original)||/^(?:i )?(?:haven.?t|have not) (?:talked|spoken) (?:to|with) (.{2,40}?) (?:in|for) (?:a while|ages|a long time|(?:many |so many |a few )?(?:days|weeks|months))[.!]?$/iu.exec(original)):null;
    if(quiet&&['task','person','page'].includes(kind)){kind='person';kept=quiet[1].replace(/^(?:my|mara|mari|maro|મારા|મારી|मेरे|मेरी) /iu,'');day=null}
    // What comes round again is never a task that ends with one tick. The house keeps it, a daily thing is a moon,
    // and a medicine without a time asks for the time.
    let days=null;
    // A tablet "in the morning" is for every morning, unless a day was named.
    if(kind==='reminder'&&!repeats&&!asked&&DOSE.test(original)&&PARTS.test(original)&&!NOT_DOSE.test(original))repeats='daily';
    if(kind==='task'&&!asked&&!amount&&repeats==='monthly'&&!/\d ?(?:kg|kilo|l|litre|liter|km|minute|min|hour|times?|var|page)/iu.test(original)){const sum=/(?:^| )(\d{3,6})(?= |$)/.exec(text);if(sum&&/\p{L}{2}/u.test(original)){amount=sum[1];kept=kept.replace(sum[1],' ');kind='bill';day=day||monthsOn(0)}}
    if(kind==='task'&&!asked&&!danger&&!meeting&&repeats&&!clock){
      const weekly=repeats==='weekly'||repeats===7,own=/(?<![\p{L}\p{M}])(?:stud(?:y|ies)|revis\p{L}*|padh\p{L}*|vanch\p{L}*|read|exercise|kasrat|yoga|gym|walk|chalva|meditat\p{L}*|dhyan|journal|practi[cs]e|riyaz|ભણ[\p{L}\p{M}]*|વાંચ[\p{L}\p{M}]*|કસરત|યોગ|ધ્યાન|ચાલવા|पढ़[\p{L}\p{M}]*|कसरत|योग|ध्यान|टहल[\p{L}\p{M}]*)(?![\p{L}\p{M}])/iu.test(original);
      if(/(?<![\p{L}\p{M}])(?:goli|golio|dava|dawa|dawai|medicines?|tablets?|insulin|syrup|tip[ae]?|drops?|ગોળી|ગોળીઓ|દવા|ઇન્સ્યુલિન|ટીપાં|गोली|दवा|दवाई|इंसुलिन)(?![\p{L}\p{M}])/iu.test(original)&&(repeats==='daily'||repeats===1))kind='reminder';
      else if(repeats==='daily'||repeats===1||weekly&&own&&!day)kind='habit';
      else{kind='thing';if(repeats==='monthly')months=1;else if(repeats==='yearly')months=12;else if(rhythm<=365)days=rhythm;else kind='task';
        if(!day&&days)day=plus(today,days);
        if(!day&&months)day=monthsOn(months)}
    }
    // Words like these are never a task or an alarm with a title. They stay on a page only the person can read.
    if(danger){kind='page';clock=null;if(day>today)day=null}
    if(urgent&&['task','note','habit'].includes(kind))kind='page';
    if(trouble&&kind!=='ache'){kind='page';clock=null;if(day>today)day=null}
    if(happened){kind='page';if(day>today)day=plus(today,-1);clock=null}
    if(ache){clock=null;day=null}
    if(hers&&!clock&&!asked)kind='note';
    // What people say in passing: money already paid, what is still owed to a shop, where the car stands, someone who is upset.
    // The exam is the day, nothing read is the weight. What is being said is the weight.
    if(kind==='task'&&!asked&&!clock&&/(?:exam|paper|test|syllabus|પરીક્ષા|પેપર|परीक्षा|पेपर)/iu.test(original)&&/(?:(?:kai|kasu|kuch|kashu) (?:j |bhi )?(?:vanchyu|taiyari|padh[aiu]+|nathi|nahi)|not studied|haven(?:'|’)?t studied|કંઈ (?:જ )?વાંચ્યું નથી|कुछ (?:भी )?नहीं पढ़ा)/iu.test(original)){kind='page';day=null}
    if(['task','page','bill','note'].includes(kind)&&!asked&&!kindWord&&!danger&&!urgent&&!repeats&&!clock&&(!day||day<=today)){
      const line=original.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[.!।]+$/u,'').replace(/^(?:(?:aaje|aje|aaj|today|me|mein|maine|i|આજે|મેં|आज|मैंने) )+/iu,''),sum='(?:₹|rs\\.? ?)?(\\d{2,6})(?: ?(?:rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?',be='(?: (?:che|chhe|hai|hain|છે|है|हैं))?$',at=pattern=>new RegExp('^'+pattern+be,'iu').exec(line);let hit;
      const paid='(?:aa?py[aou]|aa?pi didh[aiou]|bhary[aou]|bhari didh[aiou]|bharai gay[aiou]|bharai gai|chukavy[aou]|chukavi didh[aiou]|diy[ae]|de diy[ae]|bhar diy[ae]|bhare|આપ્ય[ાું]+|આપી દીધ[ાીું]+|ભર્ય[ાું]+|ભરી દીધ[ાીું]+|ભરાઈ ગ[\\p{L}\\p{M}]+|ચૂકવ્ય[ાું]+|दिए|दिये|दिया|दे दिए|भरे|भर दिए|भर दी|भर दिया)';
      if(hit=at('([^\\d,;]{2,30}?) (?:e|ae|ne) '+sum+' (?:pa+chh?a|wapas|vapas|vaapas) (?:aa?py[aou]|aa?pi didh[aiou]|didh[aiou]|kary[aou]|diye|kiye|de diye|kar diye)')||at('([^\\d,;]{2,30}?)(?: ?એ| ने) '+sum+' (?:પાછા|પરત|वापस) (?:આપ્યા|કર્યા|दिए|दिये|किए)')){kind='came';amount=hit[2];kept=hit[1]}
      else if(hit=at('([^\\d,;]{2,30}?)(?: (?:na|no|nu|ka|ke)|ના| ના| के| का) '+sum+' (?:aapvana )?(?:ba+ki|બાકી|बाकी|बाक़ी)')){kind='debt';owed='took';amount=hit[2];kept=hit[1]}
      else if((hit=at('([^\\d,;]{3,40}?) '+sum+' '+paid))&&!/(?:^| )(?:e|ae|ne|ko|ને|એ|को|ने)$|[એને]$/iu.test(hit[1])){kind='spent';amount=hit[2];kept=hit[1]}
      else if(hit=at(sum+' (?:nu|no|ni|na|ka|ki|ke|નું|નો|ની|ના|का|की|के) ([^\\d,;]{2,40}?) (?:dalva(?:ya|yi|yu)|dala|purav(?:yu|yo|ya)|bharav(?:yu|yo|ya)|karav(?:yu|yo|ya)|karaya|lidh[aiou]|khadh[aiou]|liya|li|kharid[aiey]\\p{L}*|પુરાવ્યું|ભરાવ્યું|કરાવ્યું|લીધ[ાીું]+|ખાધ[ાીું]+|डलवाया|भरवाया|करवाया|लिया|ली|ख़?रीदा|ख़?रीदा|खाया)')){kind='spent';amount=hit[1];kept=hit[2]}
      else if(hit=/^([^\d]{0,20}?(?:recharge|રિચાર્જ|रिचार्ज))(?= |$).*?(?:kary[aou]|karav[\p{L}]+|kiya|karaya|done|કર્યું|કરાવ્યું|किया|कराया|करवाया)(?= |$)/iu.exec(line),hit&&(hit=[hit[1],[...line.matchAll(/(?<![\d.])\d{2,5}(?![\d.]| ?(?:divas|day|din|gb|mahin|month|દિવસ|મહિના|दिन|महीने))/giu)].at(-1)?.[0]])&&hit[1]){kind='spent';amount=hit[1];kept=hit[0]}
      else if(kind!=='bill'&&!amount&&(hit=/^((?:mari |my |the |મારી |मेरी )?(?:gadi|gaadi|car|bike|scooter|scooty|activa|cycle|ગાડી|કાર|બાઇક|સાઇકલ|ગાડી|गाड़ी|कार|बाइक|साइकिल)) (?!ne |ko |to |ને )(.{2,60}?) (?:park (?:kari|karyu|karyo|ki|kiya|kar di)|parked|પાર્ક કરી|પાર્ક કર્યું|पार्क की|पार्क किया)(?: (?:che|chhe|hai|છે|है))?$/iu.exec(line)||/^(?:i )?parked ((?:the |my )?(?:car|bike|scooter|cycle)) (?:at |in |on |near )?(.{2,60})$/iu.exec(line)||/^((?!.*(?:^| )(?:time|samay|paisa|money|kaam|school|station|ghar|સમય|પૈસા|समय|पैसे)(?: |$))[^\d,;]{2,40}?) ((?!(?:have|bahu|ekdam|ghar|sav|aaju|khub|હવે|બહુ|अब|बहुत) )[^\d\s]{2,20}(?: pase| paase| ke paas| પાસે| के पास)) (?:che|chhe|hai|છે|है)$/iu.exec(line))){kind='thing';kept=hit[1].replace(/^(?:the|my|mari|મારી|मेरी) /iu,'');place=hit[2].slice(0,120)}
      else if(/(?<![\p{L}\p{M}])(?:gussa|gusse|naa?ra+j|angry|upset|ગુસ્સ[\p{M}]*|નારાજ|गुस्सा|गुस्से|नाराज|नाराज़)(?![\p{L}\p{M}])/iu.test(line)&&/(?<![\p{L}\p{M}])(?:mar[ai]|mane|mujhse|mujh|me|મારા|મારી|મારાથી|મારાથી|મને|मुझसे|मुझ)(?![\p{L}\p{M}])/iu.test(line))kind='page';
      else if(kind==='task'&&(/(?:^| )(?:miss (?:karu|kari|kar r\p{L}+|karta|karti|kar raha|kar rahi)|(?:mari pase )?paisa (?:nathi|nahi|khatam))(?: (?:chu|chhu|hu|hoon|hun|che|hai|hain))*$/iu.test(line)||/^(?:hu )?i? ?miss (?:you|my |him|her|ba|dada|dadi|mummy|papa|mom|dad|home$)/iu.test(line)||/(?:યાદ આવે છે|પૈસા નથી|याद आ रही है|याद आती है|पैसे नहीं(?: हैं)?)$/u.test(line)))kind='page';
      // What happened to someone, or what has not come yet, is told. It is not asked of them.
      else if(kind==='task'&&(/(?:^| )(?:yaad aa?ve (?:che|chhe)|yaad aa (?:rahi|raha) hai|(?:karvanu |kai )?man nathi(?: (?:lagtu|thatu))?|man nahi (?:hai|lag raha|lagta)|don(?:'|’)?t feel like (?:doing )?anything|(?:bus|train|class|lecture) (?:chuki gay[oaiu]+|chh?oot gay[ai])|missed (?:the|my) (?:bus|train|class))(?: (?:che|chhe|hai))?$/iu.test(line)||/(?:મન નથી|(?:બસ|ટ્રેન|ક્લાસ) ચૂકી ગય[ોી]|मन नहीं(?: है)?|(?:बस|ट्रेन|क्लास) छूट गई)(?: છે)?$/u.test(line)))kind='page';
      else if(kind==='task'&&/^(?:bank|account|khata|mari pase|mere paas|bank account|બેંક|ખાતા|મારી પાસે|बैंक|खाते|मेरे पास)(?: ?ma| mein|માં| में)? (?:₹ ?)?\d{3,8}(?: ?(?:rs|rupees|rupiya|રૂપિયા|रुपये))?$/iu.test(line.replace(/ (?:che|chhe|hai|hain|છે|है|हैं)$/iu,'')))kind='note';
      // "Ravi e 200 aapya", "200 rs Ravi e aapya": it came from someone. "Mara 300 Ravi pase che": it is still with them.
      else if((hit=at('([^\\d,;]{2,30}?)(?: (?:e|ae)|એ| એ| ने| ne mane| ने मुझे) '+sum+' (?:mane |મને |मुझे )?(?:aa?py[aou]|diy[ae]|diye|આપ્યા|दिए|दिये)'))||(hit=at(sum+' ([^\\d,;]{2,30}?)(?: (?:e|ae)|એ| એ| ने) (?:mane |મને |मुझे )?(?:aa?py[aou]|diy[ae]|diye|આપ્યા|दिए|दिये)'))&&(hit=[hit[0],hit[2],hit[1]])){kind='came';amount=hit[2];kept=hit[1]}
      else if(hit=at('(?:mara|mera|mere|મારા|मेरे) '+sum+' ([^\\d,;]{2,30}?)(?: (?:pase|paase|ke paas)|પાસે| પાસે| के पास)'))return {...parse(hit[2]+' ne '+hit[1]+' aapya',now),text:whole};
      // "5 litre petrol 550" and "doodh 64 x 2".
      else if(hit=at('\\d{1,3}(?:\\.\\d+)? ?(?:litres?|liters?|ltr|kg|kilo|gm|gram|packets?|dozen|લિટર|કિલો|પેકેટ|ડઝન|लीटर|किलो|पैकेट|दर्जन) ([^\\d,;]{2,30}?) '+sum)){kind='spent';amount=hit[2];kept=hit[1]}
      else if(hit=at('([^\\d,;]{2,30}?) '+sum+' ?[x×*] ?(\\d{1,2})')){kind='spent';amount=String(Number(hit[2])*Number(hit[3]));kept=hit[1]}
      // News, a mark and a day without something are lines about the day.
      else if(kind==='task'&&/^(?:(?:mari |maru |meri )?(?:job|nokri|admission|visa|loan|seat|નોકરી|एडमिशन|नौकरी) (?:mali gay?[iou]|mali gai|thai gay?[iou]|lagi gai|lag gai|mil gay[ai]|મળી ગઈ|લાગી ગઈ|मिल गई|लग गई)|(?:result|પરિણામ|रिज़ल्ट) (?:first class|distinction|pass|fail|saru|saras)|.{2,30} (?:ma|in|માં|में) \d{1,3} ?\/ ?\d{1,3}|no [a-z]+ \d{1,3} (?:divas|days?|din)(?: (?:thaya|done|ho gaye))?|(?:cigarette|sigaret|bidi|daru|dru|tamaku|gutkha|mava|smoking) (?:nathi |nahi )(?:pidh[iou]|khadh[iou]|pi|kha[iy]))(?: (?:che|hai|aaje|aaj))*$/iu.test(line))kind='page';
      else if(kind==='task'&&/^(?:my |mari |maru |meri |mera )?(?:height|uncha+i|ઊંચાઈ|लंबाई) (?:is )?\d{2,3}(?: ?cm)?$/iu.test(line))kind='note';
      // What the shop took, and what was sold.
      else if(!amount&&(hit=at('(?:(?:no|na|નો|ના|का|की) )?((?:vakro|vakaro|galla?o|dukan(?: no| ni)? vakro|sales?|dhando|વકરો|ગલ્લો|ધંધો|बिक्री|ग़ल्ला|गल्ला)(?: (?:thayo|thayu|aavyo|થયો|હતો|हुई))?) '+sum+'(?: (?:thayo|thayu|aavyo|થયો|થયું|हुई|हुआ))?')||at('([^\\d,;]{2,40}? (?:vechi|vechy[aou]|vechay[aou]|sold|becha|bechi|beche|વેચી|વેચ્યું|વેચ્યો|વેચ્યા|વેચાયું|बेचा|बेची|बेचे))(?: for)? '+sum))){kind='came';amount=hit[2];kept=hit[1]}
      // "500 no note Riya ne aapyo" and "gave 200 to the maid": money that left the pocket.
      else if(hit=at(sum+' (?:(?:nu|no|ni|na|ka|ki|ke|નું|નો|ની|ના|का|की|के) (?:note|not|નોટ|नोट) )?([^\\d,;]{2,40}?)(?: ne| ko|ને| ને| को) '+paid)){return {...parse(hit[2]+' ne '+hit[1]+' aapya',now),text:whole}}
      else if(hit=/^(?:i )?(?:gave|paid|sent) (?:₹|rs\.? ?)?(\d{2,6}) to (?:the |my )?([^\d,;]{2,40})$/iu.exec(line)){if(/(?:^| )(?:maid|cook|driver|watchman|guard|gardener|sweeper|cleaner|milkman|plumber|electrician|carpenter|mechanic|barber|tailor|teacher|tutor|school|college|shop|temple|mandir|church|mosque|charity|beggar|ngo|landlord)$/iu.test(hit[2])){kind='spent';amount=hit[1];kept=hit[2]}else return {...parse(hit[2]+' ne '+hit[1]+' aapya',now),text:whole}}
      // A walk taken and a short night are lines about the day.
      else if(kind==='task'&&/(?:^| )(?:\d+(?:\.\d+)? ?(?:min|minutes?|kalak|hours?|ghante|km|મિનિટ|કલાક|घंटे|मिनट|किमी) (?:j |hi |જ |ही )?(?:(?:un?gh|neend|nind|ઊંઘ|नींद) (?:aa?vi|aa?yi|aai|આવી|आई)|kari|karyu|karyo|કરી|કર્યું|કર્યો|की|किया))$/iu.test(line))kind='page';
      // Marks of a child, money put in the bank and a house without light are news of the day.
      else if(['task','reminder'].includes(kind)&&/(?:^| )(?:result|parinam|પરિણામ|रिज़ल्ट|रिजल्ट|परिणाम) (?:aavyu|aavyo|aavi gayu|aaya|aa gaya|came|આવ્યું|આવી ગયું|आया|आ गया)(?: .{1,20})?$|(?:bank|khata|account|બેંક|ખાતા|बैंक|खाते) ?(?:ma|mein|માં|में) .{0,20}(?:jama|nakhy|bhary|જમા|ભર્ય|जमा)[^ ]*(?: (?:kary[aou]|karavy[aou]|kiye|kiya|karaye|કર્ય[\p{M}]+|કરાવ્ય[\p{M}]+|किए|कराए))?$|^(?:light|bijli|lights|paani|pani|net|internet|wifi|વીજળી|લાઇટ|પાણી|बिजली|पानी) (?:nathi|nahi|nahin|નથી|नहीं)(?: (?:aavti|aavtu|aavi|hai|che|aa raha|aa rahi|આવતી|આવતું|है|आ रहा|आ रही))?(?: .{0,16}(?:thi|se|થી|से))?$/iu.test(original)){kind='page';amount=null;clock=null;day=null}
      // Love, a loss and a late night are told, and nobody has to do them.
      else if(['task','reminder'].includes(kind)&&/^(?:mane |mujhe |મને |मुझे ).{2,40}?(?: par | upar | pe |પર | पर | से )(?:bahu |ghano |khub |bohot |બહુ |बहुत )?(?:prem|pyaa?r|garv|gusso|bharoso|પ્રેમ|ગર્વ|ભરોસો|प्यार|गर्व|भरोसा) (?:che|chhe|hai|aave che|છે|આવે છે|है)$|(?:^| )(?:khovai gay[aiou]|khovai gai|kho gay[aei]|chori thai gay[aiou]|chori ho gay[aei]|ખોવાઈ ગય[\p{M}]+|ખોવાઈ ગઈ|ચોરાઈ ગય[\p{M}]+|खो गया|खो गए|चोरी हो गए)$|(?:sudhi|tak|સુધી|तक) (?:jagy[aou]|jagi|jaga|jagi raha?yo|jagta rah[aei]|જાગ્ય[\p{M}]+|જાગી|जागा|जागी|जागे)$/iu.test(line)&&(!day||day<=today||/jag|જાગ|जाग/iu.test(line))){kind='page';amount=null;clock=null;if(day>today)day=null}
      // "Lunch ma dal bhat khadha", "mane thandi lage che", "dikri no phone nathi aavyo 3 divas thi": the day as it was.
      else if(kind==='task'&&(!day||day<=today)&&/^(?:i )?(?:didn(?:'|’)?t|did not|couldn(?:'|’)?t|could not) (?:sleep|eat|go|feel|study|work|talk|get up|wake up)(?= |$)|(?:^| )(?:khadh[aiou]|pidh[aiou]|khaya|khayi|khaye|ખાધ[\p{M}]+|પીધ[\p{M}]+|खाया|खाई|खाए)$|^(?:mane |mujhe |મને |मुझे )?(?:bahu |ghani |khub |bohot |બહુ |बहुत )?(?:thandi|garmi|bhukh|bhookh|tars|pyaas|thand|ઠંડી|ગરમી|ભૂખ|તરસ|ठंड|गर्मी|भूख|प्यास) (?:lage|lagi|lag rahi|લાગે|લાગી|लग रही|लगी)(?: (?:che|chhe|hai|છે|है))?$|(?:^| )(?:nathi|nahi|nahin|નથી|नहीं) (?:aa?vy[aou]|aa?vi|aaya|aayi|આવ્ય[\p{M}]+|આવી|आया|आई)(?: \d+ (?:divas|din|mahina|દિવસ|મહિના|दिन|महीने) ?(?:thi|se|થી|से))?$/iu.test(line)&&!/(?:^| )(?:courier|parcel|order|refund|reply|delivery|bill|પાર્સલ|पार्सल)(?= |$)/iu.test(line))kind='page';
      else if(hit=at('([^\\d,;]{2,40}?) '+sum+' (?:dan|daan|donation|દાન|दान) (?:kary[aou]|kari|didh[aiou]|kiya|diya|કર્ય[\\p{M}]+|દીધ[\\p{M}]+|किया|दिया)')){kind='spent';amount=hit[2];kept=hit[1].replace(/(?: (?:ma|maa|mein|me|ne|ko)|માં|ને| में| को)$/iu,'')}
      else if(kind==='task'&&/^(?:i(?:'m|’m| am| feel)|am|feel) (?:(?:so|very|really) )?proud (?:of|that) /iu.test(line))kind='page';
      else if(kind==='task'&&/(?:^| )(?:nondhav|lakhav|book karav)y[aou]$|(?:નોંધાવ|લખાવ)્ય[\p{M}]+$/iu.test(line))kind='page';
      else if(kind==='task'&&/(?:^| )(?:(?:locker|room|flat|seat|roll|platform|gate|plot|bed|ward|bus|token|લોકર|રૂમ|સીટ|लॉकर|कमरा|सीट) (?:number|no\.?|nambar|નંબર|नंबर)|(?:meter|electricity|gas|water|મીટર|मीटर) reading|(?:મીટર|मीटर) (?:રીડિંગ|रीडिंग)) ?:? ?[\p{L}]?-?\d[\w-]*$/iu.test(line))kind='note';
    }
    // "Chaavi drawer ma muki che" and "the password is on the fridge": where a thing is.
    if(['task','thing'].includes(kind)&&!place&&!whereabouts(original)&&!asked&&!amount&&!day&&!clock&&!repeats&&!months){const spot=/^([^\d\s,;]+(?: [^\d\s,;]+){0,2}?) ((?:[^\s,;]+ (?:na|ke|ના|के) )?[^\s,;]+(?: (?:ma|upar|niche|pa+chh?al|mein|pe|par|pa+se|ni baju ?ma|ke (?:andar|upar|niche|pa+s))| પાસે| ની બાજુમાં|ની બાજુમાં|માં| માં| ઉપર| નીચે| પાછળ| में| पर| के (?:अंदर|ऊपर|नीचे|पास))) (?:muk(?:i|y[aou])|ra+kh(?:i|y[aou]|a|e)|મૂકી|મૂક્યું|મૂક્યો|મૂક્યા|રાખી|રાખ્યું|રાખ્યો|રાખ્યા|रखी|रखा|रखे) (?:che|chhe|hai|hain|છે|है|हैं)$/iu.exec(original)||/^(?:the |my )?((?:[a-z]+ ){0,3}?(?:keys?|password(?: for [a-z-]+(?: [a-z-]+)?)?|charger|glasses|specs|wallet|documents?|file|papers?|receipt|umbrella|torch|scissors|remote|medicines?|ticket)) (?:is|are) ((?!in (?:progress|process|review|trouble|time)|on (?:time|hold|track|sale|the way|its way|loan))(?:on|in|under|behind|inside|with|near|above|beside) .{2,60})$/iu.exec(original);if(spot){kind='thing';kept=spot[1];place=spot[2].slice(0,120)}}
    // A number to be found again later is a note, not a task.
    if(kind==='task'&&!day&&(!talk||/(?:^| )(?:number|nambar|નંબર|नंबर)(?= |$)/iu.test(text))&&(/(?:^|[^\d])(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/.test(text)||/(?:^| )(?:password|passcode|pin|code|upi|ifsc|number|nambar|pnr|pan|aadhaa?r|પાસવર્ડ|નંબર|पासवर्ड|नंबर)(?: (?:is|no|che|chhe|hai|card|gharna|ghar|ghar no|office|router|router no))*[ :]+(?=[^ ]*\d)[^ ]{4,}(?: [^ ]*\d[^ ]*)*(?: (?:che|chhe|hai|છે|है))?$/iu.test(text)||/(?:^| )(?:size|saiz|માપ|साइज़)(?: (?:is|che|hai))* \d{1,3}(?: (?:che|hai))?$/iu.test(text)))kind='note';
    if(kind==='task'&&!day&&/(?:blood ?group|બ્લડ ગ્રુપ|ब्लड ग्रुप)(?: (?:is|che|hai|છે|है))? ?:? ?(?:AB|A|B|O) ?(?:\+|-|positive|negative|પોઝિટિવ|નેગેટિવ|पॉजिटिव|नेगेटिव)/iu.test(original))kind='note';
    // Two facts about themselves that a doctor asks for. What is true of someone else is only a note.
    const group=/^(?:my |mar[ouia] |mera |મારું |મારો |मेरा )?(?:blood ?group|બ્લડ ગ્રુપ|ब्लड ग्रुप)(?: (?:is|che|hai|છે|है))? ?[:]? ?(AB|A|B|O) ?(\+|-|positive|negative|પોઝિટિવ|નેગેટિવ|पॉजिटिव|नेगेटिव)(?: ?(?:ve|che|hai|છે|है))*[.!]?$/iu.exec(original),
      refuses=/^(?:i am |i'm )allergic to (.{2,80}?)[.!]?$/iu.exec(original)||/^i have (?:an? )?(.{2,80}?) allergy[.!]?$/iu.exec(original)||/^(?:mane |mujhe |મને |मुझे )(.{2,80}?)(?: ?(?:ni|thi|se|ki)|ની|થી| से| की) (?:allergy|એલર્જી|एलर्जी) (?:che|chhe|hai|છે|है)[.!।]?$/iu.exec(original);
    // A medicine and an illness are kept in the person's own words. Nothing is concluded from them.
    const pill=/^my (?:daily |regular )?medicines? (?:is|are)[: ]+(.{2,80}?)[.!]?$/iu.exec(original)||/^i (?:take|am on) (.{2,60}?) (?:tablets?|medicine|pills?)(?: (?:daily|every day))?[.!]?$/iu.exec(original)||/^(?:mari|maari|meri|મારી|मेरी) (?:roj ni |રોજની |रोज की )?(?:dava|dawa|dawai|દવા|दवा|दवाई) (?!\S*(?:khalas|lavv|lev|kya|khatam|ખલાસ|લાવવ|લેવ|खत्म|लान))(.{2,60}?)(?: (?:che|chhe|hai)| ?(?:છે|है))[.!।]?$/iu.exec(original)||/^(?:hu |main |હું |मैं )(?:roj |રોજ |रोज़ |रोज )?(.{2,60}?)(?: (?:ni|ki)|ની| की) (?:goli|tablet|dava|dawa|dawai|ગોળી|દવા|गोली|दवा|दवाई) (?:lau|levu|leta|leti|લઉં|लेता|लेती) (?:chu|chhu|hu|hoon|hun|છું|हूँ|हूं)[.!।]?$/iu.exec(original),
      ill=/^(?:i have |mane |mujhe |મને |मुझे )(diabetes|asthma|thyroid|hypothyroid|arthritis|migraine|epilepsy|cholesterol|high bp|high blood pressure|sandhivat|dam|ડાયાબિટીસ|અસ્થમા|દમ|થાઇરોઇડ|સંધિવા|માઇગ્રેન|मधुमेह|डायबिटीज़|डायबिटीज|अस्थमा|दमा|थायराइड|गठिया|माइग्रेन)(?: (?:che|chhe|hai)| ?(?:છે|है))?[.!।]?$/iu.exec(original),upper=words=>words[0].toLocaleUpperCase()+words.slice(1);
    const fact=!danger&&!asked&&!kindWord?pill&&!/^\d/.test(pill[1])?{kind:'medicines',value:upper(pill[1])}:ill?{kind:'conditions',value:upper(ill[1])}:group?{kind:'blood',value:group[1].toUpperCase()+(/^(?:\+|p|પો|पॉ)/iu.test(group[2])?'+':'-')}:refuses?{kind:'allergies',value:refuses[1][0].toLocaleUpperCase()+refuses[1].slice(1)}:null:null;if(fact)kind='fact';
    if(wish&&kind!=='page'){kind='goal';amount=wish.amount;kept=wish.name||'Savings'}
    if(comes){kind='comer';kept=comes.name;amount=comes.rate;clock=null;day=null;repeats=null}
    if(lasts){kept=lasts.name;clock=null;day=null}
    if(put){kept=(put[1]||put[2]);kept=kept[0].toLocaleUpperCase()+kept.slice(1)}
    if(sits)kept=sits[1];
    if(kind==='came')find('(?:i )?(?:got|received)');
    if(kind==='came'&&!handed)find('(?<=\\p{L} +)(?:aa?vi gay[aiou]|aa?vi|aa?vyo|aa?vya|mali gay[aiou]|mali|maly[aou]|credited|received|aayi|aaya|આવી|આવ્યો|આવ્યું|આવ્યા|મળી|મળ્યું|आई|आया|मिली)(?: (?:che|hai|છે|है))?(?=\\s*$)');
    if(kind==='came')find('(?:aa?pi gay[aiou]|aa?pi gai|de gay[aie]|આપી ગયો|આપી ગઈ|આપી ગયા|दे गया|दे गई|दे गए)(?: (?:che|hai|છે|है))?');
    if(kind==='task')find('^(?:'+W.task+')');
    if(kind==='bill'){find('(?:last|due) date');find('amount|amt')}
    if(kind==='bill'){const before=[text,kept];find('(?<=bill |બિલ |बिल )(?:aa?vyu|aa?vi gayu|aaya|aa gaya|આવ્યું|આવી ગયું|आया|आ गया)(?: (?:che|hai|છે|है))?');find('(?:bharvanu|bharvani|bharvana|bharvu|bharna|bharni|ભરવાનું|ભરવાની|ભરવાના|ભરવું|भरना|भरनी)(?: (?:che|chhe|hai|છે|है))?');if(!/[\p{L}]{2}/u.test(kept.replace(/(?:che|hai|ne|e|છે|है)/giu,'')))[text,kept]=before}
    if(kind==='spent')find('(?:par|ma|maate|mate|pe|mein|no|na|પર|માં|માટે|નો|ના|पर|में|का|के)(?=\\s*$)');
    if(kind==='spent'&&!anyWords(kept))kept=(/(?:kharch[\p{L}]*|ખર્ચ[\p{L}\p{M}]*|ख़?र्च[\p{L}\p{M}]*)/iu.exec(original)||[kept])[0];
    if(kind==='spent')kept=kept.replace(/(?<=[\u0A80-\u0AFF]{2})માં(?=\s*$)/u,'');
    // What is left, without the small words that only joined the removed parts.
    const edge='(?:to|at|on|by|for|the|ne|ke|e|sudhi|sudhima|sudhi ma|tak|baki|સુધી|સુધીમાં|तक|due|and|that|about|me|mane|mne|maro|mare|che|chhe|hai|ko|se|મને|છે|है|मुझे|को)';
    const trim=value=>{let title=value.replace(/\s+/g,' ').replace(/^[\s,.:;\-]+|[\s,.:;\-]+$/g,''),before;do{before=title;title=title.replace(new RegExp('^'+edge+'(?=\\s)[\\s,]*','iu'),'').replace(new RegExp('[\\s,]+'+edge+'$','iu'),'').replace(/^[\s,.:;\-]+|[\s,.:;\-]+$/g,'')}while(title!==before);return title.replace(/^last (?=i )/iu,'').replace(/(^| )(ko|ne|को|ને) \2(?= )/iu,'$1$2')};
    // A whole sentence reads badly with its date cut out, so a long message is named by its first sentence.
    let title=(trim(kept)||original).slice(0,120);const long=original.length>60;
    // The word that only tied a removed day to the thing: "kal ni flight" is the flight, a passport that "expires" is the passport.
    const tied=/^(?:ni|no|nu|na|ki|ka|ની|નો|નું|ના|की|का) (?=\S)/iu;if(!long&&tied.test(title)&&!original.toLowerCase().startsWith(title.toLowerCase()))title=title.replace(tied,'');
    if(kind==='thing'&&expires)title=title.replace(/ (?:expires?(?: on)?|expire(?: (?:thay|thase|hoga|hota))?|valid|till|until|valid till|valid until|(?:e )?pur[oi] tha[\p{L}]*|(?:e )?khatam tha[\p{L}]*|(?:e )?pat[ei](?: (?:che|jay|jashe))?|(?:ko )?khatam ho(?: rah[aie]| jayega| jaega)?|પૂર[ોી] થ[\p{L}\p{M}]*|ખતમ થ[\p{L}\p{M}]*|એક્સપાયર થાય|(?:को )?(?:खत्म|ख़त्म|समाप्त)(?: हो(?: रह[ाीे]| जाएगा| जाएगी|गा|गी)?)?)$/iu,'')||title;
    if(kind==='thing')title=title.replace(/ (?:e|ne din|na divase|na roj|ke din|ના દિવસે|के दिन)$/iu,'');
    if(long){
      const body=original.replace(/^(?:dear|hello|hi|hey) [^,]{1,40}, */iu,''),first=/^(.*?(?:[\p{L}\p{M}\p{N})]{4,}\.|[!?।]))(?=\s|$)/u.exec(body)?.[1]||body;
      title=first.replace(/[\s.!?।]+$/u,'')||original;title=title[0].toLocaleUpperCase()+title.slice(1);if(title.length>90)title=title.slice(0,90).replace(/\s+\S*$/,'')+'…';
      const named=kind==='bill'&&/([\p{L}\p{M}]{3,}) (?:bill|recharge|premium|rent|બિલ|રિચાર્જ|बिल|रिचार्ज)(?![\p{L}\p{M}])/iu.exec(body)?.[0];
      if(named&&!/^(?:your|the|this|that|our|his|her|their|new|last|pay|monthly|તમારું|આપનું|आपका|आपके|मेरा) /iu.test(named))title=named[0].toLocaleUpperCase()+named.slice(1);
    }
    find('(?:'+W.talk+')(?: (?:karvo|karvi|karvu|karo|karna|karni|કરવો|કરવી|કરો|करना|करनी))?');find('with|sathe|saathe|સાથે|to|ને|ne|को|से');
    if(kind==='debt'){
      let about='';find('(?:aapya|apya|lidha|diye|diya|liye|liya|આપ્યા|લીધા|दिए|दिये|लिए|लिये)');const said=/^(.*?)(?: for | maate | mate | માટે | के लिए )(.+)$/iu.exec(kept.replace(/\s+/g,' ').trim());if(said){kept=said[1];about=trim(said[2])}
      title=trim(kept.replace(/\s+/g,' ').trim().replace(/^i /iu,'').replace(/(?:^|\s)(?:from|to|ne|ko|se|pase ?thi|paase ?thi|ને|પાસેથી|को|से)(?=\s|$)/giu,' ')).replace(/(?<=[\p{L}\p{M}]{2})ને$/u,'').replace(/(?<=[\p{L}\p{M}]{2}) (?:no|na|nu|ni|ka|ke|ki|નો|ના|નું|ની|का|के|की)$/iu,'').slice(0,80);
      owed={way:owed,note:about.slice(0,80)};
    }else owed=null;
    if(kind==='task'&&asked&&/^(?:mane|me|mujhe|mare|મને|મારે|मुझे)$/iu.test(title))kind='reminder';
    // What is over, or how a thing stands now, is told and not planned. Anything it finishes was looked for before this.
    if(kind==='task'&&!kindWord&&!asked&&!clock&&!repeats&&!amount&&(!day||day<=today)&&original.length<=200&&(OVER.test(original)&&!UNDONE.test(original)||!day&&STANDS.test(original)))kind='page';
    const unnamed=kind==='reminder'&&/^(?:mane|me|mujhe|mare|મને|મારે|मुझे)$/iu.test(title);if(unnamed)title='Reminder';
    if(kind==='came')title=title.replace(/(?<=[\p{L}\p{M}]{3}) (?:na|nu|no|ni|ke|ka|ki|ના|નું|के|का|की)$/iu,'');
    if(['task','reminder','meeting'].includes(kind))title=title.replace(/^(?:mujhe|mane|mne|mare|maare|મારે|મને|मुझे|i (?:want|need|have) to) (?=\S+ \S)/iu,'');
    title=title.replace(/^(?:को|ko|પર|par) (?=\S)/iu,'').replace(/(?<=\S) (?:is|are)$/iu,'');
    return {unnamed,fact,ache,urgent,trouble,kind,title,owed,name:(trim(kept)||title).slice(0,80),day,clock,amount,repeats,every_days:rhythm||7,danger,talk,long,reading,place,glad,told,aside,night,lasts,comes,birthday,months,days,meets:meets&&meets.map(d=>(d+6)%7).sort(),minutes:length,dated,text:whole};
  }
  /** "30 BP tablets, 2 a day" is a count that goes down: how much there is, and how fast it is used. */
  function usedUp(raw){
    const text=raw.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[.!।]+$/,'').trim()
      // "BP ni goli 10 bachi che, roj 2" and "10 goli bachi che" say the same as "10 BP ni goli".
      .replace(/^(?:mari pase |mere paas |મારી પાસે |मेरे पास )?([\p{L}][\p{L}\p{M} ]{1,40}?) (\d{1,5}(?:\.\d{1,2})?)((?: (?:kg|kilo|liters?|litres?|packets?|strips?|bottles?|કિલો|લિટર|પેકેટ|किलो|लीटर|पैकेट))?)((?: (?:bach[iyueao]+|baki|left|only|che|chhe|hai|hain|raha|rahi|rahe|rahi gayi|બચી|બચ્યા|બચ્યું|બચ્યો|બાકી|છે|बची|बचे|बचा|बाकी|है|हैं))+)(?=[,;]? )/iu,'$2$3 $1$4').replace(/^(\d.*?)(?: (?:bach[iyueao]+|baki|left|only|che|chhe|hai|hain|raha|rahi|rahe|rahi gayi|બચી|બચ્યા|બચ્યું|બચ્યો|બાકી|છે|बची|बचे|बचा|बाकी|है|हैं))+(?=[,;]? )/iu,'$1'),NUM='(\\d{1,5}(?:\\.\\d{1,2})?)',few='(one|ek|એક|एक|half|adhi|adhu|અડધી|आधी|aadhi)';
    const rate='(?:(?:i |we )?(?:use|take|need|levani|vapray|વપરાય|લેવાની|लेनी|लगता) )?(?:'+NUM+'|'+few+')(?: [\\p{L}\\p{M}]{2,12})?? ?(?:/|a |per |every |each )(day|week|month)',daily='(?:daily|roj(?:ni|na|nu|e)?|roz|rojana|har din|dar divase|દરરોજ|રોજ(?:ની|ના|નું)?|રોજેરોજ|रोज़?(?: की)?|रोज़ाना|हर दिन)',weekly='(?:weekly|dar athvadiye|har hafte|દર અઠવાડિયે|हर हफ़्ते|हर हफ्ते)';
    const first='(?:i have |there are |there is |mari pase |mere paas |મારી પાસે |मेरे पास )?'+NUM+' ([\\p{L}][\\p{L}\\p{M}\\p{N} ]{1,40}?)(?: (?:che|chhe|hai|hain|baki|baki che|left|છે|બાકી|બાકી છે|है|हैं|बाकी|बाकी हैं))?';
    let hit=new RegExp('^'+first+'[,;]? (?:and )?'+rate+'$','iu').exec(text),every=null;if(hit)every={day:1,week:7,month:30}[hit[5].toLowerCase()];
    if(!hit&&(hit=new RegExp('^'+first+'[,;]? (?:'+daily+'|('+weekly+')) (?:'+NUM+'|'+few+')(?: [\\p{L}\\p{M}]{2,12}){0,2}$','iu').exec(text))){every=hit[3]?7:1;hit=[hit[0],hit[1],hit[2],hit[4],hit[5]]}
    if(!hit)return null;const used=hit[3]||(/half|adh|અડધ|आध/iu.test(hit[4])?'0.5':'1'),measure=/^(kg|kgs|kilo|gm|gms|grams?|lit(?:re|er)s?|ltr|packets?|strips?|bottles?|boxes|cans?|કિલો|લિટર|પેકેટ|ડબ્બા|બોટલ|किलो|लीटर|पैकेट|डिब्बे|बोतल) (?:of |nu |ni |no )?(?=\S)/iu.exec(hit[2]),name=hit[2].slice(measure?measure[0].length:0).trim();
    return Number(hit[1])>0&&Number(used)>0&&Number(used)<=Number(hit[1])&&!/^(?:rs|rupees?|rupiya|₹|days?|divas|din|hours?|kalak|minutes?|min|km|am|pm|vage|baje|pages?|push ?ups?|steps?|glass(?:es)?|times?|classes|lectures)(?: |$)/iu.test(name)?{name:name[0].toLocaleUpperCase()+name.slice(1),unit:measure?measure[1]:'',amount:hit[1],used,every_days:every}:null;
  }
  /** "Dudh roj 2 liter 60 rupiya", "bai mahine 3000": someone or something that comes every day, and what it costs. */
  const HELPER='(?:bai|kaki ?bai|ka+mwali|maid|cook|rasoi(?:yo|ya)|driver|dhobi|istri ?(?:wala|vala)|chh?apu|chh?apa|news ?paper|paper ?(?:wala|vala)?|akhba+r|tiffin|sweeper|gardener|mali|watchman|milkman|dudh ?(?:vala|wala)|doodh ?wala|car (?:wash|cleaner)|nurse|aaya|tuition|બાઈ|રસોઇયો|ડ્રાઇવર|ધોબી|છાપું|ટિફિન|માળી|દૂધ ?વાળા|बाई|कामवाली|रसोइया|ड्राइवर|धोबी|अख़बार|अखबार|टिफ़िन|टिफिन|माली|दूध ?वाल[ाे])';
  function everyDay(raw){
    const text=raw.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d),(?=\d{3})/g,'$1').replace(/[.!।,]+(?= |$)/g,'').trim(),daily=/(?<![\p{L}\p{M}])(?:every ?day|daily|a day|per day|dar ?roj|har ?roz|roj|roz|rojana|har din|દરરોજ|રોજ|हर रोज़?|रोज़?|रोज़ाना|हर दिन)(?![\p{L}\p{M}])/iu,
      monthly=/(?<![\p{L}\p{M}])(?:(?:dar |har |a |per |every )?(?:mahin[aeo]|month)(?: na| no| ka| ke)?|monthly|mahinana|દર મહિને|મહિને|મહિનાના|મહિનો|हर महीने|महीने|महीना|महीने के)(?![\p{L}\p{M}])/iu,money='(?:(?:at|@|for|na|no|ek na|ना|ના|का|के) )?(?:₹ ?|rs\\.? ?)?(\\d{1,6}(?:\\.\\d{1,2})?)(?: ?(?:₹|rs|rupees?|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?',unit='(?:kg|kilo|lit(?:re|er)s?|ltr|packets?|pouch(?:es)?|bottles?|pieces?|liters?|કિલો|લિટર|પેકેટ|થેલી|theli|किलो|लीटर|पैकेट|थैली)';
    const bare=text.replace(daily,' ').replace(monthly,' ').replace(/\s+/g,' ').trim(),named=name=>{const word=name.replace(/^(?:my |our |the |mari |maro |mara |mere |meri )/iu,'').replace(/(?: (?:ne|no|nu|ni|na|ko|ka|ki|ke|pagar|salary|નો|નું|ની|का|की|को|પગાર|वेतन)|(?<=[\p{L}\p{M}]{2})(?:ને|નો|નું|ની))+$/iu,'').trim();return word[0]?.toLocaleUpperCase()+word.slice(1)};
    let hit;
    if(daily.test(text)&&(hit=new RegExp('^([^\\d₹]{2,40}?) (\\d{1,3}(?:\\.\\d{1,2})?) ?('+unit+') '+money+'(?: (?:each|per '+unit+'|a '+unit+'|nu '+unit+'|no '+unit+'|'+unit+'|che|hai|છે|है))*$','iu').exec(bare))&&!/(?:^| )(?:walk|run|drink|water|pani|પાણી|पानी)(?= |$)/iu.test(hit[1]))return {name:named(hit[1]),unit:hit[3],usual:hit[2],rate:hit[4],monthly:false};
    // Milk without its price still comes every day. The price can be written later.
    const comes_='(?:^|(?<=[\\s]))(?:milk|dudh|doodh|dahi|chh?aa?sh?|bread|flowers?|phool|દૂધ|દહીં|છાશ|ફૂલ|दूध|दही|छाछ|फूल|'+HELPER.slice(3)+'(?:ને|નું|નો)?(?= |$)',ends='(?: (?:che|chhe|hai|hain|aave|aavti|aata|aate|aati|comes|lavva|apvanu|aape|leva|levanu|deta|lete|છે|આવે|આપે|લેવાનું|આપવાનું|है|हैं|आता|आती|आते|देता|लेते))*$';
    if(daily.test(text)&&new RegExp(comes_,'iu').test(bare)){
      if(hit=new RegExp('^([^\\d₹]{2,40}?) (\\d{1,3}(?:\\.\\d{1,2})?) ?('+unit+')'+ends,'iu').exec(bare))return {name:named(hit[1]),unit:hit[3],usual:hit[2],rate:'0',monthly:false};
      if(hit=new RegExp('^(\\d{1,3}(?:\\.\\d{1,2})?) ?('+unit+') ([^\\d₹]{2,40}?)'+ends,'iu').exec(bare))return {name:named(hit[3]),unit:hit[2],usual:hit[1],rate:'0',monthly:false};
      if(hit=/^([^\d₹]{2,30}?) (?:aave|aavti|aata|aate|aati|comes|આવે|आता|आती|आते)(?: (?:che|chhe|hai|hain|છે|है|हैं))?$/iu.exec(bare))return {name:named(hit[1]),unit:'',usual:'1',rate:'0',monthly:/^(?:bai|kaki ?bai|ka+mwali|maid|cook|rasoi|driver|sweeper|gardener|mali|watchman|nurse|aaya|બાઈ|રસોઇયો|ડ્રાઇવર|માળી|बाई|कामवाली|रसोइया|ड्राइवर|माली)/iu.test(hit[1])};
    }
    if(monthly.test(text)&&(hit=new RegExp('^([^\\d₹]{2,40}?) '+money+'(?: (?:che|hai|છે|है|aapvana|leti hai|le che|leta hai))*$','iu').exec(bare))&&new RegExp('(?<![\\p{L}\\p{M}])'+HELPER+'(?![\\p{L}\\p{M}])','iu').test(hit[1])&&Number(hit[2])>=10)return {name:named(hit[1]),unit:'',usual:'1',rate:hit[2],monthly:true};
    return null;
  }
  // Names of medicines taken for months, so that "take thyronorm twice a day" is heard as one.
  const PILL=/(?<![\p{L}\p{M}])(?:dolo|crocin|calpol|paracetamol|antibiotics?|azithral|augmentin|pantop|rantac|glycomet|telma|amlong|ecosprin|thyronorm|eltroxin|atorva|rosuvas|aspirin|amlodipine|telmisartan|pantoprazole|eye drops)(?![\p{L}\p{M}])/iu,HOURS_A_DAY={2:['09:00','21:00'],3:['09:00','14:00','21:00'],4:['08:00','12:00','16:00','20:00']};
  function dosesIn(text,now){
    if(!DOSE.test(text)&&!PILL.test(text)||/(?<![\p{L}\p{M}])(?:buy|get|bring|order|refill|kharid\p{L}*|lavv?\p{L}*|stop|band|doctor|lidhi|lidhu|took|khadhi|missed|bhuli|class|meeting)(?![\p{L}\p{M}])/iu.test(text))return null;
    const edge='(?<![\\p{L}\\p{M}\\d:.])',after='(?![\\p{L}\\p{M}\\d])',OC='(?:vagya?e?|vage|baje|o.?clock|વાગ્યે|વાગે|बजे)',HALF='(?:a\\.?m\\.?|p\\.?m\\.?)',DAILY=/(?:^| )(?:roj|daily|every ?day|dar ?roj|દરરોજ|રોજ|रोज़?|हर रोज़?)(?= |$)/giu,tidy=words=>words.replace(DAILY,' ').replace(/(?: |^)(?:at|and|ane|aur|ne|અને|ને|और|,)(?=(?: |,|$))/giu,' ').replace(/[,\s]+/g,' ').trim();
    const make=(name,clocks)=>{const got=clocks.map(at=>parse(name+' at '+at+' daily',now));return name&&got.every((one,n)=>one.kind==='reminder'&&one.clock===clocks[n]&&one.repeats==='daily'&&!one.danger&&one.title===got[0].title)?got:null};
    const often=new RegExp('(?:^| )(?:(?:divas ?ma|din me|din mein|દિવસમાં|दिन में) (\\d|be|do|tran|teen|char|chaar|બે|ત્રણ|ચાર|दो|तीन|चार) (?:var|vaar|vakhat|baar|bar|વાર|વખત|बार)|(twice|thrice|(?:two|three|four|[2-4]) times) (?:a|every|each|per) day)(?= |$)','iu').exec(text);
    if(often&&!/\d ?(?:am|pm|vage|baje|વાગ|बजे)/iu.test(text)){const word=(often[1]||often[2]).toLowerCase(),n=/^(?:2|be|do|two|twice|બે|दो)/u.test(word)?2:/^(?:3|tran|teen|three|thrice|ત્રણ|तीन)/u.test(word)?3:/^(?:4|ch|four|ચાર|चार)/u.test(word)?4:0;return n?make(tidy(text.replace(often[0],' ')),HOURS_A_DAY[n]):null}
    const one='(?:'+PART+' )?(?:at )?\\d{1,2}(?::[0-5]\\d)? ?(?:'+HALF+'|'+OC+')?(?: '+PART+'(?! \\d))?',row=new RegExp(edge+'('+one+'(?:(?: ?, ?| and | ane | ne | aur | અને | ને | और | )'+one+'){1,4})'+after,'iu').exec(text);
    if(!row||!new RegExp(HALF+'|'+OC+'|'+PART,'iu').test(row[1]))return null;
    const times=row[1].match(new RegExp(one,'giu')).map(word=>word.trim());if(times.length<2)return null;
    const half=/(?:a|p)\.?m/iu,last=times.at(-1),unit=new RegExp(OC,'iu').exec(row[1])?.[0]||(half.test(row[1])?'':'vage');
    // A bare number in the row has the hour's word from its neighbour, and "2, 5, 8 pm" shares the last half of the day.
    const clocks=times.map(word=>{const said=half.test(word)||new RegExp(OC,'iu').test(word)?word:unit?word.replace(/(\d{1,2}(?::\d\d)?)/,'$1 '+unit):word+' '+(half.exec(last)?.[0]?half.exec(last)[0].replace(/[^apm]/gi,'')+'m'.slice(half.exec(last)[0].toLowerCase().includes('m')?1:0):''),got=parse('dava '+said,now);return got.clock});
    // "8, 2, 8 vage" goes round the day: what is not later than the hour before it is the evening.
    for(let n=1;n<clocks.length;n++)if(clocks[n]&&clocks[n-1]&&clocks[n]<=clocks[n-1]&&clocks[n]<'12:00'&&!half.test(times[n])&&!PARTS.test(times[n]))clocks[n]=pad(+clocks[n].slice(0,2)+12)+clocks[n].slice(2);
    if(clocks.some(at=>!at)||new Set(clocks).size!==clocks.length)return null;
    return make(tidy(text.slice(0,row.index)+' '+text.slice(row.index+row[0].length)),clocks);
  }
  /** "Dialysis mangal guru shani savare 7" comes three times a week, and "insulin 8 vage savare ane 8 vage sanje" twice a day. Each time is a reminder of its own. */
  function eachTime(raw,now){
    const text=String(raw).trim().replace(/[.!।]+$/u,'').replace(/\s+/g,' ');if(text.length>120||/[?\n]/.test(text)||parse(raw,now).kind==='class')return null;
    const NAMES=['sun(?:day)?s?|ravi(?:vare?)?|itvaar|રવિ(?:વારે?)?|रवि(?:वार)?','mon(?:day)?s?|som(?:vare?|waar)?|સોમ(?:વારે?)?|सोम(?:वार)?','tue(?:s|sday)?s?|mangal(?:vare?|waar)?|મંગળ(?:વારે?)?|मंगल(?:वार)?','wed(?:nesday)?s?|budh(?:vare?|waar)?|બુધ(?:વારે?)?|बुध(?:वार)?','thu(?:r|rs|rsday)?s?|guru(?:vare?|waar)?|ગુરુ(?:વારે?)?|गुरु(?:वार)?','fri(?:day)?s?|shukra?(?:vare?|waar)?|શુક્ર(?:વારે?)?|शुक्र(?:वार)?','sat(?:urday)?s?|shani(?:vare?|waar)?|શનિ(?:વારે?)?|शनि(?:वार)?'],FULL=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],one='(?:'+NAMES.join('|')+')';
    const run=new RegExp('(^| )(?:(?:every|on|dar|har|દર|हर) )?('+one+'(?:(?: ?[,/] ?| and | ane | aur | અને | और | )'+one+'){1,6})(?= |$)','iu').exec(text);
    if(run){
      const days=run[2].split(/ ?[,/] ?| (?:and|ane|aur|અને|और) | /iu).map(word=>NAMES.findIndex(name=>new RegExp('^(?:'+name+')$','iu').test(word))),rest=(text.slice(0,run.index)+' '+text.slice(run.index+run[0].length)).replace(/\s+/g,' ').trim();
      if(rest&&new Set(days).size===days.length&&!days.includes(-1)){const all=days.map(day=>parse(rest+' every '+FULL[day],now));if(all.every(got=>got.clock&&got.repeats==='weekly'&&got.day&&!got.danger&&got.title===all[0].title&&['reminder','meeting'].includes(got.kind)))return all.map(got=>({...got,kind:'reminder'}))}
      return null;
    }
    // "Salary on the 1st and 15th of every month" comes twice in a month.
    const pair=/(?:^| )(?:(?:every|each|dar|har|દર|हर) (?:month|mahina|mahine|mahino|મહિને|મહિનાની|महीने)(?: (?:ni|na|ma|ke|ki|ની|ના|की))?,? (?:on )?(?:the )?)(\d{1,2})(?:st|nd|rd|th|mi)? ?(?:,|and|ane|aur|અને|और|&) ?(?:the )?(\d{1,2})(?:st|nd|rd|th|mi)?(?: (?:tarikhe?|tareekh|તારીખે?|तारीख)(?: (?:ko|को))?)?(?= |$)/iu.exec(text);
    if(pair&&pair[1]!==pair[2]&&+pair[1]&&+pair[2]&&+pair[1]<=31&&+pair[2]<=31){const rest=(text.slice(0,pair.index)+' '+text.slice(pair.index+pair[0].length)).replace(/\s+/g,' ').trim(),both=[pair[1],pair[2]].map(date=>parse('dar mahine '+date+' tarikhe '+rest,now));if(rest&&both.every(got=>got.day&&!got.danger&&got.title===both[0].title&&got.kind===both[0].kind))return both}
    // "Drops every 4 hours", "remind me to drink water every 2 hours": an hour for each, shown before it is kept. Six hours and more go round the clock.
    const gap=/(?:^| )(?:every|each|dar|har|દર|हर) (\d{1,2}) ?(?:hours?|hrs?|kalake?|ghant[ae]|કલાકે?|घंटे)(?= |$)|(?:tipa|tipan|drops?|goli|dava|ટીપાં?|ગોળી|દવા|दवा|गोली) (\d{1,2}) ?(?:kalake|કલાકે|ghante|घंटे)(?= |$)/iu.exec(text);
    if(gap&&(DOSE.test(text)||PILL.test(text)||/(?<![\p{L}\p{M}])(?:tipa|tipan|drops?|pani|water|remind|yaad|ors|ટીપાં?|પાણી|યાદ|पानी|याद)(?![\p{L}\p{M}])/iu.test(text))&&!/(?<![\p{L}])(?:doctor|buy|lavv?\p{L}*|lidhi|lidhu|took|missed)(?![\p{L}])/iu.test(text)){
      const step=Number(gap[1]||gap[2]),name=text.replace(/ ?(?:every|each|dar|har|દર|हर)? ?\d{1,2} ?(?:hours?|hrs?|kalake?|ghant[ae]|કલાકે?|घंटे)(?= |$)/iu,' ').replace(/\s+/g,' ').trim(),hours=step===12?[9,21]:step===8?[6,14,22]:step===6?[5,11,17,23]:step>1&&step<6?Array.from({length:15},(_,n)=>n+8).filter(hour=>(hour-8)%step===0):[];
      if(name&&hours.length){const all=hours.map(hour=>parse(name+' at '+pad(hour)+':00 daily',now));if(all.every((got,n)=>got.kind==='reminder'&&got.clock===pad(hours[n])+':00'&&!got.danger&&!got.urgent&&got.title===all[0].title))return all.map(got=>({...got,repeats:'daily'}))}
    }
    // "BP ni goli savare ane raate" is two reminders, each of them every day.
    // "Tablet at 8am, 2pm and 8pm" and "metformin twice a day": every hour is a reminder of its own, and none of them may be lost.
    const all_=dosesIn(text,now);if(all_)return all_;
    const twice=(DOSE.test(text)||PILL.test(text))&&!NOT_DOSE.test(text)&&new RegExp('(?:^| )('+PART+'(?:(?: ?, ?| and | ane | ne | aur | અને | ને | और | )'+PART+'){1,3})(?= |$)','iu').exec(text);
    if(twice){const all=twice[1].match(new RegExp(PART,'giu')),name=(text.slice(0,twice.index)+' '+text.slice(twice.index+twice[0].length).replace(/^ (?:को|ko)(?= )/iu,'')).replace(/(?:^| )(?:roj|daily|every day|dar roj|દરરોજ|રોજ|रोज़?|हर रोज़?)(?= |$)/giu,' ').replace(/\s+/g,' ').trim(),got=name?all.map(part=>parse(name+' '+part,now)):[];
      if(got.length&&got.every(one=>one.kind==='reminder'&&one.clock&&!one.danger)&&new Set(got.map(one=>one.clock)).size===got.length)return got.map(one=>({...one,repeats:'daily'}))}
    const parts=text.split(/ (?:and|ane|aur|અને|और) | ?, ?/iu);if(parts.length<2||parts.length>4)return null;
    const first=parse(parts[0],now);if(!first.clock||first.kind!=='reminder'||first.unnamed||first.danger||!/[\p{L}\p{M}]{2}/u.test(first.title))return null;
    const rest=parts.slice(1).map(part=>{const got=parse(part,now);return !/\d/.test(part)||!(got.clock||/(?:savar|bapor|sanj|ra?a?t|morning|noon|evening|night|સવાર|બપોર|સાંજ|રાત|सुबह|दोपहर|शाम|रात)/iu.test(part))||got.title.replace(/[\p{P}\s]/gu,'').toLocaleLowerCase()!==part.replace(/[\p{P}\s]/gu,'').toLocaleLowerCase()&&/[\p{L}\p{M}]{3}/u.test(got.title)?null:parse(first.title+' '+part,now)});
    return rest.every(got=>got?.clock&&got.title===first.title)?[first,...rest].map(got=>({...got,repeats:first.repeats||got.repeats})):null;
  }
  // "Chai 10 samosa 20" has no comma when it is spoken.
  const inRow=line=>/^(?!.* (?:and|ane|aur|અને|और) )(?:[\p{L}\p{M}]{2,}(?: [\p{L}\p{M}]{2,})? \d{2,4}(?: |$)){2,}$/u.test(line)?line.match(/[\p{L}\p{M}]{2,}(?: [\p{L}\p{M}]{2,})? \d{2,4}(?= |$)/gu):null;
  /** "Physics 12 Feb, Maths 14 Feb" is two things. They are parted only when every one has a name and a date of its own. */
  /** The same words in another order: "Ravi sathe pizza 800 vahechyu", "auto 120 with Ravi split", "chai 40 half half Ravi sathe". */
  function turned(line){
    const halves='((?:half half|50[ -/]50|ardh[aiou] ?ardh[aiou]|aadh[aei] ?aadh[aei]))',with_='(?:sathe|saathe|jode|ke sa+th|સાથે|જોડે|के साथ)',cut='(vah?ech[\\p{L}]*|share[\\p{L} ]*|split[\\p{L} ]*|ba+nt[\\p{L} ]*|ardh[aiou] ?ardh[aiou][\\p{L} ]*|aadh[aei] ?aadh[aei][\\p{L} ]*|વહેંચ[\\p{L}\\p{M}]*|बाँट[\\p{L}\\p{M} ]*|बांट[\\p{L}\\p{M} ]*)';
    line=line.replace(/^(?:me|mein ne|maine|main ne|hu|ame|amne|hum ne|humne|we|મેં|અમે|मैंने|हमने) /iu,'').replace(/ (?:half half|50[ -/]50)(?= |$)/iu,' ardha ardha').replace(new RegExp(' '+halves+' ([^\\d]{2,160}?) ('+with_+')$','iu'),' $2 $3 ardha ardha').replace(/ with ([^\d]{2,160}?),? (?:split|shared)(?: (?:equally|evenly))?$/iu,' split with $1');
    const one=new RegExp('^([^\\d]{2,160}?) ('+with_+') (?:([^\\d]{2,40}?) (\\d{2,7})|(\\d{2,7})(?: (?:no|nu|ni|na|ka|ki|ke|નો|નું|ની|ના|का|की|के))? ([\\p{L}\\p{M}]{2,20}))(?: (?:rs|rupiya|rupees))? '+cut+'$','iu').exec(line);
    return one?(one[3]||one[6])+' '+(one[4]||one[5])+' '+one[1]+' '+one[2]+' '+one[7]:line;
  }
  /** "Pizza 800 Ravi ane Meet sathe vahechya": one's own part is spent, and each friend's part is to come back. */
  function shared(raw,now){
    let text=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d),(?=\d{2,3})/g,'$1').replace(/[.!।]+$/u,'').replace(/\s+/g,' ').trim();if(text.length>200)return null;
    // "Rent 8000 Ravi, Meet ane hu vahechi laishu" names oneself among them.
    text=text.replace(/,? (?:ane|and|aur|અને|और) (?:hu|hun|main|mai|હું|मैं) (?=vah?ech|vehch|ba+nt|વહેંચ|बाँट|बांट)/iu,' sathe ');
    const day=/^(today|aaje|aaj|yesterday|gaikale|kale|kal|આજે|ગઈકાલે|કાલે|आज|कल) /iu.exec(text)?.[0]||'',line=turned(text.slice(day.length)),sum='(?:₹ ?|rs\\.? ?)?(\\d{2,7}(?:\\.\\d{1,2})?)(?: ?(?:₹|rs|rupees?|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?',of='(?: (?:no|nu|ni|na|ka|ki|ke|નો|નું|ની|ના|का|की|के))?',
      part='(?:vah?ech[\\p{L}]*|vehch[\\p{L}]*|bhag(?:ma| padya| karya| kary[aou])|ardh[aiou] ?ardh[aiou]|aadh[aei] ?aadh[aei]|split|share|ba+nt[\\p{L}]*|વહેંચ[\\p{L}\\p{M}]*|ભાગ(?:માં| પાડ્યા| કર્યા)|અડધ[\\p{L}\\p{M}]* ?અડધ[\\p{L}\\p{M}]*|बाँट[\\p{L}\\p{M}]*|बांट[\\p{L}\\p{M}]*|आध[\\p{L}\\p{M}]* ?आध[\\p{L}\\p{M}]*)',end='(?: (?:kary[aou]|karva|karvana|karvanu|kari|kiya|kiye|karna|karni|lidh[aiou]|liya|liye|laish[uiy]*|leshu|lenge|lishu|che|chhe|hai|hain|લઈશું|लेंगे|કર્યા|કરવાના|કર્યું|છે|किया|किए|करना|लिया|है|हैं))*$',mate='(?: ?(?:sathe|saathe|jode|ke sa+th|se|સાથે|જોડે|के साथ|से)) ';
    let hit=new RegExp('^(?:i )?(?:paid |spent )?'+sum+' (?:for |on )?([^\\d]{2,40}?),? (?:split|shared)(?: (?:equally|evenly))? with ([^\\d]{2,160})$','iu').exec(line)||new RegExp('^(?:split|shared?) '+sum+' (?:for |of |on )?([^\\d]{2,40}?) with ([^\\d]{2,160})$','iu').exec(line)||new RegExp('^'+sum+of+' ([\\p{L}\\p{M}]{2,20}),? ([^\\d]{2,160}?)'+mate+part+end,'iu').exec(line);
    if(!hit&&(hit=new RegExp('^(?:paid (?:for )?)?([^\\d]{2,40}?) '+sum+of+',? (?:(?:split|shared)(?: (?:equally|evenly))? with ([^\\d]{2,160})|([^\\d]{2,160}?)'+mate+part+end+')$','iu').exec(line)))hit=[hit[0],hit[2],hit[1],hit[3]||hit[4]];
    if(!hit)return null;
    const names=hit[3].replace(/ (?:equally|evenly)$/iu,'').split(/\s*(?:,|&|\+| (?:and|ane|aur|અને|और)(?= |$))\s*/iu).map(name=>name.trim()).filter(name=>name&&!/^(?:i|me|myself|hu|main|mai|હું|मैं)$/iu.test(name)),total=Math.round(Number(hit[1])*100),thing=hit[2].replace(/^(?:the |my )/iu,'').trim();
    if(!names.length||names.length>10||names.some(name=>name.length>40||name.split(' ').length>3)||!/[\p{L}\p{M}]{2}/u.test(thing))return null;
    const each=Math.floor(total/(names.length+1)),rupees=value=>String(value/100),about=thing[0].toLocaleUpperCase()+thing.slice(1),on=parse('spent '+rupees(each)+' tea '+(day.trim()||'today'),now).day;if(each<100)return null;
    return [{...parse('spent '+rupees(total-each*names.length)+' tea',now),amount:rupees(total-each*names.length),title:about,name:about,day:on,text:about},...names.map(name=>{const who=name[0].toLocaleUpperCase()+name.slice(1);return {...parse('gave Ravi 200',now),amount:rupees(each),title:who,name:who,day:on,owed:{way:'lent',note:about},text:who}})];
  }
  // "Sabji 120 ma lavi" and "rickshaw na 50 aapya" are a thing and its price. "Ravi ne 50 aapya" is a person, and stays whole.
  const priced=part=>/ (?:ne|ને|को) /iu.test(part)||!/\d/.test(part)?part:part.replace(/^(?:and|ane|aur|અને|और) /iu,'').replace(/(?: (?:na|nu|no|ni|ma|me|mein|par|ના|નું|નો|ની|માં|ka|ke|ki|का|के|की|में|पर)|(?<=[\p{L}\p{M}]{2})(?:માં|નું|ના|ની|નો)) (?=(?:₹|rs\.? ?)?\d)/iu,' ').replace(/(\d)(?: (?:rupiya|rupaye|rs|રૂપિયા|रुपये))?(?: (?:ma|na|nu|no|ni|માં|ના|નું|નો|ની|में|का|के|की))?(?: (?:lav[iy]\p{L}*|lidh\p{L}+|aapy\p{L}+|didh\p{L}+|thay\p{L}+|diye|liya|liye|લાવ[\p{L}\p{M}]*|લીધ[\p{M}]*|આપ્ય[\p{M}]*|થય[\p{M}]*|લાગ્ય[\p{M}]*|lag[ey]\p{L}*|gay[aei]|दिए|लिया|लिए|लाया|लाई|लगे|लगा|गए|गये|हुए))?$/iu,'$1');
  function several(raw,now){
    // "Rickshaw 40 ane chai 15 thayu": the last word belongs to both of them.
    raw=String(raw).replace(/^((?:[^\d,]{2,24} \d{1,5}(?: ane | and | aur | અને | और |, ?)){1,5}[^\d,]{2,24} \d{1,5}) (?:thay[aou]|gay[aou]|lagy[aou]|hue|hua|lage|થયા|થયું|ગયા|हुए|लगे)[.!]?$/iu,'$1');
    if(BANK?.read(raw,now.slice(0,10))||MARKET?.wanted(raw))return null;
    const together=shared(raw,now);if(together)return together;
    // "Kale exam che bov darr lage che" is an exam for the planner and a fear for the journal.
    const fear=/^(.{0,60}?(?:exam|paper|test|viva|interview|pariksha|parixa|result|પરીક્ષા|પેપર|ઇન્ટરવ્યૂ|परीक्षा|पेपर|इंटरव्यू)(?: (?:on|this|next|today|tomorrow|[a-z]+day)){0,3}(?: (?:che|chhe|hai|is|છે|है))?),? (?:(?:ane|and|aur|અને|और|pan|but|to|etle) )?((?:(?:mane|mne|mujhe|i am|i'm|i feel|મને|मुझे) )?(?:(?:bov|bahu|bahut|khub|so|very|બહુ|ખૂબ|बहुत) )*(?:dar+|bik|beek|tension|chinta|gabhra[\p{L}]*|ghabra[\p{L}]*|scared|nervous|anxious|worried|ડર|બીક|ટેન્શન|ચિંતા|ગભરા[\p{L}\p{M}]*|डर|टेंशन|चिंता|घबरा[\p{L}\p{M}]*)(?: [\p{L}\p{M}]+){0,3})[.!।]?$/iu.exec(String(raw).trim());
    if(fear&&!asks(String(raw))){const work=parse(fear[1],now),felt=parse('aaje thakelo chu',now),words=fear[2][0].toLocaleUpperCase()+fear[2].slice(1);if(['task','meeting','reminder'].includes(work.kind)&&work.day&&!work.danger&&!parse(fear[2],now).danger)return [work,{...felt,title:words,name:words,text:words}]}
    const often=eachTime(raw,now);if(often)return often;
    // "Shakbhaji 120 ane dudh 60": a day's small spending in one breath, with the day said once.
    // "Spent 450 on groceries and 120 on auto" names each sum with what took it.
    const bought=/^(?:i |we )?(?:spent|paid) /iu.test(String(raw).trim())?String(raw).trim().replace(/^(?:i |we )?(?:spent|paid) /iu,'').replace(/(\d) (?:on|for) (?:the |a |an )?/giu,'$1 '):String(raw);
    const line=bought.trim(),when=/^(?:aaje|aaj|today|kale|kal|gaikale|yesterday|આજે|કાલે|ગઈકાલે|आज|कल) /iu.exec(line)?.[0]||'',paid=line.length<=300&&/\d/.test(line)?inRow(line.slice(when.length).replace(/[.!]$/,''))||line.slice(when.length).replace(/[.!]$/,'').split(/\s*(?:[\n;|]|(?<!\d),|,(?!\d)| (?:and|ane|aur|અને|और) )\s*/iu).filter(Boolean).map(priced):[];
    if(paid.length>1&&paid.length<=12&&paid.every(part=>/^(?:[\p{L}\p{M}][\p{L}\p{M} ]{1,30} (?:₹|rs\.? ?)?[\d૦-૯०-९]{2,5}|(?:₹|rs\.? ?)?[\d૦-૯०-९]{2,5} [\p{L}\p{M}][\p{L}\p{M} ]{1,30})$/iu.test(part))){
      const all=paid.map(part=>parse(when+part,now));
      if(all.some(got=>got.kind==='spent')){const each=all.map((got,n)=>got.kind==='spent'?got:['task','page'].includes(got.kind)&&!got.clock&&!got.danger?parse('spent '+paid[n],now):null);if(each.every(got=>got?.kind==='spent'&&got.amount)){const day=all.find(got=>got.kind==='spent').day;return each.map(got=>({...got,day}))}}
    }
    const PLACES=['task','reminder','meeting','bill','birthday','class'],parts=String(raw).slice(0,1000).split(/\s*(?:[\n;|]|(?<!\d),|,(?!\d))\s*/u).map(part=>part.replace(/^[\s\-*•]+|\s+$/gu,'').replace(/^\d{1,2}[.)]\s+(?=\S)/u,'')).filter(part=>part&&!/^(?:subjects?|dates?|days?|times?|papers?|sr\.? ?no\.?|વિષય|તારીખ|સમય|विषय|तारीख़?|दिनांक|समय)$/iu.test(part));if(parts.length<2||parts.length>40)return null;
    const look=part=>{const got=parse(part,now);return {part,got,dated:got.dated,named:got.dated&&/[\p{L}\p{M}]{2}/u.test(got.title)&&got.title.replace(/\s/g,'')!==part.replace(/\s/g,'')||!got.dated&&/[\p{L}\p{M}]{2}/u.test(part)}};
    const seen=parts.map(look);let head='';
    const first=/^([^:\d]{3,50}):\s*(\S.*)$/u.exec(parts[0]),after=first&&look(first[2]);
    if(after?.dated&&after.named){head=first[1];seen[0]=after}
    else if(!seen[0].dated&&(seen.length%2&&seen.slice(1).every((item,index)=>index%2?!item.dated:item.dated&&!item.named)||seen[1].dated&&seen[1].named||!seen[1].dated&&seen[2]?.dated)){head=seen[0].part.replace(/[\s:\-–]+$/u,'');seen.shift()}
    head=head.replace(/ ?(?:schedule|time ?table|dates?|list)$/iu,'');if(head===head.toLocaleUpperCase())head=head.toLocaleLowerCase();
    if(/^(?:dear|hello|hi|hey|namaste|please|kindly|sir|madam|નમસ્તે|नमस्ते|प्रिय)(?![\p{L}])/iu.test(head)||head.split(' ').length>8)return null;
    const all=[];
    for(let n=0;n<seen.length;n++){
      let item=seen[n];const next=seen[n+1];
      if(!item.dated&&next?.dated&&!next.named||item.dated&&!item.named&&next&&!next.dated){item=look(item.part.replace(/:$/,'')+' '+next.part);n++}
      if(!item.dated||!item.named||item.got.title.split(' ').length>6||/^i /iu.test(item.got.title))return null;
      const near=item.part.replace(/ ?[-–:] (?=\d)/gu,' '),whole=head&&(near+' '+head).length<=60?parse(near+' '+head,now):null,got=whole?.dated&&whole.clock===item.got.clock?whole:item.got;
      if(head.includes(' ')&&got.title.endsWith(' '+head))got.title=got.title.slice(0,-head.length-1)+', '+head;
      if(got.danger||!PLACES.includes(got.kind)||!ready(got.kind,got))return null;all.push(got);
    }
    return all.length>1&&all.length<=12?all:null;
  }
  // What makes a few words a thing to do: English says it first, Gujarati and Hindi say it last.
  const DO_FIRST=/^(?:please |then |also |and )?(?:buy|get|bring|call|phone|ring|message|text|email|mail|send|pay|book|order|submit|finish|complete|clean|wash|cook|make|fix|repair|return|renew|collect|pick|drop|visit|meet|go|take|give|ask|tell|write|read|study|revise|practi[cs]e|learn|print|fill|apply|check|charge|water|feed|pack|iron|withdraw|deposit|recharge|download|upload|update|cancel|refill)(?= (?!well|better|soon|care(?: |$))\S)/iu;
  const DO_LAST=new RegExp('(?:^|[^\\p{L}\\p{M}])(?:(?:kar|le|lav|lai|lai jav|ja|aa?p|bhar|mo+ka?l|pu+chh?|va+nch|lakh|dho|kha?ri+d|ma[dl]|bolav|ban+a+v|batav|ra+kh|mu+k|sho+dh|shikh|jo|ka+dh|pi|kha|uth|su|bhan|patav|nakh|pahonchad|chukav|sudhar|goth?v|sa+mbhal)(?:a?v(?:u|un|o|i|a|a+nu|a+nun|a+na|a+ni|a+no))(?: chh?e)?|(?:kar|le|la|ja|de|bhar|bhej|pu+chh?|padh|likh|dho|mil|bula|bana|rakh|khari+d|khare+d|kha|pi|uth|so|dekh|nika+l|chuka|si+kh|dikha|lauta)n[aie](?: (?:hai|hain|he|h))?|ne (?:phone|call|message|msg)|(?!(?:દવા|હવા|નવ[\\p{M}]|કેવ|જેવ|એવ|યુવા|તેવ)[\\p{M}]*(?: છે)?$)[\\p{L}\\p{M}]+(?:વું|વુ|વો|વી|વા|વાનું|વાનુ|વાના|વાની|વાનો)(?: છે)?|ને (?:ફોન|કૉલ|કોલ|મેસેજ)|(?:कर|ले|ला|जा|दे|भर|भेज|पूछ|पढ़|लिख|धो|मिल|बुला|बना|रख|ख़?रीद|ख़?रीद|खा|पी|उठ|सो|देख|निकाल|चुका|सीख|दिखा|लौटा)(?:ना|नी|ने)(?: (?:है|हैं))?|को (?:फ़ोन|फोन|कॉल|मैसेज))[.!]?$','iu');
  /** "Kale bank javanu che, dudh lavvu ane Riya ne phone karvo" is three things to do. Every piece must say what is to be done, or it stays one. */
  function chores(raw,now,given){
    // "Submit the form, pay the fees and collect the ticket tomorrow": the day is said once, at the end, and belongs to all of them.
    const late=given?null:/^(.{5,}) (today|tomorrow|aaje|kaa?le|આજે|કાલે|कल|आज)[.!।]?$/iu.exec(String(raw).trim());if(late&&!new RegExp('(?<![\\p{L}\\p{M}])'+DAYWORD+'(?![\\p{L}\\p{M}])','iu').test(late[1])){const all=chores(late[1],now,late[2]);if(all)return all}
    if(MARKET?.wanted(raw))return null;const text=String(raw).trim().replace(/^(?:mare|mane|mujhe|mujhko|maare|મારે|મને|मुझे|मुझको) (?=\S)/iu,'');if(text.length>500||/\?\s*$/.test(text))return null;
    const timed=part=>{const got=parse(part,now);return !!got.clock&&['reminder','meeting'].includes(got.kind)&&!got.unnamed&&/[\p{L}\p{M}]{2}/u.test(got.title)},does=part=>DO_FIRST.test(part)||DO_LAST.test(part)||timed(part),bits=text.split(/(\s*(?:[\n;]|(?<!\d),|,(?!\d))\s*(?:(?:and|then|ane|aur|pachh?i|અને|પછી|और|फिर) )?| (?:and then|ane pachh?i|and|then|ane|aur|pachh?i|phir|અને પછી|અને|પછી|और|फिर) )/iu);
    const parts=[];let held='';
    for(let n=0;n<bits.length;n+=2){
      const bit=bits[n].replace(/^[\s\-*•]+|[\s.]+$/gu,''),gap=(bits[n-1]||' ').replace(/\s*\n\s*/,', ');if(!bit)continue;
      // "Milk ane bread lavvana che" waits for its verb. "Buy milk and bread" goes back to it.
      if(does(bit)){parts.push(held?held+gap+bit:bit);held=''}
      else if(!held&&parts.length&&DO_FIRST.test(parts.at(-1)))parts[parts.length-1]+=gap+bit;
      else held=held?held+gap+bit:bit;
    }
    if(held||parts.length<2||parts.length>12)return null;
    const day=/^(aaje|aaj|today|tomorrow|kale|kaale|kal|parmdivse|આજે|કાલે|પરમદિવસે|आज|कल|परसों) /iu.exec(parts[0])?.[1]||given,all=[];
    for(const [n,part] of parts.entries()){
      let got=parse(part,now);if((n||given)&&day&&!got.day&&!got.repeats||(n||given)&&day&&got.clock&&!got.dated)got=parse(day+' '+part,now);
      if(got.danger||got.urgent||got.code||got.repeats||!['task','reminder','meeting','bill','bring'].includes(got.kind)||got.title.split(' ').length>10)return null;
      if(!ready(got.kind,got))got={...got,kind:'task'};all.push(got);
    }
    return all;
  }
  /** "Monday ma maths test ane wednesday ma science test": every piece has a day of its own, so none of them may be lost. */
  function eachDay(raw,now){
    const text=String(raw).trim().replace(/[.!।]+$/u,'').replace(/^(?:(?:please )?remind me (?:that|to)?|mane yaad karavj[eo](?: ke)?|yaad karavj[eo](?: ke)?|મને યાદ કરાવજ[ેો](?: કે)?|मुझे याद दिलाना(?: कि)?),? (?=\S)/iu,'');if(text.length>300||/[?\n]/.test(text))return null;
    const parts=text.split(/\s*,\s*(?:(?:and|ane|aur|અને|और) )?| (?:and|ane|aur|અને|और) /iu);if(parts.length<2||parts.length>8)return null;
    // "Maths ma 45/50 ane science ma 38/50": marks of two subjects are two results.
    const marks=parts.map(part=>parse(part,now));if(marks.every(got=>got.kind==='result'))return marks;
    // "Doctor ne batavyu, 500 fee aapi ane dava 320 ni lavi": what was done is told once, and each sum in it is kept as money.
    if(/\d{2}/.test(text)&&marks.some(got=>got.kind==='page')&&marks.every(got=>!got.danger&&!got.urgent)){
      const when=/^(?:aaje|aaj|today|kale|kal|gaikale|yesterday|આજે|ગઈકાલે|आज) /iu.exec(text)?.[0]||'',money=parts.map(part=>/\d/.test(part)&&/ (?:lav[iy]\p{L}*|lidh\p{L}+|aap(?:i|y\p{L}+)|didh\p{L}+|thay\p{L}+|bhar[iy]\p{L}*|diye|liya|liye)$/iu.test(part)?parse('spent '+when+priced(part.replace(/ (?:aapi|bhari|didhi|lidhi)$/iu,'')),now):null).map(got=>got?.kind==='bill'?{...got,kind:'spent'}:got);
      if(money.some(Boolean)&&money.every((got,n)=>got?got.kind==='spent'&&got.amount:!/\d/.test(parts[n])&&marks[n].kind==='page')){const told=parts.filter((_,n)=>!money[n]).map((part,n)=>n?part:part.replace(new RegExp('^'+when),'')).join(', '),title=told[0].toLocaleUpperCase()+told.slice(1);return [{...marks[money.findIndex(got=>!got)],title,name:title,text:title},...money.filter(Boolean)]}
    }
    const all=parts.map(part=>{const got=parse(part,now);return got.kind==='trip'&&got.day?{...got,kind:'task',was:'trip'}:got});if(all.some(got=>/^(?:i|we|hu|hun|ame|mare|amare|ham|main|હું|અમે|મારે|અમારે|हम|मैं)$/iu.test(got.title)))return null;
    return all.every((got,n)=>got.day&&(got.dated||got.was)&&!got.repeats&&!got.danger&&!got.urgent&&['task','meeting','reminder','bill','birthday'].includes(got.kind)&&/[\p{L}\p{M}]{2}/u.test(got.title)&&got.title!==parts[n]&&got.title.split(' ').length<8)&&new Set(all.map(got=>got.day)).size>1?all.map(got=>ready(got.kind,got)?got:{...got,kind:'task'}):null;
  }
  /** "Papa ne 500 aapya ane mummy ne 300": the verb is said once and belongs to both. */
  function eachGiven(raw,now){
    const hit=/^(?:(aaje|aaj|kale|આજે|કાલે|आज) )?((?:[\p{L}\p{M}]+ ){1,2}(?:ne|ને|को) (?:₹|rs\.? ?)?\d{2,6}) (aapya|aapyu|apya|didha|diye|આપ્યા|દીધા|दिए|दिये)((?:(?: (?:ane|and|aur|અને|और) |, ?)(?:[\p{L}\p{M}]+ ){1,2}(?:ne|ને|को) (?:₹|rs\.? ?)?\d{2,6}){1,5})(?: (?:aapya|apya|didha|diye|આપ્યા|દીધા|दिए))?[.!।]?$/iu.exec(String(raw).trim());if(!hit)return null;
    const all=[hit[2],...hit[4].split(/ (?:ane|and|aur|અને|और) |, ?/iu).filter(Boolean)].map(part=>parse((hit[1]?hit[1]+' ':'')+part+' '+hit[3],now));return all.every(got=>got.kind===all[0].kind&&got.amount&&['debt','spent'].includes(got.kind))?all:null;
  }
  /** "Passport kya che?" asks for something already kept. It is looked for, not saved. */
  const kept=text=>/^(?:where(?: is|'s| are| did| do| have)|when (?:is|did|was)|what did .+ say|what was .+ called)(?= |\?|$)/iu.test(text)||/(?:^|[^\p{L}\p{M}])(?:kya+n? (?:che|chhe|hatu|hati|park|muk\p{L}+|rakh\p{L}+|gayu|gayi)|(?:kaha+n?|kidhar) (?:hai|hain|rakh\p{L}+|gay\p{L}+|tha|thi)|ક્યાં (?:છે|હતું|હતી|મ[ૂુ]ક[\p{L}\p{M}]*|રાખ[\p{L}\p{M}]*|ગયું|ગઈ)|(?:कहाँ|कहां|किधर) (?:है|हैं|रख[\p{L}\p{M}]*|गया|गई|था|थी))(?![\p{L}\p{M}])/iu.test(text);
  /** Other questions that what is already written can answer: when, how much, which. A question to put to someone else is a thing to do. */
  // "Chashma khovai gaya": where it was put may be written somewhere. A person, a phone or a card that is lost is another matter.
  const mislaid=text=>/^(?:(?:maru|maro|mari|mara|mera|meri|mere|my|ghar (?:ni|nu|no)|ghar ki|મારું|મારો|મારી|મારા|ઘરની|मेरा|मेरी|मेरे|घर की) )?(?:cha+vi(?:o|yo)?|chabhi|chaabi|keys?|chashma|glasses|specs|charger|remote|umbrella|chatri|bottle|lunch ?box|earphones?|airpods|watch|ghadiyal|book|chopdi|notebook|ચાવી|ચશ્મા|ચાર્જર|રિમોટ|છત્રી|ઘડિયાળ|ચોપડી|चाबी|चश्मा|चार्जर|रिमोट|छाता|घड़ी|किताब) (?:khovai (?:gay[aoiu]*|gai)|kho (?:gay[aie]*|gai)|(?:is |are )?lost|nathi mal(?:ti|ta|tu|to)|nahi mil rah[aie]|ખોવાઈ (?:ગય[\p{L}\p{M}]*|ગઈ)|નથી મળત[\p{L}\p{M}]+|खो (?:गया|गई|गयी|गए)|नहीं मिल रह[\p{L}\p{M}]+)(?: (?:che|chhe|hai|hain|છે|है|हैं))?[.!।]?$|^(?:i )?(?:lost|can(?:'|’)?t find) my (?:keys?|glasses|specs|charger|remote|umbrella|bottle|earphones?|airpods|watch|book|notebook)[.!]?$/iu.test(text.trim());
  // "Which is my blood group" and "what was said with Meet" ask, although they have no mark at the end.
  const WHICH=/(?:^| )(?:kyu|kayu|kyo|kayo|kai|કયું|કયો|કઈ) (?:che|chhe|છે)$|(?: |^)(?:sathe|saathe|se|સાથે|से) (?:shu|su|kya|શું|क्या) (?:vaat|vat|baat|વાત|बात) (?:thai|thayi|hui|kari|ki|થઈ|કરી|हुई|की)(?: (?:hati|thi|che|hai|હતી|છે|थी|है))?\??$/iu;
  const asks=text=>!BANK?.read(text,'9999-12-31')&&(mislaid(text)||kept(text)||WHICH.test(text)||!/(?:^|[^\p{L}\p{M}])(?:ask|puch\p{L}*|poochh?\p{L}*|remind|yaad|પૂછ[\p{L}\p{M}]*|યાદ|पूछ[\p{L}\p{M}]*|याद)(?![\p{L}\p{M}])/iu.test(text)&&(/^(?:what time (?:is|are|does)|when (?:are|will|do|does|should)|what(?: is|'s|’s| was| are) my|how (?:much|many) (?:do|does|did|have|has|is|are|was|will))(?= )/iu.test(text)||/(?:^|[^\p{L}\p{M}])(?:kya?are|kyaare|kab|ket?l[aiou]|kitn[aei]|(?:shu|su|shun) (?:che|chhe|hatu|kahyu|kidhu)|kya (?:hai|hain|tha|thi)|ક્યારે|કેટલ[\p{L}\p{M}]+|શું (?:છે|હતું|કહ્યું|કીધું)|कब|कितन[\p{L}\p{M}]+|क्या (?:है|हैं|था|थी|कहा|बताया))(?![\p{L}\p{M}])/iu.test(text)));
  /** "What do I have tomorrow" opens that day, and "how much did I spend" opens Money. Anything else is looked for. */
  function toward(text,now){
    const place=PLACE?.said(text);if(place&&!(place.do==='talk'&&(made=>made.day||made.clock||made.danger||made.urgent||made.trouble)(parse(text,now))))return place;
    if(/how much (?:did|have) i spen|(?:ket?l[aiou]|kitn[aei]) (?:paisa |rupiya )?(?:kharch|vapr|vapar)|(?:kharch|kharcho) (?:ket?l|kitn)|કેટલ[\p{L}\p{M}]+ (?:પૈસા |રૂપિયા )?(?:ખર્ચ|વાપર)|कितन[\p{L}\p{M}]+ (?:पैसे )?ख़?र्च/iu.test(text))return {view:'money'};
    if(asks(text)&&/(?:^|[^\p{L}\p{M}])(?:classes|time ?table|lectures|ટાઇમટેબલ|ટાઈમટેબલ|ક્લાસિસ|टाइम ?टेबल)(?![\p{L}\p{M}])/iu.test(text))return {view:'classes'};
    if(/^(?:how (?:was|did) my year|show (?:me )?(?:my|the whole) year|my year$)|(?:maru|mare|mera|gayu|gaya|pichh?la|aakhu|pura) (?:varsh|varas|saal)(?= (?:kevu|kaisa|kem|batav|dikhao|juo)|\?|$)|(?:મારું|ગયું|આખું) વર્ષ(?= (?:કેવું|બતાવ)|\?|$)|(?:मेरा|पिछला|बीता|पूरा) साल(?= (?:कैसा|दिखा)|\?|$)/iu.test(text))return {view:'year'};
    if(DAYOFF?.cook(text))return {view:'food'};
    if(/^(?:what (?:shall|should|can|do) (?:we|i) (?:eat|cook)|what(?:'s| is) for (?:breakfast|lunch|dinner)|(?:(?:aaj|aaje|aje|savare|bapore|sanje|ra+tre|lunch ma|dinner ma|khane me|aaj ra+t|આજે|સવારે|બપોરે|સાંજે|રાત્રે|आज|सुबह|दोपहर|शाम|रात) ?(?:ko |को |में )?)*(?:(?:shu|su|shun) (?:khai[sy]h?u|khav(?:u|anu|a nu)|jamvu|jamishu|ban+a+v[iu]?\w*|ra+ndh\w*)|kya (?:kha(?:ye|yen|u|na|aye)|bana(?:u|ye|yen|na)|paka(?:u|ye|yen|na))|શું (?:ખાઈશું|ખાવું|જમવું|જમીશું|બનાવું|બનાવવું|બનાવીએ|બનાવીશું|રાંધું|રાંધવું)|क्या (?:खाएँ|खाएं|खाऊँ|खाना|बनाएँ|बनाएं|बनाऊँ|बनाना|पकाएँ|पकाएं|पकाऊँ)))(?= (?:dinner|lunch|ma|me|today|tonight|hai|che|છે|है)|[\s?.!]*$)/iu.test(text))return {view:'food'};
    if(/^(?:(?:mare|mane|mujhe|મારે|मुझे) )?(?:aa|this|is|आ|આ|इस) (?:week|athvadiy[aue]|haft[ae]|અઠવાડિય[\p{L}\p{M}]*|हफ़्ते|हफ्ते) ?(?:ma |mein |me |માં |में )?(?:mare |mane |mujhe |મારે |मुझे )?(?:shu|su|shun|kya|શું|क्या)(?: (?:shu|kya))? (?:che|chhe|hai|karvanu|karna|છે|है|કરવાનું|करना)(?: (?:che|hai|છે|है))?[?.]?$|^what(?:'s|’s| is| do i have)(?: (?:on|due|planned|happening|there))? (?:for )?this week[?.]?$/iu.test(text))return {view:'calendar'};
    const open=/^(?:(?:do i have|have i got|is there)(?: anything| any (?:meetings?|plans?|class(?:es)?|exams?|work))?(?: planned)?|what(?: (?:do i have|have i got|is there|is)|'s|’s)(?: on| for| planned for| happening)?|(?:(?:mare|mane|mujhe|મારે|मुझे) )?(?:aaje|aje|aaj|kale|kaale|kal|parmdivse|param divase|parso|\S*va+re?|આજે|કાલે|પરમ દિવસે|\S+વારે?|आज|कल|परसों|\S+वार(?: को)?) (?:mare |mane |mujhe |maru |મારે |मुझे |मेरा )?(?:shu|su|shun|kya|શું|क्या|(?:kai|koi|કોઈ|कोई) (?:meeting|plan|class|kaam|exam|મીટિંગ|ક્લાસ|કામ|પરીક્ષા|मीटिंग|क्लास|काम|परीक्षा))(?= ))/iu.test(text),rest=text.replace(/[?.!]+$/,'').replace(/^what['’]s /i,'').replace(/(?:^|(?<= ))(?:what|do|i|have|got|anything|any|meetings?|plans?|planned|classes|exams?|work|is|there|on|for|planned|happening|next|this|mare|mane|mujhe|maru|shu|su|shun|kya|che|chhe|hai|hain|karvanu|karna|karvu|kaam|plan|kai|koi|meeting|class|exam|કોઈ|મીટિંગ|ક્લાસ|પરીક્ષા|कोई|मीटिंग|क्लास|परीक्षा|ko|મારે|શું|છે|કરવાનું|કામ|मुझे|मेरा|क्या|है|हैं|करना|काम|को)(?= |$)/giu,'').replace(/\s+/g,' ').trim();
    if(!open)return null;const g=parse(rest||text,now);
    return g.day&&rest.split(' ').length<=2&&g.title.replace(/[\s.?]/g,'').toLocaleLowerCase()===rest.replace(/[\s.?]/g,'').toLocaleLowerCase()?{day:g.day}:null;
  }
  /** What each choice would save, or null when a date or time is still needed. */
  function ready(kind,guess){return guess.code?false:kind==='result'?!!guess.marks:kind==='trip'?!!guess.trip:kind==='chance'?!!guess.chance:kind==='wish'?!!guess.wish:kind==='cycle'?!!guess.cycle:kind==='kin'?!!guess.near:kind==='move'?!!guess.road:kind==='learnt'?!!guess.lamp:kind==='peg'?!!guess.peg:kind==='rest'?!!guess.rest:kind==='bring'?!!guess.bring:kind==='gift'?!!guess.gift:kind==='care'?!!guess.care:kind==='fact'?!!guess.fact:kind==='ache'?!!guess.ache:kind==='good'?!!guess.glad:kind==='class'?!!(guess.meets&&guess.clock):kind==='dream'?!!guess.aside:kind==='sleep'?!!guess.night:kind==='supply'?!!guess.lasts:kind==='comer'?!!guess.comes:['goal','budget'].includes(kind)?!!guess.amount:kind==='birthday'?!!guess.birthday:kind==='page'?true:kind==='came'?!!guess.amount:kind==='story'?!!guess.told:kind==='debt'?!!(guess.owed&&guess.amount):kind==='bill'||kind==='person'||kind==='note'||kind==='task'||kind==='habit'||kind==='thing'?kind!=='bill'||!!guess.day:kind==='spent'?!!guess.amount:kind==='reading'?!!guess.reading:!!guess.clock}

  /** One event for each hour, in a file that the phone's own calendar opens. Times are the wall clock, so nothing shifts with a zone. */
  function icsOf(list){
    const plain=text=>String(text).replace(/[\\;,]/g,mark=>'\\'+mark).replace(/\s+/g,' '),stamp=(day,clock)=>day.replace(/-/g,'')+'T'+clock.replace(':','')+'00',RULE={daily:'FREQ=DAILY',weekly:'FREQ=WEEKLY',monthly:'FREQ=MONTHLY',yearly:'FREQ=YEARLY'},
      fold=line=>{let out='',size=0;for(const mark of line){const bytes=new TextEncoder().encode(mark).length;if(size+bytes>73){out+='\r\n ';size=1}out+=mark;size+=bytes}return out},made=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Swasthi//EN',...list.flatMap((item,n)=>['BEGIN:VEVENT','UID:'+made+'-'+n+'-'+Math.random().toString(36).slice(2)+'@swasthi','DTSTAMP:'+made,'DTSTART:'+stamp(item.day,item.clock),'DURATION:PT15M',...(RULE[item.repeats]?['RRULE:'+RULE[item.repeats]]:[]),'SUMMARY:'+plain(item.title),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+plain(item.title),'TRIGGER:'+(item.early?'-PT'+item.early+'M':'PT0M'),'END:VALARM','END:VEVENT']),'END:VCALENDAR',''].map(fold).join('\r\n');
  }
  const api={icsOf,parse,several:(raw,now)=>{const {text,was}=sums(raw),all=eachGiven(text,now)||several(text,now)||chores(text,now)||eachDay(text,now);return was.length&&all?worded(all,was):all},ready,spoken,treeFor,asks,toward};
  parse.sums=text=>sums(text).text;
  if(typeof module!=='undefined'){module.exports=api;return}
  // Words shared from another app. They are taken out of the address before anything else can read it.
  try{if(location.hash==='#share-file'){sessionStorage.setItem('swasthi-file','1');history.replaceState(null,'',location.pathname+location.search)}}catch(_){}
  try{const shared=/^#share(?:=(.+)|-again)$/.exec(location.hash);if(shared){sessionStorage.setItem('swasthi-shared',shared[1]?decodeURIComponent(shared[1]):'');history.replaceState(null,'',location.pathname+location.search)}}catch(_){}
  // The Write button on the phone's home screen.
  try{if(location.hash==='#write'){sessionStorage.setItem('swasthi-write','1');history.replaceState(null,'',location.pathname+location.search)}}catch(_){}
  const $=id=>document.getElementById(id),t=value=>window.SaathiI18n?.t(value)||value;
  const LINE='¶';
  const NAMES={learnt:'Study time',peg:'Who has what',move:'Movement',kin:'Family health',rest:'Day off',cycle:'Cycle',wish:'Someday',bring:'To bring',result:'Results',trip:'Journeys',chance:'Applications',gift:'Gift book',care:'Home',fact:'For the doctor',ache:'What hurts',class:'Classes',task:'Task',habit:'Habits',reminder:'Reminder',meeting:'Meeting',spent:'Spent',reading:'Health',thing:'Home',birthday:'Birthday',came:'Money came in',page:'Journal',bill:'Bill',debt:'Lent and borrowed',person:'Your people',note:'Note',good:'Good moments',story:'Story',dream:'Dreams',sleep:'Sleep',supply:'What runs out',comer:'Comes every day',goal:'Something to save for',budget:'Money to live on'},VIEWS={learnt:'nights',peg:'pegs',move:'moves',kin:'kin',rest:'calendar',cycle:'cycle',wish:'someday',bring:'bring',result:'results',trip:'trips',chance:'applications',gift:'gifts',care:'home',budget:'money',comer:'daily',goal:'dreams',fact:'body',ache:'body',supply:'supplies',class:'classes',birthday:'people',came:'money',page:'journal',sleep:'sleep',dream:'dreams',story:'stories',debt:'debts',task:'tasks',habit:'habits',reminder:'reminders',meeting:'meetings',spent:'money',reading:'body',thing:'home',bill:'bills',person:'people',good:'moments'};
  let chosen=null,renamed=null,besides='',ids={},busy=false,options={},sorting=null,dreams=null,tree=null,asking=false,voiced=false,heard=false,fixed=null,held=false,unfound=null,out=new Set();
  const input=()=>$('captureText'),guess=()=>{const now=window.SaathiClock.input(new Date()),g=parse(input().value.replaceAll(LINE,' '),now);return fixed?.text===input().value?{...g,...fixed.g}:g};
  /** A question that one sentence can answer. "What do I have tomorrow" is one too. */
  const own=(g,at)=>['food','calendar','account'].includes(at?.view)&&!at.day?window.SwasthiEveryday?.asked(g.text,window.SaathiClock.input(new Date()),parse):null;
  const answerable=(g,path)=>g.bank||g.code||g.trouble||chosen!==null||g.danger||g.urgent?null:own(g,path)||(path&&!path.day&&path.view!=='money'&&path.do!=='talk'?null:path?.day>=window.SaathiClock.date()?{about:'day',from:path.day}:window.SaathiAnswers?.asked(g.text,window.SaathiClock.input(new Date()),parse)||null);
  /** "Light bill bhari didhu" says that something is done. Words that fitted nothing here are saved as they are. */
  // With a price in it, what was bought is money gone.
  const finished=g=>['learnt','peg','move','kin','rest','cycle','wish','chance','gift','care'].includes(g.kind)||g.kind==='bring'&&window.SaathiDeeds?.did(g.text)?.kind!=='out'||g.bank||g.code||g.trouble||chosen!==null||g.danger||g.urgent||sorting!==null||unfound===g.text?null:window.SaathiDeeds?.didAll(input().value)||(deed=>deed?.soft&&!['page','task'].includes(g.kind)||['spent','came','bill'].includes(g.kind)&&['more','ate'].includes(deed?.kind)?null:deed)(window.SaathiDeeds?.did(g.text))||null;
  const when=(day,clock)=>window.SaathiClock.say(day+'T'+(clock||'00:00')+'Z',{...(day.slice(0,4)===window.SaathiClock.date().slice(0,4)?{weekday:'long'}:{year:'numeric'}),day:'numeric',month:'long',...(clock?{hour:'numeric',minute:'2-digit'}:{})},'UTC');
  function detail(kind,g){
    if(g.code)return t('This is a secret code. Give it to nobody, not even someone who says they are from the bank. Swasthi does not keep it.');
    if(!ready(kind,g))return t(kind==='spent'?'Add how much, for example 40.':kind==='bill'?'Which day is it due?':'At what time?');
    if(kind==='rest')return g.rest.until===g.rest.from?when(g.day):t('{from} to {until}').replace('{from}',when(g.day)).replace('{until}',when(g.rest.until));
    if(kind==='kin'){const {kind:of,value,second,words}=g.near,S=window.SaathiSky.health;return [of==='word'?'':g.near.name,of==='born'?t('The day of birth'):of==='rasi'?t('Vaccines'):value?t(S.names[of])+' '+S.shown({kind:of,value,second}):words,['blood','allergies','conditions'].includes(of)?'':when(g.day)].filter(Boolean).join(', ')}
    if(kind==='peg'){const p=g.peg;return [p.name,p.why==='use'?t(p.way==='out'?'with {who}':'from {who}').replace('{who}',p.who):p.who||t(p.why==='fix'?'At the repair shop':'At the laundry'),p.due_on&&t('back on {day}').replace('{day}',when(p.due_on))].filter(Boolean).join(', ')}
    if(kind==='learnt'){const l=g.lamp,n=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(value),h=Math.floor(l.minutes/60),m=l.minutes%60;return [l.subject,[h&&t(h===1?'1 hour':'{count} hours').replace('{count}',n(h)),m&&t('{count} min').replace('{count}',n(m))].filter(Boolean).join(' '),when(g.day)].filter(Boolean).join(', ')}
    if(kind==='move'){const r=g.road,n=value=>new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{maximumFractionDigits:2}).format(value);return [r.what||t({walk:'Walk',run:'Run',ride:'Cycling',gym:'Exercise',yoga:'Yoga',swim:'Swimming',dance:'Dance'}[r.kind]),r.km&&t('{count} km').replace('{count}',n(r.km)),r.steps&&t('{count} steps').replace('{count}',n(r.steps)),r.minutes&&t('{count} min').replace('{count}',n(r.minutes)),when(g.day)].filter(Boolean).join(', ')}
    if(kind==='cycle')return [t(g.cycle.what==='ended'?'It ended':'It began'),when(g.day)].join(', ');
    if(kind==='wish')return [t({watch:'To watch',read:'To read',go:'To go to',learn:'To learn',do:'To do or try'}[g.wish.kind]),g.wish.told_by&&t('From {name}').replace('{name}',()=>g.wish.told_by)].filter(Boolean).join(', ');
    if(kind==='bring')return g.bring.map(item=>[item.name,item.amount].filter(Boolean).join(' ')).join(', ');
    if(kind==='gift')return [t(g.gift.way==='gave'?'You gave {amount}':'They gave {amount}').replace('{amount}',new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(g.gift.amount)),g.gift.occasion&&t(g.gift.occasion),when(g.gift.day)].filter(Boolean).join(', ');
    if(kind==='care'){const c=g.care,km=c.km&&t('{km} km').replace('{km}',new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(c.km));return [c.kind==='plan'?t('Next service at {km} km').replace('{km}',new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(c.km)):t({done:c.words,broke:'Not working',fixed:'Working again',km:'On the meter'}[c.kind]),c.kind!=='plan'&&km,c.cost&&new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(c.cost),c.kind!=='plan'&&when(c.day)].filter(Boolean).join(', ')}
    if(kind==='chance')return [g.chance.role,t({ready:'Not sent yet',sent:'Sent today',yes:'They said yes',no:'Let go'}[g.chance.stage]),g.chance.day&&t('Last day: {day}').replace('{day}',when(g.chance.day))].filter(Boolean).join(', ');
    if(kind==='trip'){const days=Math.round((Date.parse(g.trip.last)-Date.parse(g.trip.first))/864e5)+1;return [days>1?t('{from} to {until}, {count} days').replace('{from}',when(g.trip.first)).replace('{until}',when(g.trip.last)).replace('{count}',days):when(g.trip.first),g.trip.clock&&t('leaving at {time}').replace('{time}',window.SaathiClock.say('2026-01-01T'+g.trip.clock+'Z',{hour:'numeric',minute:'2-digit'},'UTC'))].filter(Boolean).join(', ')}
    if(kind==='result')return [t('{got} of {out}').replace('{got}',Number(g.marks.got)).replace('{out}',Number(g.marks.out)),g.marks.title].filter(Boolean).join(', ');
    if(kind==='budget')return t('I have ₹{amount}, and it must last until {until}.').replace('{amount}',new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN').format(g.amount)).replace('{until}',when(g.day));
    const parts=[];
    if(['bill','spent','came','debt','dream','goal'].includes(kind)&&g.amount)parts.push(new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:g.amount%1?2:0}).format(g.amount));
    if(kind==='debt'){parts.unshift(t(g.owed.way==='lent'?'I lent to':'I borrowed from'));if(g.owed.note)parts.push(g.owed.note)}
    else if(kind==='person')parts.push(t({3:'every 3 days',7:'every week',14:'every 2 weeks',30:'every month',90:'every 3 months'}[g.every_days]||'every {count} days').replace('{count}',g.every_days));
    else if(kind==='birthday')parts.push(new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date('2024-'+g.birthday.day)),t('Every year').toLocaleLowerCase());
    else if(kind==='class')parts.push(g.meets.map(d=>window.SaathiClock.say('2027-01-0'+(4+d)+'T00:00Z',{weekday:g.meets.length>3?'short':'long'},'UTC')).join(', '),window.SaathiClock.say('2027-01-04T'+g.clock+'Z',{hour:'numeric',minute:'2-digit'},'UTC'),t('Every week').toLocaleLowerCase());
    else if(kind==='page'){const now=window.SaathiClock.date();if(g.day&&g.day<now)parts.push(g.day===plus(now,-1)?t('Yesterday'):when(g.day));parts.push(t('A page only you can read.'))}
    else if(kind==='spent'||kind==='came'){const now=window.SaathiClock.date();parts.push(!g.day||g.day>=now?t('Today').toLocaleLowerCase():g.day===plus(now,-1)?t('Yesterday').toLocaleLowerCase():when(g.day))}
    else if(kind==='reading')parts.push(t({pressure:'Blood pressure',sugar:'Blood sugar',temperature:'Temperature',weight:'Weight',oxygen:'Oxygen'}[g.reading.kind])+' '+g.reading.value+(g.reading.second?'/'+g.reading.second:''),t('Today').toLocaleLowerCase());
    else if(kind==='thing'){if(g.place)parts.push(t('Kept: {place}').replace('{place}',g.place));if(g.day)parts.push(when(g.day));if(g.months)parts.push(t({1:'every month',12:'every year'}[g.months]||'every {count} months').replace('{count}',g.months));if(g.days)parts.push(t({7:'every week',14:'every 2 weeks'}[g.days]||'every {count} days').replace('{count}',g.days));if(!parts.length)parts.push(t('Saved as you wrote it.'))}
    else if(kind==='dream'){const mine=meant(g);if(mine)parts.push(mine.name);else if(dreams&&!dreams.length)parts.push(t('Nothing is growing yet. Plant it first.'))}
    else if(kind==='sleep'){const at=value=>window.SaathiClock.say(value+':00Z',{hour:'numeric',minute:'2-digit'},'UTC');parts.push(at(g.night.from)+' – '+at(g.night.to))}
    else if(kind==='fact')parts.push(t({blood:'Blood group',allergies:'Allergies',medicines:'Medicines',conditions:'Conditions'}[g.fact.kind])+': '+g.fact.value);
    else if(kind==='ache')parts.push(g.ache.began===window.SaathiClock.date()?t('Since today.'):t('Since {day}.').replace('{day}',when(g.ache.began)));
    else if(kind==='supply'){const days=Math.min(3650,Math.floor(Number(g.lasts.amount)*g.lasts.every_days/Number(g.lasts.used)+1e-9));parts.push(t(days===1?'Enough for 1 day, through {day}.':'Enough for {count} days, through {day}.').replace('{count}',days).replace('{day}',when(plus(window.SaathiClock.date(),days-1))))}
    else if(kind==='comer'){const rate=new Intl.NumberFormat((document.documentElement.lang||'en')+'-IN',{style:'currency',currency:'INR',minimumFractionDigits:Number(g.comes.rate)%1?2:0}).format(g.comes.rate);parts.push(t(g.comes.monthly?'{rate} for the month.':!Number(g.comes.rate)?g.comes.unit?'{usual} each day. You can write the price later.':'It comes every day. You can write the price later.':'{usual} each day, {rate} for one.').replace('{usual}',[g.comes.usual,g.comes.unit].filter(Boolean).join(' ')).replace('{rate}',rate))}
    else if(kind==='habit')parts.push(t(g.repeats==='weekly'||g.repeats===7?'every week':'every day'));
    else if(kind==='note')parts.push(t('Saved as you wrote it.'));
    else if(kind==='story')parts.push(t('A story from {name}').replace('{name}',g.told.who));
    else if(kind==='good')parts.push(t('One flower, for a day that is dark.'));
    else{
      if(g.day)parts.push(when(g.day,kind==='bill'?null:g.clock)+(kind==='meeting'&&g.minutes?' – '+window.SaathiClock.say(new Date(Date.parse(g.day+'T'+g.clock+'Z')+g.minutes*6e4),{hour:'numeric',minute:'2-digit'},'UTC'):''));else parts.push(t('No date'));
      const word={bill:{monthly:'Every month',yearly:'Every year'},meeting:{weekly:'Every week'},reminder:{daily:'Every day',weekly:'Every week'}}[kind]?.[g.repeats];if(word)parts.push(t(word).toLocaleLowerCase());
    }
    return parts.join(', ');
  }
  const meant=g=>dreams&&(tree===null?treeFor(g.aside.name,dreams):dreams.find(item=>item.id===tree)||null);
  /** The trees that can be given something, and a place to plant one that is not there yet. */
  /** A new habit holds best when it follows something that already happens every day. One press ties it there, and it stays a choice. */
  const AFTER=['after waking','after tea','after lunch','after dinner','before sleep'];
  function anchor(kind,g){
    const box=$('captureAnchor');if(!box)return;const title=()=>$('captureTitle').value,tied=AFTER.find(words=>title().endsWith(', '+t(words)));
    box.hidden=kind!=='habit'||g.repeats==='weekly'||!tied&&/(?<![\p{L}\p{M}])(?:after|before|pachh?i|pahel[au]|pehl[au]|ba+d|પછી|પહેલાં?|के बाद|से पहले)(?![\p{L}\p{M}])/iu.test(title());if(box.hidden)return;
    $('captureAnchorList').replaceChildren(...AFTER.map(words=>{const button=document.createElement('button');button.type='button';button.textContent=t(words[0].toUpperCase()+words.slice(1));button.setAttribute('aria-pressed',String(words===tied));
      button.onclick=()=>{const bare=tied?title().slice(0,-t(tied).length-2):title();renamed=words===tied?bare:(bare.slice(0,90)+', '+t(words));$('captureTitle').value=renamed;anchor(kind,g);$('captureAnchorList').children[AFTER.indexOf(words)].focus()};return button}));
  }
  /** What is missing is asked with a touch: a bill wants a day, a reminder wants an hour. The words go into the box, where they can still be changed. */
  const WHEN={once:['today','tomorrow','in 7 days','on the 1st','on the 10th'],monthly:['on the 1st','on the 5th','on the 10th','on the 15th','on the 20th'],hour:['at 9 am','at 1 pm','at 5 pm','at 9 pm']};
  function missing(kind,g){
    const box=$('captureWhen');if(!box)return;const set=ready(kind,g)?null:kind==='bill'&&!g.day?(g.repeats==='monthly'?WHEN.monthly:WHEN.once):['reminder','meeting'].includes(kind)&&!g.clock?WHEN.hour:null;
    box.hidden=!set;if(!set)return;$('captureWhenAsk').textContent=$('captureDetail').textContent;$('captureDetail').textContent='';
    $('captureWhenList').replaceChildren(...set.map(words=>{const button=document.createElement('button');button.type='button';button.textContent=t(words[0].toUpperCase()+words.slice(1));
      button.onclick=()=>{const keep=$('captureTitle').value;chosen=kind;renamed=keep||renamed;input().value=(input().value.trim().replace(/[.!।]+$/u,'')+' '+t(words)).slice(0,input().maxLength);show();($('captureSave').disabled?input():$('captureSave')).focus()};return button}));
  }
  function trees(kind,g){
    const box=$('captureTrees');box.hidden=kind!=='dream';if(box.hidden)return;
    if(!dreams){$('captureTreeList').replaceChildren();box.querySelector('p').hidden=true;if(asking)return;asking=true;options.api('/api/dreams').then(data=>{asking=false;dreams=data.dreams.filter(item=>!item.came_true);show()}).catch(error=>{asking=false;options.notify(t(error.message),'error')});return}
    const mine=meant(g),press=(words,own,pressed,run)=>{const button=document.createElement('button');button.type='button';button.textContent=words;if(own)button.setAttribute('data-user-content','');if(pressed!==null)button.setAttribute('aria-pressed',String(pressed));button.onclick=run;return button};
    box.querySelector('p').hidden=!dreams.length;
    $('captureTreeList').replaceChildren(...dreams.map(item=>press(item.name,true,item===mine,()=>{tree=item.id;show();$('captureTreeList').querySelector('[aria-pressed=true]').focus()})),press(t(dreams.length?'Something new':'Plant it'),false,null,async()=>{await window.SaathiTools.load('dreams');window.openView('dreams');window.SaathiDreams.plant(g.aside.name);dreams=null}));
  }
  /** Several things written in one breath, unless the person wants them kept as one. */
  const marked=words=>/\S\s*\n\s*\S/.test(words)&&api.several(words,window.SaathiClock.input(new Date()))?words.trim().replace(/\s*\n\s*/g,' '+LINE+' ').replace(/[^\S\n]+/g,' '):null;
  const parted=()=>chosen===null?api.several(input().value.replaceAll(LINE,'\n'),window.SaathiClock.input(new Date())):null;
  const called=g=>g.kind==='learnt'?g.lamp.subject||t('Study time'):g.kind==='peg'?g.peg.name:g.kind==='move'?t('Movement'):g.kind==='kin'?g.near.name:g.kind==='cycle'?t('Cycle'):g.kind==='rest'?g.rest.words||t('Day off'):g.kind==='birthday'?g.birthday.name:g.kind==='budget'||g.kind==='goal'&&g.title==='Savings'?t(g.title):g.title[0].toLocaleUpperCase()+g.title.slice(1);
  function each(list){
    const box=$('captureList');box.hidden=!list;$('capturePreview').classList.toggle('many',!!list);if(!list){box.replaceChildren();return}
    $('captureTrees').hidden=$('captureTitle').closest('label').hidden=true;$('captureKinds').replaceChildren();
    const rows=document.createElement('ul'),one=document.createElement('button');one.type='button';one.className='sky-link';one.textContent=t('Keep it as one');one.onclick=()=>{chosen='note';renamed=input().value.replaceAll(LINE,' ').replace(/\s+/g,' ').trim().slice(0,120);$('captureTitle').value=renamed;show();$('captureKinds').querySelector('[aria-pressed=true]').focus()};
    rows.append(...list.map((g,index)=>{
      const row=document.createElement('li'),label=document.createElement('label'),tick=document.createElement('input'),name=document.createElement('strong'),line=document.createElement('span');
      tick.type='checkbox';tick.checked=!out.has(index);tick.disabled=busy;tick.onchange=()=>{tick.checked?out.delete(index):out.add(index);count(list)};
      name.textContent=called(g);name.setAttribute('data-user-content','');line.textContent=detail(g.kind,g);line.setAttribute('data-user-content','');label.append(tick,name,line);row.append(label);return row}));
    box.replaceChildren(rows,one);count(list);
  }
  function count(list){const n=list.length-out.size;$('captureDetail').textContent=t(n===1?'1 thing will be kept.':'{count} things will be kept.').replace('{count}',new Intl.NumberFormat(document.documentElement.lang||'en').format(n));$('captureSave').textContent=t('Save');$('captureSave').disabled=busy||!n}
  /** Something has gone wrong: the first thing to do stands right under the words, and the rest is one press away. */
  function way(kind){
    const box=$('captureWay'),found=kind&&TROUBLE?.WAYS[kind];if(!box)return;if(box.dataset.kind===(found?kind:''))return;box.dataset.kind=found?kind:'';box.hidden=!found;if(!found)return box.replaceChildren();
    const title=document.createElement('p'),first=document.createElement('p'),acts=document.createElement('div'),all=document.createElement('button'),[words,...goes]=found.steps[0];
    title.className='way-name';title.textContent=t(found.name);first.className='way-first';first.textContent=found.list?'':t(words);acts.className='way-acts';
    for(const go of (found.list?found.steps.slice(0,3).map(step=>step[1]):goes).filter(go=>go.href)){const link=document.createElement('a');link.href=go.href;link.textContent=t(go.label);if(go.out){link.target='_blank';link.rel='noopener'}acts.append(link)}
    for(const go of goes)if(go.wave){const stay=document.createElement('button');stay.type='button';stay.textContent=t(go.label);stay.onclick=()=>{openView(go.view);window.SaathiTools.load('healer').then(()=>window.SaathiCare?.wave())};acts.append(stay)}
    all.type='button';all.className='sky-link';all.textContent=t(found.list?'See all of them':'Then what? See every step');all.onclick=()=>follow(kind);acts.append(all);box.replaceChildren(title,...(found.list?[]:[first]),acts);
  }
  async function follow(kind){await window.SaathiTools.load('urgent');window.SaathiUrgent.open(kind)}
  function show(){
    const box=$('capturePreview'),g=input().value.trim()?guess():{text:''};$('captureLast').hidden=!!g.text||!past.length;if(!g.text){box.hidden=true;$('captureCare').hidden=!held;$('captureUrgent').hidden=true;way(null);return}
    const change=mended(g);if(change){
      box.hidden=false;each(null);$('captureCare').hidden=!held;way(null);$('captureUrgent').hidden=$('captureTrees').hidden=$('captureTitle').closest('label').hidden=true;$('captureKinds').replaceChildren();$('captureSave').textContent=t(change.back?'Undo':'Change it');$('captureSave').disabled=busy;
      $('captureDetail').textContent=change.back?t('The last thing will be as it was before.'):called(change.g)+', '+detail(change.g.kind,change.g);return}
    const path=chosen===null&&!g.danger?toward(g.text,window.SaathiClock.input(new Date())):null,ask=answerable(g,path),deed=ask||path?null:finished(g),finding=!!ask||!!path||!!deed||chosen===null&&!g.danger&&asks(g.text),list=finding?null:parted(),kind=finding?null:chosen||g.kind,kinds=['class','habit','task','reminder','meeting','spent','reading','thing','debt','bill','person','birthday','came','note','page','good','story','dream','sleep','supply','comer','goal','budget','result','trip','chance','gift','care','bring','wish','cycle','kin','move','learnt','peg','rest','ache','fact'].filter(item=>(item!=='peg'||g.peg)&&(!g.peg||['peg','page','task','note'].includes(item))&&(item!=='move'||g.road)&&(item!=='learnt'||g.lamp)&&(!g.lamp||['learnt','page','task','habit'].includes(item))&&(!g.road||['move','page','task','habit'].includes(item))&&(item!=='kin'||g.near)&&(!g.near||['kin','note','task'].includes(item))&&(item!=='cycle'||g.cycle)&&(item!=='rest'||g.rest)&&(!g.cycle||item==='cycle')&&(item!=='wish'||g.wish)&&(item!=='bring'||g.bring)&&(item!=='result'||g.marks)&&(item!=='care'||g.care)&&(item!=='gift'||g.gift)&&(item!=='chance'||g.chance)&&(item!=='trip'||g.trip)&&!g.code&&(!g.bank||item==='spent'||item==='came')&&(item!=='fact'||g.fact)&&(item!=='ache'||g.ache)&&(item!=='supply'||g.lasts)&&(item!=='comer'||g.comes)&&(item!=='goal'||kind==='goal')&&(item!=='budget'||kind==='budget')&&(item!=='habit'||kind==='habit'||g.repeats==='daily')&&(item!=='class'||g.meets&&g.clock)&&(item!=='birthday'||g.birthday)&&(item!=='came'||g.amount&&(kind==='came'||kind==='spent'))&&(item!=='page'||kind==='page'||kind==='note')&&(item!=='sleep'||g.night)&&(item!=='dream'||g.aside)&&(item!=='good'||g.glad)&&(item!=='story'||g.told)&&(item!=='debt'||g.owed)&&(item!=='person'||g.talk||kind==='person')&&(item!=='spent'||g.amount)&&(item!=='reading'||g.reading)&&(item!=='thing'||kind==='thing'));
    box.hidden=false;$('captureSave').textContent=t(ask?'Ask':deed?'Mark it done':path?.do==='talk'?'Ask':path?.do?'Light it':path?.set?'Change it':path?.name?'Open it':finding?'Find it':'Save');$('captureCare').hidden=!g.danger&&!held;$('captureUrgent').hidden=!g.urgent||g.danger;way(chosen===null?g.trouble:null);
    if($('captureAnchor'))$('captureAnchor').hidden=$('captureWhen').hidden=true;each(list);if(list)return;
    $('captureKinds').replaceChildren(...kinds.map(item=>{const button=document.createElement('button');button.type='button';button.dataset.kind=item;button.textContent=t(NAMES[item]);button.setAttribute('aria-pressed',String(item===kind));button.onclick=()=>{chosen=item;show();$('captureKinds').querySelector('[aria-pressed=true]').focus()};return button}));
    if(finding){$('captureTrees').hidden=$('captureTitle').closest('label').hidden=true;$('captureDetail').textContent=ask?t(['hello','festival','now','sum'].includes(ask.about)?'Swasthi will answer.':'Swasthi will answer from what you wrote.'):deed?t(Array.isArray(deed)?'Swasthi will find each of them and mark it.':['night','morning'].includes(deed.kind)?'Swasthi will answer.':deed.kind==='move'?'Swasthi will find it and change its time.':deed.kind==='off'?'Swasthi will find it, and ask before it is taken off.':'Swasthi will find it and mark it.'):path?.day?when(path.day):path?.do==='talk'?t('This goes to the conversation, where it can be explained.'):path?.do?t(path.minutes===1?'A candle will burn for 1 minute.':'A candle will burn for {count} minutes.').replace('{count}',new Intl.NumberFormat(document.documentElement.lang||'en').format(path.minutes)):path?.set?t('Swasthi will change it on this device.'):path?t('Swasthi will open {page}.').replace('{page}',t({money:'Money',classes:'Classes',food:'Food',year:'The whole year',calendar:'Calendar'}[path.view]||path.name)):t('Swasthi will look in everything you have kept.');$('captureSave').disabled=busy;return}
    const title=$('captureTitle');trees(kind,g);title.closest('label').hidden=['learnt','peg','move','kin','rest','cycle','bring','note','page','reading','good','story','dream','sleep','ache','fact','budget'].includes(kind);title.maxLength=['result','trip','chance','gift','person','birthday','came','spent','debt','class','supply'].includes(kind)?80:kind==='comer'?60:120;if(renamed===null){const words=kind==='birthday'?g.birthday.name:kind==='person'?g.name:g.unnamed?t('Reminder'):kind==='budget'||kind==='goal'&&g.title==='Savings'?t(g.title):g.title;title.value=words[0].toLocaleUpperCase()+words.slice(1)}anchor(kind,g);
    $('captureDetail').textContent=detail(kind,g);missing(kind,g);$('captureSave').disabled=busy||!ready(kind,g)||kind==='dream'&&!(dreams&&meant(g));
  }
  function request(kind,g,title,client_id){
    const at=()=>window.SaathiClock.fromInput(g.day+'T'+g.clock);
    return {
      task:()=>['/api/tasks',{title,details:g.long?g.text:'',due_at:g.day?window.SaathiClock.fromInput(g.day+'T'+(g.clock||'23:59')):null,priority:'medium'}],
      habit:()=>['/api/habits',{name:title,frequency:g.repeats==='weekly'||g.repeats===7?'weekly':'daily'}],
      reminder:()=>['/api/reminders',{title,note:g.long?g.text.slice(0,500):'',next_run_at:at(),recurrence:['daily','weekly'].includes(g.repeats)?g.repeats:'once',email_enabled:false}],
      meeting:()=>['/api/meetings',{title,place:'',starts_at:at(),minutes:g.minutes||60,repeats:g.repeats==='weekly'?'weekly':'once',remind_minutes:60}],
      bill:()=>['/api/bills',{title,amount:g.amount,due_date:g.day,repeats:['monthly','yearly'].includes(g.repeats)?g.repeats:'once',remind_days:1,...(g.month_end?{month_end:true}:{})}],
      class:()=>['/api/classes',{name:title.slice(0,80),place:'',need:0,held:0,there:0,times:g.meets.map(weekday=>({weekday,starts:g.clock}))}],
      spent:()=>['/api/money/entries',{kind:'spent',amount:g.amount,note:title.slice(0,80),day:g.day&&g.day<window.SaathiClock.date()?g.day:window.SaathiClock.date()}],
      came:()=>['/api/money/entries',{kind:'came',amount:g.amount,note:title.slice(0,80),day:g.day&&g.day<window.SaathiClock.date()?g.day:window.SaathiClock.date()}],
      birthday:()=>['/api/people',{name:title,phone:'',every_days:30,since:window.SaathiClock.date(),birthday:g.birthday.day}],
      page:()=>['/api/journal',{title:'',content:g.text,entry_date:g.day||window.SaathiClock.date()}],
      debt:()=>['/api/debts',{way:g.owed.way,name:title,amount:g.amount,note:g.owed.note,since:g.day&&g.day<window.SaathiClock.date()?g.day:window.SaathiClock.date()}],
      reading:()=>['/api/body/readings',{...g.reading}],
      thing:()=>['/api/home',{title:title.slice(0,120),place:g.place||'',next_on:g.day||null,every_months:g.months,every_days:g.days,remind_days:g.day?g.days&&g.days<=31?0:7:null}],
      person:()=>['/api/people',{name:title,phone:'',every_days:g.every_days,since:window.SaathiClock.date(),same:true}],
      story:()=>['/api/stories',{who:g.told.who,question:'',words:g.told.words,day:window.SaathiClock.date()}],
      dream:()=>['/api/dreams/'+meant(g).id+'/moves',{amount:g.aside.amount,way:'in'}],
      sleep:()=>['/api/sleep',{slept_at:window.SaathiClock.fromInput(g.night.from),woke_at:window.SaathiClock.fromInput(g.night.to)}],
      fact:()=>['/api/body/facts/'+g.fact.kind,{value:g.fact.value}],
      ache:()=>['/api/body/aches',{words:g.ache.words,began_on:g.ache.began}],
      supply:()=>['/api/supplies',{name:title,unit:g.lasts.unit,amount:g.lasts.amount,used:g.lasts.used,every_days:g.lasts.every_days,remind_days:3}],
      rest:()=>['/api/days-off',{from:g.day,until:g.rest.until,words:g.rest.words}],
      kin:()=>g.near.kind==='born'?['/api/kin',{name:g.near.name,born_on:g.near.born}]:['/api/kin/notes',(({name,kind,value,second,words,day})=>({name,kind,value,second,words,day}))(g.near)],
      peg:()=>['/api/pegs',(({way,why,name,who,due_on})=>({way,why,name,who,due_on}))(g.peg)],
      learnt:()=>['/api/nights',{subject:g.lamp.subject,minutes:g.lamp.minutes,day:g.lamp.day}],
      move:()=>['/api/moves',(({kind,what,km,minutes,steps,day})=>({kind,what,km,minutes,steps,day}))(g.road)],
      cycle:()=>g.cycle.what==='ended'?['/api/cycles/ended',{day:g.day}]:['/api/cycles',{began_on:g.day}],
      wish:()=>['/api/someday',{kind:g.wish.kind,title:title.slice(0,120),told_by:g.wish.told_by}],
      bring:()=>['/api/bring',{items:g.bring}],
      gift:()=>['/api/gifts',{name:title.slice(0,80),way:g.gift.way,amount:g.gift.amount,thing:'',occasion:g.gift.occasion,day:g.gift.day}],
      care:()=>['/api/home/events',{title:title.slice(0,120),kind:g.care.kind,words:g.care.words?t(g.care.words):'',cost:g.care.cost,km:g.care.km,day:g.care.day}],
      chance:()=>['/api/applications',{place:title.slice(0,80),role:g.chance.role,stage:g.chance.stage,day:g.chance.day,news:true}],
      trip:()=>['/api/trips',{place:title.slice(0,80),leaves_on:g.trip.first,back_on:g.trip.last,leaves_at:g.trip.clock,ticket:'',things:[]}],
      result:()=>['/api/results',{subject:title.slice(0,80),title:g.marks.title,got:g.marks.got,out_of:g.marks.out}],
      budget:()=>['/api/money/period',{amount:g.amount,ends_on:g.day}],
      goal:()=>['/api/dreams',{name:title.slice(0,80),amount:g.amount,hoped_by:g.day||null}],
      comer:()=>['/api/daily',{name:title.slice(0,60),unit:g.comes.unit,monthly:g.comes.monthly,rest_days:[],usual:g.comes.usual,rate:g.comes.rate,since:'month'}],
      good:()=>['/api/moments',{words:g.glad,day:g.day||window.SaathiClock.date()}],
      note:()=>['/api/quick-notes',{title:g.text.slice(0,60),content:g.text}]
    }[kind]().map((part,index)=>index?{...part,client_id}:part);
  }
  /** Words written while the internet was away. One at a time, so each finds its own place. */
  function waiting(){
    const box=$('captureLater'),all=window.SaathiAway?.later.all()||[],words=all.find(item=>item!==sorting);if(!box)return;box.hidden=!words||sorting!==null;if(box.hidden)return box.replaceChildren();
    const line=document.createElement('p'),said=document.createElement('q'),act=(label,run)=>{const button=document.createElement('button');button.type='button';button.className='sky-link';button.textContent=t(label);button.onclick=run;return button};
    line.className='care-line';said.textContent=words.replace(/ *¶ */g,', ');said.setAttribute('data-user-content','');
    line.append(t('Written without the internet:')+' ',said,' ',act('Find its place',()=>{sorting=words;chosen=renamed=null;input().value=words.slice(0,input().maxLength);show();waiting();input().focus()}),' ',act('Let it go',()=>{window.SaathiAway.later.drop(words);waiting();input().focus()}));box.replaceChildren(line);
  }
  /* What was kept since this page opened, newest first. One line says it and one press takes it back. For ten minutes
     "no, 6" puts the newest right. */
  const TELL=['reminder','meeting','task','bill','spent','came','debt','birthday','goal','bring','habit','supply','class','person'],YES=/^(?:(?:yes|yeah|yep|ok(?:ay)?|sure|haa*n?|haji|ji|barabar|sachu|thik|theek|sahi|save|keep it|હા|હાં|હાજી|જી|બરાબર|સાચું|ઠીક|સેવ|ઓકે|हाँ|हां|हा|जी|ठीक|सही|सेव|ओके)(?: (?:save|keep|kar|karo|kari|do|dyo|che|chhe|hai|it|please|ha|haan|rakho|સેવ|કરો|કરી|દો|છે|રાખો|હા|सेव|करो|कर|दो|है|रखो|हाँ))*)[.!।]*$/iu,NO=/^(?:no+|nope|naa?|nahi|nahin|na na|no no|ના|ના ના|નહીં|નહિ|नहीं|ना|नही)[.!।]*$/iu;
  const past=[],recent=()=>past[0]||null,mended=g=>{const last=recent();return chosen!==null||g.danger||g.urgent||sorting!==null||!last?null:window.SwasthiMend?.mend(input().value,Date.now()-last.at<6e5?last.one:null,window.SaathiClock.input(new Date()),parse)||null};
  const told=({kind,g})=>{const own=['learnt','move','kin','reading','sleep','note','page','good','story','ache','fact','dream','budget','bring'].includes(kind),name=own?'':called({...g,kind}),line=detail(kind,g);return name+(name&&line?', ':'')+line};
  const TWICE=['reminder','meeting','bill','task','habit','birthday','thing'];
  function lately(things,undo){
    if(!undo.length)return paper();
    past.unshift({at:Date.now(),undo,one:things.length===1&&undo.length===1?{...things[0].g,kind:things[0].kind}:null,words:things.map(item=>item.kind==='cycle'?t('Cycle'):told(item)).join('; '),views:[...new Set(things.map(item=>VIEWS[item.kind]))],rings:things.filter(({kind,g})=>['reminder','meeting'].includes(kind)&&g.clock&&g.day).map(({kind,g})=>({title:called({...g,kind}),day:g.day,clock:g.clock,repeats:g.repeats,early:kind==='meeting'?15:0}))});past.splice(8);paper();
    // Who spoke it may not read it, so what was kept is said back. What is private is never said aloud.
    if(voiced){voiced=false;window.SaathiAnswers?.say([t('It is kept.'),...things.every(item=>TELL.includes(item.kind))?[past[0].words]:[]].join(' '))}
    // The same pill written twice would ring twice. It is kept first, and looked for afterwards, so nobody waits.
    const aloud=voiced,newest=past[0],only=things.length===1&&undo.length===1&&things[0],name=only&&(only.g.named||called({...only.g,kind:only.kind}));
    if(name&&TWICE.includes(only.kind))options.api('/api/answer?'+new URLSearchParams({about:'twins',kind:only.kind,title:name})).then(got=>{if(got?.n>0){newest.twin=true;paper();if(aloud)window.SaathiAnswers?.say(t('This was here already, so now it stands here twice.'),true)}}).catch(()=>{});
  }
  /** Something that was marked done. It says itself in the answer above, and here it can be taken back later. */
  const remember=(undo,views,words)=>{past.unshift({at:Date.now(),undo:[undo],one:null,words,views});past.splice(8);paper()};
  function paper(){
    const box=$('captureLast'),row=item=>{const line=document.createElement('p'),words=document.createElement('span'),back=document.createElement('button');words.setAttribute('data-user-content','');words.textContent=item.words;back.type='button';back.className='sky-link';back.textContent=t('Undo');back.setAttribute('aria-label',t('Undo')+': '+item.words);back.onclick=()=>void takeBack(item).catch(error=>options.notify(t(error.message),'error'));line.append(words,back);return line};
    const wide=box.querySelector('details')?.open||false;box.replaceChildren();if(past.length){
      const [last,...before]=past;box.append(row(last));
      if(last.one&&['reminder','meeting','task','bill','spent','came','debt'].includes(last.one.kind)){const hint=document.createElement('small');hint.textContent=t(last.one.clock?'To change it, say “no, 6 pm”.':'To change it, say “no, 60” or “no, Friday”.');box.append(hint)}
      if(last.twin){const line=document.createElement('p'),words=document.createElement('span'),keep=document.createElement('button');line.className='capture-bell';line.setAttribute('role','status');words.textContent=t('This was here already, so now it stands here twice.');keep.type='button';keep.className='sky-link';keep.textContent=t('Keep only one');keep.onclick=()=>void takeBack(last).catch(error=>options.notify(t(error.message),'error'));line.append(words,keep);box.append(line)}
      else if(last.rings?.length)bell(box,last.rings);
      if(before.length){const more=document.createElement('details'),head=document.createElement('summary');head.textContent=t('Before this');more.open=wide;more.append(head,...before.map(row));box.append(more)}
    }
    box.hidden=!past.length||!!input().value.trim();
  }
  /** A reminder that cannot ring is a promise nobody keeps, so it is said at once, with the two ways to change it. */
  function bell(box,list){
    const status=window.SaathiWorkspace?.pushStatus?.();if(!status||status==='unknown')return;
    const line=document.createElement('p'),words=document.createElement('span'),press=(label,run)=>{const button=document.createElement('button');button.type='button';button.className='sky-link';button.textContent=t(label);button.onclick=run;line.append(button)};
    line.className='capture-bell';words.textContent=t(status==='on'?'The alert can come up to half an hour late.':'This phone will not ring for it yet.');line.append(words);
    if(status==='off'&&window.SaathiWorkspace.canRing?.())press('Let it ring',async()=>{await window.SaathiWorkspace.togglePush();paper()});
    press('Put it in the phone’s calendar',()=>{const link=document.createElement('a'),url=URL.createObjectURL(new Blob([icsOf(list)],{type:'text/calendar'}));link.href=url;link.download='swasthi.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),6e4);options.notify(t('Open the file, and the phone’s calendar will ring on the minute.'),'success')});
    box.append(line);
  }
  async function takeBack(item=recent()){
    if(!item||item.going)return;item.going=true;
    // The newest goes first, and one that was taken back is not tried twice.
    try{while(item.undo.length){await item.undo.at(-1)();item.undo.pop()}}finally{item.going=false}
    const place=past.indexOf(item);if(place>=0)past.splice(place,1);window.SaathiAnswers?.hush();paper();options.notify(t('It is as it was before.'),'success');input().focus();for(const view of item.views)await options.saved(null,view);
  }
  async function mendLast(found){
    if(busy)return;busy=true;show();
    try{
      if(found.back)await takeBack();
      else{
        // The new one is safe before the old one goes.
        const g=found.g,undo=await keep(g.kind,g,g.named||called(g)),old=past.shift();lately([{kind:g.kind,g}],undo?[undo]:[]);await old.undo[0]();
        options.notify(t('Changed.'),'success');await options.saved(g.kind,VIEWS[g.kind]);
      }
      busy=false;clear();input().focus();
    }catch(error){options.notify(t(error.message),'error')}finally{busy=false;show()}
  }
  /** Things read from a paper. Each one that is in its place is told at once, so a second try never keeps it twice. */
  async function keepAll(list,placed,quiet){
    const undo=[],kept=[];
    try{for(const [index,g] of list.entries()){const back=await keep(g.kind,g,called(g));if(back)undo.push(back);kept.push({kind:g.kind,g});placed(index)}}
    finally{ids={};if(kept.length){lately(kept,undo);for(const kind of new Set(kept.map(item=>item.kind)))await options.saved(kind,VIEWS[kind])}}
    if(!quiet)options.notify(t(kept.length===1?'1 thing is in its place.':'{count} things are in their places.').replace('{count}',new Intl.NumberFormat(document.documentElement.lang||'en').format(kept.length)),'success');
  }
  async function all(list){
    if(busy)return;const chosenOnes=list.filter((_,index)=>!out.has(index));if(!chosenOnes.length)return;busy=true;show();
    try{
      const undo=[];for(const g of chosenOnes){const back=await keep(g.kind,g,called(g));if(back)undo.push(back)}lately(chosenOnes.map(g=>({kind:g.kind,g})),undo);
      if(sorting!==null){window.SaathiAway.later.drop(sorting);sorting=null}
      busy=false;clear();waiting();options.notify(t(chosenOnes.length===1?'1 thing is in its place.':'{count} things are in their places.').replace('{count}',new Intl.NumberFormat(document.documentElement.lang||'en').format(chosenOnes.length)),'success');input().focus();
      for(const kind of new Set(chosenOnes.map(g=>g.kind)))await options.saved(kind,VIEWS[kind]);
    }catch(error){
      if(navigator.onLine===false&&!chosenOnes.some(g=>g.cycle)&&window.SaathiAway?.later.add(input().value)){sorting=null;busy=false;clear();waiting();options.notify(t('No internet now. Your words are kept on this phone.'),'info')}
      else options.notify(t(error.message),'error');
    }finally{busy=false;show()}
  }
  /** Keeps one thing, and gives back what takes it away again. */
  async function keep(kind,g,title){
    const put=(path,method,value)=>()=>options.api(path,{method,...(value?{body:JSON.stringify(value)}:{})});
    // The same words keep one id, so a retry after a lost reply cannot save twice.
    const [url,body]=request(kind,g,title,'');const key=url+JSON.stringify(body);body.client_id=ids[key]??=crypto.randomUUID();
    // A birthday of someone already on the list is written beside their name, so nobody is there twice.
    const known=kind==='birthday'&&(await options.api('/api/people')).people.find(person=>person.name.toLocaleLowerCase()===title.toLocaleLowerCase());
    if(kind==='fact'){
      // An allergy is added to what stands there. Nothing a person wrote before is replaced by a passing line.
      const before=(await options.api('/api/body')).facts[g.fact.kind]||'',there=before.toLocaleLowerCase().split(/,\s*/).includes(g.fact.value.toLocaleLowerCase());
      if(!there)await options.api('/api/body/facts/'+g.fact.kind,{method:'PUT',body:JSON.stringify({value:g.fact.kind==='blood'||!before?g.fact.value:before+', '+g.fact.value})});
      return there?null:put('/api/body/facts/'+g.fact.kind,'PUT',{value:before});
    }
    if(known){await options.api('/api/people/'+known.id,{method:'PATCH',body:JSON.stringify({birthday:g.birthday.day})});return put('/api/people/'+known.id,'PATCH',{birthday:known.birthday||null})}
    if(kind==='class'){
      // A class that is already in the sky gains these times and keeps its count.
      const same=(await options.api('/api/classes')).classes.find(item=>item.name.toLocaleLowerCase()===title.toLocaleLowerCase());
      if(same){const {name,place,need,held,there,times}=same;await options.api('/api/classes/'+same.id,{method:'PUT',body:JSON.stringify({name,place,need,held,there,times:[...times,...body.times]})});return put('/api/classes/'+same.id,'PUT',{name,place,need,held,there,times})}
    }
    if(kind==='cycle'&&g.cycle.what==='ended'){const got=await options.api(url,{method:'POST',body:JSON.stringify(body)});return put('/api/cycles/'+got.cycle.id,'PUT',got.before)}
    if(kind==='bring'){await options.api(url,{method:'POST',body:JSON.stringify(body)});return put('/api/bring/said/'+body.client_id,'DELETE')}
    const got=await options.api(url,{method:'POST',body:JSON.stringify(body)}),id=got.move||got.id||Object.values(got).find(part=>part?.id)?.id;
    // What broke may still be under its warranty, and then it need not cost anything.
    besides=got.warranty?t('Its warranty runs until {day}. The repair may cost nothing.').replace('{day}',when(got.warranty)):'';
    // News about one already there moved it. Taking the news back puts it where it was, and never removes it.
    if(got.before)return put(url+'/'+id,'PUT',got.before);
    return got.known||!id?null:put(url+'/'+id,'DELETE');
  }
  function clear(){chosen=renamed=dreams=tree=fixed=null;heard=false;out.clear();ids={};$('captureForm').reset();show()}
  function connect(value){
    options=value;const form=$('captureForm');if(!form)return;
    input().oninput=()=>{voiced=heard=false;fixed=null;window.SaathiAnswers?.hush();chosen=renamed=tree=null;out.clear();if(!input().value.trim()&&sorting!==null){sorting=null;waiting()}show()};$('captureTitle').oninput=event=>{renamed=event.target.value};
    if($('capturePhoto'))$('capturePhoto').onclick=()=>void photo();
    $('captureHow').onclick=()=>void window.SaathiAnswers?.answer({about:'hello',lost:true},t('Show me how'),options.api,false);
    // A one-line box drops line breaks, and with them where one thing ends. They are kept as a small mark.
    input().addEventListener('paste',event=>{
      const words=event.clipboardData?.getData('text/plain')||'';const lines=marked(words);if(!lines)return;
      event.preventDefault();const box=input();box.setRangeText(lines.slice(0,box.maxLength),box.selectionStart,box.selectionEnd,'end');box.dispatchEvent(new Event('input',{bubbles:true}));
    });
    form.onsubmit=async event=>{
      event.preventDefault();const g=guess(),kind=chosen||g.kind,change=mended(g);if(change)return mendLast(change);const path=chosen===null&&!g.danger?toward(g.text,window.SaathiClock.input(new Date())):null,ask=answerable(g,path);
      if(ask){if(busy)return;busy=true;show();const aloud=voiced;try{const found=await window.SaathiAnswers.answer(ask,g.text,options.api,aloud);busy=false;if(found){voiced=false;clear()}else window.SaathiHub.search(g.text)}catch(error){options.notify(t(error.message),'error')}finally{busy=false;show()}return}
      if(path){clear();if(path.set||path.name||path.do)return void window.SwasthiPlaces.go(path,options);if(path.view==='year')return window.SaathiHub.year();window.openView(path.view||'calendar');if(path.day){await window.SaathiTools.load('calendar');await window.SaathiMonth.show(path.day)}return}
      const deed=finished(g);
      if(deed){
        if(busy)return;busy=true;show();const aloud=voiced;
        const tools={api:options.api,notify:options.notify,changed:view=>options.saved(null,view),aloud,remember,forget:()=>{past.shift();paper()}};
        try{
          if(Array.isArray(deed)){
            const left=await window.SaathiDeeds.tellAll(deed,g.text,tools);busy=false;voiced=false;if(!left.length)return clear();
            // What could not be placed stays in the box, as it was written.
            chosen=renamed=null;input().value=left.join(', ');unfound=left.length>1?guess().text:null;options.notify(t('Some words did not fit anything here. They are still in the box.'),'info');return;
          }
          const found=await window.SaathiDeeds.tell(deed,g.text,tools);busy=false;if(found===true){voiced=false;clear()}else if(found)unfound=g.text;else{unfound=g.text;
            // No jar at home by that name: what ran out goes on the list for the shop.
            // A line of the day belongs in the journal when nothing was there to be marked.
            if(['bring','page','good'].includes(g.kind)||['spent','came'].includes(g.kind)&&g.amount)return void setTimeout(()=>$('captureForm').requestSubmit());// What was done is over, so it is offered to the journal and not as work still to do.
            if(g.kind==='task'&&!['off','move'].includes(deed.kind))chosen='page';if(deed.kind==='ate'&&chosen==='page')return void setTimeout(()=>$('captureForm').requestSubmit());options.notify(t('Nothing by that name is here. You can save the words as they are.'),'info')}}
        catch(error){if(navigator.onLine===false)unfound=g.text;options.notify(t(error.message),'error')}finally{busy=false;show()}return;
      }
      if(chosen===null&&!g.danger&&asks(g.text)){window.SaathiHub.search(g.text);return}const list=parted();if(list)return all(list);if(busy||!g.text||!ready(kind,g)||kind==='dream'&&!(dreams&&meant(g)))return;
      const title=kind==='cycle'?t('Cycle'):kind==='learnt'?t('Study time'):kind==='move'?t('Movement'):kind==='peg'?g.peg.name:kind==='kin'?g.near.name:kind==='rest'?called(g):['bring','note','page','reading','good','story','dream','sleep','ache','fact'].includes(kind)?g.text:$('captureTitle').value.trim();if(!title){$('captureTitle').focus();return}
      busy=true;show();
      try{
        const back=await keep(kind,g,title);lately([{kind,g:{...g,title,named:title}}],back?[back]:[]);
        if(sorting!==null){window.SaathiAway.later.drop(sorting);sorting=null}
        held||=g.danger;busy=false;clear();waiting();options.notify(t('Saved in {place}.').replace('{place}',t({peg:'Who has what',learnt:'Study time',move:'Movement',kin:'Family health',rest:'Calendar',cycle:'Cycle',wish:'Someday',bring:'To bring',result:'Results',trip:'Journeys',chance:'Applications',gift:'Gift book',care:'Home',fact:'Health',ache:'Health',class:'Classes',birthday:'Your people',came:'Money',page:'Journal',task:'Planner',reminder:'Reminders',meeting:'Meetings',spent:'Money',reading:'Health',thing:'Home',bill:'Bills',debt:'Lent and borrowed',person:'Your people',note:'Notes',good:'Good moments',story:'Stories',dream:'Dreams',goal:'Dreams',budget:'Money',sleep:'Sleep',supply:'What runs out',comer:'Comes every day'}[kind]))+(besides?' '+besides:''),'success');input().focus();await options.saved(kind,VIEWS[kind]);
      }catch(error){
        // Without the internet the words stay on this phone, to be sorted later.
        if(navigator.onLine===false&&kind!=='cycle'&&window.SaathiAway?.later.add(g.text)){held||=g.danger;sorting=null;clear();waiting();options.notify(t('No internet now. Your words are kept on this phone.'),'info')}
        else options.notify(t(error.message),'error');
      }finally{busy=false;show()}
    };
    receive();hear();waiting();
    // The rules are made ready while nobody is typing, so the first letter does not wait for them on a slow phone.
    // One small piece at a time, so a finger on the page is never kept waiting behind them.
    {const now=window.SaathiClock.input(new Date()),line='kale vachhe kaik 5 vage',idle=window.requestIdleCallback||setTimeout;
    const pieces=[()=>CARE.heavy(line),()=>CARE.urgent(line),()=>TROUBLE.read(line),()=>KIN.said(line,now,()=>({})),()=>MOVE.said(line,now),()=>parse(line,now),()=>several(line,now),()=>toward(line,now),()=>window.SaathiAnswers?.asked(line,now,parse),()=>window.SaathiDeeds?.did(line)];
    const warm=()=>{const piece=pieces.shift();if(!piece)return;piece();idle(warm)};idle(warm)}
  }
  /** Speaking fills the same box. The browser does the listening; nothing is saved until the person presses Save. */
  function hear(){
    const button=$('captureSpeak');if(!button||!button.hidden)return;let held_=null,said_='';
    listen(button,$('captureHelp'),text=>{text=spoken(text);held_??=heard&&input().value?{text:input().value,fixed,chosen,renamed}:{};
      // The next few words may belong to what was just read back: yes, no, a day, an hour.
      const mine=held_.text&&text.length<61?reply(text,held_):null;voiced=true;window.SaathiAnswers?.hush();
      if(mine){input().value=held_.text;chosen=held_.chosen;renamed=held_.renamed;fixed=mine.g?{text:held_.text,g:mine.g}:held_.fixed;said_=mine.yes?'yes':mine.no?'no':''}else{input().value=text.slice(0,input().maxLength);chosen=renamed=fixed=null;said_=''}
      show()},()=>{
      const answered=said_,alone=!answered&&(YES.test(input().value)||NO.test(input().value));held_=null;said_='';
      // A yes or a no with nothing waiting for it is not a thing to keep.
      if(alone){clear();voiced=false;return}
      if(answered==='no'){clear();voiced=false;window.SaathiAnswers?.say(t('It was not kept.'));return void options.notify(t('It was not kept.'),'info')}
      if(answered==='yes'&&!$('captureSave').disabled)return void $('captureForm').requestSubmit();
      // In simple view a spoken question is answered at once. Anything that would be kept still waits for Save.
      if(window.SaathiSimpleView?.on()){const g=guess();if(g.trouble)return void follow(g.trouble);const way=toward(g.text,window.SaathiClock.input(new Date()));if(!mended(g)&&(way?.set||way?.name||way?.do||answerable(g,way))){$('captureForm').requestSubmit();return}readBack(g)}
      heard=true;($('captureSave').disabled?input():$('captureSave')).focus()},message=>options.notify(message,'info'));
  }
  /** What a few spoken words say about the line that is waiting to be kept, or null when they are a line of their own. */
  function reply(words,was){
    const line=words.trim();if(YES.test(line))return {yes:true};if(NO.test(line))return {no:true};
    const now=window.SaathiClock.input(new Date()),box=input().value;if(api.several(was.text,now))return null;
    const g={...parse(was.text.replaceAll(LINE,' '),now),...was.fixed?.g,...(was.chosen?{kind:was.chosen}:{})};if(g.danger||g.urgent||g.trouble||input().value!==box)return null;
    const change=window.SwasthiMend?.mend(line,g,now,parse);if(!change)return null;if(change.back)return {no:true};
    const {day,clock,amount}=change.g;return {g:{day,clock,amount}};
  }
  /** Simple view says what it understood before it is kept, so nobody has to read small words to be sure. */
  function readBack(g){
    if(g.danger||g.urgent||g.code||g.cycle)return;const see=id=>{const box=$(id);return box&&!box.closest('[hidden]')?(box.value||box.textContent||'').trim():''};
    const asks_=see('captureWhenAsk'),list=parted();
    window.SaathiAnswers?.say(asks_||[list?list.filter((_,index)=>!out.has(index)).map(item=>TELL.includes(item.kind)?told({kind:item.kind,g:item}):called(item)).join('; ')+'.':TELL.includes(chosen||g.kind)&&!$('captureTitle').closest('label').hidden?$('captureTitle').value+',':'',see('captureDetail')+'.',$('captureSave').disabled?'':t('To keep it, press Save, or press Speak and say “yes”.')].filter(Boolean).join(' ').replace(/([.।?!])\.+/gu,'$1'));
  }
  /** One ear for every place that can be spoken to. The button stays hidden where the browser cannot listen. */
  function listen(button,help,said_,done,tell){
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Recognition)return;
    let ear=null,usual='',heard=false;button.hidden=false;
    const rest=message=>{ear=null;button.classList.remove('listening');button.setAttribute('aria-pressed','false');help.textContent=t(usual);if(message)tell(t(message))};
    button.onclick=()=>{
      if(ear){ear.stop();return}
      window.speechSynthesis?.cancel();usual=help.dataset.usual??=help.textContent;heard=false;
      const mine=ear=new Recognition();mine.lang={gu:'gu-IN',hi:'hi-IN'}[document.documentElement.lang]||'en-IN';mine.interimResults=true;mine.continuous=false;
      mine.onresult=event=>{if(ear!==mine)return;const said=[...event.results].map(result=>result[0].transcript).join(' ').trim();if(!said)return;heard=true;said_(said)};
      mine.onerror=event=>{if(ear!==mine)return;rest(event.error==='aborted'?'':['not-allowed','service-not-allowed'].includes(event.error)?'The microphone is blocked. Allow it in your browser, or type instead.':event.error==='network'?'The speech service cannot be reached. Please type it instead.':'Nothing was heard. Please try once more.')};
      mine.onend=()=>{if(ear!==mine)return;rest(heard?'':'Nothing was heard. Please try once more.');if(heard)done()};
      button.classList.add('listening');button.setAttribute('aria-pressed','true');help.textContent=t('Listening. Your browser turns the sound into words, and its maker may process it. Swasthi never keeps the sound.');
      try{mine.start()}catch(_){rest('Nothing was heard. Please try once more.')}
    };
    window.addEventListener('pagehide',()=>ear?.abort());return ()=>ear?.abort();
  }
  /** A message shared from another app is also held to the light, on this device, before anyone answers it. */
  async function doubt(words){
    try{await window.SaathiTools.load('real')}catch(_){return}
    const real=window.SaathiReal;if(!real?.show||real.level(real.look(words))!=='stop')return;
    $('captureDoubt').hidden=false;$('captureLook').onclick=()=>{$('captureDoubt').hidden=true;real.show(words);window.openView('real')};input().addEventListener('input',()=>{$('captureDoubt').hidden=true},{once:true});
  }
  /** A statement shared from a payment app. It is taken from this phone once, and an old one is let go unread. */
  async function photo(file){try{await window.SaathiTools.load('paper');window.SwasthiPaper.open(file)}catch(error){options.notify(t(error.message),'error')}}
  async function brought(){
    let asked=false;try{asked=sessionStorage.getItem('swasthi-file')==='1';sessionStorage.removeItem('swasthi-file')}catch(_){}
    try{
      const held=await window.caches?.match('/shared-file');if(!held)return asked?options.notify(t('Swasthi was still getting ready. Please share it once more.'),'info'):undefined;
      const fresh=Date.now()-Number(held.headers.get('X-At'))<6e5,body=await held.blob(),file=new File([body],decodeURIComponent(held.headers.get('X-Name')||'file'),{type:body.type});
      for(const name of await caches.keys())await (await caches.open(name)).delete('/shared-file');
      if(!fresh)return;if(/^image\//.test(file.type)){window.openView('overview');return void photo(file)}window.openView('money');await window.SaathiTools.load('money');await window.SaathiTools.load('statement');window.SaathiStatement.open(file);
    }catch(error){options.notify(t(error.message),'error')}
  }
  /** Puts shared words in the box. Nothing is saved until the person presses Save. */
  /** The page above still grows for a moment after it opens, and would push the words out of sight. */
  function keepInSight(){
    const box=input(),look=()=>box.scrollIntoView({block:'center'}),page=new ResizeObserver(look),stop=()=>{page.disconnect();for(const name of ['wheel','touchstart','keydown','pointerdown'])removeEventListener(name,stop)};
    look();page.observe(document.body);for(const name of ['wheel','touchstart','keydown','pointerdown'])addEventListener(name,stop,{passive:true});setTimeout(stop,6000);
  }
  function receive(){
    if(/Android/.test(navigator.userAgent)&&matchMedia('(display-mode: standalone)').matches)$('captureHelp').textContent='Write it the way you would say it, or share a message here from another app.';
    void brought();
    try{if(sessionStorage.getItem('swasthi-write')){sessionStorage.removeItem('swasthi-write');input().focus();input().scrollIntoView({block:'center'})}}catch(_){}
    let words=null;try{words=sessionStorage.getItem('swasthi-shared');sessionStorage.removeItem('swasthi-shared')}catch(_){}
    if(words===null)return;
    if(!words)return options.notify(t('Swasthi was still getting ready. Please share it once more.'),'info');
    const line=marked(words)||words.replace(/\s+/g,' ').trim(),limit=input().maxLength;
    input().value=line.slice(0,limit);chosen=null;renamed=null;show();input().focus();input().setSelectionRange(0,0);keepInSight();
    doubt(words);
    if(line.length>limit)options.notify(t('That was long, so only the first part is here.'),'info');
  }
  /** For words written outside this box: what they would be kept as, or the question they ask. Null unless it is plain. */
  const SURE=['learnt','peg','move','kin','rest','cycle','wish','bring','result','trip','chance','gift','care','goal','budget','reminder','meeting','bill','spent','came','debt','birthday','class','sleep','reading','thing','supply','comer','task','person'];
  function offer(words){
    const now=window.SaathiClock.input(new Date()),g=parse(words,now);if(!g.text||g.danger||g.urgent||g.trouble)return null;
    const path=toward(words,now),ask=path?.day>=now.slice(0,10)?{about:'day',from:path.day}:window.SaathiAnswers?.asked(words,now,parse);
    if(ask)return ask.about==='hello'?null:{ask};if(path?.do)return null;if(path?.set||path?.name)return {go:path};if(path||asks(words)||/[?]\s*$/.test(words))return null;
    const list=several(words,now)||[g];if(!list.every(item=>SURE.includes(item.kind)&&ready(item.kind,item)&&(!['task','thing'].includes(item.kind)||item.day||item.place)&&(item.kind!=='reading'||words.length<60)))return null;
    return {items:list.map(item=>({title:['reading','sleep'].includes(item.kind)?item.text:called(item),line:item.kind==='reading'?'':detail(item.kind,item),view:VIEWS[item.kind],place:NAMES[item.kind]})),keep:async()=>{const undo=[];for(const item of list){const back=await keep(item.kind,item,called(item));if(back)undo.push(back)}return undo}};
  }
  /** The very first thing someone tells. A question, or anything that needs care first, is left to the box itself. */
  function begin(words){
    const now=window.SaathiClock.input(new Date()),g=parse(words,now);if(!g.text||g.danger||g.urgent||g.trouble||g.code||g.bank)return null;
    if(toward(words,now)||asks(words)||/[?]\s*$/.test(words)||window.SaathiAnswers?.asked(words,now,parse))return null;
    const list=(several(words,now)||[g]).map(item=>ready(item.kind,item)?item:{...item,kind:'task'});if(!list.every(item=>ready(item.kind,item)))return null;
    return {items:list.map(item=>({title:['learnt','move','kin','reading','sleep','note','page','good','story','ache','fact','dream','budget'].includes(item.kind)?item.text:called(item),line:detail(item.kind,item),place:t(NAMES[item.kind])})),keep:()=>keepAll(list,()=>{},true)};
  }
  window.SaathiCapture={parse,connect,show,hear,listen,spoken,waiting,offer,begin,keepAll,detail,NAMES};
})();
