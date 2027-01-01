/* "Interstellar jovi che", "guitar shikhvu che", "Himalaya javu che kyarek": what someone would like to do one day, told apart from
   what has to be done. Plain rules on this device. With a day, an hour or a sum of money it is a plan, and not a wish. */
(function(){
  'use strict';
  const S='(?<![\\p{L}\\p{M}\\p{N}])',E='(?![\\p{L}\\p{M}\\p{N}])',has=(words,text)=>new RegExp(S+'(?:'+words+')'+E,'iu').test(text);
  const SOME='some ?day|one day|kyarek|kya+rek|ek divas|ek din|kabhi|kabhi na kabhi|ક્યારેક|એક દિવસ|कभी|कभी न कभी|एक दिन|jivan ma ek ?var|life ma ek ?var|before i die|bucket list',
    DATED='today|tonight|tomorrow|aaje|aaj|kale|kaale|kal|parmdivse|parso|next|this|aavt[aiu]|week|weekend|month|year|varsh|varshe|mahine|roj|daily|every|dar|vage|vagye|baje|am|pm|by|before|pehla|sudhi|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:som|mangal|budh|guru|shukra?|shani|ravi)va+r\\p{L}*|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|diwali|vacation|આજે|કાલે|રોજ|દર|વાગ્યે|આવતા|આવતી|સુધી|\\p{L}\\p{M}*(?:\\p{L}\\p{M}*)*વારે|आज|कल|रोज़|रोज|हर|बजे|अगले|अगली|तक|\\p{L}\\p{M}*(?:\\p{L}\\p{M}*)*वार को',
    WORK='chapters?|lesson|unit|notes?|formulas?|theorem|syllabus|paper|assignment|homework|exam|test|physics|chemistry|maths?|biology|accounts?|economics|email|mail|message|report|document|match|rate|price|result|lecture|room|house|flat|ghar|doctor|ચેપ્ટર|પ્રકરણ|નોટ્સ|અભ્યાસ|પરીક્ષા|ગણિત|રિપોર્ટ|चैप्टर|नोट्स|परीक्षा|गणित|रिपोर्ट|घर|ઘર';
  const ME='(?:(?:mare|mane|maare|amare|mujhe|mujhko|hume|hame|મારે|મને|અમારે|मुझे|हमें) )?',CHE='(?: (?:che|chhe|hai|hain|છે|है|हैं))?',FILM='movie|movies|film|picture|series|web ?series|show|serial|anime|documentary|મૂવી|મુવી|ફિલ્મ|પિક્ચર|સિરીઝ|मूवी|फ़िल्म|फिल्म|पिक्चर|सीरीज़|सीरीज',BOOK='book|novel|chopdi|pustak|kitaa?b|biography|ચોપડી|પુસ્તક|બુક|નવલકથા|किताब|पुस्तक|उपन्यास|बुक';
  const VERB={
    watch:'jo+v[iu]|dekhn[ai]|જોવી|જોવું|देखनी|देखना',read:'va+nchv[iu]|padhn[ai]|વાંચવી|વાંચવું|पढ़नी|पढ़ना|पढनी|पढना',learn:'shikhv[iuo]|sikhn[ai]|seekhn[ai]|શીખવું|શીખવી|શીખવો|सीखना|सीखनी',
    go:'(?:farva |ghoomne |ghumne |jova |dekhne |ફરવા |જોવા |घूमने |देखने )?(?:javu|jaun|jana|જવું|जाना)',do:'try (?:kar(?:v[iu]|n[ai]))|ટ્રાય કરવું|ટ્રાય કરવી|ट्राई करना|ट्राई करनी|ट्राय करना'
  };
  const tidy=text=>text.replace(new RegExp(S+'(?:'+SOME+')'+E,'giu'),' ').replace(/\s+/g,' ').replace(/^[\s,.:"“”'-]+|[\s,.:"“”'-]+$/g,'').replace(/^(?:to|the movie|a movie|movie) (?=\S)/iu,'').trim();
  const bare=(text,words)=>tidy(text.replace(new RegExp(S+'(?:'+words+'|called|named|naam ni|namni)'+E,'giu'),' ').replace(/(?<=\S) (?:ni|nu|ne|ki|ko)$/iu,''));
  function made(kind,title,told=''){title=tidy(title);if(!/\p{L}\p{M}*\p{L}/u.test(title)&&!/^\d{2,4}$/.test(title)||title.split(' ').length>8||/^(?:a|to|a movie|movie|book|a book|something|kai|kaik|kuch|કંઈક|कुछ|ek|one|it|this|that|aa|e)$/iu.test(title))return null;const up=text=>text&&text[0].toLocaleUpperCase()+text.slice(1);return {kind,title:up(title).slice(0,120),told_by:up(told.trim()).slice(0,80)}}
  function wish(raw){
    let text=String(raw).replace(/\s+/g,' ').trim().replace(/[.!।]+$/u,'');if(!text||text.length>140||/[?\n¶₹;]/.test(raw)||/\d ?(?:rs|rupees|rupiya|km|kg|lakh|hajar)\b/iu.test(text))return null;
    if(has('badh[aiu]|duniya|chh?od[iy]?|leave|away|far|door|dur|upar|bhagvan|god|heaven|di(?:e|ed|ying)|dead|death|mar(?:i|va|vu|na)?|suicide|cut(?:ting)?|kill|jump|hurt|end|ekla|akela|alone|બધું|બધા|દુનિયા|છોડી|દૂર|ઉપર|ભગવાન|મરી|મરવું|એકલા|सब|दुनिया|छोड़कर|दूर|ऊपर|भगवान|मर|मरना|अकेले',text))return null;
    const some=has(SOME,text),plain=text.replace(new RegExp(S+'(?:'+SOME+')'+E,'giu'),' ').replace(/\s+/g,' ').trim();let hit;if(has(DATED,plain))return null;
    // "Ravi e kahyu ke Kantara saru movie che": whoever said it is remembered with it.
    if(hit=new RegExp('^(.{2,30}?)(?: (?:e|ae|ne)|(?<=[\\p{L}\\p{M}]{2})એ| ने) (?:kahyu|kidhu|kaha|bola|કહ્યું|કીધું|कहा|बोला)(?: (?:hatu|tha|che|હતું|था))? (?:ke |કે |कि )?(.+)$','iu').exec(text)){
      const rest=hit[2],kind=has(FILM,rest)?'watch':has(BOOK,rest)?'read':null;if(kind&&has('sar[uio]|saras|mast|best|jo+v[iu]|jojo|jo|vanchje|vanchv[iu]|acch?[iau]|badhiya|dekhn?[aio]?|padhn?[aio]?|સારું|સારી|સરસ|મસ્ત|જોવી|જોજે|વાંચજે|વાંચવી|अच्छी|अच्छा|बढ़िया|देखना|पढ़ना',rest)){const title=bare(rest.replace(new RegExp(S+'(?:sar[uio]|saras|mast|best|bov|bahu|khub|jo+v[iu] joie|jo+v[iu]|jojo|vanchje|vanchv[iu]|acch?[iau]|badhiya|dekhna|padhna|che|chhe|hai|a|is|સારું|સારી|સરસ|મસ્ત|બહુ|જોવી|જોજે|વાંચજે|વાંચવી|છે|अच्छी|अच्छा|बढ़िया|बहुत|देखना|पढ़ना|है)'+E,'giu'),' '),kind==='watch'?FILM:BOOK);return made(kind,title,hit[1])}
      return null;
    }
    if(hit=/^(.{2,30}?) (?:told me to|said to|suggested(?: to| that i)?|recommended(?: me)?(?: to)?|says? i should) (?:(watch|see|read|try|visit|learn) )?(.+)$/iu.exec(text)){const said=(hit[2]||'').toLowerCase(),kind={watch:'watch',see:'watch',read:'read',try:'do',visit:'go',learn:'learn'}[said]||(has(FILM,hit[3])?'watch':has(BOOK,hit[3])?'read':null);return kind&&!has(WORK,hit[3])?made(kind,bare(hit[3],'the '+'(?:'+FILM+')|'+FILM+'|'+BOOK),hit[1].replace(/^(?:my|mara|mari) /iu,'')):null}
    if(hit=new RegExp('^(?:(?:i|we)(?:’d|\'d)? )?(?:(?:really )?(?:want|wish|would like|like|hope|would love|love) to|must|(?<some>'+SOME+')(?: i)?(?: (?:want to|will|would like to|hope to))?) (watch|see|read|learn(?: to)?|visit|travel to|go to|try|do|write|make|climb|play) (.+)$','iu').exec(text)){
      const said=hit[2].toLowerCase().split(' ')[0],kind={watch:'watch',see:'watch',read:'read',learn:'learn',visit:'go',travel:'go',go:'go',try:'do'}[said]||'do';if(has(WORK,hit[3])||kind==='do'&&said!=='try'&&!some||said==='go'&&!some||said==='see'&&!some&&!has(FILM,hit[3])||has('doctor|dentist|hospital|you|him|her|them|sleep|toilet|washroom|bed|home|office|bank|work',hit[3]))return null;
      return made(kind,kind==='watch'?bare(hit[3],'the (?:'+FILM+')|'+FILM):kind==='read'?bare(hit[3],'the (?:'+BOOK+')|'+BOOK):kind==='do'&&said!=='try'?said+' '+tidy(hit[3]):hit[3]);
    }
    for(const [kind,verb] of Object.entries(VERB)){
      // "Interstellar movie jovi che", and the name after it: "movie jovi che Interstellar".
      if(!(hit=new RegExp('^'+ME+'(.*?) ?'+S+'(?:'+verb+')'+CHE+'(?: (?:kyarek|someday|ક્યારેક|कभी))?(?:[ :,-]+(.+))?$','iu').exec(some?plain:text)))continue;
      const [,before,after='']=hit,all=(before+' '+after).trim();if(has(WORK,all)||has('nathi|nahi|nahin|nai|નથી|નહીં|नहीं',all))return null;
      const words=kind==='watch'?FILM:kind==='read'?BOOK:null;
      if(words&&!has(words,all)&&!some||kind==='go'&&!some&&!/^(?:farva|gh|ફરવા|घूमने)/iu.test(new RegExp(verb,'iu').exec(text)?.[0]||''))return null;
      return made(kind,words?bare(all,words):kind==='go'?all.replace(/(?<=\S) (?:ma|par|mein|ne)$/iu,''):all);
    }
    return null;
  }
  /** "Bore thay che", "free time ma shu karu", "kai movie jovu?": one of the wishes may come near. */
  function asked(raw){
    const text=String(raw).replace(/[?.!।]+/gu,' ').replace(/\s+/g,' ').trim().replace(/^(?:(?:hu|i am|i’m|i'm|mane|mujhe|main|mai|હું|મને|मुझे|मैं) )/iu,'').replace(/ (?:aaje|aaj|today|tonight|abhi|hamna|આજે|હમણાં|आज|अभी)$/iu,'').replace(/^(?:aaje|aaj|hamna|abhi|આજે|હમણાં|आज|अभी) /iu,'');let kind;
    if(/^(?:bored|(?:bov |bahu |bahut |so |khub )?(?:bore|kantalo|kantaro|bored)(?: (?:thay|thau|thai|aave|ho|feel)(?: (?:raha|rahi|rahyo|rahi))?)?(?: (?:che|chhe|chu|hai|hu|hoon|hun))?|(?:બોર|કંટાળો) (?:થાય|થાઉં|આવે) ?(?:છે|છું)?|बोर हो (?:रहा|रही) (?:हूँ|हूं)|(?:free (?:time|chu|hu)|navro chu|navri chu|time che|ફ્રી છું|નવરો છું|નવરી છું|फ्री हूँ|फ्री हूं)(?: (?:che|ma|mein))?(?:,? (?:shu|su|kya|what|શું|क्या) (?:karu|karvu|karun|karoon|should i do|કરું|करूँ|करूं))?|free time (?:ma|me|mein) (?:shu|su|kya) (?:karu|karvu|karun)|what (?:can|should) i do in my free time|i have (?:some )?free time|ફ્રી ટાઇમમાં શું કરું|ખાલી સમયમાં શું કરું|खाली समय में क्या करूँ)$/iu.test(text))return {kind:''};
    if(/^(?:what|which (?:movie|film|show|series)) (?:should|can|to|do) (?:i |we )?watch$|^(?:kai |kayu |kaun ?si |kon ?si |ek |કઈ |કયું |कौन सी )?(?:movie|film|picture|મૂવી|ફિલ્મ|मूवी|फ़िल्म|फिल्म)? ?(?:(?:shu|su|kya|શું|क्या) )?(?:jo+u|jovu|jovi|joi ?e|dekhu|dekhun|dekhe|જોઉં|જોઈએ|જોવી|देखूँ|देखूं|देखें)$/iu.test(text))kind='watch';
    else if(/^(?:what|which book) (?:should|can|to) (?:i )?read$|^(?:kai |kaun ?si |કઈ |कौन सी )?(?:book|chopdi|kitab|ચોપડી|બુક|किताब)? ?(?:(?:shu|su|kya|શું|क्या) )?(?:vanchu|va+nchvu|vanchvi|padhu|padhun|વાંચું|વાંચવું|વાંચવી|पढ़ूँ|पढ़ूं)$/iu.test(text))kind='read';
    else if(/^(?:where (?:should|can|to) (?:i |we )?(?:go|travel)|(?:farva |ghumne |ફરવા |घूमने )(?:kya|kyan|kaha+n?|ક્યાં|कहाँ|कहां) (?:javu|jaiye|jaie|jaye|jaun|jau|જવું|જઈએ|जाएँ|जाएं|जाऊँ))$/iu.test(text))kind='go';
    else if(/^(?:my |show (?:me )?(?:my )?)?(?:some ?day list|bucket list|wish ?list|watch ?list|reading list)$/iu.test(text))kind=/watch/i.test(text)?'watch':/read/i.test(text)?'read':'';
    return kind===undefined?null:{kind};
  }
  const api={wish,asked};if(typeof module!=='undefined')module.exports=api;else window.SwasthiWishes=api;
})();
