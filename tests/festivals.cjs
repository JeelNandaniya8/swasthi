const assert=require('node:assert/strict'),F=require('../festivals.js'),{parse,several}=require('../capture.js'),{asked}=require('../answers.js');
const today='2027-01-05',now=today+'T10:00';
assert.equal(new Set(F.DAYS.map(item=>item.id)).size,F.DAYS.length);
for(const item of F.DAYS){assert.ok(!Number.isNaN(Date.parse(item.day))&&item.en&&item.gu&&item.hi,item.id);for(const name of [item.en,item.gu,item.hi])assert.ok(F.asked(name.split(/ and | અને | और /)[0]+'?',today),name)}
for(const [text,id] of [['Diwali kyare che?','diwali'],['દિવાળી ક્યારે છે','diwali'],['holi kab hai','holi'],['bakri eid kyare che','bakrid'],['eid kab hai','eid'],['Rakhi ne ketla divas baki','rakhi'],['uttarayan kai tarikhe che','sankranti'],['next festival?',null],['have kayo tehvar aave che',null],['अगला त्योहार कौन सा है',null]])assert.deepEqual(asked(text,now,parse),{about:'festival',id},text);
for(const text of ['Diwali ni train ticket kyare book karvi','garba ma kyare javu','is Ravi id kab','chavi kya rakhi?','Diwali ma ketlo kharch thayo?'])assert.notEqual(asked(text,now,parse)?.about,'festival',text);
for(const [text,day,title] of [['Diwali pehla ghar saaf karvu','2027-10-28','ghar saaf karvu'],['book tickets before Diwali','2027-10-28','book tickets'],['દિવાળી પહેલાં રંગ કરાવવો','2027-10-28','રંગ કરાવવો'],['fees bharvi holi sudhi','2027-03-23',null],['on Christmas call Riya','2027-12-25','call Riya'],['होली तक पर्दे धोना','2027-03-23','पर्दे धोना']]){const got=parse(text,now);assert.equal(got.day,day,text);if(title)assert.equal(got.title,title,text)}
assert.ok(asked('dhuleti kyare che',now,parse).colour);
assert.equal(parse('Diwali bonus check karvu',now).day,null);assert.equal(parse('submit my id on time',now).day,null);
// A date that moves with the moon is never guessed for a year that is not in the list.
assert.equal(F.next(F.DAYS.find(item=>item.id==='diwali'),'2027-11-01'),null);assert.equal(F.next(F.DAYS.find(item=>item.id==='christmas'),'2027-12-26'),'2028-12-25');
assert.deepEqual(F.on('2027-08-15').map(item=>item.id),['independence','milad']);assert.deepEqual(F.on('2028-10-29'),[]);
console.log('PASS festivals: asked in EN/GU/HI, used as a day, never guessed');
