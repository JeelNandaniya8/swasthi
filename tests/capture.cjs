const assert=require('node:assert/strict'),{parse,ready}=require('../capture.js');
const now='2027-01-05T10:00'; // Tuesday
const check=(text,want)=>{const got=parse(text,now);for(const [key,value] of Object.entries(want))assert.deepEqual(got[key],value,`${text}: ${key} is ${JSON.stringify(got[key])}`)};
check('Electricity bill 1240 on 10 January every month',{kind:'bill',title:'Electricity bill',amount:'1240',day:'2027-01-10',repeats:'monthly'});
check('Pay rent ₹8,500 on 1st',{kind:'bill',title:'Pay rent',amount:'8500',day:'2027-02-01'});
check('લાઇટ બિલ ₹૧૨૪૦ ૧૦ તારીખે દર મહિને',{kind:'bill',title:'લાઇટ બિલ',amount:'1240',day:'2027-01-10',repeats:'monthly'});
check('light bill 850 rupiya 8 tarikh',{kind:'bill',title:'light bill',amount:'850',day:'2027-01-08'});
check('Doctor tomorrow at 5',{kind:'meeting',title:'Doctor',day:'2027-01-06',clock:'17:00'});
check('Physics class every week friday 9:30 am',{kind:'meeting',title:'Physics class',day:'2027-01-08',clock:'09:30',repeats:'weekly'});
check('કાલે સાંજે 6 વાગ્યે ડૉક્ટર',{kind:'meeting',title:'ડૉક્ટર',day:'2027-01-06',clock:'18:00'});
check('कल सुबह 9 बजे क्लास',{kind:'meeting',title:'क्लास',day:'2027-01-06',clock:'09:00'});
check('Call Ba every week',{kind:'person',name:'Ba',every_days:7});
check('Ba ne phone karvo dar athvadiye',{kind:'person',name:'Ba',every_days:7});
check('Talk to Riya every 10 days',{kind:'person',name:'Riya',every_days:10});
check('Remind me to call Ba tomorrow at 7 pm',{kind:'reminder',title:'call Ba',day:'2027-01-06',clock:'19:00'});
check('kale savare 8 vagye dudh levanu yaad karavje',{kind:'reminder',title:'dudh levanu',day:'2027-01-06',clock:'08:00'});
check('Remind me in 30 minutes to turn off the gas',{kind:'reminder',title:'turn off the gas',day:'2027-01-05',clock:'10:30'});
check('water the plants at 8 am',{kind:'reminder',day:'2027-01-06',clock:'08:00'});
check('Submit lab file by Friday',{kind:'task',title:'Submit lab file',day:'2027-01-08',clock:null});
check('Buy 2 notebooks',{kind:'task',title:'Buy 2 notebooks',day:null,amount:null});
check('note: Blood group is B positive',{kind:'note',text:'note: Blood group is B positive'});
check('31/12 party',{day:'2027-12-31',title:'party'});check('3/1 form',{day:'2028-01-03'});check('30 february form',{day:null});
check('Finish on 2027-03-10',{day:'2027-03-10',title:'Finish'});
check('medicine tonight at 11',{kind:'reminder',day:'2027-01-05',clock:'23:00'});
for(const text of ['I want to die','mare jivvu nathi','મારે જીવવું નથી','मैं मरना चाहता हूँ'])assert.equal(parse(text,now).danger,true,text);
assert.equal(parse('Finish the diet plan',now).danger,false);
assert.equal(ready('meeting',parse('Doctor tomorrow',now)),false);assert.equal(ready('bill',parse('Rent 8500',now)),false);assert.equal(ready('task',parse('Doctor tomorrow',now)),true);
check('[5:30 pm, 12/01/2026] Ravi: Your electricity bill of Rs. 1,240 is due on 10 January',{kind:'bill',amount:'1240',day:'2027-01-10'});
check('[12/01/26, 17:30:05] Priya Shah: Meeting tomorrow at 5 pm',{kind:'meeting',title:'Meeting',day:'2027-01-06',clock:'17:00',text:'[12/01/26, 17:30:05] Priya Shah: Meeting tomorrow at 5 pm'});
check('Dear students, the maths exam form is due by 12 January. Please submit it in the office before 4 pm.',{title:'The maths exam form is due by 12 January',day:'2027-01-12',long:true});
check('Your electricity bill of Rs. 1,240 is due on 10 January. Pay online to avoid a late fee.',{kind:'bill',title:'Electricity bill',amount:'1240',day:'2027-01-10'});
check('[draft] call: Ba',{title:'[draft] call: Ba'});
for(const odd of ['','   ','at','tomorrow','99:99','5'.repeat(300),'₹'])assert.equal(typeof parse(odd,now).title,'string');
console.log('PASS capture box: bills, meetings, people, reminders, tasks, notes and care in English, Gujarati and Hindi');

// A share from another app is read on the device and never put where a server could see it.
(async()=>{
  const fs=require('node:fs'),source=fs.readFileSync('service-worker.js','utf8'),start=source.indexOf('async function receiveShare');
  const receive=new Function('Response',source.slice(start,source.indexOf('self.addEventListener("fetch"',start))+';return receiveShare')({redirect:(url,status)=>({url,status})});
  const share=parts=>receive({formData:async()=>new Map(Object.entries(parts))});
  const full=await share({title:'Fees',text:'Pay 500 & more #1',url:'https://example.com/?a=1'});
  assert.equal(full.status,303);const [path,words]=full.url.split('#share=');assert.equal(path,'/dashboard');assert.equal(decodeURIComponent(words),'Fees\nPay 500 & more #1\nhttps://example.com/?a=1');
  assert.equal((await share({title:'',text:'  '})).url,'/dashboard#share-again');
  assert.equal((await receive({formData:async()=>{throw Error('broken')}})).url,'/dashboard#share-again');
  console.log('PASS sharing from another app stays on the device');
})().catch(error=>{console.error(error);process.exitCode=1});
