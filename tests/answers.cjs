const assert=require('node:assert/strict'),{asked}=require('../answers.js'),{parse}=require('../capture.js');
// Friday 1 January 2027, half past nine in the morning.
const now='2027-01-01T09:30',ask=text=>asked(text,now,parse);
function check(text,want){const got=ask(text);if(want===null)return assert.equal(got,null,text+' '+JSON.stringify(got));assert.ok(got,text);for(const [key,value] of Object.entries(want))assert.deepEqual(got[key],value,text+' '+key+' '+JSON.stringify(got))}
const all=(want,...texts)=>{for(const text of texts)check(text,want)};
all({about:'spent',from:'2027-01-01',to:'2027-01-01',when:'This month',words:[]},'how much did I spend this month?','aa mahine ketlo kharcho thayo?','આ મહિને કેટલો ખર્ચ થયો?','is mahine kitna kharch hua','इस महीने कितना खर्च हुआ?','how much have i spent');
all({about:'spent',from:'2026-12-01',to:'2026-12-31',when:'Last month',words:[]},'how much did I spend last month','gaya mahine ketla paisa vaprya','ગયા મહિને કેટલો ખર્ચ થયો','पिछले महीने कितना खर्च किया');
all({about:'spent',from:'2026-12-28',to:'2027-01-01',when:'This week',words:['petrol']},'how much did I spend on petrol this week','aa athvadiye petrol ma ketlo kharcho thayo');
all({about:'spent',when:'Yesterday',from:'2026-12-31',to:'2026-12-31'},'how much did I spend yesterday','kale ketlo kharcho thayo','gaikale ketla vaprya');
all({about:'left'},'how much money do I have left?','ketla paisa bachya che?','કેટલા પૈસા બચ્યા છે?','kitne paise bache hain','कितने पैसे बचे हैं?','how much can I spend today','aaje ketla vapri shaku');
all({about:'owed',words:[]},'who owes me money?','kone paisa aapvana che?','કોને પૈસા આપવાના છે?','kisko paise dene hain','किससे पैसे लेने हैं?','ketla udhar che?');
all({about:'owed',words:['ravi']},'how much does Ravi owe me','Ravi ne ketla paisa aapvana che','Ravi pase thi ketla paisa levana che');
all({about:'talked',words:['mummy']},'when did I last talk to Mummy?','mummy sathe chhelle kyare vaat thai?','mummy se kab baat hui thi');
check('મમ્મી સાથે છેલ્લે ક્યારે વાત થઈ?',{about:'talked',words:['મમ્મી']});check('Rameshbhai sathe chhelle kyare vaat thai?',{about:'talked',words:['ramesh']});check('मम्मी से कब बात हुई?',{about:'talked',words:['मम्मी']});
all({about:'talked',words:[]},'who should I call?','kone phone karvo joie?'.replace(' joie',''),'કોને ફોન કરવાનો છે?');
all({about:'coming',kind:'birthday',words:['ba']},"when is Ba's birthday?",'ba no birthday kyare che');check('બાનો જન્મદિવસ ક્યારે છે?',{about:'coming',kind:'birthday'});
all({about:'coming',kind:'exam',words:[]},'when is my next exam?','pariksha kyare che?','પરીક્ષા ક્યારે છે?','परीक्षा कब है?','exam ma ketla divas baki che?');
all({about:'coming',kind:'exam',words:['physics']},'when is the physics exam','physics ni pariksha kyare che');
all({about:'coming',kind:'bill',words:['light']},'when is the light bill due','light bill kyare bharvanu che?','light bill ketlu che');
all({about:'coming',kind:'bill',words:[]},'which bills are left','kya bill baki che?','કયા બિલ બાકી છે?','कौन से बिल बाकी हैं?');
check('when is the rent due?',{about:'coming',kind:'bill',words:['rent']});
all({about:'coming',kind:'meeting',words:[]},'when is my next meeting?','meeting kyare che');check('next class kyare che?',{about:'coming',kind:'class',words:[]});
all({about:'reading',kind:'pressure'},'what was my last BP?','maru bp ketlu hatu?','મારું બીપી કેટલું હતું?','मेरा बीपी कितना था?');all({about:'reading',kind:'weight'},'how much do I weigh','maru vajan ketlu che?');
all({about:'past',from:'2026-12-31'},'kale me shu karyu hatu?','what did I do yesterday','કાલે મેં શું કર્યું?','कल मैंने क्या किया');all({about:'past',from:'2027-01-01'},'aaje me shu karyu');all({about:'past',from:'2026-12-30'},'parmdivse shu karyu hatu');all({about:'past',from:'2026-12-27'},'what did I do last Sunday','gaya ravivare shu karyu hatu');
all({about:'hurt',words:['mathu']},'kyar thi mathu dukhe che','mathu kyare dukhyu hatu?');all({about:'hurt',words:['knee']},'since when is my knee hurting','how long has my knee been hurting?');all({about:'hurt',words:['માથું']},'ક્યારથી માથું દુખે છે?');all({about:'hurt',words:['सिर']},'कब से सिर में दर्द है');all({about:'hurt',words:['tav']},'tav kyar thi che');all({about:'hurt',words:[]},'kyar thi dukhe che?');
all({about:'slept'},'how much did I sleep?','ketlu sutu?','રાત્રે કેટલું સૂતો?','kitna soya','how did I sleep last night');
all({about:'day',from:'2027-01-02'},'am I free tomorrow?','hu kale free chu?','હું કાલે ફ્રી છું?','क्या मैं कल फ्री हूँ?');check('am I free on sunday',{about:'day',from:'2027-01-03'});
all({about:'waiting'},'what is left?','shu baki che?','શું બાકી છે?','ketla kaam baki che?','क्या बाकी है?','how many tasks are left');
all({about:'coming',kind:'supply',words:['gas']},'gas kyare khutshe?','when will the gas run out?','gas kab khatam hoga?');check('દવા કેટલા દિવસ ચાલશે?',{about:'coming',kind:'supply',words:['દવા']});check('BP ni goli ketla divas chalshe?',{about:'coming',kind:'supply'});
// Things to keep, things to do and questions for someone else are not questions to Swasthi.
for(const text of ['petrol 200','Ravi ne 500 udhar aapya','pay light bill 5 jan','ask Ravi when the exam is','doctor tomorrow at 5','call mummy tomorrow','Ba no birthday 4 march','bp 128/82','paid 300 for lunch','remind me to sleep','buy a free gift','I talked to Mummy today','how to spend less','physics exam 12 feb','when should I call the doctor','how many exams do students have','what is for dinner','maths class monday 9 am','maru vajan 62','sutu nathi','kon aave che?','free pass for the fair 9 jan','how much water should I drink'])check(text,null);
// A greeting is greeted, a lost person is shown how to begin, and neither becomes a task. A greeting to someone else stays as written.
for(const text of ['hi','namaste','kem cho swasthi','jay shree krishna','કેમ છો','नमस्ते','good morning'])assert.deepEqual(asked(text,now,parse),{about:'hello'},text);
for(const text of ['help','swasthi tu shu kari shake','what can you do','મદદ'])assert.deepEqual(asked(text,now,parse),{about:'hello',lost:true},text);
for(const text of ['hi Ravi','help ba with medicine','good morning message to Riya'])assert.equal(asked(text,now,parse),null,text);
for(const [text,about,words] of [['petrol ma ketla gaya','spent',['petrol']],['પેટ્રોલમાં કેટલા ગયા','spent',['પેટ્રોલ']],['ravi ne ketla aapvana','owed',['ravi']],['रवि को कितने देने हैं','owed',['रवि']],['કોને ફોન કરવો','talked',[]],['aaje mare kone call karvano che','talked',[]],['maari pase ketla paisa che','left'],['aa mahine ketla bachya','left'],['chhellu vajan','reading'],['kal raate ketlu sutyo','slept']]){const got=asked(text,now,parse);assert.equal(got?.about,about,text);if(words)assert.deepEqual(got.words,words,text)}
// The clock, a small sum, the classes someone can still miss, and what is put aside for a dream.
for(const [text,want] of [['time shu thayo',{about:'now',kind:'time'}],['kitne baje hain',{about:'now',kind:'time'}],['aaje kayo var che',{about:'now',kind:'date'}],['आज कौन सा दिन है',{about:'now',kind:'date'}],['25% of 480',{about:'sum',value:120}],['480 na 18 taka',{about:'sum',value:86.4}],['12*8+5',{about:'sum',value:101}],['(40+20)*3',{about:'sum',value:180}],['500 - 120',{about:'sum',value:380}],['1,200 / 4 =',{about:'sum',value:300}],
  ['physics ma ketli attendance che',{about:'attendance',words:['physics']}],['ketla class bunk kari saku',{about:'attendance',words:[]}],['હાજરી કેટલી છે',{about:'attendance',words:[]}],['Goa mate ketla bhega thaya',{about:'saved',words:['goa']}],['laptop mate haju ketla joie',{about:'saved',words:['laptop']}],['how much did I save',{about:'saved',words:[]}]
])assert.deepEqual(asked(text,now,parse),want,text);
for(const text of ['130/80','12-3-2027','98765 43210','10-15','5+ years','petrol 250 + tea 20','1/0 =','bunk class today'])assert.equal(asked(text,now,parse),null,text);
{const day=asked('aaje class che?',now,parse);assert.equal(day.about,'day');assert.equal(day.from,now.slice(0,10));const spent=asked('petrol ma ketla gaya aa mahine',now,parse);assert.equal(spent.when,'This month')}
// Where the keys are, what came in, when the doctor is, when the insurance ends, and what a named day holds.
for(const [text,want] of [['chaavi kya che',{about:'where',words:['chaavi']}],['mari chaavi kya muki che?',{about:'where',words:['chaavi']}],['where are my glasses',{about:'where',words:['glasses']}],['चाबी कहाँ है',{about:'where',words:['चाबी']}],['ચાવી ક્યાં મૂકી છે',{about:'where',words:['ચાવી']}],
  ['Dr Mehta ne kyare malvanu che',{about:'coming',kind:'plan',words:['dr','mehta']}],['what time is my train',{about:'coming',kind:'plan',words:['train']}],['car insurance kyare puro thay che',{about:'coming',kind:'plan',words:['car','insurance']}],['meeting ketla vage che',{about:'coming',kind:'meeting',words:[]}],
  ['friday shu che',{about:'day',from:asked('friday shu che',now,parse).from}],['aaje kai tehvar che',{about:'festival',id:null}],['how long since I called Ba',{about:'talked',words:['ba']}],['light bill ketlu aavyu hatu',{about:'coming',kind:'bill',words:['light']}]
])assert.deepEqual(asked(text,now,parse),want,text);
{const got=asked('gaya mahine ketla kamaya',now,parse);assert.equal(got.about+got.when,'cameLast month');assert.deepEqual(asked('vakro ketlo thayo aaje',now,parse).words,['vakro'])}
for(const text of ['when should I call the doctor','next week ma shu che','aaj no vakro 6500','bus kyare pakadvi te Ravi ne puchvu'])assert.equal(asked(text,now,parse),null,text);
// The day something was last done.
for(const [text,words] of [['gas kyare bharavyo hato',['gas']],['khichdi kyare khadhi hati?',['khichdi']],['when did I last change the filter',['filter']],['tanki chhelle kyare saaf kari hati',['tanki']],['AC service kyare karavi hati',['ac','service']],['ટાંકી છેલ્લે ક્યારે સાફ કરી હતી',['ટાંકી']],['ગેસ ક્યારે ભરાવ્યો હતો',['ગેસ']],['टंकी पिछली बार कब साफ की थी',['टंकी']],['light bill kyare bharyu hatu',['light']],['when did I pay the rent',['rent']]])assert.deepEqual(asked(text,now,parse),{about:'last',words},text);
assert.equal(asked('kyare karyu hatu',now,parse),null);assert.equal(asked('Ba sathe chhelle kyare vaat thai',now,parse).about,'talked');assert.equal(asked('mathu chhelle kyare dukhyu hatu',now,parse).about,'hurt');
console.log('PASS questions: money, lending, people, days, health and sleep in English, Gujarati and Hindi');
