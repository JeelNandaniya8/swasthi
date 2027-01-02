const assert=require('node:assert/strict'),{parse}=require('../capture.js'),{mend}=require('../mend.js');
const now='2027-01-05T10:00',said=text=>parse(text,now); // Tuesday
const doctor=said('doctor tomorrow at 5 pm'),chai=said('chai 50'),bill=said('light bill 1200 due 10 january'),dinner=said('remind me dinner tonight at 8 pm');
for(const text of ['undo','Undo that','no, take it back','cancel it','pachu lo','pachhu lai lo','na, rehva do','kadhi nakho','cancel karo','hata do','rehne do','પાછું લો','ના, રહેવા દો','કાઢી નાખો','हटा दो','नहीं, रहने दो'])assert.deepEqual(mend(text,doctor,now,parse),{back:true},text);
// A time, a day, a sum: only what was said changes.
for(const [text,last,want] of [['no, 6',doctor,{day:'2027-01-06',clock:'18:00'}],['na 6 vage',doctor,{clock:'18:00'}],['6 pm',doctor,{clock:'18:00'}],['make it friday',doctor,{day:'2027-01-08',clock:'17:00'}],['na, shukravare 11 vage',doctor,{day:'2027-01-08',clock:'11:00'}],['kale nahi, parso',doctor,{day:'2027-01-07',clock:'17:00'}],['not 5, 6',doctor,{clock:'18:00'}],['sorry, 9 am',doctor,{clock:'09:00'}],['ના, 6 વાગ્યે',doctor,{clock:'18:00'}],['नहीं, 6 बजे',doctor,{clock:'18:00'}],['no, 9',dinner,{clock:'21:00'}],['ene 7 vage kari do',doctor,{clock:'19:00'}],
  ['60',chai,{amount:'60'}],['no, 60',chai,{amount:'60'}],['60, not 50',chai,{amount:'60'}],['₹60 hatu',chai,{amount:'60'}],['kale',chai,{day:'2027-01-04'}],['no, 1350',bill,{amount:'1350'}],['na 12 january',bill,{day:'2027-01-12',amount:'1200'}]]){
  const got=mend(text,last,now,parse);assert.ok(got?.g,text);for(const [key,value] of Object.entries(want))assert.equal(got.g[key],value,`${text}: ${key}`);assert.equal(got.g.title,last.title,text)}
// Something of its own is left to the box.
for(const text of ['milk 60','dentist at 6','no sugar in tea','na pade to saru','call Riya tomorrow','6 eggs','aaje shu che?','no','buy gas','nathi khadhu','no 5 pm'.replace('no ','')])assert.ok(!mend(text,doctor,now,parse)?.back&&!mend(text,doctor,now,parse)?.g,text);
for(const text of ['6 pm','no, 60'])assert.equal(mend(text,null,now,parse),null,text);assert.equal(mend('6 pm',chai,now,parse),null);assert.equal(mend('no, 60',doctor,now,parse),null);
assert.equal(mend('no, 2 hajar',parse('chai 200',now),now,parse).g.amount,'2000');
{const {mend}=require('../mend.js'),{parse}=require('../capture.js'),now='2027-01-02T10:00',last=parse('call boss',now);for(const text of ['on leave friday','friday raja che','kale raja'])require('node:assert/strict').equal(mend(text,last,now,parse),null,text+' is a day off, not a new day for the last thing');require('node:assert/strict').equal(mend('on friday',last,now,parse).g.day,'2027-01-08')}
console.log('ok mend');
