/* "Aaje 2 kalak physics vanchyu", "studied maths for 90 minutes". Time already spent with books, with how long and perhaps
   of what. What is still to be read, a habit and somebody else's study are left alone. Nothing leaves the device. */
(function(){
  'use strict';
  const clean=raw=>String(raw).normalize('NFC').replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966).replace(/[!।]+|\.(?!\d)|,/gu,' ').replace(/\s+/g,' ').trim();
  const edge='(?![\\p{L}\\p{M}\\p{N}])',start='(?<![\\p{L}\\p{M}\\p{N}])',on=(words,flags='iu')=>new RegExp(start+'(?:'+words+')'+edge,flags);
  const HALF={adadho:.5,ardho:.5,aadha:.5,half:.5,'half an':.5,'અડધો':.5,'आधा':.5,ek:1,one:1,an:1,a:1,'એક':1,'एक':1,dodh:1.5,dedh:1.5,'દોઢ':1.5,'डेढ़':1.5,be:2,do:2,two:2,'બે':2,'दो':2,adhi:2.5,dhai:2.5,'અઢી':2.5,'ढाई':2.5,tran:3,teen:3,three:3,'ત્રણ':3,'तीन':3,char:4,four:4,'ચાર':4,'चार':4,panch:5,five:5,'પાંચ':5,'पाँच':5,'पांच':5};
  const N='(\\d{1,2}(?:\\.\\d{1,2})?|'+Object.keys(HALF).sort((a,b)=>b.length-a.length).join('|')+')',num=text=>HALF[text.toLowerCase()]??Number(text);
  const HOUR=new RegExp(start+N+' ?(?:hours?|hrs?|h|kalaa?k|ghant[aeo]|કલાક|घंटा|घंटे|घण्टे)'+edge,'iu'),MIN=new RegExp(start+'(\\d{1,3}) ?(?:min|mins|minutes?|minit|m|મિનિટ|मिनट|मिनिट)'+edge,'iu');
  const DONE="vanchy[aou]|vanchi|vaanchy[aou]|vaanchi|bhany[aou]|bhani|padha|padhi|padhe|padhai (?:ki|kari|hui)|studied|revised|practi[cs]ed|study (?:kary[aou]|kari|kiya|ki|done|thay[aou]|thai)|did study|revision (?:kary[aou]|kari|kiya|ki|done|thay[aou]|thai)|vanchan (?:kary[aou]|thay[aou])|abhyas (?:kary[aou]|thay[aou])|વાંચ્યું|વાંચ્યુ|વાંચ્યા|વાંચ્યો|વાંચી|ભણ્યો|ભણ્યા|ભણી|ભણ્યું|વાંચન કર્યું|અભ્યાસ કર્યો|पढ़ा|पढ़ी|पढ़े|पढा|पढी|पढ़ाई (?:की|करी|हुई)|पढाई की|रिवीज़न किया|रिवीजन किया",READ='read';
  const NOT=on("nathi|nthi|nahi|nahin|not|didn't|did not|નથી|નહીં|નહિ|नहीं|vanchvu|vanchvanu|bhanvu|bhanvanu|karvu|karvanu|padhna|karna|vanchish|joie|joiye|chahiye|should|must|will|want|need|plan|goal|target|roj|dararoj|daily|every|roz|રોજ|દરરોજ|रोज़|रोज|વાંચવું|વાંચવાનું|ભણવું|ભણવાનું|पढ़ना|if|jo|remind|yaad|tomorrow|only|fakt|khali|ફક્ત|सिर्फ|papa|mummy|mammi|bhai|bhaiya|ben|behen|didi|dada|dadi|ba|dikr[aio]|chhokr[aio]|baby|beta|beti|son|daughter|he|she|they|પપ્પા|મમ્મી|ભાઈ|બહેન|દીકરો|દીકરી|पापा|मम्मी|भाई|बहन|बेटा|बेटी|newspaper|chh?apu|છાપું|अख़बार|अखबार|whatsapp|news");
  const DAYWORD='aaje|aaj|aje|today|kale|kaale|gaikale|gai ?kale|kal|yesterday|parmdivse|parso|આજે|કાલે|ગઈકાલે|आज|कल|परसों|(?:last )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|somvare?|mangalvare?|budhvare?|guruvare?|shukravare?|shanivare?|ravivare?';
  const SMALL='hu|me|mein|main|maine|i|we|ame|mane|હું|મેં|અમે|मैं|मैंने|हमने|savare|savar ma|sanje|bapore|raate|raatre|subah|shaam|dopahar|raat|this|in the|morning|evening|afternoon|night|at night|સવારે|સાંજે|રાત્રે|બપોરે|सुबह|शाम|रात|दोपहर|for|of|the|about|around|almost|lagbhag|aashre|આશરે|લગભગ|लगभग|sudhi|tak|સુધી|तक|have|did|ne|and|ane|che|chhe|hai|tha|thi|hatu|hato|hati|છે|હતું|है|था|થી|nu|no|ni|ka|ki|ke|નું|નો|ની|का|की|के|total|aakho|divas|beth[aio]|besi ne|library ma|ghare|લાઇબ્રેરીમાં';

  /** {subject, minutes, day}, or null. dayOf reads "kale" the way the writing box does. */
  function said(raw,today,dayOf){
    const text=clean(raw);if(!text||text.length>90||/[?¶;:₹%/]/.test(raw)||NOT.test(text))return null;
    let rest=text;const cut=rule=>{const hit=rule.exec(rest);if(hit)rest=(rest.slice(0,hit.index)+' '+rest.slice(hit.index+hit[0].length)).replace(/\s+/g,' ').trim();return hit};
    if(!cut(on(DONE))&&!cut(new RegExp('^(?:i )?'+READ+edge,'iu')))return null;
    const hours=cut(HOUR),mins=cut(MIN);if(!hours&&!mins)return null;
    const minutes=Math.round((hours?num(hours[1])*60:0)+(mins?Number(mins[1]):0));if(minutes<1||minutes>1200)return null;
    while(cut(on(DAYWORD)));while(cut(on(SMALL)));while(cut(on(DONE)));
    // What is left is the name of the subject. A whole story, or another number that was not understood, belongs to the journal.
    const subject=rest.replace(/^(?:in|on) /iu,'').replace(/ ?(?:ma|mein|માં|में)$/iu,'').trim();
    if(subject.split(' ').length>4||/\d{2}|\d.*\d/.test(subject)||subject.length>60||on('pan|but|pachi|then|ane|and|thak\\p{L}*|kantal\\p{L}*|tension|પણ|પછી|लेकिन|पर|फिर').test(subject))return null;
    let day=today;if(on(DAYWORD).test(text)&&dayOf){const found=dayOf(text);if(found&&found<=today)day=found;else if(on('gaikale|gai ?kale|kale|kaale|kal|yesterday|કાલે|ગઈકાલે|कल').test(text)){const before=new Date(today+'T00:00Z');before.setUTCDate(before.getUTCDate()-1);day=before.toISOString().slice(0,10)}}
    return {subject:subject&&subject[0].toLocaleUpperCase()+subject.slice(1),minutes,day};
  }
  const api={said};if(typeof module!=='undefined')module.exports=api;else window.SwasthiNights=api;
})();
