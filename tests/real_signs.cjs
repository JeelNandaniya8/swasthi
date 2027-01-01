/* The signs in a message are found with plain rules. Honest messages matter as much as the false ones. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const box={window:{}};vm.runInNewContext(fs.readFileSync('real.js','utf8'),box);const {look,level}=box.window.SaathiReal;
const keys=text=>Array.from(look(text),item=>item.key).sort();
const wrong=[];
const stop=[
  ['Dear Customer, your Bank KYC has expired. Your account will be blocked within 24 hours. Update http://bit.ly/3xYz',['hurry','link','threat']],
  ['Dear Customer, Your electricity power will be disconnected tonight at 9.30 pm. Please immediately contact our electricity officer 9876543210',['caller','hurry','threat']],
  ['You can now get the ₹2,500 back by clicking Accept and entering the UPI PIN',null],
  ['Enter your UPI PIN to receive ₹2,000 cashback',['pin']],
  ['I sent you an OTP by mistake, please share it',null],
  ['Please tell me the OTP you got just now',['code']],
  ['Hi Papa, this is my new number. Phone is broken, please send 15000 today',['newnumber']],
  ['Part time job: like YouTube videos and earn ₹3,000 per day. WhatsApp 9123456789',null],
  ['Congratulations! You have won Rs 25 lakh in KBC lucky draw',['prize']],
  ['This is CBI. Illegal drugs were found in your parcel. Stay on the video call, you are under digital arrest. Do not tell anyone',null],
  ['Wedding invitation.apk open to see our card',['app']],
  ['Pay ₹99 customs fee to release your parcel: indiapost-track.top/pay',null],
  ['Are you free? I am in a meeting, need you to buy Amazon gift cards for a client',['fee']],
  ['તમારું ખાતું આજે બંધ થઈ જશે. તરત તમારો OTP મોકલો',['code','hurry','threat']],
  ['અભિનંદન! તમે ₹25 લાખ ની લોટરી જીત્યા છો',null],
  ['घर बैठे रोज़ ₹5000 कमाएं',['easy']],
  ['आपका बिजली कनेक्शन आज रात कट जाएगा। तुरंत संपर्क करें 9876543210',null],
  ['Papa aa maro navo number che, 5000 moklo',['newnumber']],
  ['Aapka account band ho jayega, OTP bata do',null],
  ['आपके नाम पर गिरफ्तारी का वारंट है। किसी को मत बताना',null]
];
for(const [text,want] of stop){if(level(look(text))!=='stop'||want&&String(keys(text))!==String(want))wrong.push(text+' > '+keys(text))}
for(const text of [
  '123456 is your OTP to log in. Do not share it with anyone. SBI',
  'OTP is 4471 for Rs 560 at Amazon. Never share your OTP or PIN with anybody.',
  '483920 તમારો OTP છે. કોઈને કહેશો નહીં',
  '483920 आपका OTP है। किसी को न बताएं।',
  'Rs 500 debited from a/c XX1234 on 01-01-27. Not you? Call 1800 1234',
  'Your electricity bill of Rs 840 is due on 5 January. Pay it in the app.',
  'Mummy, I will be late tonight, please send me 500 for dinner',
  'Come home immediately, Dadi is asking for you',
  'Kale 5 vagye doctor ne batavva javanu che, jaldi aavje',
  'Call me on 9876543210 when you reach',
  'Congratulations on your new job! So happy for you',
  'We won the match! Party at 8',
  'Exam fee last date is tomorrow. Pay 500 at the office.',
  'Class is online from tomorrow at 9. Notes are on the college site.',
  'આજે સાંજે 6 વાગ્યે ઘરે આવજો, બધા ભેગા થવાના છે',
  'बेटा खाना खा लिया? रात को फोन करना',
  'The shop will be closed today',
  'We do not ask you to install any app or AnyDesk.'
])if(level(look(text))!=='none')wrong.push(text+' > '+keys(text));
assert.deepEqual(wrong,[]);
assert.equal(level(look('Your parcel arrives today. Share OTP 4456 with the delivery person.')),'twice');
assert.deepEqual(keys('Your parcel arrives today. Share OTP 4456 with the delivery person.'),['door']);
const text='Act now. Tell me the OTP.',sign=look(text)[0];assert.equal(text.slice(sign.start,sign.end),'Tell me the OTP');
const began=Date.now();look(('pay send enter otp account you win '.repeat(200)).slice(0,4000));look('a'.repeat(4000));look('1.'.repeat(2000));look('you '.repeat(1000));assert.ok(Date.now()-began<1500,'A long message is read quickly: '+(Date.now()-began));
console.log('PASS signs in messages: EN/GU/HI and Latin letters, honest messages stay quiet');
