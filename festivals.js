/* The days a country keeps together. The list is plain data on the device, so "Diwali kyare che?" needs no AI and no trip to the server.
   Dates of 2027 follow the Government of India's holiday list for 2027 and the Gujarat list. Where good calendars differ, or the moon decides, `near` says so.
   A day that moves with the moon is not guessed for a year whose list is not here yet. */
(function(){
  'use strict';
  // id, day, English, Gujarati, Hindi, what people call it, near
  const DAYS=[
    ['sankranti','2027-01-14','Makar Sankranti','ઉત્તરાયણ','मकर संक्रांति','(?:uttarayan|uttrayan|(?:makar )?sa[nm]kra+nti|lohri|ઉત્તરાયણ|(?:મકર )?સંક્રાંતિ|(?:मकर )?संक्रांति|उत्तरायण)'],
    ['pongal','2027-01-15','Pongal','પોંગલ','पोंगल','(?:pongal|પોંગલ|पोंगल)'],
    ['republic','2027-01-26','Republic Day','પ્રજાસત્તાક દિવસ','गणतंत्र दिवस','(?:republic day|praja ?satta+k (?:divas|din)|gantantra (?:divas|diwas)|પ્રજાસત્તાક (?:દિવસ|દિન)|गणतंत्र दिवस)','every'],
    ['vasant','2027-02-11','Vasant Panchami','વસંત પંચમી','वसंत पंचमी','(?:(?:vasant|basant) pancha?mi|saraswati pu[jn]a|વસંત પંચમી|वसंत पंचमी|बसंत पंचमी)'],
    ['shivratri','2027-03-06','Maha Shivratri','મહાશિવરાત્રિ','महाशिवरात्रि','(?:(?:maha ?)?shiv ?ra+tri|(?:મહા ?)?શિવરાત્રિ?ી?|(?:महा ?)?शिवरात्रि)'],
    ['eid','2027-03-10','Eid-ul-Fitr','રમઝાન ઈદ','ईद-उल-फ़ितर','(?:(?:ramzan |ramjan |meethi )?(?:eid|eed|id(?=[- ]ul))(?:[- ]ul[- ]fitr)?|(?:રમઝાન |રમજાન )?ઈદ|(?:मीठी )?ईद(?:-उल-फ़ितर|-उल-फितर)?)','near'],
    ['holika','2027-03-22','Holika Dahan','હોળી','होलिका दहन','(?:holika(?: dahan)?|હોળી|होलिका(?: दहन)?)'],
    ['holi','2027-03-23','Holi','ધુળેટી','होली','(?:holi|dhuleti|dhulandi|ધુળેટી|होली|धुलेंडी)'],
    ['goodfriday','2027-03-26','Good Friday','ગુડ ફ્રાઇડે','गुड फ़्राइडे','(?:good friday|ગુડ ફ્રાઇડે|ગુડ ફ્રાઈડે|गुड फ़्राइडे|गुड फ्राइडे)'],
    ['easter','2027-03-28','Easter','ઈસ્ટર','ईस्टर','(?:easter|ઈસ્ટર|ઇસ્ટર|ईस्टर)'],
    ['padwa','2027-04-07','Gudi Padwa and Cheti Chand','ગૂડી પડવો અને ચેટી ચાંદ','गुड़ी पड़वा और चेटीचंड','(?:gudi pa[dr]wa|cheti chand|ugadi|ગૂડી પડવો|ગુડી પડવો|ચેટી ?ચાંદ|गुड़ी पड़वा|चेटी ?चंड|उगादि)'],
    ['ambedkar','2027-04-14','Ambedkar Jayanti','આંબેડકર જયંતી','आंबेडकर जयंती','(?:ambedkar jayanti|આંબેડકર જયંત[ીિ]|(?:आंबेडकर|अंबेडकर) जयंती)','every'],
    ['baisakhi','2027-04-14','Baisakhi','વૈશાખી','बैसाखी','(?:[bv]aisakhi|વૈશાખી|बैसाखी|वैशाखी)'],
    ['ramnavami','2027-04-15','Ram Navami','રામ નવમી','राम नवमी','(?:ra+m na[vu]a?mi|રામ ?નવમી|राम ?नवमी)'],
    ['mahavir','2027-04-19','Mahavir Jayanti','મહાવીર જયંતી','महावीर जयंती','(?:mahavir jayanti|મહાવીર જયંત[ીિ]|महावीर जयंती)'],
    ['hanuman','2027-04-20','Hanuman Jayanti','હનુમાન જયંતી','हनुमान जयंती','(?:hanuman jayanti|હનુમાન જયંત[ીિ]|हनुमान जयंती)'],
    ['bakrid','2027-05-17','Bakrid','બકરી ઈદ','बकरीद','(?:bakri ?d|bakri eid|bakra eid|eid[- ]ul[- ](?:adha|zuha)|બકરી ઈદ|बकरीद|बकरा ईद)','near'],
    ['buddha','2027-05-20','Buddha Purnima','બુદ્ધ પૂર્ણિમા','बुद्ध पूर्णिमा','(?:bud+ha (?:purnima|poonam|jayanti)|બુદ્ધ (?:પૂર્ણિમા|પૂનમ)|बुद्ध पूर्णिमा)'],
    ['muharram','2027-06-16','Muharram','મોહરમ','मुहर्रम','(?:m[uo]harr?am|ashura|મોહરમ|મુહર્રમ|मुहर्रम|मोहर्रम)','near'],
    ['rathyatra','2027-07-05','Rath Yatra','રથયાત્રા','रथ यात्रा','(?:ra+th ?ya+tra|રથ ?યાત્રા|रथ ?यात्रा)'],
    ['gurupurnima','2027-07-18','Guru Purnima','ગુરુ પૂર્ણિમા','गुरु पूर्णिमा','(?:guru (?:purnima|poonam)|ગુરુ (?:પૂર્ણિમા|પૂનમ)|गुरु पूर्णिमा)'],
    ['independence','2027-08-15','Independence Day','સ્વતંત્રતા દિવસ','स्वतंत्रता दिवस','(?:independence day|(?:swatantrata|svatantrata) (?:divas|diwas|din)|સ્વતંત્રતા (?:દિવસ|દિન)|स्वतंत्रता दिवस)','every'],
    ['milad','2027-08-15','Milad-un-Nabi','ઈદ-એ-મિલાદ','मिलाद-उन-नबी','(?:(?:eid|id)[- ](?:e|i)[- ]milad|milad(?:[- ]un[- ]nabi)?|ઈદ-?\\s?એ-?\\s?મિલાદ|मिलाद(?:-उन-नबी)?|ईद-ए-मिलाद)','near'],
    ['rakhi','2027-08-17','Raksha Bandhan','રક્ષાબંધન','रक्षाबंधन','(?:raksha ?bandhan|rakhi|રક્ષા ?બંધન|રાખડી|रक्षा ?बंधन|राखी)'],
    ['janmashtami','2027-08-25','Janmashtami','જન્માષ્ટમી','जन्माष्टमी','(?:janma?sh?tami|a+tham|gokul ?ashtami|જન્માષ્ટમી|આઠમ|जन्माष्टमी)'],
    ['samvatsari','2027-09-04','Samvatsari','સંવત્સરી','संवत्सरी','(?:samvatsari|paryushan|સંવત્સરી|संवत्सरी)'],
    ['ganesh','2027-09-04','Ganesh Chaturthi','ગણેશ ચતુર્થી','गणेश चतुर्थी','(?:ganesh ?(?:chaturthi|choth|chauth|utsav)|ganpati|ગણેશ (?:ચતુર્થી|ચોથ)|ગણપતિ|गणेश चतुर्थी|गणपति)'],
    ['onam','2027-09-12','Onam','ઓણમ','ओणम','(?:onam|ઓણમ|ओणम)'],
    ['navratri','2027-09-30','Navratri','નવરાત્રિ','नवरात्रि','(?:nav ?ra+t(?:ri|ra)?|garba|norta|નવરાત્રિ?ી?|નોરતા|नवरात्रि|नवरात्र)','near'],
    ['gandhi','2027-10-02','Gandhi Jayanti','ગાંધી જયંતી','गांधी जयंती','(?:gandhi jayanti|ગાંધી ?જયંત[ીિ]|गांधी ?जयंती)','every'],
    ['dussehra','2027-10-09','Dussehra','દશેરા','दशहरा','(?:dus+e+h?ra|dashera|dashe?hra|vijaya? ?da[sh]+a?mi|દશેરા|दशहरा|विजयादशमी)'],
    ['sharad','2027-10-14','Sharad Purnima','શરદ પૂનમ','शरद पूर्णिमा','(?:sharad (?:purnima|poonam|punam)|શરદ (?:પૂનમ|પૂર્ણિમા)|शरद पूर्णिमा)'],
    ['karva','2027-10-18','Karva Chauth','કરવા ચોથ','करवा चौथ','(?:kar[vw]a cha?u?o?th|કરવા ચોથ|करवा चौथ)'],
    ['dhanteras','2027-10-27','Dhanteras','ધનતેરસ','धनतेरस','(?:dhan ?teras|ધનતેરસ|धनतेरस)','near'],
    ['diwali','2027-10-29','Diwali','દિવાળી','दिवाली','(?:di[vw]a+li|deepa+[vw]a+li|દિવાળી|દીવાળી|दिवाली|दीवाली|दीपावली)'],
    ['bestu','2027-10-30','Gujarati New Year','બેસતું વરસ','गोवर्धन पूजा','(?:bestu varas|bestu varsh|nutan varsh|gujarati new year|go[vw]ardhan (?:puja|pooja)|બેસતું વર(?:સ|્ષ)|નૂતન વર્ષ|गोवर्धन पूजा)'],
    ['bhaibeej','2027-10-31','Bhai Beej','ભાઈબીજ','भाई दूज','(?:bha+i ?(?:beej|bij|dooj|duj)|ભાઈ ?બીજ|भाई ?दूज)'],
    ['chhath','2027-11-04','Chhath Puja','છઠ પૂજા','छठ पूजा','(?:chh?ath(?: pu[jn]a)?|છઠ(?: પૂજા)?|छठ(?: पूजा)?)'],
    ['nanak','2027-11-14','Guru Nanak Jayanti','ગુરુ નાનક જયંતી','गुरु नानक जयंती','(?:guru ?nanak(?: jayanti)?|gurpurab|ગુરુ ?નાનક(?: જયંત[ીિ])?|गुरु ?नानक(?: जयंती)?)'],
    ['christmas','2027-12-25','Christmas','ક્રિસમસ','क्रिसमस','(?:christmas|x-?mas|nata+l|ક્રિસમસ|નાતાલ|क्रिसमस)','every']
  ].map(([id,day,en,gu,hi,said,kind])=>({id,day,en,gu,hi,said,near:kind==='near',every:kind==='every'}));
  // Days the moon decides, worked out here for any year. The day is the one whose sunrise falls in that tithi, as the calendars at home count it.
  const MOONS=[
    ['punam',[15],'Full moon day (Purnima)','પૂનમ','पूर्णिमा','(?:p[ou]{1,2}nam|purnima|full ?moon|પૂનમ|પૂર્ણિમા|पूर्णिमा|पूनम)'],
    ['amas',[30],'New moon day (Amavasya)','અમાસ','अमावस्या','(?:ama+va+sya|ama+s|amavas|new ?moon|અમાસ|અમાવસ્યા|अमावस्या|अमावस)'],
    ['agiyaras',[11,26],'Ekadashi','અગિયારસ','एकादशी','(?:agiya+ras|ekadash?i|gyaras|અગિયારસ|એકાદશી|एकादशी|ग्यारस)']
  ].map(([id,tithi,en,gu,hi,said])=>({id,tithi,en,gu,hi,said,near:true}));
  const turn=Math.PI/180,sine=degrees=>Math.sin(degrees*turn);
  /** How far the moon has moved from the sun, 0 to 360. The larger terms of Meeus; checked against every moon festival in the list above. */
  function apart(time){
    const T=(time/864e5+2440587.5-2451545)/36525,D=297.8501921+445267.1114034*T,M=357.5291092+35999.0502909*T,N=134.9633964+477198.8675055*T,F=93.272095+483202.0175233*T;
    const angle=D+6.288774*sine(N)+1.274027*sine(2*D-N)+.658314*sine(2*D)+.213618*sine(2*N)-.185116*sine(M)-.114332*sine(2*F)+.058793*sine(2*D-2*N)+.057066*sine(2*D-M-N)+.053322*sine(2*D+N)+.045758*sine(2*D-M)-.040923*sine(M-N)-.03472*sine(D)-.030383*sine(M+N)+.015327*sine(2*D-2*F)-1.914602*sine(M)-.019993*sine(2*M);
    return (angle%360+360)%360;
  }
  /** Sunrise at Ujjain, where Indian calendars have long been counted from. */
  function sunrise(day){
    const noon=Date.parse(day+'T12:00:00Z'),n=(noon-Date.UTC(Number(day.slice(0,4)),0,0))/864e5,B=(n-81)*360/365,even=9.87*sine(2*B)-7.53*Math.cos(B*turn)-1.5*sine(B),tilt=23.45*sine(B)*turn,lat=23.2*turn;
    return noon-(75.8*4+even+Math.acos((sine(-.833)-Math.sin(lat)*Math.sin(tilt))/(Math.cos(lat)*Math.cos(tilt)))/turn*4)*6e4;
  }
  /** 1 to 15 while the moon grows, 16 to 30 while it wanes. */
  const tithi=day=>Math.floor(apart(sunrise(day))/12)+1,after=(day,count)=>new Date(Date.parse(day+'T00:00:00Z')+count*864e5).toISOString().slice(0,10);
  // A tithi can begin and end between two sunrises. It is then kept on the day it began. One that holds two sunrises is kept on the first.
  function falls(wants,day){const now=tithi(day),then=tithi(after(day,1));return wants.some(want=>now===want&&tithi(after(day,-1))!==want||now===(want+28)%30+1&&then===want%30+1)}
  function moonday(wants,today){for(let n=0;n<32;n++)if(falls(wants,after(today,n)))return after(today,n);return null}
  /** Purnima, Amavasya or Ekadashi on that day, or null. */
  const moonOn=day=>MOONS.find(item=>falls(item.tithi,day))||null;
  const TITHI={gu:'પડવો બીજ ત્રીજ ચોથ પાંચમ છઠ સાતમ આઠમ નોમ દશમ અગિયારસ બારસ તેરસ ચૌદસ'.split(' '),hi:'प्रतिपदा द्वितीया तृतीया चतुर्थी पंचमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी चतुर्दशी'.split(' '),en:'Pratipada Dwitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dwadashi Trayodashi Chaturdashi'.split(' ')};
  /** "Sud agiyaras": the tithi of a day by its name. */
  function tithiName(day,lang){
    const n=tithi(day),names=TITHI[lang]||TITHI.en;if(n===15||n===30){const item=MOONS[n===15?0:1];return item[lang]||item.en}
    return {gu:n<15?'સુદ':'વદ',hi:n<15?'शुक्ल':'कृष्ण'}[lang]?{gu:n<15?'સુદ ':'વદ ',hi:n<15?'शुक्ल ':'कृष्ण '}[lang]+names[(n-1)%15]:names[(n-1)%15]+(n<15?', growing moon':', waning moon');
  }
  // Longer names first, so "bakri eid" is never read as "eid".
  const byLength=[...DAYS].sort((a,b)=>b.en.length-a.en.length||0),every=[...DAYS,...MOONS],edge='(?<![\\p{L}\\p{M}])',stop='(?=નો|ની|નું|ના|એ|માં|ને|$|[^\\p{L}\\p{M}])';
  const ORDER=['bakrid','milad','sharad','holika',...byLength.map(item=>item.id),...MOONS.map(item=>item.id)].filter((id,n,all)=>all.indexOf(id)===n).map(id=>every.find(item=>item.id===id)).map(item=>({item,re:new RegExp(edge+item.said+stop,'iu')}));
  const held=text=>ORDER.find(({re})=>re.test(text))?.item||null;
  /** The next time it is kept, or null when that year's date is not here. */
  function next(item,today){if(item.tithi)return moonday(item.tithi,today);if(item.day>=today)return item.day;if(!item.every)return null;let year=Number(today.slice(0,4)),day;do day=year+++item.day.slice(4);while(day<today);return day}
  const on=day=>DAYS.filter(item=>item.day===day||item.every&&item.day.slice(4)===day.slice(4)&&day>item.day);
  const named=(item,lang)=>item[lang]||item.en;
  /** The ones that come next, for "which festival is next?" */
  const ahead=(today,count)=>DAYS.map(item=>({...item,day:next(item,today)})).filter(item=>item.day).sort((a,b)=>a.day.localeCompare(b.day)).slice(0,count);
  const ASKS=/(?<![\p{L}\p{M}])(?:when|kya+re|kyare|kab|ક્યારે|कब|(?:ket?la|kitne|how many|કેટલા|कितने) (?:divas|days|din|દિવસ|दिन)|(?:kai|kayi|kis|which|what) (?:tarikh\p{L}*|date|day)|કઈ તારીખ[\p{L}\p{M}]*|किस तारीख|what date)(?![\p{L}\p{M}])/iu;
  /** "Diwali kyare che?" and "next festival?". Anything more, such as tickets for Diwali, is not this question. */
  function asked(text,today){
    const line=String(text).trim().replace(/\s+/g,' ');if(line.length>80)return null;
    if(/^(?:(?:when is |what is |which is )?(?:the )?next (?:festival|holiday)|(?:have |hve )?(?:(?:aa?vto|aagal(?:no)?|pachh?ino|next|kayo|kyo) )+(?:tehva+r|tahevar|festival|holiday)|(?:aaje|aaj|today) (?:is (?:it )?)?(?:kai|kayo|kyo|koi|kaunsa|any|a|which) (?:tehva+r|tahevar|tyoha+r|festival|holiday)|(?:is today|is it) a (?:festival|holiday)(?: today)?|(?:આજે) (?:કયો|કોઈ) તહેવાર|(?:आज) (?:कौन सा|कोई) त्योहार|(?:agla|aane wala|kaunsa) (?:tyoha+r|festival)|(?:હવે )?(?:(?:આવતો|પછીનો|કયો|આગળનો) )+તહેવાર|(?:अगला|कौन सा) त्योहार)(?: (?:kyare|kayo|kyo|kab|kaunsa|ક્યારે|કયો|कब|कौन सा))?(?: (?:is|che|chhe|aave|aavse|hai|છે|આવે|है))*[?.! ]*$/iu.test(line))return {about:'festival',id:null};
    if(/^(?:(?:what(?:’s|'s| is) )?(?:today(?:’s|'s)?|the) tithi(?: today)?|(?:aaje|aaj|aaj ki|aje) (?:kai|kayi|kaun ?si|shu|kya) tithi|tithi (?:kai|shu|kya|kaun ?si)|આજે કઈ તિથિ|आज कौन सी तिथि)(?: (?:che|chhe|hai|છે|है))?[?.! ]*$/iu.test(line))return {about:'festival',id:'tithi'};
    // "Kale agiyaras che ke nahi?" is answered with the day it falls on.
    const whether=/^(?:(?:is|kya|શું|क्या) )?(?:(?:it|aaje|aaj|kale|kaale|kal|today|tomorrow|આજે|કાલે|आज|कल) )?(.{2,40}?)(?: (?:today|tomorrow|aaje|kale|kal|આજે|કાલે))? ?(?:(?:che|chhe|hai|છે|है) )?(?:ke (?:nahi|nai|nathi)|ya nahi|or not|કે (?:નહીં|નહિ|નથી)|या नहीं)[?.! ]*$/iu.exec(line)||/^(?:is it|kya|શું|क्या) (?:aaj |aaje |kal |kale |આજે |કાલે |आज |कल )?(.{2,40}?)(?: (?:today|tomorrow))?(?: (?:che|chhe|hai|છે|है))?[?.! ]*$/iu.exec(line);
    if(whether){const said=held(whether[1]);if(said&&!whether[1].replace(new RegExp(edge+said.said,'iu'),'').trim())return {about:'festival',id:said.id}}
    const item=held(line);if(!item||!ASKS.test(line)&&!/\?$/.test(line)&&!(item.tithi&&/^(?:when is )?(?:the )?next /iu.test(line)))return null;
    const rest=line.replace(new RegExp(edge+item.said+'(?:નો|ની|નું|ના|એ|ને)?','iu'),' ').replace(ASKS,' ').replace(/[?.!,]/g,' ').split(/\s+/).filter(word=>word&&!/^(?:is|the|on|in|are|there|left|to|till|until|how|many|days?|this|year|next|che|chhe|hai|hain|aave|aavse|aavshe|avse|aayegi|aayega|have|hve|ne|ma|mein|baki|ba+ki|bache|aa|varshe|varse|saal|is|ni|no|na|ki|ka|divas|din|date|tarikh|sudhi|છે|આવે|આવશે|હવે|બાકી|માં|આ|વર્ષે|દિવસ|है|हैं|आएगी|आएगा|में|बाकी|इस|साल|अब)$/iu.test(word));
    return rest.length?null:{about:'festival',id:item.id,...(/dhul|ધુળ|धुल/iu.test(line)?{colour:true}:{})};
  }
  /** "Diwali pehla" is the day before it, and "Diwali sudhi" ends with it. Returns the day and the words that said so. */
  function around(text,today,meant){
    const item=held(text);if(!item)return null;const day=next(item,today);if(!day)return null;const name=item.said;let hit;
    const minus=value=>new Date(Date.parse(value+'T00:00:00Z')-864e5).toISOString().slice(0,10);
    if(hit=new RegExp('(?<![\\p{L}\\p{M}])(?:before '+name+'|'+name+'(?: ?(?:na|ni|ke|se|થી|ના|ની)| के| से)? ?(?:pahela|pehla|pehle|pahla|પહેલાં|પહેલા|पहले))(?![\\p{L}\\p{M}])','iu').exec(text))return {day:minus(day),words:hit[0]};
    if(hit=new RegExp('(?<![\\p{L}\\p{M}])(?:(?:by|until|till|on) '+name+'|'+name+' ?(?:sudhi(?: ?ma)?|tak|સુધી(?:માં)?|तक|(?:na |ne |ke |ના |के )?(?:divase|divas|din|દિવસે|दिन)|par|પર|पर|e(?= )|એ(?= )))(?![\\p{L}\\p{M}])','iu').exec(text))return {day,words:hit[0]};
    // "Diwali ma ghare javu che" is a plan; "Diwali ma maja aavi" is a memory and takes no day.
    if(meant&&(hit=new RegExp('(?<![\\p{L}\\p{M}])(?:(?:in|for|at|this) '+name+'|'+name+' ?(?:ma|mein|me|માં|में))(?![\\p{L}\\p{M}])','iu').exec(text)))return {day,words:hit[0]};
    return null;
  }
  const api={DAYS,every,moonOn,tithi,tithiName,asked,around,next,on,ahead,named};
  if(typeof module!=='undefined')module.exports=api;else window.SwasthiFestivals=api;
})();
