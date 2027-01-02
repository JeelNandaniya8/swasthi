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
// The moon's own days. The official list is the witness: each of these festivals is kept on a known tithi.
{const F=require('../festivals.js'),on=(id,tithi)=>assert.equal(F.tithi(F.DAYS.find(item=>item.id===id).day),tithi,id),when=(id,from)=>F.next(F.every.find(item=>item.id===id),from);
for(const [id,tithi] of [['vasant',5],['padwa',1],['ramnavami',9],['hanuman',15],['buddha',15],['rathyatra',2],['gurupurnima',15],['rakhi',15],['janmashtami',23],['ganesh',4],['diwali',30],['bestu',1],['bhaibeej',2],['chhath',6],['nanak',15]])on(id,tithi);
assert.equal(when('punam','2027-05-01'),'2027-05-20');assert.equal(when('amas','2027-10-20'),'2027-10-29');assert.equal(when('punam','2027-01-01'),'2027-01-22');
// Every month has each of them, never two days running, and never none.
for(const [id,least,most] of [['punam',28,31],['amas',28,31],['agiyaras',13,17]]){let day='2027-01-01',last=null;for(let n=0;n<40;n++){const found=when(id,day);assert.ok(found,id+' '+day);if(last){const gap=(Date.parse(found)-Date.parse(last))/864e5;assert.ok(gap>=least&&gap<=most,id+' '+last+' '+found)}last=found;day=new Date(Date.parse(found)+864e5).toISOString().slice(0,10)}}
for(const [text,id] of [['agiyaras kyare che','agiyaras'],['punam kyare che','punam'],['next full moon','punam'],['અમાસ ક્યારે છે','amas'],['एकादशी कब है','agiyaras'],['guru purnima kyare che','gurupurnima'],['sharad punam kyare che','sharad'],['aaje kai tithi che','tithi']])assert.equal(F.asked(text,'2027-01-05')?.id,id,text);
assert.equal(F.tithiName('2027-05-20','gu'),'પૂનમ');assert.equal(F.tithiName('2027-10-31','gu'),'સુદ બીજ');assert.equal(F.asked('Punam ne phone karvo','2027-01-05'),null);assert.equal(F.around('agiyaras e upvas','2027-01-05').day,when('agiyaras','2027-01-05'));}
console.log('PASS festivals: asked in EN/GU/HI, used as a day, never guessed');
// A life can be asked about. A bank balance is another question.
for(const text of ['mara jivan ma balance che?','is my life balanced','મારા જીવનમાં સંતુલન છે','मेरी ज़िंदगी में संतुलन है'])assert.equal(asked(text,now,parse)?.about,'balance',text);assert.notEqual(asked('bank balance ketlu che',now,parse)?.about,'balance');
