(function(){'use strict';let zone='Asia/Kolkata';
function parts(value=new Date()){return Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]))}
function input(value){const p=parts(value);return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`}
function fromInput(value){if(!value)return null;const wanted=Date.parse(value+'Z');if(!Number.isFinite(wanted))throw Error('Choose a valid date and time.');let time=wanted;for(let n=0;n<3;n++){const p=parts(time),local=Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);time+=wanted-local}if(input(time)!==value||input(time-3600000)===value||input(time+3600000)===value)throw Error('This local time is ambiguous or unavailable. Choose another time.');return new Date(time).toISOString()}
/** A date or a time in the words people use: "સાંજે 5:30" and "शाम 5:30", never "5:30 PM" in Gujarati or Hindi. The parts of a time never break apart. */
function say(at,options={},timeZone=zone){
  const lang=document.documentElement.lang||'en',date=new Date(at),whole=wanted=>new Intl.DateTimeFormat(lang+'-IN',{timeZone,...wanted}).format(date),{hour,minute,...day}=options;
  if(!hour)return whole(options);
  if(!['gu','hi'].includes(lang))return whole(options).replace(/\s(?=[ap]\.?m)/i,'\u00a0');
  const found=Object.fromEntries(new Intl.DateTimeFormat(lang+'-IN',{timeZone,hour,minute,hour12:true,dayPeriod:'short'}).formatToParts(date).map(part=>[part.type,part.value]));
  const time=[found.dayPeriod,found.hour+(minute?':'+found.minute:'')].filter(Boolean).join('\u00a0');
  return Object.keys(day).length?whole(day)+', '+time:time;
}
/** Work with a day and no hour is due when that day ends. Its hour is never shown, for nobody said one. */
const allDay=at=>input(at).endsWith('T23:59'),due=(at,options={})=>{if(!allDay(at))return say(at,options);const {hour,minute,...day}=options;return Object.keys(day).length?say(at,day):''};
window.SaathiClock={say,allDay,due,setZone(value){new Intl.DateTimeFormat('en',{timeZone:value});zone=value},zone:()=>zone,input,fromInput,date:(value=new Date())=>input(value).slice(0,10),hour:(value=new Date())=>Number(parts(value).hour),period:(value=new Date())=>{const h=Number(parts(value).hour);return h<6||h>=22?'night':h<12?'morning':h<18?'afternoon':'evening'},format:value=>say(value,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})+' · '+zone};
})();
