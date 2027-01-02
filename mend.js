(function(){
  'use strict';
  /* "Doctor tomorrow at 5." "No, 6." People correct themselves the way they talk, so the line after a line may belong to it.
     Understood on this device, and only for what was kept a moment ago: {back:true}, {g}, or null when it is something new. */
  const MARK=/^(?:no+|na|naa|nahi|nahin|nai|sorry|oh|wait|actually|i mean(?:t)?|correction|(?:make|change|move|set) (?:it|that)(?: to)?|(?:e|ene|ena|te|tene|ise|isko|use|usko) |ના|નહીં|નહિ|સોરી|એને|नहीं|नही|ना|सॉरी|इसे|उसे)(?![\p{L}\p{M}])[\s,.:;-]*/iu;
  const TAIL=/[\s,]*(?:(?:kar(?:i)?|rakh(?:i)?|lakh(?:i)?|likh|badl(?:i|av|avi)?)(?: (?:do|de|dyo|nakh|nakho|lo|le))?|karo|kar|rakho|lakho|likho|hatu|hatun|hato|tha|thi|please|instead|કરો|કરી (?:દો|નાખો)|રાખો|લખો|હતું|હતા|कर दो|करो|रखो|लिखो|था|थे)[.!]?$/iu;
  const BACK=/^(?:undo(?: (?:it|that|this))?|(?:take|put) (?:it|that|this) back|(?:cancel|remove|delete|forget|erase)(?: (?:it|that|this))?|(?:pachh?[uioa]|wapas|vapas)(?: (?:lai|le))? (?:lo|le|lai lo|kari do|kar do|karo|lai le)|(?:cancel|radd?|delete|remove|undo) (?:kar(?:o|i do|i nakho| do)?)|(?:kadhi|hatavi|bhusi|kaadhi) (?:nakh[oa]?|do|de)|hatavo|hatao|hata (?:do|de)|mita (?:do|de)|rehva (?:do|de)|rehva dejo|rehne (?:do|de)|nathi (?:joitu|joitun|rakhvu)|nahi chahiye|પાછું (?:લો|લઈ લો|કરો)|(?:કાઢી|ભૂંસી|હટાવી) (?:નાખો|દો)|રહેવા દો|રદ કરો|નથી જોઈતું|(?:हटा|मिटा) (?:दो|दें)|हटाओ|मिटाओ|रहने (?:दो|दें)|वापस (?:लो|ले लो)|रद्द (?:करो|कर दो)|नहीं चाहिए)[.!]?$/iu;
  const TIMED=['reminder','meeting','task'],DATED=['reminder','meeting','task','bill','thing'],PAST=['spent','came','debt'],PAID=['bill',...PAST];
  const digits=text=>text.replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966),mins=clock=>Number(clock.slice(0,2))*60+Number(clock.slice(3)),shift=(day,n)=>new Date(Date.parse(day)+n*864e5).toISOString().slice(0,10);
  /** last is what was read from the line before, now the person's "YYYY-MM-DDTHH:MM", parse the reader of the Today box. */
  function mend(raw,last,now,parse){
    let text=digits(String(raw)).replace(/\s+/g,' ').trim(),marked=false;if(!text||text.length>60||/[?\n]/.test(text))return null;
    for(let n=0;n<4&&MARK.test(text)&&!BACK.test(text);n++){const rest=text.replace(MARK,'').trim();if(!rest)return null;text=rest;marked=true}
    if(BACK.test(text))return {back:true};
    if(!last)return null;
    // "60, not 50", "not 5, 6", "kale nahi, parso": what is wanted is on the far side of the no.
    let hit=/^(.+?)[, ]+(?:not|instead of) .+$/iu.exec(text)||/^not .+?[, ]+(?:but )?(\S+(?: (?:am|pm|vage|vagye|baje))?)$/iu.exec(text)||/^.+? (?:nahi|nahin|nai|નહીં|નહિ|नहीं|नही)[, ]+(.+)$/iu.exec(text);if(hit){text=hit[1].trim();marked=true}
    for(let n=0;n<2&&TAIL.test(text);n++){const rest=text.replace(TAIL,'').trim();if(!rest)break;text=rest}
    text=text.replace(/^(?:to|at|for|on)\s+/i,'');if(PAID.includes(last.kind)&&parse.sums)text=parse.sums(text);const bare=/^(?:₹|rs\.? ?)?(\d[\d,]{0,9}(?:\.\d{1,2})?)(?: ?(?:₹|rs|rupees|rupiya|rupaye|રૂપિયા|रुपये|रुपए))?$/iu.exec(text),money=bare&&bare[0]!==bare[1];
    if(bare&&PAID.includes(last.kind)&&(money||last.kind!=='bill'||marked&&Number(bare[1].replace(/,/g,''))>31)){const amount=bare[1].replace(/,/g,'');return Number(amount)>0&&Number(amount)!==Number(last.amount)?{g:{...last,amount}}:null}
    if(money)return null;
    if(bare){if(!marked||!TIMED.includes(last.kind)||!last.clock||!/^(?:\d|1\d|2[0-3])$/.test(text))return null;text+=' vage'}
    // Nothing but a day and a time may stand in the line. With a name in it, it is something of its own.
    const g=parse(text+' zzq',now);if(g.title.trim().toLowerCase()!=='zzq'||!['task','reminder','meeting'].includes(g.kind)||g.amount||g.repeats||g.danger||!g.day&&!g.clock)return null;
    const next={...last};
    if(g.clock){
      if(!TIMED.includes(last.kind))return null;let clock=g.clock;
      // "No, 9" after a dinner at 8 is nine in the evening: the nearer of the two.
      if(last.clock&&!/(?:\d ?[ap]\.?m|morning|noon|evening|night|sav|bapor|sanj|saanj|raat|rat|subah|dopah|sham|shaam|સવાર|બપોર|સાંજ|રાત|सुबह|दोपहर|शाम|रात)/iu.test(text)){
        const other=String((Number(clock.slice(0,2))+12)%24).padStart(2,'0')+clock.slice(2),far=one=>Math.abs(mins(one)-mins(last.clock));if(far(other)<far(clock))clock=other}
      next.clock=clock;
    }
    if(g.dated||!last.day){
      let day=g.day;if(PAST.includes(last.kind)){if(day===shift(now.slice(0,10),1))day=shift(day,-2);if(day>now.slice(0,10))return null}else if(!DATED.includes(last.kind))return null;
      next.day=day;
    }else if(next.clock&&next.day+'T'+next.clock<=now&&last.kind!=='task')next.day=shift(next.day,1);
    return next.day===last.day&&next.clock===last.clock?null:{g:next};
  }
  if(typeof module!=='undefined'){module.exports={mend};return}
  window.SwasthiMend={mend};
})();
