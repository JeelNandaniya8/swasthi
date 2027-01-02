/* "Period aavyu", "kale thi period chalu che", "period puru thayu", and "period kyare aavse?". The whole line has to be about it, so the
   fourth period at school, a free period and the notice period of a job are never taken for it. Everything happens on this device. */
(function(){
  'use strict';
  const P='(?:periods?|pirio?ds?|piriyads?|masik|masikdharm|m\\.?c\\.?|mah?awa?ri|menses|menstruation|માસિક(?: ?ધર્મ)?|પિરિયડ્?સ?|પીરિયડ્?સ?|मासिक(?: ?धर्म)?|माहवारी|महावारी|पीरियड्?स?)';
  const CAME='a+vy[aou]|a+vi gay[aiou]|a+vel[aou]|thay[aou]|thai gay[aou]|a+ya|a+ye|a+yi|a+ gay[aei]|hu[aei]|ho gay[aei]|came|come|has come|have come|began|begun|started|has started|have started|is here|arrived|આવ્યા|આવ્યું|આવ્યો|આવી ગયું|આવી ગયા|થયું|થયા|થયો|થઈ ગયું|થઈ ગયા|आया|आये|आए|आई|आ गया|आ गए|आ गये|आ गई|हुआ|हुए|हुई|हो गया|हो गए|हो गई',
    GOING='(?:chalu|cha+lu|sha?ru|shuru|start|ચાલુ|શરૂ|चालू|शुरू)(?: (?:thay[aou]|thai gay[aou]|hu[aei]|ho gay[aei]|che|chhe|hai|hain|થયું|થયા|થયો|થઈ ગયું|થઈ ગયા|છે|हुआ|हुए|हुई|हो गया|हो गए|हो गई|है|हैं))*|cha+le che|chal rah[aei]|ચાલે|चल रहा|चल रहे|चल रही',
    OVER='pur[aiou](?: (?:thay[aou]|thai gay[aou]))?|bandh(?: (?:thay[aou]|thai gay[aou]|hu[aei]|ho gay[aei]))|kh?ata+m(?: (?:thay[aou]|thai gay[aou]|hu[aei]|ho gay[aei]))?|over|is over|are over|ended|has ended|have ended|finished|has finished|have finished|stopped|has stopped|have stopped|પૂર[ુું]?(?:ં|ા|ો)?(?: (?:થયું|થયા|થયો|થઈ ગયું|થઈ ગયા))?|પૂરું(?: (?:થયું|થઈ ગયું))?|બંધ (?:થયું|થયા|થઈ ગયું|થઈ ગયા)|ख़?त्म (?:हुआ|हुए|हो गया|हो गए|हो गई)|खत्म (?:हुआ|हुए|हो गया|हो गए|हो गई)|पूरा हो गया|पूरे हो गए|बंद (?:हुआ|हुए|हो गया|हो गए|हो गई)';
  const IS='(?: (?:hat[aiou]|th[aei]|હતું|હતા|હતો|था|थे|थी|che|chhe|chhu|hai|hain|now|છે|है|हैं))?',ME='(?:(?:mane|mare|maru|maro|mara|mari|mujhe|mujhko|mera|mere|meri|my|the|મને|મારે|મારું|મારો|મારા|મારી|मुझे|मेरा|मेरे|मेरी) )';
  const COUNT={be:2,bey:2,tran:3,char:4,chaar:4,paanch:5,panch:5,do:2,teen:3,chhe:6,two:2,three:3,four:4,five:5,six:6,'બે':2,'ત્રણ':3,'ચાર':4,'પાંચ':5,'दो':2,'तीन':3,'चार':4,'पाँच':5,'पांच':5};
  const MONTHS=['jan(?:uary)?|જાન્યુઆરી|जनवरी','feb(?:ruary)?|ફેબ્રુઆરી|फ़?रवरी|फरवरी','mar(?:ch)?|માર્ચ|मार्च','apr(?:il)?|એપ્રિલ|अप्रैल','may|મે|मई','june?|જૂન|जून','july?|જુલાઈ|जुलाई','aug(?:ust)?|ઓગસ્ટ|अगस्त','sep(?:t(?:ember)?)?|સપ્ટેમ્બર|सितंबर|सितम्बर','oct(?:ober)?|ઓક્ટોબર|अक्टूबर|अक्तूबर','nov(?:ember)?|નવેમ્બર|नवंबर|नवम्बर','dec(?:ember)?|ડિસેમ્બર|दिसंबर|दिसम्बर'];
  const WEEK=['sun(?:day)?|ravi ?va+re?|રવિવારે?|रविवार','mon(?:day)?|som ?va+re?|સોમવારે?|सोमवार','tues(?:day)?|mangal ?va+re?|મંગળવારે?|मंगलवार','wed(?:nesday)?|budh ?va+re?|બુધવારે?|बुधवार','thurs(?:day)?|guru ?va+re?|ગુરુવારે?|गुरुवार|गुरूवार','fri(?:day)?|shukra? ?va+re?|શુક્રવારે?|शुक्रवार','sat(?:urday)?|shani ?va+re?|શનિવારે?|शनिवार'];
  const S='(?<![\\p{L}\\p{M}\\p{N}])',E='(?![\\p{L}\\p{M}\\p{N}])',THI='(?: ?(?:e|thi|se|na|no|nu|ne|ko|થી|ના|ને|से|को))?';
  const plain=text=>String(text).normalize('NFC').replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[’']s\b/g,' is').replace(/[.!।,?]+(?=\s|$)/gu,' ').replace(/\s+/g,' ').trim();
  const shift=(day,by)=>new Date(Date.parse(day+'T00:00Z')+by*864e5).toISOString().slice(0,10);
  /** The day that was named, and the line without it. A day that has not come yet belongs to the month or the year before. */
  function dated(text,today){
    let day=today,hit;const take=(words,make)=>{if(hit||!(hit=new RegExp(S+'(?:'+words+')'+E,'iu').exec(text)))return;day=make(hit);text=(text.slice(0,hit.index)+' '+text.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim()};
    take('(?:since |from |on )?(?:day before yesterday|parmdivse?|paramdivase|parso+n?|પરમ ?દિવસે?|परसों)'+THI,()=>shift(today,-2));
    take('(?:since |from )?(?:last night|yesterday(?: (?:morning|evening|night|afternoon))?|gai ?kale|(?:gai )?ka+le?|ગઈ ?કાલે?|કાલે?|कल)'+THI,()=>shift(today,-1));
    take('(?:for |since )?(?:the )?(?:last |past |chhella |pichhle |છેલ્લા |पिछले )?(\\d{1,2}|'+Object.keys(COUNT).join('|')+') (?:divas|din|days?|દિવસ|दिन)(?: (?:pehla+|pahela+|pehle|pahle|ago|back|પહેલાં?|પેલા|पहले))?'+THI,part=>shift(today,-(Number(part[1])||COUNT[part[1].toLowerCase()])));
    const at=(number,month)=>{let [y,m]=today.split('-').map(Number);if(month)m=month;const make=()=>new Date(Date.UTC(y,m-1,number)).toISOString().slice(0,10);if(make()>today){if(month)y--;else if(--m<1){m=12;y--}}return make()};
    MONTHS.forEach((words,index)=>{take('(?:on |since |from )?(?:the )?(\\d{1,2})(?:st|nd|rd|th|mi)? (?:of )?(?:'+words+')'+THI,part=>at(Number(part[1]),index+1));take('(?:on |since |from )?(?:'+words+') (\\d{1,2})(?:st|nd|rd|th)?'+THI,part=>at(Number(part[1]),index+1))});
    take('(?:on |since |from )?(?:the )?(\\d{1,2})(?:st|nd|rd|th|mi)? ?(?:tarikhe?|tarikh ne|ta[a]?rikh|તારીખે?|तारीख़??|तारीख़?)'+THI,part=>at(Number(part[1])));
    take('(?:on|since) the (\\d{1,2})(?:st|nd|rd|th)?',part=>at(Number(part[1])));
    WEEK.forEach((words,index)=>take('(?:on |since |from |last )?(?:'+words+')'+THI,()=>shift(today,-((new Date(today+'T00:00Z').getUTCDay()-index+7)%7||7))));
    take('(?:since |from )?(?:aa?je|aa?j|today|this (?:morning|evening|afternoon)|tonight|now|just|hamna+|abhi|haji|આજે?|હમણાં|आज|अभी)'+THI,()=>today);
    return {day,rest:text.replace(new RegExp(S+'(?:sava+re?|sanje|ra+tre|subah|sha+m|ra+t|morning|evening|night|સવારે?|સાંજે|રાત્રે|सुबह|शाम|रात)'+THI+E,'giu'),' ').replace(/\s+/g,' ').trim()};
  }
  const whole=(words,text)=>new RegExp('^(?:'+words+')$','iu').test(text);
  /** What happened, and on which day: {what:'began'|'ended',day}. */
  function said(raw,today){
    const text=plain(raw);if(!text||text.length>80||/[?\n]/.test(raw)||!new RegExp(S+P+E,'iu').test(text))return null;const {day,rest}=dated(text,today);if(!(day<=today))return null;
    if(whole(ME+'?'+P+' (?:'+OVER+')'+IS,rest))return {what:'ended',day};
    if(whole(ME+'?'+P+' (?:'+CAME+'|'+GOING+')'+IS,rest)||whole('(?:i )?(?:got|have got|have|am on|started) (?:my )?'+P,rest)&&/\b(?:i|my)\b/iu.test(rest)||whole('i.?m on my '+P,rest)||whole(ME+P+' (?:che|chhe|hai|hain|છે|है|हैं)',rest)&&!/^the /iu.test(rest))return {what:'began',day};
    return null;
  }
  /** "Period kyare aavse?", "chhelle period kyare aavyu hatu?", "period late che". */
  function asked(raw){
    const text=plain(raw),WHEN='(?:when|kya+re|kab|ketla divas(?: ma)?|kitne din(?: mein)?|ક્યારે|કેટલા દિવસમાં|कब|कितने दिन में)',NEXT='(?:next|have no|have|navu|aavto|aavtu|agl[aei]|હવેનું|આવતું|अगला|अगली|अगले)',LAST='(?:last|chhell?[aeiou]|chell?[aeiou]|pichh?l[aei]|છેલ્લે|છેલ્લું|છેલ્લો|पिछला|पिछली|पिछले|आख़िरी|आखिरी)',WILL='(?:a+vs[eh]*e?|a+vshe|a+ve|thash?e|a+yeg[aei]|a+yenge|hog[aei]|honge|che|chhe|hai|hain|due|આવશે|થશે|છે|आएगा|आएगी|आएंगे|आएँगे|होगा|है)';
    if(text.length>70||!new RegExp(S+P+E,'iu').test(text)||/\d/.test(text))return null;
    if(whole(ME+'?(?:'+P+' )?'+LAST+' (?:'+ME+')?(?:'+P+' )?'+WHEN+' (?:'+CAME+')(?: (?:hat[aiou]|th[aei]|tha|હતું|હતા|था|थे|थी))?|'+ME+'?'+P+' '+LAST+' '+WHEN+' (?:'+CAME+')(?: (?:hat[aiou]|th[aei]|હતું|હતા|था|थे|थी))?|when (?:was|did) my last '+P+'(?: (?:start|come|begin))?|(?:my )?last '+P+'(?: date)?|'+P+' '+WHEN+' (?:a+vy[aou]|a+ya|a+ye|આવ્યું|આવ્યા|आया|आए)(?: (?:hat[aiou]|th[aei]|હતું|હતા|था|थे))?',text))return {kind:'last'};
    if(whole(ME+'?'+P+' (?:is |are )?(?:late|mod[aiou]|miss(?:ed)?|skip(?:ped)?|મોડું|મોડા|લેટ|लेट|देर से|मिस)(?: (?:che|chhe|hai|hain|thay[aou]|thai gay[aou]|hua|hue|ho gay[aei]|ho rah[aei]|છે|થયું|थे|है|हैं|हुआ|हो गया|हो गए))*|(?:i )?(?:have )?missed my '+P+'|'+ME+'?'+P+' (?:(?:haji|hju|abhi tak|abhi|હજી|હજુ|अभी तक|अभी) )?(?:nathi|nahi|nahin|nai|નથી|नहीं)(?: (?:'+CAME+'))?'+IS+'|(?:why (?:is|are) )?(?:my )?'+P+' (?:has not|hasn.?t|have not|haven.?t|did not|didn.?t) (?:come|started|start|arrived)(?: yet)?|'+ME+'?'+P+' (?:kem|kyu|kyun|કેમ|क्यों) (?:nathi|nahi|નથી|नहीं) (?:'+CAME+')'+IS+'|why (?:is|are) my '+P+' late',text))return {kind:'late'};
    if(whole(ME+'?(?:'+NEXT+' )?'+ME+'?'+P+' '+WHEN+' '+WILL+'|'+WHEN+' '+WILL+' '+ME+'?(?:'+NEXT+' )?'+P+'|when (?:is|are|will) (?:my )(?:next )?'+P+'(?: (?:come|start|begin|due|coming|be))?|(?:my )next '+P+'(?: date)?|'+ME+'?'+P+' ni (?:tarikh|date)|(?:my )?'+P+' (?:tracker|date|cycle)|which day of my cycle(?: is it| am i on)?',text))return {kind:'next'};
    return null;
  }
  const api={said,asked};if(typeof module!=='undefined')module.exports=api;else window.SwasthiCycle=api;
})();
