/* "Ravi ne mari book aapi", "mixer repair ma aapyu", "borrowed a ladder from Meena". A thing has left its place, or someone else's has come. */
(function(){
  'use strict';
  const start='(?:^|(?<= ))',edge='(?= |$)',on=text=>new RegExp(start+'(?:'+text+')'+edge,'u'),clean=raw=>String(raw).toLocaleLowerCase().replace(/[.,!।"“”]+(?= |$)|["“”]/gu,' ').replace(/[’']s(?![\p{L}])/gu,'').replace(/\s+/g,' ').trim();
  // Only things that are given to be given back. Money, medicine, food, news and time never are.
  const THING='chasma|chashma|specs|spectacles|shoes|joda|jod[ai]|chappals?|juta|jute|books?|kitaa?b|kitaa?bein|chopdi|chopdo|chopda|note ?books?|notes|novels?|umbrella|chh?atri|chh?ata|raincoat|charger|cable|power ?bank|pen ?drive|hard ?disk|laptop|tablet pc|ipad|phone|mobile|headphones?|earphones?|earbuds|speaker|camera|tripod|calculator|cycle|bicycle|saikal|bike|scooter|scooty|activa|car|gadi|gaadi|helmet|keys?|chaa?vi|ladder|nisarni|sidi|seedhi|drill|hammer|hathodi|tools?|screwdriver|pakkad|torch|battery|iron|istri|mixer|grinder|cooker|fan|pankho|pankha|tv|fridge|ac|washing machine|ghadiyal|ghadi|watch|clock|vasan|bartan|tapeli|dabb?[ao]|tiffin|thali|thermos|bottle|chair|khurshi|khursi|kursi|table|gaadla|gadlu|mattress|blanket|dhablo|bag|thelo|thela|suitcase|jacket|sweater|saree|sari|dress|kurt[aio]|kurti|blouse|shirt|pant|suit|sherwani|chaniya ?choli|lehenga|dupatta|પેન્ટ|કુર્તો|કુર્તી|ડ્રેસ|ચણિયાચોળી|शर्ट|पैंट|कुर्ता|कुर्ती|सूट|kapda|kapdaa|clothes|shoes?|boots|juta|joota|chappal|chashma|glasses|spectacles|bat|racket|ball|football|guitar|tabla|harmonium|game|cards|id card|file|documents?|'+
    'ચશ્માં?|જોડા|ચંપલ|ચોપડી|ચોપડીઓ|પુસ્તક|પુસ્તકો|બુક|બુક્સ|નોટ્સ|છત્રી|ચાર્જર|લેપટોપ|ફોન|મોબાઇલ|કેમેરા|સાઇકલ|બાઇક|સ્કૂટર|ગાડી|હેલ્મેટ|ચાવી|નિસરણી|સીડી|ઇસ્ત્રી|મિક્સર|પંખો|ટીવી|ઘડિયાળ|વાસણ|ડબ્બો|ટિફિન|ખુરશી|ટેબલ|બેગ|થેલો|થેલી|જેકેટ|સાડી|ડ્રેસ|બ્લાઉઝ|શર્ટ|કપડાં|કપડા|ચશ્મા|જૂતા|બૂટ|ચંપલ|'+
    'चश्मा|जूते|चप्पल|किताबे?ं?|पुस्तक|नोट्स|छाता|छतरी|चार्जर|लैपटॉप|फ़ोन|फोन|मोबाइल|कैमरा|साइकिल|साइकल|बाइक|स्कूटर|गाड़ी|गाडी|हेलमेट|चाबी|चाभी|सीढ़ी|सीढी|इस्त्री|मिक्सर|पंखा|टीवी|घड़ी|घडी|बर्तन|डिब्बा|टिफ़िन|टिफिन|कुर्सी|मेज़|मेज|बैग|थैला|जैकेट|साड़ी|साडी|ड्रेस|ब्लाउज|शर्ट|कपड़े|कपडे|चश्मा|जूते|चप्पल';
  const GAVE='aapi|aapyo|aapyu|aapya|apyo|apyu|apya|aapel[iou]|aapi che|aapyu che|aapyo che|aapya che|di|diya|diye|de di|de diya|de diye|di hai|diya hai|gave|given|lent|sent|nakhy[aou]|નાખ્ય[ુોા]ં?|આપી|આપ્યો|આપ્યું|આપ્યા|આપેલી|દીધી|દીધું|दी|दिया|दिए|दी है|दिया है|दिए हैं|दे दी|दे दिया|दे दिए',TOOK='lidhi|lidho|lidhu|lidha|lavy[aou]|lavi|lai aavy[aou]|laavy[aou]|li|liya|liye|laya|layi|le li|le liya|li hai|liya hai|borrowed|took|got|લીધી|લીધો|લીધું|લીધા|લાવ્યો|લાવી|લાવ્યા|લાવ્યું|ली|लिया|लिए|ली है|लिया है|लाया|लाई|लाए',
    CARRIED='lai gay[aiou]|lai gai|lay gay[aiou]|le gay[aei]|has|took|લઈ ગયો|લઈ ગઈ|લઈ ગયા|ले गया|ले गई|ले गए',FROM='pase ?thi|paase ?thi|mathi|maathi|se|પાસેથી|માંથી|से|के पास से',
    FIX='repairing|repair|ripair|ripe?ring|servicing|service|for repair|for service|mechanic|garage|service center|service centre|રિપેરિંગ|રિપેર|સર્વિસ|ગેરેજ|रिपेयरिंग|रिपेयर|मरम्मत|सर्विस|गैराज|सर्विसिंग',WASH='dhobi|laundry|dry ?clean(?:ing|ers?)?|istri(?: mate| karva)|iron karva|ધોબી|લોન્ડ્રી|ડ્રાય ક્લીન|धोबी|लॉन्ड्री|ड्राई क्लीन',MAKER='darji|tailor|mochi|cobbler|દરજી|મોચી|दर्जी|मोची';
  const SHOP=/(?:^| )(?:dukan|dukaan|market|bazaar?|bajar|shop|store|mall|amazon|flipkart|meesho|medical|gift|bhet|birthday|online|bank|company|sale|kharid[^ ]*|bought|sold|vech[^ ]*|emi|દુકાન|બજાર|ભેટ|दुकान|बाज़ार|बाजार|तोहफ़ा|तोहफा)(?:ma|mathi|માં|માંથી|से|में)?(?= |$)/u;
  const NOT=on('nathi|nthi|nahi|nahin|not|never|didn[’\']t|નથી|નહીં|નહિ|नहीं|jo|if|agar|જો|अगर|karvanu|aapvanu|aapvani|aapvano|lavvan[uio]|levan[uio]|dena|deni|lena|leni|should|must|will|want|need|joie|joiye|chahiye|આપવાનું|આપવાની|આપવાનો|લેવાનું|લેવાની|देना|देनी|लेना|लेनी|चाहिए|pachh?[aiuo]|wapas|vapas|back|returned|પાછી|પાછો|પાછું|પાછા|वापस|વાપસ');
  const DAYS='monday|tuesday|wednesday|thursday|friday|saturday|sunday|som|somvare?|mangalvare?|budhvare?|guruvare?|shukravare?|shanivare?|ravivare?|સોમવારે?|મંગળવારે?|બુધવારે?|ગુરુવારે?|શુક્રવારે?|શનિવારે?|રવિવારે?|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार',MONTHS='january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|મે|જૂન|જુલાઈ|ઑગસ્ટ|ઓગસ્ટ|સપ્ટેમ્બર|ઑક્ટોબર|ઓક્ટોબર|નવેમ્બર|ડિસેમ્બર|जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर';
  const WHEN=new RegExp(start+'(?:(?:till|until|by|on|for|next) )?(?:(?<=(?:till|until|by|on) )\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)(?: (?:'+MONTHS+'))?|\\d{1,2} (?:'+MONTHS+'|tarikhe?|tareekh|તારીખે?|तारीख़?)|\\d{1,2}(?= (?:sudhi|tak|સુધી|तक))|(?:'+MONTHS+') \\d{1,2}|'+DAYS+'|tomorrow|kale|aavti ?kale|next week|aavta athvadiye|કાલે|આવતીકાલે)(?: (?:sudhi(?: ma| maa)?|tak|ne|ko|સુધી|સુધીમાં|तक|को))?(?: (?:malse|malshe|madse|aavse|milega|milegi|milenge|મળશે|આવશે|मिलेगा|मिलेगी|मिलेंगे))?'+edge,'gu');
  const SMALL=on('hu|me|mein|main|maine|ame|i|we|he|she|aaje|aaj|today|yesterday|gaikale|parso|hamna|mate|mari|maro|maru|mara|amari|amaro|amaru|meri|mera|mere|my|our|his|her|their|the|a|an|ek|ma|mein|ne|ko|e|to|at|for|from|with|che|chhe|hai|hain|ni|no|nu|na|ki|ka|ke|ene|emne|use|karva|karvaa|karavva|karne|ke liye|મેં|હું|આજે|મારી|મારો|મારું|મારા|અમારી|એક|ને|માટે|છે|કરવા|કરાવવા|मैंने|मैं|हमने|आज|मेरी|मेरा|मेरे|हमारी|एक|को|के लिए|है|हैं|करने|में|માં');
  const tidy=text=>text.replace(/\s+/g,' ').trim(),shed=text=>{let rest=tidy(text),before;do{before=rest;rest=tidy(rest.replace(SMALL,' '))}while(rest!==before);return rest};

  /** {way, why, name, who, due_on}, or null. dayOf reads "15 tarikh" and "somvare" the way the writing box does. */
  function said(raw,today,dayOf){
    const text=clean(raw);if(!text||text.length>120||/[?¶;:₹%]/.test(raw)||NOT.test(text)||SHOP.test(text)||!on('(?:'+THING+')(?:ne|ને|ओं)?').test(text)||/(?:^| )(?:rupiya|rupees?|rs|રૂપિયા|रुपये|रुपए|kg|kilo|litre)(?= |$)/u.test(text))return null;
    let way='',why='use',who='',rest=text,due=null;
    const dated=text.match(WHEN);if(dated){const day=dayOf?.(text);rest=tidy(rest.replace(WHEN,' '));if(day&&day>today)due=day}
    const fix=on('(?:'+FIX+')(?:ma|માં|में)?').exec(rest),wash=on('(?:'+WASH+')(?:ne|ને)?').exec(rest),maker=on('(?:'+MAKER+')(?:ne|ને)?').exec(rest),hit=wash||maker||fix;
    const gave=new RegExp('(?:^| )(?:'+GAVE+')(?: છે)?$','u'),took=new RegExp('(?:^| )(?:'+TOOK+')$','u'),carried=new RegExp('(?:^| )(?:'+CARRIED+')$','u');
    if(hit&&(gave.test(rest)||/^(?:i |we )?(?:gave|sent|left)(?= )/u.test(rest)||/(?:ma|ne|tya|tyan|pase|માં|ત્યાં|પાસે|में|यहाँ|पास)(?: che| hai| છે| है)$/u.test(rest)||/(?:^| )(?:is )?at the /u.test(rest))){
      way='out';why=wash?'wash':'fix';const named=/ (?:ne|ko|to) /u.test(rest)&&!wash&&!maker&&/^(.{2,30}?) (?:ne|ko) /u.exec(rest);
      who=wash||maker?hit[0].replace(/(?<=[\p{L}\p{M}]{3})(?:ne|ને)$/u,''):'';if(named&&!on(THING).test(named[1])){who=shed(named[1]);rest=rest.replace(named[1],' ')}
      rest=rest.replace(hit[0],' ').replace(gave,' ').replace(/^(?:i |we )?(?:gave|sent|left)(?= )/u,' ').replace(/(?:^| )(?:is at|at)(?= )/u,' ');
    }else{
      let found;
      if(found=/^(?:i |we )?(?:lent|gave) (?:my |our |the )?(.+) to (?:my )?(.+)$/u.exec(rest)){way='out';rest=found[1];who=found[2]}
      else if(found=/^(?:i |we )?(?:lent|gave) (?:my )?(\p{L}+(?: \p{L}+)?) (?:my|our|the|a) (.+)$/u.exec(rest)){way='out';who=found[1];rest=found[2]}
      else if(found=/^(?:i |we )?(?:have )?(?:borrowed|took) (.+) from (?:the |my )?(.+)$/u.exec(rest)){way='in';rest=found[1];who=found[2]}
      else if(found=/^(?:my )?(.+?) (?:has|took|borrowed|is using|has taken) (?:my|our) (.+)$/u.exec(rest)){way='out';who=found[1];rest=found[2]}
      else if(carried.test(rest)&&(found=/^(.+?)(?: e)? (?:mari|maro|maru|mara|amar[iou]|meri|mera|mere|મારી|મારો|મારું|મારા|मेरी|मेरा|मेरे) (.+)$/u.exec(rest.replace(carried,'')))){way='out';who=found[1];rest=found[2]}
      else if(took.test(rest)&&(found=new RegExp('^(.+?) ?(?:(?<= )(?:'+FROM+')|(?<=[\\p{L}\\p{M}])(?:પાસેથી|માંથી|mathi|maathi)) (.+)$','u').exec(rest.replace(took,'')))){way='in';who=found[1];rest=found[2]}
      else if(gave.test(rest)){const body=rest.replace(gave,'');
        if(found=/^(.+?)(?: (?:ne|ko|को|ને)|ને) (.+)$/u.exec(body)){const swap=on('(?:'+THING+')').test(shed(found[1]))&&!on(THING).test(found[2]);way='out';who=found[1];rest=found[2];if(swap)return null}
        else if(found=/^(.+) (.+?)(?: (?:ne|ko|को|ને)|ને)$/u.exec(body)){way='out';rest=found[1];who=found[2]}
      }
      if(!way)return null;
      // "Mari chhatri Priya ne aapi": the thing was said first, and the person after it.
      const mixed=shed(who).split(' ');if(mixed.length>1&&on(THING).test(mixed.join(' '))){const last=mixed.pop();rest=mixed.join(' ')+' '+rest;who=last}
      const library=/^(?:library|લાઇબ્રેરી|लाइब्रेरी)/u.test(shed(who));if(library)who=shed(who);
    }
    const name=shed(rest);who=shed(who);
    if(!name||name.length>60||name.split(' ').length>5||!on(THING).test(name)||who.split(' ').length>3||/\d/.test(who)||why==='use'&&(!who||on(THING).test(who)))return null;
    // "Mari car ma lidhi" is no borrowing, and a strange word left over is a sentence about something else.
    if(new RegExp('(?:^| )(?:'+GAVE+'|'+TOOK+'|and|ane|aur|pan|but|પણ|અને|और|pase|paas|પાસે|पास)(?= |$)','u').test(name+' '+who))return null;
    const nice=value=>value&&value[0].toLocaleUpperCase()+value.slice(1);
    return {way,why,name:nice(name),who:nice(who),due_on:due};
  }

  const HAS='kone|kona pase|kone aapi|who|whom|kisko|kiske paas|kise|કોને|કોની પાસે|किसको|किसे|किसके पास';
  /** "Mari book kone aapi che?", "who has my umbrella", "Ravi pase maru shu che": {words, way} or null. */
  function asked(raw){
    const text=clean(String(raw).replace(/\?/g,' '));if(!text||text.length>90||/\d/.test(text)||/(?:^| )(?:paisa|paise|money|udhar|udhaar|rupiya|loan|phone kary[^ ]*|call|પૈસા|ઉધાર|पैसे|उधार)(?= |$)/u.test(text))return null;
    const take=(way,rest)=>{const words=shed(rest.replace(new RegExp(start+'(?:'+HAS+'|'+GAVE+'|'+TOOK+'|'+CARRIED+'|have|did|pase|paas|what|which|shu|shun|su|kya|kai|things?|vastu|vastuo|cheez|cheezein|thing|શું|પાસે|વસ્તુ|વસ્તુઓ|क्या|पास|चीज़|चीजें)'+edge,'gu'),' ').replace(new RegExp(start+'(?:'+GAVE+'|'+TOOK+'|lent)'+edge,'gu'),' ')).split(' ').filter(Boolean);return words.length<5?{way,words}:null};
    if(/^(?:kone kone (?:shu|su|kai)|what (?:have i|did i) (?:lent|lend)|who has my things|maine kisko kya|मैंने किसको क्या|કોને કોને શું)/u.test(text))return {way:'out',words:[]};
    if(/^(?:mare|mujhe|મારે|मुझे) (?:shu|su|kya|શું|क्या) (?:pachh?u|wapas|vapas|પાછું|वापस)|^what (?:have i borrowed|do i (?:have to|need to) (?:return|give back))/u.test(text))return {way:'in',words:[]};
    if(new RegExp('(?:^| )(?:'+HAS+')(?= |$)','u').test(text)&&on(THING).test(text)&&on(GAVE+'|'+CARRIED+'|lent|pase|paas|પાસે|पास|borrowed').test(text))return take('out',text);
    const near=/^(.{2,30}?) (?:pase|ke paas|પાસે|के पास) (?:maru|mari|mara|maro|mera|meri|મારું|મારી|मेरा|मेरी) (?:shu|su|kai|kya|kuch|શું|કંઈ|क्या|कुछ)(?= |$)/u.exec(text)||/^what (?:does|of mine does) (.{2,30}?) (?:have|have of mine)$/u.exec(text);
    return near?{way:'out',words:shed(near[1]).split(' ').filter(Boolean).slice(0,3)}:null;
  }
  const AGAIN='pachh?[aiuo]|wapas|vapas|wapis|back|returned|home again|પાછી|પાછો|પાછું|પાછા|वापस|वापिस',CAME='aavi gay[aiou]|aavi gai|aavy[aou]|aavi|mali gay[aiou]|mali gai|maly[aou]|mali|aa gay[aei]|mil gay[aei]|mila|mili|came|come|is|got|thai(?: ne)?|thay[aou]|kari|didh[aiou]|આવી ગયું|આવી ગયો|આવી ગઈ|આવી ગયા|આવ્યું|આવ્યો|આવી|મળી ગયું|મળી ગયો|મળી ગઈ|મળી|आ गया|आ गई|आ गए|मिल गया|मिल गई|मिल गए';
  /** "Blue book pachi aavi gai", "returned the ladder to Meena": the words that name what is in its place again. */
  function returned(raw){
    const text=clean(raw);if(!text||text.length>90||/[?\d¶;]/.test(raw)||!on(THING).test(text)||on('nathi|nthi|nahi|nahin|not|never|haju|yet|aapvanu|aapvani|aapvano|aapvana|should|must|will|tomorrow|joie|jo|if|નથી|નહીં|હજુ|આપવાનું|આપવાની|नहीं|अभी|देनी|देना').test(text))return null;
    const again=on(AGAIN).test(text)&&on(GAVE+'|'+TOOK+'|'+CAME+'|returned|back').test(text),from=new RegExp('(?:pase ?thi|mathi|se|પાસેથી|માંથી|से|'+FIX+')(?= )','u').test(text)&&new RegExp('(?:aavi gay[aiou]|aavi gai|aa gay[aei]|thai gay[aiou]|thai gai|ho gay[aei]|આવી ગયું|આવી ગયો|આવી ગઈ|આવી ગયા|थई गयुं|आ गया|आ गई|आ गए)$','u').test(text);
    if(!again&&!from)return null;
    const words=shed(text.replace(new RegExp(start+'(?:'+AGAIN+'|'+FROM+'|pase|'+FIX+'|'+CAME+')(?:ma|mathi|માંથી)?'+edge,'gu'),' ').replace(new RegExp(start+'(?:'+GAVE+'|'+TOOK+'|'+CAME+'|gay[aiou]|gai|gave|got)'+edge,'gu'),' ').replace(/(?:(?<=[\p{L}\p{M}]{3})(?:mathi|maathi|ને|એ|માંથી|પાસેથી)| ने)(?= |$)/gu,'')).split(' ').filter(Boolean);
    return words.length&&words.length<6?words:null;
  }
  const api={said,asked,returned};
  if(typeof module!=='undefined')module.exports=api;else window.SwasthiPegs=api;
})();
