/* A message from a bank, read on this device. It says what left or came, who it was with and on which day. The number of the
   account, the balance and the reference are never taken out of it. A secret code is recognised so that it is never kept. */
(function(){
  'use strict';
  const MONEY='(?:rs\\.?|inr|₹)\\s*',SUM='(\\d[\\d,]*(?:\\.\\d{1,2})?)';
  const OUT=/\b(?:debited|spent|sent|withdrawn|paid|purchase|debit)\b/i,IN=/\b(?:credited|received|deposited|refunded|refund|credit)\b/i;
  const MONTHS='janfebmaraprmayjunjulaugsepoctnovdec',STOP=String.raw`(?=\s*(?:\.(?:\s|$)|,|;|\(|\bon\b(?=\s*(?:date\s*)?\d)|\bdt\b|\bref|\brrn\b|\butr\b|\bupi\b|\bvia\b|\bavl|\bavbl|\bbal|\bnot (?:you|u)\b|\bif not\b|\bcall\b|\binfo\b|\bthr(?:ough|u)?\b|\bdebited\b|\bcredited\b|\bis\b|-\s*[A-Z]{2,}|\s[-–]\s|$))`;
  const NAME=String.raw`([\p{L}][\p{L}\p{M}\d&.'@/* -]{1,60}?)`;
  const PAYEE=[String.raw`\bto\s+vpa\s+\S+@\S+\s+`+NAME+STOP,String.raw`;\s*`+NAME+String.raw`\s+credited\b`,String.raw`\b(?:trf to|transfer(?:red)? to|paid to|to)\s+(?!(?:vpa|a\/?c|acct|account|your|block|report|dispute|hdfc bank a|icici bank a|know|view|pay)\b)`+NAME+STOP,String.raw`\b(?:at|on)\s+(?!date\b|a\/?c\b|\d)`+NAME+STOP,String.raw`\binfo:?\s*(?:upi[/-])?(?:[a-z]*\d+[/-])?`+NAME+STOP];
  const PAYER=[String.raw`\bfrom\s+vpa\s+\S+@\S+\s+`+NAME+STOP,String.raw`\b(?:trf from|transfer from|from|by (?:neft|imps|rtgs|upi)(?:\s+from)?)\s+(?!(?:vpa|a\/?c|acct|account|your)\b)`+NAME+STOP,String.raw`\bby\s+(?!(?:rs|inr|neft|imps|rtgs|upi)\b)`+NAME+STOP];
  function day(text,today){
    const bare=text.replace(new RegExp(MONEY+SUM,'gi'),' ').replace(/(?:[x*]+\s?|\bref\w*[ .:]*)\d+/gi,' ');
    for(const [,d,m,word,y] of bare.matchAll(/(?<![\d/-])(\d{1,2})[-/. ]?(?:(?<=[-/.])(\d{1,2})(?=[-/.])|([a-z]{3})[a-z]*)[-/., ]{0,2}(20\d\d|\d\d)(?![\d/-])/gi)){
      const month=m?+m:MONTHS.indexOf(word.toLowerCase())/3+1;if(!Number.isInteger(month)||month<1||month>12)continue;
      const at=new Date(Date.UTC(y.length===2?2000+Number(y):+y,month-1,+d)),said=at.toISOString().slice(0,10);
      if(at.getUTCDate()===+d&&said<=today&&Date.parse(today)-at<370*864e5)return said;
    }
    return null;
  }
  const plain=name=>{
    let words=name.replace(/\s+/g,' ').replace(/@.*$/,'').replace(/[ .*/-]+$/,'').trim();if(!/\p{L}{2}/u.test(words)||/^[x*\d ]+$/i.test(words))return null;
    if(words===words.toUpperCase()||words===words.toLowerCase())words=words.toLowerCase().replace(/(^|[ .&/-])(\p{L})/gu,(all,before,letter)=>before+letter.toUpperCase());
    return words.slice(0,60);
  };
  const first=(rules,text)=>{for(const rule of rules){const got=new RegExp(rule,'iu').exec(text),name=got&&plain(got[1]);if(name)return name}return null};
  /** {code:true} for a secret code, {kind,amount,title,day} for money that moved, or null when it is anything else. */
  function read(raw,today){
    const text=String(raw).replace(/\s+/g,' ').trim();if(text.length<25||!/\d/.test(text))return null;
    if(/\b(?:otp|one[- ]time (?:password|passcode|pin)|verification code|cvv)\b/i.test(text)&&/(?<![\d.,])\d{4,8}(?![\d.,]*\d)/.test(text)&&!/\b(?:debited|credited)\b/i.test(text))return {code:true};
    // A person writing about money does not write their account this way. Only a bank does.
    if(!/(?:[x*]{1,}\s?\d{3,5}|ending(?: with| in)? \d{4}|\bref(?:no|\.| no)?\b|\bupi[:/ ]|\brrn\b|\butr\b|\bavl)/i.test(text)||!/\b(?:a\/?c|acct|account|card|upi|vpa|bank|wallet)\b/i.test(text))return null;
    if(/\b(?:will be|to be|due|request(?:ed|ing)?|failed|declined|reversed|mandate|autopay|eligible|offer|loan|apply|kyc)\b/i.test(text))return null;
    const out=text.search(OUT),into=text.search(IN);if(out<0&&into<0)return null;
    // The sum that moved stands beside the verb. A balance or a limit comes after its own word.
    const sums=[...text.matchAll(new RegExp('(avl|avbl|available|bal(?:ance)?|limit|lmt)?[^.;\\d]{0,18}?(?:'+MONEY+'|(?:debited|credited)\\s+(?:by|with|for)\\s+)'+SUM,'gi'))].filter(sum=>!sum[1]&&!/(?:bal(?:ance)?|limit|lmt)\W*(?:is\W*)?(?:rs\.?|inr|₹)\s*$/i.test(text.slice(0,sum.index+sum[0].length-sum[2].length)));
    if(!sums.length)return null;
    const amount=sums[0][2].replace(/,/g,''),kind=into<0||out>=0&&out<into?'spent':'came';if(!(Number(amount)>0))return null;
    if(kind==='came'&&/credit card/i.test(text))return null;
    const vpa=/\b(?:to|from)\s+(?:vpa\s+)?([a-z][a-z.]{2,})[\w.-]*@[a-z]+/i.exec(text);
    return {kind,amount,title:first(kind==='spent'?PAYEE:PAYER,text)||vpa&&plain(vpa[1].replace(/\./g,' '))||(/\batm\b/i.test(text)?'ATM':'Bank'),day:day(text,today)};
  }
  const api={read};if(typeof module!=='undefined')module.exports=api;else window.SwasthiBankWords=api;
})();
