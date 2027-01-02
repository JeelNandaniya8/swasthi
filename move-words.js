/* "Aaje 3 km chalyo", "gym 45 minute karyu", "cricket ramyo 1 kalak". A walk of one's own, already done, with how far or
   how long. Work still to be done, a phone that ran three hours and somebody else's walk are left alone. Nothing leaves the device. */
(function(){
  'use strict';
  const clean=raw=>String(raw).normalize('NFC').replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/(\d),(?=\d{3})/g,'$1').toLowerCase().replace(/[’‘]/g,"'").replace(/[!।]+|\.(?!\d)|,/gu,' ').replace(/\s+/g,' ').trim().replace(/(\d+(?:\.\d+)?) (?:hajar|hazar|hazaar|thousand|k|હજાર|हज़?ार) (?=(?:steps?|pagl|pagal|dagl|kadam|પગલ|ડગલ|कदम|क़दम))/gu,(all,n)=>Math.round(n*1000)+' ');
  const edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])',on=words=>new RegExp(start+'(?:'+words+')'+edge,'u');
  const GAMES='cricket|football|badminton|kabaddi|kho ?kho|volleyball|tennis|table tennis|tt|basketball|hockey|garba|ગરબા|ક્રિકેટ|ફૂટબોલ|બેડમિન્ટન|કબડ્ડી|ખો ?ખો|વોલીબોલ|ટેનિસ|क्रिकेट|फुटबॉल|बैडमिंटन|कबड्डी|खो ?खो|वॉलीबॉल|टेनिस|गरबा|skipping|dordu|rope|દોરડું|रस्सी|trek|trekking|hiking|hike|stretching|zumba';
  // Each kind by its noun, or by a verb that already says it is over.
  const KINDS=[
    ['run','running|jogging|jog|run|દોડ|દોડવાનું|રનિંગ|दौड़|दौड|रनिंग','dody[oau]|dodi|dodya|ran|jogged|daud[aei]|દોડ્યો|દોડ્યા|દોડી|દોડ્યું|दौड़ा|दौड़ी|दौड़े|दौडा|दौडी'],
    ['ride','cycling|cycle|bicycle|saikal|સાઇકલ|સાયકલ|સાઇકલિંગ|साइकिल|साइकल|साइकिलिंग','cycled|pedalled|chalav[iy][uo]?|chalayi|ચલાવી|ચલાવ્યું|चलाई|चलायी'],
    ['swim','swimming|swim|tarva|સ્વિમિંગ|तैराकी|स्विमिंग','swam|tary[oau]|tari|taira|tairi|તર્યો|તરી|તર્યા|तैरा|तैरी|तैरे'],
    ['yoga','yoga|yog|yogasan|aasan|asana|pranayam|suryanamaskar|surya namaskar|યોગ|યોગા|પ્રાણાયામ|આસન|योग|योगा|प्राणायाम|आसन',''],
    ['gym','gym|workout|work out|kasrat|exercise|vyayam|જિમ|કસરત|વ્યાયામ|जिम|कसरत|व्यायाम|एक्सरसाइज','worked out|exercised'],
    ['dance','dance|dancing|નૃત્ય|ડાન્સ|डांस|नृत्य','danced|nachy[oau]|nachi|naacha|naachi|nacha|નાચ્યો|નાચી|નાચ્યા|नाचा|नाची|नाचे'],
    ['game',GAMES,''],
    ['walk','walk|walking|morning walk|evening walk|chalva|ચાલવા|વોક|वॉक|टहलना|sair|सैर','chaly[oau]|chali|chalya|chal[ae]|walked|strolled|tehla|tahla|ચાલ્યો|ચાલી|ચાલ્યા|ચાલ્યું|चला|चली|चले|टहला|टहली']];
  const STEPS='steps?|pagla|pagala|dagla|kadam|પગલાં|પગલા|ડગલાં|ડગલા|कदम|क़दम';
  const HALF={adadho:.5,aadha:.5,adha:.5,half:.5,'અડધો':.5,'आधा':.5,ek:1,one:1,an:1,a:1,'એક':1,'एक':1,dodh:1.5,dedh:1.5,'દોઢ':1.5,'डेढ़':1.5,be:2,do:2,two:2,'બે':2,'दो':2,adhi:2.5,dhai:2.5,'અઢી':2.5,'ढाई':2.5,tran:3,teen:3,three:3,'ત્રણ':3,'तीन':3,char:4,four:4,'ચાર':4,'चार':4,panch:5,paanch:5,five:5,'પાંચ':5,'पाँच':5,'पांच':5},N='(\\d{1,6}(?:\\.\\d{1,2})?|half an|'+Object.keys(HALF).join('|')+')';
  const num=text=>text==='half an'?.5:HALF[text]??Number(text);
  const KM=new RegExp(start+N+' ?(?:km|kms|k\\.m|kilometers?|kilometres?|કિમી|કિ\\.?મી|કિલોમીટર|किमी|कि\\.?मी|किलोमीटर)'+edge,'u'),METRE=new RegExp(start+'(\\d{3,5}) ?(?:m|mtr|meters?|metres?|મીટર|मीटर)'+edge,'u'),
    MIN=new RegExp(start+'(\\d{1,3}) ?(?:min|mins|minutes?|minit|મિનિટ|मिनट|मिनिट)'+edge,'u'),HOUR=new RegExp(start+N+' ?(?:hours?|hrs?|kalaa?k|ghant[aeo]|કલાક|घंटा|घंटे|घण्टे)'+edge,'u'),COUNT=new RegExp(start+'(\\d{2,6}) ?(?:'+STEPS+')'+edge+'|'+start+'(?:'+STEPS+') ?(\\d{2,6})'+edge,'u');
  // Still ahead, every day, or not done at all: none of these is a walk that was taken.
  const NOT=on("nathi|nthi|nahi|nahin|not|didn't|did not|couldn't|skip|skipped|miss(?:ed)?|નથી|નહીં|નહિ|नहीं|karvu|karvi|karvanu|karvani|karvano|javu|javanu|chalvanu|chalvu|dodvu|karna|karni|jaana|jana|joie|joiye|chahiye|should|must|will|want|need|plan|daily|every|roj|rojj?|dararoj|roz|રોજ|દરરોજ|रोज़|रोज|કરવું|કરવાનું|જવું|જવાનું|ચાલવું|ચાલવાનું|करना|जाना|चलना है|goal|target|remind|reminder|yaad|if|jo|le|lo|nakho|karo|kar do|tomorrow|aavti ?kale|avtikale|book|class|fees?|bharvani|member\\p{L}*|battery|₹|rs|rupees|rupiya|રૂપિયા|रुपये");
  const DAYWORD='aaje|aaj|today|kale|kaale|gaikale|gai ?kale|kal|yesterday|parmdivse|parso|આજે|કાલે|ગઈકાલે|आज|कल|परसों|monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvare?|mangalvare?|budhvare?|guruvare?|shukravare?|shanivare?|ravivare?';
  const SMALL='hu|ame|me|mein|main|maine|i|we|mane|હું|અમે|મેં|मैं|हम|मैंने|savare|savar ma|sanje|bapore|raate|raatre|subah|shaam|sham|dopahar|raat|this|in the|morning|evening|afternoon|night|સવારે|સાંજે|રાત્રે|બપોરે|सुबह|शाम|रात|दोपहर|for|of|the|a|an|my|about|around|almost|lagbhag|aashre|aasre|આશરે|લગભગ|लगभग|ma|mein|ke liye|mate|sudhi|tak|માં|સુધી|માટે|तक|में|ko|ne|to|went|gone|did|done|do|have|just|ne|kary[uoa]|kari|karya|kiya|ki|kiye|ramy[oua]|rami|khel[aei]|played|lagavy[aou]|lagaya|lagayi|marya|maryu|gay[oau]|gai|gaya|gayi|gaye|thayu|thaya|thayo|thai|thai gaya|hua|hui|hue|ho gay[aei]|puru|pura|puri|che|chhe|hai|hain|tha|thi|hato|hati|hata|કર્યું|કર્યુ|કરી|કર્યા|કર્યો|રમ્યો|રમી|રમ્યા|ગયો|ગઈ|ગયા|થયા|થયું|છે|હતો|હતી|किया|की|किए|खेला|खेली|खेले|गया|गई|गए|हुआ|हुई|हुए|है|था|थी|थे|round|nikly[oa]|nikli|nikla|only|khali|fakt|total|saras|sari|khub|aakho|divas|aakhu';
  // "Garden ma", "Ravi sathe", "in the park": where or with whom, and no more than that.
  const PLACE=/^(?:(?:\p{L}[\p{L}\p{M}]* ){1,2}(?:ma|sathe|saathe|sudhi|par|mein|me|ke saath|tak|માં|સાથે|સુધી|પર|में|के साथ|तक|पर)|(?:in|at|with|to|around|near|on) (?:the |my )?\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)?)$/u;

  /** {kind, what, km, minutes, steps, day}, or null. dayOf reads "kale" and "shukravare" the way the writing box does. */
  function said(raw,today,dayOf){
    const text=clean(raw);if(!text||text.length>100||/[?¶;:]/.test(raw)||NOT.test(text))return null;
    let rest=text;const cut=rule=>{const hit=rule.exec(rest);if(hit)rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();return hit};
    const far=cut(KM),metre=far?null:cut(METRE),hours=cut(HOUR),mins=cut(MIN),counted=cut(COUNT);
    if(!far&&!metre&&!hours&&!mins&&!counted)return null;
    const km=far?num(far[1]):metre?Number(metre[1])/1000:null,minutes=hours||mins?Math.round((hours?num(hours[1])*60:0)+(mins?Number(mins[1]):0)):null,steps=counted?Number(counted[1]||counted[2]):null;
    let kind=null,what='',verb=false;
    for(const [name,nouns,verbs] of KINDS){const done=verbs&&cut(on(verbs)),noun=cut(on(nouns));if(!done&&!noun)continue;kind=name;verb=!!done;if(name==='game')what=noun[0];break}
    if(!kind){if(!steps)return null;kind='walk'}
    // "Cycle" alone may be a machine, and "phone 3 kalak chalyo" is no walk: everything left over must be a small word or a place.
    for(let pass=0;pass<2;pass++)for(const [name,nouns,verbs] of KINDS)if(name===kind||name==='walk')while(cut(on(nouns+(verbs?'|'+verbs:''))));
    while(cut(on(DAYWORD)));
    const place=rest.replace(new RegExp(start+'(?:hu|ame|main|maine|i|we|હું|અમે|मैं|मैंने|savare|sanje|subah|shaam|સવારે|સાંજે|सुबह|शाम)'+edge,'gu'),' ').replace(/\s+/g,' ').trim();
    while(cut(on(SMALL)));
    if(rest&&!PLACE.test(place.replace(new RegExp(' ?'+start+'(?:kary[uoa]|kari|gay[oa]|gai|went|for|a|che|chhe|hai|did|kiya|ki|gaya|gayi|ramy[oua]|played|khela|કર્યું|કરી|ગયો|ગઈ|છે|किया|की|गया|है)'+edge,'gu'),' ').replace(/\s+/g,' ').trim()))return null;
    if(km!==null&&(km<=0||km>400)||minutes!==null&&(minutes<1||minutes>1440)||steps!==null&&steps>200000)return null;
    let day=today;if(on(DAYWORD).test(text)&&dayOf){const found=dayOf(text);if(found&&found<=today)day=found;else if(/(?:^| )(?:gaikale|kale|kaale|kal|yesterday|કાલે|ગઈકાલે|कल)(?= |$)/u.test(text)){const before=new Date(today+'T00:00Z');before.setUTCDate(before.getUTCDate()-1);day=before.toISOString().slice(0,10)}}
    return {kind,what:what.slice(0,60),km,minutes,steps,day};
  }

  const MUCH='how (?:far|much|long|many (?:steps|km|kilometers|kilometres|minutes|hours))|ketl[uaoi]|ketla (?:km|pagla|kilometer)|kitn[aei]|કેટલ[\\p{M}]*|कितन[\\p{M}]*',DONE='chaly[oau]|chali|chalya|chal[ae]|walk|walked|run|ran|dody[oau]|dodi|daud[aei]|ચાલ્યો|ચાલી|ચાલ્યા|ચાલ્યું|દોડ્યો|દોડી|દોડ્યા|चला|चली|चले|दौड़ा|दौड़ी|दौड़े|steps|pagla|kadam|પગલાં|કદમ|कदम|क़दम|kasrat|exercise|કસરત|कसरत|yoga|યોગ|योग|moved';
  const ELSE='car|gadi|bike|phone|movie|class|meeting|battery|light|gas|money|paisa|have|to go|should|must|joie|joiye|chahiye|door|dur|from|bus|train|divas thi|badha|road|film|show|match|ગાડી|બાઇક|ફોન|કાર|गाड़ी|बाइक|फ़ोन|फोन|कार|vaar|vakhat|times|baar|વાર|વખત|बार|calories?';
  /** "Aa mahine ketlu chalyo?", "how far did I walk this week?" */
  function asked(raw){
    const text=clean(String(raw).replace(/\?/g,' '));if(!text||text.length>80||/\d/.test(text)||!on(MUCH).test(text)||!on(DONE).test(text)||on(ELSE).test(text))return null;
    const kind=(KINDS.find(([name,nouns,verbs])=>name!=='walk'&&on(nouns+(verbs?'|'+verbs:'')).test(text))||[null])[0];
    return {kind:kind||(on('chaly[oau]|chali|chalya|chal[ae]|walk|walked|steps|pagla|kadam|ચાલ્યો|ચાલી|ચાલ્યા|ચાલ્યું|પગલાં|चला|चली|चले|कदम|क़दम').test(text)?'walk':'all')};
  }
  /** "Chalyo" and "dodi" are how a walk and a run are remembered, and "Walk" and "Run" how they are kept. */
  const verb=word=>({walk:'walk',run:'run'})[(KINDS.find(([,,verbs])=>verbs&&on(verbs).test(clean(word)))||[])[0]]||word;
  const api={said,asked,verb};
  if(typeof module!=='undefined')module.exports=api;else window.SwasthiMove=api;
})();
