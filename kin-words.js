/* "Dadi ne sugar 180 aavyu", "papa nu BP 150/95", "baby ne rasi apavi": what was seen in someone else at home, told apart from what
   belongs to the one who writes. The rest of the line is read by the same rules as one's own health. Everything happens on this device. */
(function(){
  'use strict';
  const S='(?<![\\p{L}\\p{M}\\p{N}])',E='(?![\\p{L}\\p{M}\\p{N}])',re=(words,flags='iu')=>new RegExp(S+'(?:'+words+')'+E,flags),has=(words,text)=>re(words).test(text);
  const plain=text=>String(text).normalize('NFC').replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/\s+/g,' ').trim().replace(/[.!।]+$/u,'');
  // A bent form and the name it stands for: "dikra ne" is about the dikro.
  const BENT={dikra:'Dikro',dikraa:'Dikro',chhokra:'Chhokro',chokra:'Chhokro',bete:'Beta',bacche:'Baccha',bachche:'Baccha','દીકરા':'દીકરો','છોકરા':'છોકરો','બાળક':'બાળક','बेटे':'बेटा','बच्चे':'बच्चा'};
  const WHO='mummy|mammi|mom|mum|mother|papa|pappa|dad|daddy|father|bapuji|bapu|ba|maa|dadaji|dadiji|nanaji|naniji|dada|dadi|nana|nani|grandma|grandpa|grandmother|grandfather|dikr[oai]|dikraa|chh?okr[oai]|beta|beti|bete|bacch[ae]|bachch[ae]|babo|babu|baby|balak|child|kid|son|daughter|husband|wife|pati|patni|vahu|sasu|sasra|sasur|saas|bhai|bhabhi|ben|behen|bahen|didi|brother|sister|kaka|kaki|mama|mami|masi|foi|fua|મમ્મી|મમ્મીજી|પપ્પા|બાપુજી|બા|દાદા|દાદી|નાના|નાની|દીકર[ોાી]|છોકર[ોાી]|બાળક|બેબી|પતિ|પત્ની|વહુ|સાસુ|સસરા|ભાઈ|ભાભી|બહેન|બેન|કાકા|કાકી|મામા|મામી|માસી|ફોઈ|मम्मी|मम्मीजी|माँ|मां|पापा|पिताजी|दादा|दादी|दादाजी|दादीजी|नाना|नानी|बेटा|बेटी|बेटे|बच्चा|बच्ची|बच्चे|बेबी|पति|पत्नी|बहू|सास|ससुर|भाई|भाभी|बहन|दीदी|चाचा|चाची|मामा|मामी|मौसी|बुआ';
  const MINE='(?:my |our |the |mara |mari |maro |maru |amara |amari |mere |meri |mera |hamare |hamari |મારા |મારી |મારો |અમારા |મારાં |मेरे |मेरी |मेरा |हमारे |हमारी )?',OF="(?: ?(?:ne|no|ni|nu|na|e|ko|ka|ki|ke|se|has|had|is|got|was(?= born))(?= )|ને|નો|ની|નું|ના|એ| को| का| की| के| ने|['’]s)";
  const name=word=>{const low=word.toLocaleLowerCase(),said=BENT[low]||word;return said[0].toLocaleUpperCase()+said.slice(1)};
  function split(text){
    let hit=new RegExp('^(?:(aaje|aaj|today|kale|kal|yesterday|gaikale|આજે|કાલે|ગઈકાલે|आज|कल) )?'+MINE+'((?:[\\p{L}\\p{M}]{2,20} )?(?:'+WHO+'))'+OF+' (.+)$','iu').exec(text);
    if(!hit)return null;let who=hit[2];const two=who.split(' ');
    // "Ravi bhai" keeps both words. "Aaje papa" and "mara papa" do not.
    if(two.length>1&&/^(?:my|our|the|mara|mari|maro|maru|mere|meri|mera|ane|and|aur|to|pan|have|mane|tame|aaje|aaj|kale|kal|મારા|મારી|અને|मेरे|मेरी|और)$/iu.test(two[0]))who=two.slice(1).join(' ');
    return {name:who.split(' ').map(name).join(' '),rest:((hit[1]||'')+' '+hit[3]).trim()};
  }
  const SICK='sugar|diabetes|diabetic|bp|b\\.p|blood pressure|thyroid|thairoid|asthma|dam|arthritis|sandhivat|cholesterol|heart(?: problem)?|kidney(?: problem)?|migraine|epilepsy|paralysis|cancer|ડાયાબિટીસ|સુગર|શુગર|બીપી|થાઇરોઇડ|થાઈરોઈડ|દમ|અસ્થમા|સંધિવા|કોલેસ્ટ્રોલ|शुगर|डायबिटीज़?|बीपी|थायराइड|दमा|अस्थमा|गठिया|कोलेस्ट्रॉल';
  const RASI='rasi|rasio|rassi|tika|tikka|teeka|vaccine|vaccines|vaccination|injection|રસી|રસીઓ|टीका|टीके|टीकाकरण';
  /** What was seen: {name, kind, value, second, words, day, born}. `read` reads the rest of the line as one's own. */
  function said(raw,now,read){
    const text=plain(raw),today=now.slice(0,10);if(!text||text.length>160||/[?\n¶;]/.test(raw))return null;
    const parts=split(text);let who=parts?.name,rest=parts?.rest;
    // Any name will do when a number of the body follows it: "Ramila ne sugar 180".
    if(!who){const hit=/^([\p{L}\p{M}]{3,20})(?: (?:ne|nu|no|ni|ko|ka|ki)|ને|નું|ની| को| का| की) (.+)$/iu.exec(text);if(!hit||/^(?:mane|mujhe|aaje|aaj|kale|kal|savare|sanje|raatre|gaikale|fasting|doctor|lab|report|have|pachhi|hospital|મને|આજે|કાલે|मुझे|आज|कल)$/iu.test(hit[1]))return null;const got=read(hit[2]);if(!got?.reading&&got?.fact?.kind!=='blood')return null;who=name(hit[1]);rest=hit[2]}
    if(has('nathi aavy\\p{L}*|levan\\p{L}*|lavvan\\p{L}*|lavan\\p{L}*|karavan\\p{L}*|karavvan\\p{L}*|aapvan\\p{L}*|apavan\\p{L}*|apavvan\\p{L}*|batav[v]?an\\p{L}*|javan\\p{L}*|bharvan\\p{L}*|lena|leni|dena|deni|lana|jana|to|need|should|must|kahe|kahyu|mate|લેવાની|લાવવાની|આપવાની|અપાવવાની|જવાનું|બતાવવાનું|लेना|लेनी|देना|देनी|लाना|जाना|दिखाना|लगवाना|लगवानी',rest))return null;
    let hit;const at=(kind,more={})=>({name:who,kind,value:null,second:null,words:'',day:today,...more}),when=()=>{const day=read('dentist '+rest)?.day;return day&&day<=today?day:/(?:^| )(?:kale|kal|yesterday|gaikale|કાલે|ગઈકાલે|कल)(?= |$)/iu.test(rest)?new Date(Date.parse(today)-864e5).toISOString().slice(0,10):today};
    if(has(RASI,rest)&&has('aapi|apavi|apaavi|apai|aapyu|lidhi|lagavi|lagi|muki|mukavi|thai|laga|lagwaya|lagwa|diya|given|got|done|had|took|આપી|અપાવી|લીધી|મુકાવી|થઈ|लगा|लगवाया|लगवाई|दिया|हुआ',rest))return at('rasi',{day:when()});
    if(hit=/^(?:(?:no |nu )?(?:janam|janm|birth|born|janmyo|janmi|paida|જન્મ|जन्म|पैदा)(?: (?:date|tarikh|thayo|thayu|થયો|हुआ))?|(?:was |is )?born(?: on)?) (?:on )?(.{3,30}?)(?: (?:e|na|ma|ko|thayo|hato|che|hai|hua|થયો|છે|को|हुआ|है))*$/iu.exec(rest)||/^(.{3,30}?) (?:na |e |ko |ના |એ |को )?(?:janm\p{L}*|born|paida|જન્મ[\p{L}\p{M}]*|पैदा)(?: (?:thayo|hato|hua|hui|che|hai|થયો|हुआ|हुई|है))*$/iu.exec(rest)){const born=birth(hit[1],today);if(born)return at('born',{born})}
    if(/^(?:(?:aaje|aaj|today|kale|kal|yesterday|આજે|કાલે|आज|कल) )?(?:(?:dr|doctor|daktar|dentist|hospital|clinic|ડૉક્ટર|ડોક્ટર|દવાખાને|હોસ્પિટલ|डॉक्टर|अस्पताल)\.?(?: [\p{L}]+)?)(?: (?:ne|pase|ma|ko|ke paas|ને|પાસે|को|के पास)|ને)? (?:batavy\p{L}*|batavi|dekhady\p{L}*|lai gay\p{L}*|lai gaya|dikhaya|le gay[ae]|બતાવ્યું|લઈ ગયા|दिखाया|ले गए)(?: .{0,120})?$/iu.test(rest)||/^(?:visited|went to|saw) (?:the )?(?:doctor|hospital|clinic|dr)/iu.test(rest))return at('visit',{words:rest[0].toLocaleUpperCase()+rest.slice(1),day:when()});
    rest=rest.replace(/^(?:a|an|the|got|bad) (?=\p{L})/iu,'');
    if(new RegExp('^(?:(?:'+SICK+')(?: (?:ni|nu|ane|and|aur|ની|અને|और) )?(?:(?:'+SICK+')|bimari|taklif|problem|બીમારી|તકલીફ|बीमारी)?)(?: (?:che|chhe|hai|che j|rahe che|છે|રહે છે|है))?$','iu').test(rest)){const words=rest.replace(/ (?:che|chhe|hai|rahe|j|છે|રહે|है)(?= |$)/giu,'').trim();return at('conditions',{words:words[0].toLocaleUpperCase()+words.slice(1)})}
    if(hit=/^(.{2,40}?)(?: ?(?:ni|thi|ki|se|ની|થી|की|से))? (?:allergy|alergy|allergic|એલર્જી|एलर्जी)(?: (?:che|hai|છે|है))?$/iu.exec(rest)||/^(?:allergy|allergic) (?:to )?(.{2,40})$/iu.exec(rest))return at('allergies',{words:hit[1][0].toLocaleUpperCase()+hit[1].slice(1)});
    if(hit=/^(?:aaje |aaj |today )?(?:vajan|wajan|weight|વજન|वज़न|वजन) (\d{1,3}(?:\.\d{1,2})?) ?(?:kg|kgs|kilo|કિલો|किलो)?(?: (?:che|thayu|hai|hua|છે|થયું|है))*$/iu.exec(rest))return at('weight',{value:hit[1]});
    const got=read(rest);if(!got)return null;
    if(got.reading)return at(got.reading.kind,{value:got.reading.value,second:got.reading.second,words:got.reading.meal==='fasting'?'before food':got.reading.meal==='after'?'after food':'',day:when()});
    if(got.fact)return at(got.fact.kind,{words:got.fact.value});
    if(got.ache)return at('ache',{words:got.ache.words.replace(/ (?:che|chhe|hai|છે|है)$/iu,''),day:got.ache.began});
    if(/(?:peheli|pehli|paheli|pahli|first) (?:var|vaar|vakhat|bar|baar|time)|પહેલી વાર|पहली बार/iu.test(rest)&&!/\d/.test(rest))return at('word',{words:text[0].toLocaleUpperCase()+text.slice(1),day:when()});
    if(/^(?:tabiyat|tabiat|health|તબિયત|तबियत|तबीयत) /iu.test(rest))return at('ache',{words:rest[0].toLocaleUpperCase()+rest.slice(1),day:when()});
    return null;
  }
  const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],GU=['જાન્યુ','ફેબ્રુ','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઓગસ્ટ','સપ્ટે','ઓક્ટો','નવે','ડિસે'],HI=['जन','फ','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सित','अक्','नव','दिस'];
  function birth(words,today){
    let hit,y,m,d;const text=words.trim();
    if(hit=/^(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})$/.exec(text))[d,m,y]=[+hit[1],+hit[2],+hit[3]];
    else if(hit=/^(\d{1,2})(?:st|nd|rd|th|mi)? ([\p{L}\p{M}]+)\.?,? ?(\d{4})?$/u.exec(text)){const word=hit[2].toLowerCase();m=Math.max(MONTHS.indexOf(word.slice(0,3)),GU.findIndex(one=>word.startsWith(one)),HI.findIndex(one=>word.startsWith(one)))+1;d=+hit[1];y=hit[3]?+hit[3]:null}
    if(!m||m>12||!d||d>31)return null;const pad=value=>String(value).padStart(2,'0'),make=year=>`${year}-${pad(m)}-${pad(d)}`;
    if(!y){y=+today.slice(0,4);if(make(y)>today)y--}const day=make(y);return day<=today&&y>1899&&new Date(day+'T00:00Z').getUTCDate()===d?day:null;
  }
  /** "Dadi nu sugar ketlu hatu?", "papa nu blood group shu che?", "baby ni rasi kyare che?", "dadi ni tabiyat?" */
  function asked(raw){
    const text=plain(String(raw).replace(/\?+/g,' ')),parts=split(text)||split(text.replace(/^(?:when is |what is |what was |what.s |how is |how was |show )(?:the )?/iu,'').replace(/ of (.+)$/iu,'').replace(/^(.+)$/u,'$1'));if(!parts||text.length>90)return null;const {name:who,rest}=parts;
    const ask=/\?\s*$/.test(raw)||has('shu|su|kya|kyu|ket?l[aiou]|kitn[aei]|kyare|kab|kevu|kevi|kaisi|kaisa|what|when|how|batav\\p{L}*|batao|chhell\\p{L}*|last|શું|કયું|કેટલું|કેટલા|ક્યારે|કેવી|બતાવ|છેલ્લું|क्या|कितना|कितनी|कब|कैसी|बताओ|पिछला',text);if(!ask)return null;
    const FIND={rasi:RASI,pressure:'bp|b\\.p|blood pressure|pressure|બીપી|બ્લડ પ્રેશર|बीपी',sugar:'sugar|glucose|સુગર|શુગર|शुगर',weight:'vajan|wajan|weight|વજન|वज़न|वजन',temperature:'tav|taav|temperature|fever|bukhar|તાવ|बुखार',oxygen:'oxygen|spo2|ઓક્સિજન|ऑक्सीजन',blood:'blood group|bloodgroup|બ્લડ ગ્રુપ|ब्लड ग्रुप',allergies:'allergy|allergies|એલર્જી|एलर्जी',conditions:'bimari|બીમારી|बीमारी',visit:'doctor|ડૉક્ટર|डॉक्टर',age:'umar|umra|age|janam|janm|birth|born|ઉંમર|જન્મ|उम्र|जन्म',all:'tabiyat|tabiat|health|તબિયત|तबियत|तबीयत'};
    for(const [kind,words] of Object.entries(FIND))if(has(words,rest)){const left=rest.replace(re(words,'giu'),' ').replace(re('shu|su|kya|kayu|ket?l[aiou]|kitn[aei]|kyare|kab|kevu|kevi|kaisi|kaisa|what|when|how|batav\\p{L}*|batao|chhell\\p{L}*|last|next|have|havani|pachhi|ni|no|nu|na|ki|ka|ko|che|chhe|hai|hatu|hati|hato|tha|thi|aavyu|aavi|is|was|due|old|thayo|thai|hua|date|tarikh|varas|saal|થયો|કેટલી|તારીખ|हुआ|कितने|level|reading|aavse|lagavani|aapvani|lagega|lagna|batavyu|pase|gaya|શું|કયું|કેટલું|કેટલા|ક્યારે|કેવી|બતાવ|છેલ્લું|હવેની|છે|હતું|ની|નું|क्या|कितना|कितनी|कब|कैसी|बताओ|पिछला|अगला|है|था|थी|लगेगा|लगना','giu'),' ').replace(/\s+/g,' ').trim();return left?null:{about:'kin',kind,words:[who]}}
    return null;
  }
  const api={said,asked,name};if(typeof module!=='undefined')module.exports=api;else window.SwasthiKin=api;
})();
