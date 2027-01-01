/* Is this message real? It is read on the phone with plain rules. Nothing is sent, kept or given to an AI.
   It never says that a message is safe, because it can only know the tricks written here. */
(function(){
  'use strict';
  const near='[^.!?।\\n]{0,50}?',edge='(?<![\\p{L}\\p{M}\\p{N}])',end='(?![\\p{L}\\p{M}\\p{N}])';
  const code='(?:otp|o\\.t\\.p\\.?|one.?time password|cvv|(?:upi |atm |card )?pin(?: ?(?:number|no))?|password|verification code|6.?digit code|ઓટીપી|પિન(?: નંબર)?|પાસવર્ડ|ओटीपी|पिन(?: नंबर)?|पासवर्ड)';
  const CODE=new RegExp(code,'iu');
  const give='(?:share|send|tell|give|forward|provide|enter|type|reply with|bataiye|batao|bata do|bataye|bhejo|bhej do|bhejiye|do|dijiye|daalein|dalo|moklo|mokli do|moklav|aapo|aapi do|kaho|kahejo|nakho|મોકલો|મોકલી આપો|મોકલજો|આપો|આપજો|કહો|જણાવો|નાખો|દાખલ કરો|भेजें|भेजो|भेज दो|बताएं|बताएँ|बताओ|बता दो|दें|दीजिए|डालें|डालो|दर्ज करें)';
  // A sentence that warns against something is not the same as one that asks for it.
  const NEVER=/(?<![\p{L}])(?:do not|don.?t|never|not|no one|nobody|mat|nahi|na|kabhi|kyarey|koine)(?![\p{L}])|નહીં|નહિ|ક્યારેય|કોઈને|मत|नहीं|कभी|किसी को|न करें|ન કરો|ન આપો|ન કહો/iu;
  const DOOR=/deliver|courier|rider|driver|captain|parcel|ડિલિવરી|કુરિયર|ડ્રાઇવર|પાર્સલ|डिलीवरी|कूरियर|ड्राइवर|पार्सल/iu;
  /* Each sign: how it sounds, and how much it says alone. A weak one is common in honest messages too. */
  const SIGNS=[
    ['pin',3,'(?:(?:enter|type|put|daalein|dalo|nakho|નાખો|दर्ज करें|डालें|डालो)'+near+'(?:upi )?(?:pin|પિન|पिन)'+near+'(?:receive|get|refund|credit|claim|cashback|melavva|paane|મેળવવા|પાછા|पाने|वापस)|(?:receive|get|refund|claim|cashback|melavva|paane|મેળવવા|પાછા|पाने|वापस)'+near+'(?:enter|type|put|daalein|dalo|nakho|નાખો|दर्ज करें|डालें|डालो)'+near+'(?:pin|પિન|पिन)|(?:receive|get|refund|cashback|મેળવવા|पाने)'+near+'(?:upi )?(?:pin|પિન|पिन)'+near+'(?:નાખો|डालें|डालो|दर्ज करें|nakho|daalein|dalo))'],
    ['code',3,'(?:'+give+near+code+'|'+code+near+give+')'],
    ['arrest',3,'(?:digital(?:ly)? arrest|ડિજિટલ અરેસ્ટ|ડિજિટલ ધરપકડ|डिजिटल अरेस्ट|डिजिटल गिरफ्तार|(?:arrest|warrant|narcotics|drugs|money laundering|illegal parcel|fir)'+near+'(?:your name|against you|video call|skype|clear your name|tamara|aapke|your aadhaar|your number)|(?:your name|against you|video call|aapke naam|tamara naam|your aadhaar|your parcel)'+near+'(?:arrest|warrant|narcotics|drugs|money laundering|illegal|fir)|(?:તમારા|તમારી)'+near+'(?:ધરપકડ|વોરંટ|ડ્રગ્સ|ગુનો)|(?:आपके|आपका)'+near+'(?:गिरफ्तार|वारंट|ड्रग्स|मुकदमा))'],
    ['app',3,'(?:[\\w-]+\\.apk|apk|any ?desk|team ?viewer|quick ?support|rust ?desk|screen ?shar(?:e|ing)|એપીકે|સ્ક્રીન શેર|एपीके|स्क्रीन शेयर)'],
    ['prize',3,'(?:(?:you|u|your number|aap|aapne|tame|તમે|તમારો નંબર|आप|आपने|आपका नंबर)'+near+'(?:won|win|selected|jeet|jeeta|jitya|jityu|જીત્યા|જીતી|जीते|जीता|जीत)'+near+'(?:prize|lottery|lakh|crore|cash|gift|car|iphone|draw|inam|rs|₹|ઇનામ|લોટરી|લાખ|કરોડ|इनाम|लॉटरी|लाख|करोड़)|lucky draw|lucky winner|lottery|kbc|લોટરી|લકી ડ્રો|लॉटरी|लकी ड्रॉ|claim your (?:prize|reward|gift|cash ?back)|(?:reward points?|cash ?back)'+near+'(?:expire|claim|before midnight))'],
    ['easy',3,'(?:(?:part.?time|work from home|online|ghar baithe|ઘરે બેઠા|घर बैठे)'+near+'(?:earn|income|kamao|kamavo|₹|rs|salary|કમાઓ|કમાવ|कमाएं|कमाएँ|कमाओ)|(?:earn|kamao|kamavo|કમાઓ|कमाएं|कमाएँ|कमाओ)'+near+'(?:per day|daily|a day|every day|roj|darroj|રોજ|દરરોજ|रोज़|रोज|like|video)|like'+near+'(?:youtube|videos?)'+near+'(?:earn|paid|₹|rs)|guaranteed (?:return|profit|income)s?|double your money|paisa double|(?:100|sure).?(?:%|percent) (?:profit|return)|ગેરંટીવાળું વળતર|પૈસા ડબલ|गारंटीड रिटर्न|पैसा डबल|पैसे दोगुने)'],
    ['fee',3,'(?:(?:pay|send|deposit|transfer|bharo|moklo|ભરો|મોકલો|भरें|जमा करें)'+near+'(?:registration|processing|customs?|clearance|verification|security|advance|refundable|release)'+near+'(?:fees?|charges?|amount|deposit|duty|tax|ફી|ચાર્જ|फीस|शुल्क)|(?:registration|processing|customs?|clearance|verification|refundable)(?: \\p{L}+)? (?:fees?|charges?|deposit|duty|ફી|ચાર્જ|फीस|शुल्क)'+near+'(?:pay|send|deposit|transfer|complete|release|receive|bharo|ભરો|भरें|जमा)|gift ?cards?'+near+'(?:buy|send|code|need|purchase)|(?:buy|send|need|purchase)'+near+'gift ?cards?)'],
    ['newnumber',3,'(?:(?:this is|it.?s|aa|ye|yeh|આ|यह|ये)?(?: my| mari| maro| mera| મારો| मेरा) (?:new|navo|naya|નવો|नया) (?:number|no\\.?|nambar|નંબર|नंबर)|(?:my |maro |mera )?(?:phone|mobile|ફોન|फोन|फ़ोन) (?:is |was |has )?(?:broken|lost|stolen|tuti gayo|khovai gayo|toot gaya|kho gaya|તૂટી ગયો|ખોવાઈ ગયો|टूट गया|खो गया)'+near+'(?:number|send|money|paisa|નંબર|પૈસા|नंबर|पैसे))'],
    ['hide',3,'(?:(?:do not|don.?t|never) (?:tell|inform|talk to|speak to|disconnect)(?: to)? (?:anyone|anybody|your (?:family|husband|wife|parents|bank|son|daughter)|the (?:bank|police|call))|keep (?:this|it) (?:a )?(?:secret|confidential)|koine kaheta nahi|koine na kaheta|kisi ko (?:mat|na) bat\\p{L}*|કોઈને (?:કહેતા નહીં|ન કહેતા|કહેશો નહીં|જણાવશો નહીં)|किसी को (?:मत|न|ना) बत\\p{L}*|ફોન કાપતા નહીં|फ़?ोन मत काट\\p{L}*)'],
    ['threat',1,'(?:(?:account|a/c|card|sim|number|kyc|aadhaar|aadhar|pan|wallet|upi|khatu|khata|connection|electricity|power|light|gas|service|ખાતું|કાર્ડ|સિમ|કનેક્શન|લાઈટ|વીજળી|खाता|कार्ड|सिम|कनेक्शन|बिजली)'+near+'(?:block(?:ed)?|suspend(?:ed)?|disconnect(?:ed)?|deactivat(?:e|ed)|terminat(?:e|ed)|cut ?off|clos(?:e|ed)|expired?|freez?e|frozen|bandh|band ho|kapai|બંધ|બ્લોક|કપાઈ|बंद|ब्लॉक|कट)|legal action|court notice|police case|કાનૂની કાર્યવાહી|कानूनी कार्रवाई)'],
    ['hurry',1,'(?:within \\d+ ?(?:hours?|hrs?|minutes?|mins?)|in \\d+ ?(?:hours?|hrs?|minutes?|mins?)|immediately|right away|right now|urgent(?:ly)?|before midnight|last (?:chance|warning)|final (?:notice|warning)|expires? today|(?:off|disconnected|blocked|cut) (?:tonight|today)|tonight|turant|abhi ke abhi|taatkalik|તાત્કાલિક|તરત|છેલ્લી તક|અત્યારે જ|આજે રાત્રે|तुरंत|फौरन|अभी के अभी|आखिरी मौका|आज रात)'],
    ['link',1,'(?:https?://)?(?:\\d{1,3}(?:\\.\\d{1,3}){3}|(?:[\\w-]+\\.)*(?:bit\\.ly|tinyurl\\.com|cutt\\.ly|rb\\.gy|is\\.gd|t\\.ly|shorturl\\.at|rebrand\\.ly|ow\\.ly|tiny\\.cc|ngrok(?:-free)?\\.app|xn--[\\w-]+\\.\\w+)|[\\w.-]+\\.(?:xyz|top|icu|click|buzz|vip|site|online|shop|club|live|cc|tk|ml|cf|gq|work|loan|win|rest|cyou|sbs|cfd|info))(?:/[^\\s]*)?(?![\\w])'],
    ['caller',1,'(?:call|contact|whats ?app|phone|sampark|સંપર્ક|ફોન|संपर्क|फोन|कॉल)[^\\n]{0,40}?(?:\\+?91[ -]?|0)?[6-9]\\d{4}[ -]?\\d{5}']
  ].map(([key,weight,source])=>({key,weight,source:new RegExp((key==='link'?'(?<![\\w@.-])':edge)+source+(key==='link'||key==='caller'?'':end),'giu')}));

  /** Returns the signs in the order they appear: {key, weight, start, end}. The text itself is never changed. */
  function look(raw){
    const text=String(raw).replace(/[૦-૯]/g,c=>c.charCodeAt(0)-0xAE6).replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966),found=[];
    for(const {key,weight,source} of SIGNS)for(const match of text.matchAll(source)){
      const start=match.index,stop=start+match[0].length,from=Math.max(...['.','!','?','।','\n'].map(mark=>text.lastIndexOf(mark,start-1)))+1,rest=text.slice(stop).search(/[.!?।\n]/),whole=text.slice(from,rest<0?text.length:stop+rest);
      let kind=key,says=weight;
      if(['code','app','pin'].includes(key)&&NEVER.test(whole))continue;
      if(key==='hide'&&CODE.test(text.slice(Math.max(0,start-60),start)))continue; // "123456 is your OTP. Do not tell anyone." is what a real bank writes.
      if(key==='code'&&DOOR.test(whole)){kind='door';says=1}
      if(found.some(item=>item.key===kind||start<item.end&&stop>item.start&&item.weight>=says))continue;
      found.push({key:kind,weight:says,start,end:stop});
    }
    // A hurried word or a phone number alone is how ordinary people write too.
    const signs=found.some(item=>item.weight>1||['threat','link','door'].includes(item.key))?found:[];
    return signs.sort((a,b)=>a.start-b.start);
  }
  const level=signs=>signs.some(item=>item.weight>1)||signs.length>1?'stop':signs.length?'twice':'none';
  window.SaathiReal={look,level};
  if(!window.SaathiSky)return;

  const {t,el,own,action,focus,small}=window.SaathiSky,$=id=>document.getElementById(id);
  const WHY={
    pin:'A PIN only sends money away. Nobody needs it to receive money.',
    code:'This code is the key to your account. No bank, office or friend needs to hear it.',
    arrest:'No police and no court arrests anyone over a phone or a video call.',
    app:'An app from a message can let a stranger see your screen and your codes.',
    prize:'A prize you never entered for is bait.',
    easy:'Easy money is paid at first, so that you trust them with more.',
    fee:'They ask you to pay before you get something. After that, one more payment always comes.',
    newnumber:'It may not be them. Call the number you already had before you do anything.',
    hide:'Someone who cheats wants you alone. You are allowed to tell anyone you like.',
    door:'Give a delivery code only at your door, with the parcel in your hand.',
    threat:'Fear is used so that you act before you think. A real office gives you time.',
    hurry:'The hurry is theirs. Nothing here is lost if you wait ten minutes.',
    link:'This link does not show who is behind it. Open the app or the site yourself.',
    caller:'The number in a message belongs to whoever wrote it. Use the one on your card or your bill.'
  };
  let words='',signs=null;
  function render(){
    const title=$('realTitle'),line=$('realSay'),acts=$('realActs'),paper=$('realPaper'),lit=$('realLit'),list=$('realSigns'),seen=signs!==null,said=seen?level(signs):'';
    $('realSky').dataset.found=said;paper.hidden=seen;lit.hidden=!seen;acts.replaceChildren();list.replaceChildren();$('realBelow').hidden=!signs?.length;
    paper.placeholder=t('Paste the message here.');
    if(!seen){
      title.textContent=t('Hold it to the light.');line.textContent=t('Paste a message that worries you. It is read on this phone and sent nowhere.');
      acts.append(action('Look through it',read,'sky-primary'));if(navigator.clipboard?.readText)acts.append(action('Paste',async()=>{try{paper.value=(await navigator.clipboard.readText()).slice(0,paper.maxLength)}catch(_){toast(t('Press and hold in the box to paste.'),'info')}paper.focus()}));return;
    }
    title.textContent=t({stop:'Wait. Do not answer it yet.',twice:'Look at this one twice.',none:'No sign that I know.'}[said]);
    line.textContent=t(said==='none'?'That does not make it true. If it asks for money or a code, call them on a number you already had.':'Press nothing, pay nothing and install nothing. Call them on a number you already had.');
    let at=0;lit.replaceChildren();for(const sign of signs){if(sign.start<at)continue;const mark=el('mark',words.slice(sign.start,sign.end));lit.append(words.slice(at,sign.start),mark);at=sign.end}lit.append(words.slice(at));
    for(const sign of signs){const row=el('li');row.append(own(el('b',words.slice(sign.start,sign.end))),el('span',t(WHY[sign.key])));list.append(row)}
    $('realCount').textContent=t(signs.length===1?'What the light shows':'What the light shows, one by one');
    acts.append(action('Ask someone you trust',ask,said==='none'?'sky-secondary':'sky-primary'),action('Another message',()=>{words='';signs=null;paper.value='';render();paper.focus()}));
  }
  function read(){
    words=$('realPaper').value.trim();if(!words){$('realPaper').focus();return toast(t('Paste the message here.'),'info')}
    signs=look(words);render();focus($('realTitle'),$('realSky'));if(small())$('realTitle').focus({preventScroll:true});
  }
  async function ask(){
    const text=t('I got this message. Do you think it is real?')+'\n\n'+words;
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('Copied. You can paste it in a message.'),'success')}}
    catch(error){if(error.name!=='AbortError')toast(t('This phone could not share it.'),'error')}
  }
  Object.assign(window.SaathiReal,{render,show(text){words=String(text).trim();$('realPaper').value=words;signs=words?look(words):null;render()}});
  render();
})();
