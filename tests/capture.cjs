const assert=require('node:assert/strict'),{parse,several,ready,spoken,treeFor,asks,toward}=require('../capture.js');
const now='2027-01-05T10:00'; // Tuesday
const check=(text,want)=>{const got=parse(text,now);for(const [key,value] of Object.entries(want))assert.deepEqual(got[key],value,`${text}: ${key} is ${JSON.stringify(got[key])}`)};
// A night in one line. 2027-01-05 is today, 10:00.
for(const [text,from,to] of [['slept at 11 woke at 6:30','2027-01-04T23:00','2027-01-05T06:30'],['I slept from 1 to 7','2027-01-05T01:00','2027-01-05T07:00'],['raate 11 vage suto savare 6 vage uthyo','2027-01-04T23:00','2027-01-05T06:00'],['11:30 thi 6 sudhi ungh','2027-01-04T23:30','2027-01-05T06:00'],['રાત્રે ૧૧ વાગ્યે સૂતો અને સવારે ૬ વાગ્યે ઊઠ્યો','2027-01-04T23:00','2027-01-05T06:00'],['रात 12 बजे सोया सुबह 7 बजे उठा','2027-01-05T00:00','2027-01-05T07:00'],['slept at 10 pm, woke up at 11 am','2027-01-03T22:00','2027-01-04T11:00']])check(text,{kind:'sleep',night:{from,to}});
for(const text of ['wake me up at 6','meeting 11 to 6','sleep early','suit 11 to dry cleaner'])check(text,{night:null});
// A question about something kept is looked for. A plan or a place to go is not.
for(const text of ['Where did I keep the passport?','where is the gas card','passport kya che','passport kyaa mukyo','passport kahan hai','પાસપોર્ટ ક્યાં છે?','પાસપોર્ટ ક્યાં મૂક્યો','पासपोर्ट कहाँ है','चाबी कहां रखी','what did the doctor say'])assert.ok(asks(text),text);
for(const text of ['Doctor tomorrow at 5','ask where to pay fees','passport blue file ma mukyo','kya baat hai','aaj kya karna hai','buy milk','when Ba comes, make tea'])assert.ok(!asks(text),text);
for(const text of ['light bill kyare bharvanu che?','Ba no birthday kyare che?','Riya ne ketla aapvana che','how much do I owe Riya','what is my blood group','doctor e shu kahyu hatu?','exam kab hai','बिल कब भरना है','ડૉક્ટર ક્યારે છે?','मेरा ब्लड ग्रुप क्या है'])assert.ok(asks(text),text);
for(const text of ['Ravi ne puchvu kyare avse','ask when the fees are due','ડૉક્ટરને પૂછવું કેટલા દિવસ દવા'])assert.ok(!asks(text),text);
// A question about a whole day opens that day, and one about spending opens Money.
for(const [text,day] of [['aaje shu che?','2027-01-05'],['what do I have tomorrow','2027-01-06'],["what's on friday",'2027-01-08'],['somvare shu che','2027-01-11'],['कल क्या है','2027-01-06'],['aaj kya karna hai','2027-01-05']])assert.deepEqual(toward(text,now),{day},text);
assert.deepEqual(toward('aa mahine ketla kharchya',now),{view:'money'});for(const text of ['when are my classes','maru timetable shu che'])assert.deepEqual(toward(text,now),{view:'classes'},text);
for(const text of ['aaje shu banavu dinner ma','aaje shu khaishu?','what should I cook tonight','aaj kya banaye','આજે રાત્રે શું બનાવું?','आज क्या बनाएँ?','what is for dinner'])assert.deepEqual(toward(text,now),{view:'food'},text);
for(const text of ['project mate shu banavu','kya khana order kiya tha Riya ne','what should I cook for the exam party list'])assert.notDeepEqual(toward(text,now),{view:'food'},text);
for(const text of ['maru varsh kevu gayu','how was my year','मेरा साल कैसा रहा','આખું વર્ષ બતાવો'])assert.deepEqual(toward(text,now),{view:'year'},text);
for(const text of ['when is the physics class','gaya varsh ni fees 5000','what is the plan','kal kya lana hai bazaar se','what is my blood group'])assert.equal(toward(text,now),null,text);
// Money put aside grows a tree. Shopping, rent to pay and a promise for tomorrow stay what they were.
for(const [text,name,amount] of [['put 500 aside for the laptop','laptop','500'],['I saved ₹1,200 for my laptop today.','laptop','1200'],['laptop mate 500 bachavya','laptop','500'],['aaje laptop mate 500 rupiya baju par mukya','laptop','500'],['500 bachavya laptop mate','laptop','500'],['laptop ke liye 500 bachaye','laptop','500'],['લેપટોપ માટે ૫૦૦ રૂપિયા બચાવ્યા','લેપટોપ','500'],['मेरे लैपटॉप के लिए 500 अलग रखे','लैपटॉप','500'],['Goa trip mate ₹750.50 alag rakhya','Goa trip','750.50']])check(text,{kind:'dream',aside:{name,amount},amount});
for(const text of ['keep 500 for the milkman','buy a bag for the laptop 500','save 500 for the laptop tomorrow','remind me to put 500 aside for the laptop','Ravi ne 500 udhar aapya','pay rent 500 on 10 January'])check(text,{aside:null});
{const some=[{id:1,name:'Laptop'},{id:2,name:'Goa with friends'},{id:3,name:'Cycle for Meera'},{id:4,name:'Cycle'}];for(const [name,id] of [['laptop',1],['new laptop',1],['goa',2],['cycle',4],['lap',null],['house',null]])assert.equal(treeFor(name,some)?.id??null,id,name)}
// The way people speak every day: dates further off, night hours, lengths of time, and money without the word for it.
for(const [text,want] of [
  ['aavta mahine 5 tarikhe passport renew karavanu',{kind:'task',title:'passport renew karavanu',day:'2027-02-05'}],['अगले महीने 5 तारीख को पासपोर्ट',{day:'2027-02-05'}],['આવતા મહિને 10 તારીખે ડૉક્ટર',{day:'2027-02-10'}],
  ['aavta somvare exam che',{title:'exam',day:'2027-01-11'}],['next week friday meeting 4pm',{kind:'meeting',day:'2027-01-15',clock:'16:00'}],['next week dentist',{day:'2027-01-12'}],['parmdivse bank',{title:'bank',day:'2027-01-07'}],
  ['rate 9:30 e Meet ne call karvo',{kind:'reminder',title:'Meet ne call karvo',day:'2027-01-05',clock:'21:30'}],['rate card moklo',{kind:'task',title:'rate card moklo',clock:null}],['meet Ravi at 4',{kind:'meeting',clock:'16:00'}],
  ['aadha ghanta baad khana',{clock:'10:30'}],['અડધા કલાક પછી દવા',{title:'દવા',clock:'10:30'}],['call me in an hour',{clock:'11:00'}],
  ['roj savare 6 vage walk',{repeats:'daily',title:'walk',clock:'06:00'}],['har mangalvare mandir 7 vage',{repeats:'weekly',title:'mandir',day:'2027-01-12'}],['Class 11 to 12 every tuesday physics',{kind:'meeting',clock:'11:00',minutes:60,repeats:'weekly'}],
  ['chemistry practical 9 thi 11 kale',{kind:'meeting',title:'chemistry practical',day:'2027-01-06',clock:'09:00',minutes:120}],['study 3 to 5 pm',{clock:'15:00',minutes:120}],['meeting 11 to 1 pm',{clock:'11:00',minutes:120}],['10 to 15 people for party',{kind:'task',minutes:null}],['2 to 3 eggs',{kind:'task',clock:null}],
  ['project submit karvanu che 15 jan sudhi',{title:'project submit karvanu',day:'2027-01-15'}],['bijli ka bill 980 bharna hai 10 tarikh tak',{kind:'bill',title:'bijli ka bill',amount:'980',day:'2027-01-10'}],['netflix 199 every month on 5',{kind:'bill',title:'netflix',day:'2027-01-05',repeats:'monthly'}],
  ['petrol 250',{kind:'spent',title:'petrol',amount:'250'}],['50 chai',{kind:'spent',amount:'50'}],['aaje 250 rupiya petrol ma gaya',{kind:'spent',title:'petrol',amount:'250'}],['શાકમાં 120 ગયા',{kind:'spent',title:'શાક',amount:'120'}],
  ['salary aavi 25000',{kind:'came',amount:'25000'}],['got 2000 from papa',{kind:'came',title:'from papa',amount:'2000'}],['salary slip collect karvi',{kind:'task'}],['got a call from the bank',{kind:'task'}],
  ['Papa no birthday 14 March',{kind:'birthday',birthday:{name:'Papa',day:'03-14'}}],['બા નો જન્મદિવસ 3 જૂન',{kind:'birthday',birthday:{name:'બા',day:'06-03'}}],['दादी का जन्मदिन 12 अगस्त को है',{birthday:{name:'दादी',day:'08-12'}}],["Ba's birthday is on 14 March",{birthday:{name:'Ba',day:'03-14'}}],
  ['buy gift for Ba birthday 14 March',{kind:'task',birthday:null}],['Riya birthday party 14 march 7pm',{kind:'reminder',birthday:null}],
  ['aaj mood bahut kharab hai',{kind:'page'}],['aaje bahu thaki gayo chu',{kind:'page'}],['મને બહુ ચિંતા થાય છે',{kind:'page'}],['I am tired of waiting, call plumber',{kind:'task'}],['bahut kaam hai',{kind:'task'}],['aaj jeena nahi, marna chahta hu',{danger:true,kind:'page'}],
  ['passport blue file ma che',{kind:'thing',title:'passport',place:'blue file ma'}],['water filter change every 3 months',{kind:'thing',title:'water filter change',day:'2027-04-05',months:3}]
])check(text,want);
for(const [text,name,amount,way] of [['Riya ne 300 aapvana che','Riya','300','took'],['Riya pase thi 300 levana che','Riya','300','lent'],['રિયાને ૩૦૦ આપવાના છે','રિયા','300','took'],['रिया से 300 लेने हैं','रिया','300','lent'],['I owe Riya 300','Riya','300','took'],['Ravi owes me 1,200','Ravi','1200','lent']])check(text,{kind:'debt',title:name,amount,owed:{way,note:''}});
for(const text of ['mummy ne 2 goli aapvani','Ravi ne 2 chopda aapvana','bus 42 at 5','milk 2','Buy tea 2 packets'])assert.ok(!['debt','spent','came'].includes(parse(text,now).kind),text);
check('Electricity bill 1240 on 10 January every month',{kind:'bill',title:'Electricity bill',amount:'1240',day:'2027-01-10',repeats:'monthly'});
check('Pay rent ₹8,500 on 1st',{kind:'bill',title:'Pay rent',amount:'8500',day:'2027-02-01'});
check('લાઇટ બિલ ₹૧૨૪૦ ૧૦ તારીખે દર મહિને',{kind:'bill',title:'લાઇટ બિલ',amount:'1240',day:'2027-01-10',repeats:'monthly'});
// Good things are kept as they were said. A wish, a greeting, a purchase or pain is never taken for one.
for(const [text,glad,day] of [['good: Ba laughed today','Ba laughed today','2027-01-05'],['સારું: બા હસ્યાં','બા હસ્યાં',null],['अच्छा: माँ ने फोन किया','माँ ने फोन किया',null],['I am grateful for Ravi','I am grateful for Ravi',null],['aaje cricket ma maja aavi','aaje cricket ma maja aavi','2027-01-05'],['maja aavi kale picnic ma','maja aavi kale picnic ma','2027-01-04'],['आज बहुत अच्छा लगा','आज बहुत अच्छा लगा','2027-01-05']])check(text,{kind:'good',glad,day});
// What already happened is a line about the day. What is still to do, or ran out, stays a task.
for(const [text,day] of [['aaje 3 kalak bhanyo','2027-01-05'],['2 hours studied physics',null],['aaje 5 km chalyo','2027-01-05'],['8 glass pani pidhu',null],['kal raate 2 vage suto','2027-01-04'],['kale mandir gayo','2027-01-04'],['walked 30 minutes',null],['I met Ravi today','2027-01-05'],['maths ma 78 marks avya',null],['result avyu 82%',null],['આજે ૩ કલાક વાંચ્યું','2027-01-05'],['आज 2 घंटे पढ़ा','2027-01-05'],['aaje kai kaam nathi thayu','2027-01-05']])check(text,{kind:'page',day,clock:null});
for(const text of ['chapter 3 vanchvu','dudh khatam thai gayu','phone kharab thai gayo','read chapter 3','meet Ravi','run 5 km','kale mandir javanu','watch the match','play cricket at 5'])assert.notEqual(parse(text,now).kind,'page',text);
for(const text of ['wifi password swasthi123','wifi no password abcd1234 che','car number GJ01AB1234','PAN ABCDE1234F','shoe size 9','ba ne penicillin ni allergy che 2'])assert.equal(parse(text,now).kind,text.startsWith('ba ')?'task':'note',text);
for(const text of ['call 9876543210','change the wifi password','buy size 9 shoes'])assert.equal(parse(text,now).kind,'task',text);
for(const [text,fact] of [['blood group B+',{kind:'blood',value:'B+'}],['my blood group is o negative',{kind:'blood',value:'O-'}],['mane penicillin ni allergy che',{kind:'allergies',value:'Penicillin'}],['I am allergic to peanuts',{kind:'allergies',value:'Peanuts'}],['મને મગફળીની એલર્જી છે',{kind:'allergies',value:'મગફળી'}],['मुझे धूल से एलर्जी है',{kind:'allergies',value:'धूल'}]])check(text,{kind:'fact',fact});
for(const text of ['ba nu blood group O+','ba ne penicillin ni allergy che','allergy test tomorrow'])assert.equal(parse(text,now).fact,null,text);
for(const [text,day,clock] of [['bus savare 8 ni che kale','2027-01-06','08:00'],['train 6:45 ni che kale','2027-01-06','06:45'],['train at 18:45 tomorrow','2027-01-06','18:45'],['kale savare 8 bus','2027-01-06','08:00'],['flight on 20 jan at 6:45am','2027-01-20','06:45'],['raate 9 ni train','2027-01-05','21:00'],['savare 8 ni bus','2027-01-06','08:00']])check(text,{kind:'reminder',day,clock});
check('raate 2 goli levani',{clock:'21:00'});check('dinner at 8',{clock:'20:00'});check('call Ba at 6:45 tomorrow',{clock:'18:45'});
for(const text of ['raat ko neend nahi aati','ekla padi gayo chu','koi mane samajtu nathi','padhai ma man nathi lagtu','મને ઊંઘ નથી આવતી','मुझे अकेला लगता है'])check(text,{kind:'page',clock:null});
for(const text of ['kale exam che ane kai vanchyu nathi','tomorrow is my exam and I have not studied anything','ba ne yaad aave che','aaje kai j karvanu man nathi','bus chuki gayo'])check(text,{kind:'page',clock:null});
for(const text of ['kale paper vanchvanu che','exam form bharvanu baki che','pagar nathi aavyo haju'])assert.notEqual(parse(text,now).kind,'page',text);
// Lost papers and phones now get a way through it, and the line stays in the journal.
for(const text of ['phone khovai gayo','paan card kho gaya'])assert.ok(parse(text,now).trouble,text);
for(const text of ['bahu kaam che e kale karvanu','nal bagdi gayo'])assert.notEqual(parse(text,now).kind,'page',text);
check('pension aavi 12000',{kind:'came',amount:'12000'});
// What hurts, since when. Medicine, questions and plans are other things.
for(const [text,words,began] of [['mathu dukhe che','Mathu dukhe che','2027-01-05'],['kal thi pet ma dukhe che','Pet ma dukhe che','2027-01-04'],['my knee hurts since yesterday','Knee hurts','2027-01-04'],['i have a headache','Headache','2027-01-05'],['headache for 3 days','Headache','2027-01-02'],['2 divas thi tav che','Tav che','2027-01-03'],['i have a bad cough','Bad cough','2027-01-05'],['pain in my back','Pain in my back','2027-01-05'],['માથું દુખે છે','માથું દુખે છે','2027-01-05'],['૩ દિવસથી તાવ છે','તાવ છે','2027-01-02'],['कल से सिर में दर्द है','सिर में दर्द है','2027-01-04'],['मुझे बुखार है','बुखार है','2027-01-05'],['back pain','Back pain','2027-01-05'],['ek athvadiya thi kamar dukhe che','Kamar dukhe che','2026-12-29'],['chakkar aave che','Chakkar aave che','2027-01-05'],['pet ma dukhe che ane tav che','Pet ma dukhe che ane tav che','2027-01-05']])check(text,{kind:'ache',ache:{words,began},urgent:false});
for(const text of ['mathu dukhe tyare dava levi','buy cough syrup','headache ni goli lavvani','doctor for knee pain tomorrow at 5','mathu kem dukhe che?','cold coffee 120','painting class at 5','no fever','fever 101','gas','dil dukhe che','kal tav ni dava levani che','book a table'])assert.notEqual(parse(text,now).kind,'ache',text);
for(const text of ['chest pain','chhati ma dukhe che','છાતીમાં દુખે છે','सीने में दर्द है','cant breathe','shwas nathi levato'])assert.ok(parse(text,now).urgent,text);
for(const text of ['knee pain','breathe and rest at 5','take a deep breath'])assert.ok(!parse(text,now).urgent,text);
// Money gone on anything, the way it is said at home.
for(const [text,title,amount,day] of [['milk 60','milk','60'],['દૂધ 60','દૂધ','60'],['60 nu dudh lidhu','dudh','60'],['250 no nasto karyo','nasto','250'],['recharge 299 karavyu','recharge','299'],['bought medicine for 340','medicine','340'],['दूध 60 का लिया','दूध','60'],['૬૦નું દૂધ લીધું','દૂધ','60'],['kale 450 na chappal lidha','chappal','450','2027-01-04'],['shirt 800 no lidho','shirt','800'],['zomato 250','zomato','250'],['ate pizza for 300','pizza','300'],['papa ne 2000 moklya','papa','2000'],['sent papa 2000','papa','2000'],['પપ્પાને ૨૦૦૦ મોકલ્યા','પપ્પા','2000']])check(text,{kind:'spent',title,amount,...(day?{day}:{})});
for(const text of ['5 nu dudh lidhu','room 20','chapter 20','class 10','2 kilo dudh lavvanu','buy milk','bought milk'])assert.notEqual(parse(text,now).kind,'spent',text);
check('ramesh pase thi 500 lidha',{kind:'debt',amount:'500'});check('insurance 12000 on 5 march',{kind:'bill',amount:'12000',day:'2027-03-05'});check('ramesh pase thi udhar 500 lidha',{kind:'debt'});
for(const text of ['today was a good day','aaj bahut achha din tha','bahu saras divas hato','khush chu','I am happy today','આજે સારો દિવસ હતો','आज अच्छा दिन था'])check(text,{kind:'good',glad:text});
for(const text of ['gusse aave che','gusso aave che','radvu aave che','i am angry','missing home','ગુસ્સો આવે છે','रोना आ रहा है','kantalo aave che','ghar ni yaad aave che'])check(text,{kind:'page'});
for(const text of ['good day for a walk','khush nathi','happy birthday card','good shoes','miss home delivery','ghar ni yaad karavje'])assert.ok(!['good','page'].includes(parse(text,now).kind),text);
for(const [text,place] of [['keys are in the drawer','the drawer'],['my glasses are on the table','on the table'],['house keys are under the mat','under the mat'],['chashma table par che','table par']])check(text,{kind:'thing',place});
for(const text of ['meeting is in the office','file is in progress','my watch is in repair','i am in the bus'])assert.notEqual(parse(text,now).kind,'thing',text);
for(const [text,kind] of [['buy good shoes','bring'],['happy birthday Meet','task'],['good: I want to die','page'],['kale maja aavi jaay evu kaam','task']])check(text,{kind,glad:null});
check('movie ma maja aavi 300 kharchya',{kind:'spent'});
check('kale maja aavi jaay evu kaam',{day:'2027-01-06'});
check('light bill 850 rupiya 8 tarikh',{kind:'bill',title:'light bill',amount:'850',day:'2027-01-08'});
for(const [text,title,amount,way,note] of [['I lent 500 to Ravi for cinema tickets','Ravi','500','lent','cinema tickets'],['Ravi ne 500 udhar aapya','Ravi','500','lent',''],['Kaka pase thi 2000 udhar lidha','Kaka','2000','took',''],['રવિને ₹૫૦૦ ઉધાર આપ્યા','રવિ','500','lent',''],['કાકા પાસેથી ₹2,000 ઉધાર લીધા','કાકા','2000','took',''],['रवि को 500 रुपये उधार दिए','रवि','500','lent',''],['मीरा से ₹300 उधार लिए','मीरा','300','took','']])check(text,{kind:'debt',title,amount,owed:{way,note}});
check('lent Ravi my book',{kind:'task',owed:null});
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
check('dinner at our place at 8',{clock:'20:00'});check('પાર્ટી 9 વાગ્યે',{clock:'21:00'});check('breakfast at 8',{clock:'08:00'});
check('water the plants at 8 am',{kind:'reminder',day:'2027-01-06',clock:'08:00'});
check('Submit lab file by Friday',{kind:'task',title:'Submit lab file',day:'2027-01-08',clock:null});
check('Buy 2 notebooks',{kind:'bring',title:'Notebooks',day:null,amount:null});
check('note: Blood group is B positive',{kind:'note',text:'note: Blood group is B positive'});
check('31/12 party',{day:'2027-12-31',title:'party'});check('3/1 form',{day:'2028-01-03'});check('30 february form',{day:null});
check('Finish on 2027-03-10',{day:'2027-03-10',title:'Finish'});
check('medicine tonight at 11',{kind:'reminder',day:'2027-01-05',clock:'23:00'});
for(const text of ['I want to die','mare jivvu nathi','મારે જીવવું નથી','मैं मरना चाहता हूँ']){const got=parse(text,now);assert.equal(got.danger,true,text);assert.equal(got.kind,'page',text)}
assert.equal(parse('Finish the diet plan',now).danger,false);
assert.equal(ready('meeting',parse('Doctor tomorrow',now)),false);assert.equal(ready('bill',parse('Rent 8500',now)),false);assert.equal(ready('task',parse('Doctor tomorrow',now)),true);
check('[5:30 pm, 12/01/2026] Ravi: Your electricity bill of Rs. 1,240 is due on 10 January',{kind:'bill',amount:'1240',day:'2027-01-10'});
check('[12/01/26, 17:30:05] Priya Shah: Meeting tomorrow at 5 pm',{kind:'meeting',title:'Meeting',day:'2027-01-06',clock:'17:00',text:'[12/01/26, 17:30:05] Priya Shah: Meeting tomorrow at 5 pm'});
check('Dear students, the maths exam form is due by 12 January. Please submit it in the office before 4 pm.',{title:'The maths exam form is due by 12 January',day:'2027-01-12',long:true});
check('Your electricity bill of Rs. 1,240 is due on 10 January. Pay online to avoid a late fee.',{kind:'bill',title:'Electricity bill',amount:'1240',day:'2027-01-10'});
check('[draft] call: Ba',{title:'[draft] call: Ba'});
for(const odd of ['','   ','at','tomorrow','99:99','5'.repeat(300),'₹'])assert.equal(typeof parse(odd,now).title,'string');
check('Spent 120 on chai',{kind:'spent',title:'chai',amount:'120',day:null});
check('chai par 20 kharch karyo',{kind:'spent',title:'chai',amount:'20'});
check('ગઈકાલે પેટ્રોલ માં ₹૩૦૦ ખર્ચ્યા',{kind:'spent',title:'પેટ્રોલ',amount:'300',day:'2027-01-04'});
check('चाय पर 20 खर्च किए',{kind:'spent',title:'चाय',amount:'20'});
check('Paid 50 to the rickshaw',{kind:'spent',title:'rickshaw',amount:'50'});
check('paid leave form',{kind:'task',title:'paid leave form'});check('kharch 500 for the trip on 12 january',{kind:'task',day:'2027-01-12'});
check('Rs.500.00 debited from A/c XX1234 at Swiggy',{kind:'spent',amount:'500.00'});
const measured=(text,want)=>{const got=parse(text,now);assert.equal(got.kind,'reading',text);assert.deepEqual(got.reading,{second:null,meal:'',...want},text)};
measured('BP 130/85',{kind:'pressure',value:'130',second:'85'});measured('aaje bp 12 January 128 over 82'.replace('12 January ',''),{kind:'pressure',value:'128',second:'82'});measured('બીપી ૧૩૦/૮૫',{kind:'pressure',value:'130',second:'85'});
measured('sugar 142 after lunch',{kind:'sugar',value:'142',meal:'after'});measured('khali pet sugar 98',{kind:'sugar',value:'98',meal:'fasting'});measured('शुगर 142 है',{kind:'sugar',value:'142'});
measured('fever 101.2',{kind:'temperature',value:'101.2'});measured('vajan 62.5 kg',{kind:'weight',value:'62.5'});measured('oxygen 97',{kind:'oxygen',value:'97'});
for(const text of ['Buy sugar 2 kg','sugar 100 g','sugar 50 rs','Pay weight machine 500 on 10 January','BP 85/130'])assert.notEqual(parse(text,now).kind,'reading',text);
check('Passport is kept in the blue cupboard',{kind:'thing',title:'Passport',place:'the blue cupboard'});check('I kept the spare keys under the lamp',{kind:'thing',title:'Spare keys',place:'under the lamp'});
check('પાસપોર્ટ કબાટમાં મૂક્યો છે',{kind:'thing',title:'પાસપોર્ટ',place:'કબાટમાં'});check('Fridge warranty 12 March 2028',{kind:'thing',title:'Fridge warranty',day:'2028-03-12'});check('Passport expires on 5 June 2027',{kind:'thing',day:'2027-06-05'});
check('Ravi is in the hospital',{kind:'task'});
// What someone told them is a story when it speaks of a time gone by. Otherwise it is only offered, and a thing to do stays a thing to do.
for(const [text,who,words] of [
 ['Ba told me that when she was small they slept on the roof at night','Ba','When she was small they slept on the roof at night'],
 ['My grandfather used to say that bus tickets were 5 rs in those days','grandfather','Bus tickets were 5 rs in those days'],
 ['Ba e kahyu ke nanpan ma kuva par ramta hata','Ba','Nanpan ma kuva par ramta hata'],
 ['બાએ કહ્યું કે નાના હતાં ત્યારે ગિલ્લીદંડા રમતાં','બા','નાના હતાં ત્યારે ગિલ્લીદંડા રમતાં'],
 ['દાદા એ મને કહ્યું હતું કે નિશાળ ચાર માઈલ દૂર હતી','દાદા','નિશાળ ચાર માઈલ દૂર હતી'],
 ['दादी ने बताया कि बचपन में गिल्ली डंडा खेलती थीं','दादी','बचपन में गिल्ली डंडा खेलती थीं'],
 ['dadi ne bataya ki bachpan mein kuan door tha','dadi','Bachpan mein kuan door tha']]){const got=parse(text,now);assert.equal(got.kind,'story',text);assert.deepEqual(got.told,{who,words},text);assert.ok(ready('story',got))}
check('Mummy told me that the milk is over',{kind:'task'});assert.equal(parse('Mummy told me that the milk is over',now).told.who,'Mummy');
for(const text of ['Doctor told me to walk daily','Sir told me that the test is tomorrow at 10 am','Call Ba tomorrow at 6 pm','Ba told me that she wants to die'])assert.equal(parse(text,now).told,null,text);
// Spoken numbers become digits only where a time or a date needs them.
for(const [said,shown] of [['કાલે સાંજે પાંચ વાગ્યે ડૉક્ટર','કાલે સાંજે 5 વાગ્યે ડૉક્ટર'],['સાડા દસ વાગ્યે મીટિંગ','10:30 વાગ્યે મીટિંગ'],['કાલે ૫ વાગ્યે','કાલે 5 વાગ્યે'],['कल शाम साढ़े पाँच बजे डॉक्टर','कल शाम 5:30 बजे डॉक्टर'],['कल सुबह पौने नौ बजे क्लास','कल सुबह 8:45 बजे क्लास'],['ढाई बजे फ़ोन','2:30 बजे फ़ोन'],['पंद्रह जनवरी बिजली बिल','15 जनवरी बिजली बिल'],['doctor tomorrow at half past five','doctor tomorrow at 5:30'],['Class at five','Class at 5'],['call three friends','call three friends'],['meet at one place','meet at one place'],['એક મિત્રને મળવું','એક મિત્રને મળવું']])assert.equal(spoken(said),shown);
check(spoken('પંદર જાન્યુઆરીએ લાઇટ બિલ'),{kind:'bill',title:'લાઇટ બિલ',day:'2027-01-15'});check(spoken('કાલે સાંજે સાડા પાંચ વાગ્યે ડૉક્ટર'),{kind:'meeting',title:'ડૉક્ટર',clock:'17:30'});
assert.equal(ready('spent',parse('chai',now)),false);
// Everyday words of a student and of an old person, as they are said.
for(const [text,want] of [
  ['chai pidhi 15 ni',{kind:'spent',title:'chai',amount:'15'}],['auto na 60 aapya',{kind:'spent',title:'auto',amount:'60'}],['petrol 500 bharavyu',{kind:'spent',title:'petrol',amount:'500'}],['sabji lidhi 120 ni',{kind:'spent',title:'sabji',amount:'120'}],['ચા પીધી 15 ની',{kind:'spent',amount:'15'}],['2 kg sabji lidhi',{amount:null}],
  ['mess nu bill 2500 aavyu',{kind:'bill',amount:'2500'}],['pagar aavyo 25000',{kind:'came',amount:'25000'}],['pappa no phone number 9876543210',{kind:'thing',title:'Pappa phone',place:'9876543210'}],['call 9876543210 at 5 pm',{kind:'reminder',clock:'17:00'}],
  ['gadi ni chavi kabat ma che',{kind:'thing',title:'gadi ni chavi'}],['ઘરની ચાવી ટેબલ પર છે',{kind:'thing',title:'ઘરની ચાવી'}],['aaje exam saru gayu',{kind:'page'}],['exam went well',{kind:'page'}],['mane bik lage che exam ni',{kind:'page'}],['I am nervous about tomorrow',{kind:'page',day:null}],
  ['mane 10 minute ma yaad karavje',{kind:'reminder',unnamed:true,clock:'10:10'}]])check(text,want);
assert.deepEqual(parse('kal rat na 11 thi 6 sutyo',now).night,{from:'2027-01-04T23:00',to:'2027-01-05T06:00'});
for(const text of ['Ba nu bp 150/90','બાનું બીપી 150/90',"mummy's sugar 180"])assert.deepEqual([parse(text,now).kind,parse(text,now).reading],['kin',null],text);for(const text of ['bp 130/85','maru bp 130/85','aaj nu bp 130/85','sugar 142'])assert.equal(parse(text,now).kind,'reading',text);
for(const text of ['jivvanu man nathi','mare marvu che','jindagi thi thaki gayo chu'])assert.equal(parse(text,now).kind,'page',text);
// What comes round again is never a task that ends with one tick.
for(const [text,want] of [
  ['dar 15 divase pani ni tanki saaf karvi',{kind:'thing',title:'pani ni tanki saaf karvi',days:15,months:null,day:'2027-01-20'}],['har 15 din me paani ki tanki saaf karni hai',{kind:'thing',days:15}],['every 2 days water the plants',{kind:'thing',title:'water the plants',days:2,day:'2027-01-07'}],
  ['દર 15 દિવસે પાણીની ટાંકી સાફ કરવી',{kind:'thing',days:15}],['हर 15 दिन पानी की टंकी साफ करनी है',{kind:'thing',days:15}],['dar ravivare kapda dhova',{kind:'thing',title:'kapda dhova',days:7,day:'2027-01-10'}],['dar athvadiye ghar saaf karvu',{kind:'thing',days:7,day:'2027-01-12'}],
  ['har mahine filter saaf karvu',{kind:'thing',months:1,days:null,day:'2027-02-05'}],['roj chhod ne pani apvu',{kind:'habit',repeats:'daily'}],['read every day',{kind:'habit',title:'read'}],['revision every week',{kind:'habit',title:'revision'}],
  ['roj BP ni goli levi',{kind:'reminder',clock:null}],['call the plumber',{kind:'task'}],['physics class every friday',{kind:'task'}]])check(text,want);
for(const [text,name,amount,used] of [['BP ni goli 10 bachi che roj 2','BP ni goli','10','2'],['goli 10 bachi hai, roz 2','Goli','10','2'],['10 BP ni goli bachi che, roj 1','BP ni goli','10','1'],['ગોળી 10 બચી છે રોજ 2','ગોળી','10','2']]){const got=parse(text,now);assert.equal(got.kind,'supply',text);assert.deepEqual([got.lasts.name,got.lasts.amount,got.lasts.used],[name,amount,used],text)}
// Several weekdays and a time are a timetable, in every language. Without a time no day is chosen for the person.
for(const [text,title,clock,meets] of [['maths mon wed fri 9 am','maths','09:00',[0,2,4]],['Physics lab tuesday and thursday 2 to 4 pm','Physics lab','14:00',[1,3]],['tuition somvar budhvar shukravar sanje 5 vage','tuition','17:00',[0,2,4]],['yoga monday to friday 6 am','yoga','06:00',[0,1,2,3,4]],['gym weekdays 7pm','gym','19:00',[0,1,2,3,4]],['ગણિત સોમવારે, બુધવારે અને શુક્રવારે 9 વાગ્યે','ગણિત','09:00',[0,2,4]],['अंग्रेज़ी सोमवार और गुरुवार 11 बजे','अंग्रेज़ी','11:00',[0,3]]]){const got=parse(text,now);assert.deepEqual([got.kind,got.title,got.clock,got.meets],['class',title,clock,meets],text);assert.ok(ready('class',got))}
check('fri sat off',{kind:'task',title:'fri sat off',day:null,meets:null});check('class every monday 10 am',{kind:'meeting',meets:null,repeats:'weekly'});check('I sat in the sun',{day:null});
// An ordinal beside a place or a year of study is not a date.
check('2nd semester fees 20 jan 15000',{kind:'bill',title:'2nd semester fees',day:'2027-01-20',amount:'15000'});check('Seat on 3rd floor',{title:'Seat on 3rd floor',day:null});check('Meeting with HR on 5th at 3',{title:'Meeting with HR',clock:'15:00'});
// A stretch of days begins on its first day and keeps its last one in the name.
for(const [text,place,first,last,clock=null] of [['Goa trip 10 may to 14 may','Goa','2027-05-10','2027-05-14'],['12 thi 15 january goa trip','Goa','2027-01-12','2027-01-15'],['20 january thi 25 january surat javanu che','Surat','2027-01-20','2027-01-25'],['going home from 10 to 14 january','Home','2027-01-10','2027-01-14'],['kale thi 3 divas surat jav chu','Surat','2027-01-06','2027-01-08'],['going to delhi for 5 days from 12 january','Delhi','2027-01-12','2027-01-16'],['goa trip 28 december thi 3 january savare 6 vage','Goa','2027-12-28','2028-01-03','06:00'],['૧૨ થી ૧૫ જાન્યુઆરી ગોવા જવાનું છે','ગોવા','2027-01-12','2027-01-15'],['12 से 15 जनवरी गोवा जाना है','गोवा','2027-01-12','2027-01-15'],['2 thi 4 tarikhe surat javanu che','Surat','2027-02-02','2027-02-04']]){const got=parse(text,now);assert.equal(got.kind,'trip',text);assert.deepEqual(got.trip,{place,first,last,clock},text);assert.ok(ready('trip',got))}
// The life of a thing at home: looked after, broken, working again, and how far it has run.
for(const [text,name,kind,more={}] of [['bike ni service karavi 1200','Bike','done',{words:'Service',cost:'1200'}],['gaikale AC repair karavyu 800 rupiya','AC','fixed',{cost:'800',day:'2027-01-04'}],['changed the car battery 4500','Car','done',{words:'Battery',cost:'4500'}],['mixer chaltu nathi','Mixer','broke'],['my laptop is broken','Laptop','broke'],['kutra ne rasi apavi 2 divas pehla','Kutro','done',{words:'Vaccination',day:'2027-01-03'}],['gadi 15200 km chali','Gadi','km',{km:15200}],['bike ni service 18000 km e karavani che','Bike','plan',{km:18000}],['ફ્રિજ બગડી ગયું','ફ્રિજ','broke'],['गाड़ी की सर्विस करवाई 3000','गाड़ी','done',{cost:'3000'}],['tv pachu chalu thai gayu','TV','fixed']]){const got=parse(text,now);assert.equal(got.kind,'care',text);for(const [key,value] of Object.entries({name,kind,...more}))assert.equal(got.care[key],value,text+' '+key)}
for(const text of ['washing machine repair karavvanu che','call the AC repair guy tomorrow','mood kharab che','my dog died','gadi service ma che','bike service 3 mahine karavvi','phone chori thai gayo','light bill 1200 bharvanu che','car service last month karavi'])assert.notEqual(parse(text,now).kind,'care',text);
for(const text of ['my dog died','dada gujri gaya','mane kai yaad nathi rehtu','blood report normal aavyo'])assert.equal(parse(text,now).kind,'page',text);
check('gadi ma petrol 500 nu nakhavyu',{kind:'spent',amount:'500'});check('chasma no number 1.5',{kind:'note',day:null});check('fridge ni warranty 2 varas ni che',{kind:'thing',title:'Fridge warranty',day:'2029-01-05'});
// A list for the market: what, and how much. With a day or an hour it is still something to do on that day.
for(const [text,items] of [['dudh, bread ane batata lavvana che',['Dudh','Bread','Batata']],['buy 2 bread and 6 eggs',['Bread 2','Eggs 6']],['dmart ma thi chokha 5 kilo ane daal levani che',['Chokha 5 kilo','Daal']],['shopping list: sabu, shampoo',['Sabu','Shampoo']],['list ma bread umero',['Bread']],['ચોખા ૫ કિલો લાવવાના છે',['ચોખા 5 કિલો']],['घर के लिए आटा और चीनी लानी है',['आटा','चीनी']],['exam mate pen ane pencil levani che',['Pen','Pencil']],['need milk',['Milk']]]){const got=parse(text,now);assert.equal(got.kind,'bring',text);assert.deepEqual(got.bring.map(item=>[item.name,item.amount].filter(Boolean).join(' ')),items,text);assert.equal(several(text,now),null,text)}
for(const text of ['buy milk tomorrow','kale dudh lavvanu','dava levani che','train ni ticket levani che','kapda dhovana che','milk 60','buy gas','buy medicine for Ba at 5 pm','ungh ni goli lavvani che','i need help','Ravi pase thi chopdi levani che'])assert.notEqual(parse(text,now).kind,'bring',text);
assert.deepEqual(several('ghee levanu che ane light bill bharvanu che',now).map(got=>got.kind),['bring','task']);
// Days off, what someone else asked for, and everyday lines that used to become things to do.
for(const [text,from,until] of [['Diwali vacation 20 oct - 5 nov','2027-10-20','2027-11-05'],['kal chutti hai','2027-01-06','2027-01-06'],['15 thi 20 sudhi college band che','2027-01-15','2027-01-20'],['28 thi 2 sudhi raja che','2027-01-28','2027-02-02'],['kale thi 3 divas raja che','2027-01-06','2027-01-08'],['I am on leave from monday to wednesday','2027-01-11','2027-01-13'],['કાલે રજા છે','2027-01-06','2027-01-06']]){const got=parse(text,'2027-01-05T10:00');assert.deepEqual([got.kind,got.rest?.from,got.rest?.until],['rest',from,until],text)}
for(const text of ['kamvali ni kale raja che','Ravi ne kale raja che','kale raja levani che','leave for surat tomorrow','kale office javanu che','kale raja nathi'])assert.notEqual(parse(text,'2027-01-05T10:00').kind,'rest',text);
for(const [text,kind,title,day] of [['sir e kahyu ke kale test che','task','test','2027-01-06'],['papa e kahyu ke dudh lai aavje','bring','Dudh',null],['jio 299 nu recharge karyu 28 divas mate','spent','jio recharge',null],['jio recharge 28 divas nu karyu','bill','Jio recharge','2027-02-02'],['driving licence 12 march 2028 sudhi valid che','thing','Driving licence','2028-03-12'],['passport 2029 ma expire thase','thing','Passport','2029-01-01'],['1 kilo bateta 30 na lidha','spent','1 kilo bateta',null],['tameta 40 rupiya kilo','note','Tameta 40 rupiya kilo',null],['gas no bottle kal lagavyo','page','Gas no bottle kal lagavyo','2027-01-04'],['mara ma focus nathi rehto','page','Mara ma focus nathi rehto','2027-01-05'],['hu kale surat jav chu','trip','Surat','2027-01-06'],['aaj ka din bahut accha tha','good',null,null]]){const got=parse(text,'2027-01-05T10:00');assert.equal(got.kind,kind,text);if(title)assert.equal(got.title,title,text);if(day)assert.equal(got.day,day,text)}
// A period that began or ended, and its day. A period at school, a notice period and another person are never taken for it.
for(const [text,what,back] of [['mane period aavyu','began',0],['kale thi period chalu che','began',1],['2 divas pehla period aavya','began',2],['period puru thayu','ended',0],['my period started yesterday','began',1],['ગઈકાલે પિરિયડ આવ્યા','began',1],['मुझे आज पीरियड आया','began',0]]){const got=parse(text,now);assert.deepEqual([got.kind,got.cycle?.what,Math.round((Date.parse(now.slice(0,10))-Date.parse(got.day))/864e5)],['cycle',what,back],text)}
for(const text of ['4th period maths che','free period che','notice period chalu che','mummy ne period aavya','period ma pet dukhe che','masik fee 500 aapi'])assert.notEqual(parse(text,now).kind,'cycle',text);
// One day: what, which kind, and who spoke of it. What has a day, belongs to school or sounds like leaving for good is never a wish.
for(const [text,kind,title,told=''] of [['movie jovi che Interstellar','watch','Interstellar'],['goa javu che kyarek','go','Goa'],['guitar shikhvu che','learn','Guitar'],['want to read 1984','read','1984'],['Ramesh e kahyu ke Kantara saru movie che','watch','Kantara','Ramesh'],['Ravi told me to watch Dark','watch','Dark','Ravi'],['someday I want to write a book','do','Write a book'],['મારે ગિટાર શીખવું છે','learn','ગિટાર'],['कांतारा फ़िल्म देखनी है','watch','कांतारा']]){const got=parse(text,now);assert.deepEqual([got.kind,got.wish],['wish',{kind,title,told_by:told}],text)}
for(const text of ['bank javanu che','kale movie jovi che','physics vanchvu che','chapter 5 vanchvu che','I want to go home','one day I want to leave everyone','ek divas badha ne chhodi ne javu che','I want to die','cricket match jovi che','Rahul ne malva javu che'])assert.notEqual(parse(text,now).kind,'wish',text);
for(const [text,kind,amount] of [['shopping karyu 2000','spent','2000'],['ghar nu bhadu 9000 aavyu','came','9000']]){const got=parse(text,now);assert.deepEqual([got.kind,got.amount],[kind,amount],text)}
// A PIN is written nowhere, and money put away has left the hand.
for(const text of ['atm pin 4455 che','net banking no pin 4455 che','upi pin 123456'])assert.equal(parse(text,now).code,true,text);for(const text of ['pin code 395006','maru wifi password Jeel@123 che','SBI card 4500 bharva na che'])assert.ok(!parse(text,now).code,text);
assert.deepEqual([parse('mutual fund ma 10000 nakhya',now).kind,parse('mutual fund ma 10000 nakhya',now).amount],['spent','10000']);for(const text of ['focus nathi thatu','net nathi chaltu','chalyo 5 km','job mali gai!'])assert.equal(parse(text,now).kind,'page',text);
// A gift between homes: whose, which way, and for what.
for(const [text,name,way,amount,occasion=''] of [['Ramesh na lagan ma 2100 chandlo lakhavyo','Ramesh','gave','2100','Wedding'],['chandlo 501 kaka taraf thi aavyo','Kaka','got','501'],['mara lagan ma Ramesh kaka e 1100 aapya','Ramesh kaka','got','1100','Wedding'],["gave 2000 at Priya's wedding",'Priya','gave','2000','Wedding'],['got 2000 gift from Ramesh at our wedding','Ramesh','got','2000','Wedding'],['Ramesh ne 1100 chandlo aapyo','Ramesh','gave','1100'],['रमेश ने 1100 शगुन दिया','रमेश','got','1100'],['રમેશભાઈના લગ્નમાં 1100 ચાંદલો આપ્યો','રમેશભાઈ','gave','1100','Wedding']]){const got=parse(text,now);assert.equal(got.kind,'gift',text);assert.deepEqual(got.gift,{name,way,amount,occasion,day:'2027-01-05'},text);assert.ok(ready('gift',got))}
for(const text of ['Ramesh ne 500 aapya','lagan no kharcho 50000','wedding card 5000','birthday party 14 february','gift levani che 500'])assert.notEqual(parse(text,now).kind,'gift',text);
check('bp 130 85',{kind:'reading'});check('petrol 300 aaje',{kind:'spent',title:'petrol',amount:'300'});
// Something asked for, and how far it has come.
for(const [text,place,role,stage,day=null] of [['TCS ma internship mate apply karyu','TCS','Internship','sent'],['applied for internship at Google','Google','Internship','sent'],['apply to IIT Bombay by 20 january','IIT Bombay','','ready','2027-01-20'],['Infosys ma apply karvanu che 20 january sudhi','Infosys','','ready','2027-01-20'],['TCS ma select thai gayo','TCS','','yes'],['got an offer from Zoho','Zoho','','yes'],['Wipro e reject karyu','Wipro','','no'],['TCS में इंटर्नशिप के लिए आवेदन किया','TCS','इंटर्नशिप','sent'],['ઇન્ફોસિસમાં નોકરી માટે અરજી કરી','ઇન્ફોસિસ','નોકરી','sent']]){const got=parse(text,now);assert.equal(got.kind,'chance',text);assert.deepEqual(got.chance,{place,role,stage,day},text);assert.ok(ready('chance',got))}
for(const text of ['apply cream at night','raja mate apply karyu','apply for leave tomorrow','I was rejected and I feel sad','mari application reject thai','job mali gai','exam form bharvanu che','should I apply to TCS?'])assert.notEqual(parse(text,now).kind,'chance',text);
// How it was paid is not what it was for, money from the machine is not spent, and next week is a day.
for(const [text,title,amount] of [['card thi 500 no petrol','petrol','500'],['500 petrol by card','petrol','500'],['300 sabji cash','sabji','300']])check(text,{kind:'spent',title,amount});
check('atm mathi 2000 upadya',{kind:'page'});check('withdrew 2000 from atm',{kind:'page'});check('bike service 3 mahine karavvi',{kind:'thing',title:'bike service',day:'2027-04-05'});check('aavta adhvadiye mumbai jav chu',{kind:'task',title:'mumbai jav chu',day:'2027-01-12'});
for(const text of ['5 thi 7 vage class jav chu','kale bank javanu che','tomorrow is a holiday','30 thi 31 february goa javanu che','trip mate bag levani che','5 divas mate goli levani che'])assert.notEqual(parse(text,now).kind,'trip',text);
for(const [text,day] of [['exam 3 thi 10 february','2027-02-03']])check(text,{kind:'task',title:text,day});
// A month alone is its first day, unless it is only being planned or "may" is not a month.
check('driving licence renew karvanu che march ma',{title:'driving licence renew karvanu',day:'2027-03-01'});check('Passport expires march 2029',{kind:'thing',day:'2029-03-01'});check('પાસપોર્ટ માર્ચમાં રિન્યુ કરાવવો',{title:'પાસપોર્ટ રિન્યુ કરાવવો',day:'2027-03-01'});
for(const text of ['plan trip to Goa in may','I may call Ba','march past practice'])check(text,{day:null});
check('sir e 20 tarikh sudhi project submit karva kahyu',{day:'2027-01-20',title:'sir e project submit karva kahyu'});
// Money put in a hand is lent, unless it went to someone who sells something.
for(const [text,title,way] of [['Ravi ne 500 aapya','Ravi','lent'],['gave Ravi 500','Ravi','lent'],['रवि को 500 दिए','रवि','lent'],['Ravi pase thi 500 lidha','Ravi','took']])check(text,{kind:'debt',title,amount:'500',owed:{way,note:''}});
check('doodhwala ne 300 aapya',{kind:'spent',title:'doodhwala',amount:'300'});check('milkman ne 300 aapya',{kind:'spent',amount:'300'});check('Ba ne 2 goli aapi',{kind:'task'});check('Ravi e 500 pacha aapya',{owed:null});
for(const text of ["I can't sleep",'mane uundh nathi aavti','મને ઊંઘ નથી આવતી','मुझे नींद नहीं आ रही'])check(text,{kind:'page'});
check('idea: open a small library',{kind:'note'});
// How much there is and how fast it goes is a count that runs down. A plan to do something is not.
// A bill shared with friends: one's own part is spent, each other part is to come back, and the paise still add up.
for(const [text,thing,own,each,names] of [['pizza 800 Ravi ane Meet sathe vahechya','Pizza','266.68','266.66',['Ravi','Meet']],['split 900 dinner with Ravi and Meet','Dinner','300','300',['Ravi','Meet']],['1200 no pizza Ravi, Meet ane Jay sathe ardha ardha','Pizza','300','300',['Ravi','Meet','Jay']],['પિઝા ૮૦૦ રવિ અને મીત સાથે વહેંચ્યા','પિઝા','266.68','266.66',['રવિ','મીત']],['पिज़्ज़ा 900 रवि और मीत के साथ आधा आधा','पिज़्ज़ा','300','300',['रवि','मीत']]]){const [mine,...theirs]=several(text,now);assert.deepEqual([mine.kind,mine.title,mine.amount],['spent',thing,own],text);assert.deepEqual(theirs.map(one=>[one.kind,one.title,one.amount,one.owed.way,one.owed.note]),names.map(name=>['debt',name,each,'lent',thing]),text)}
for(const text of ['Ravi ane Meet sathe pizza 900 vahechyu','pizza 900 with Ravi and Meet split','pizza 900 half half Ravi ane Meet sathe','maine ravi aur meet ke saath 900 ka pizza share kiya'])assert.deepEqual(several(text,now).map(one=>one.kind+one.amount),['spent300','debt300','debt300'],text);
for(const text of ['movie with Ravi','meeting with Ravi at 5','call Ravi and Meet','gave Ravi 500'])assert.ok(!(several(text,now)||[]).some(one=>one.owed?.note),text);
assert.deepEqual([parse('fridge bought today warranty 2 years',now).kind,parse('fridge bought today warranty 2 years',now).title,parse('fridge bought today warranty 2 years',now).day.slice(0,4)-now.slice(0,4)],['thing','Fridge warranty',2]);
// A telephone number is kept where "Ravi no number shu che?" looks. An exam and the fear of it are two things.
assert.deepEqual([parse('ravi no number 98765 43210',now).kind,parse('ravi no number 98765 43210',now).place],['thing','9876543210']);
for(const text of ['kale exam che bov darr lage che','exam tomorrow and i am very nervous','કાલે પરીક્ષા છે, બહુ ડર લાગે છે','कल परीक्षा है बहुत डर लग रहा है'])assert.deepEqual(several(text,now).map(one=>one.kind),['task','page'],text);
for(const [text,kind] of [['petrol 500 nu','spent'],['car service last month karavi','page'],['aaje gharma koi nathi','page'],['aaje doctor e kahyu mithu ochhu khavu','page'],['mane 200 rupiya raste malya','came'],['bijli nu bill aavyu 1450','bill'],['car service karavvani che','task'],['diwali ni safai karvani che','task']])assert.equal(parse(text,now).kind,kind,text);
// Money that is wished for becomes a dream with its sum and its day. Money put aside is still put aside.
for(const [text,name,amount] of [['goa trip mate 15000 bhega karva che','goa trip','15000'],['save 50000 for laptop','laptop','50000'],['લેપટોપ માટે 40000 ભેગા કરવા છે','લેપટોપ','40000'],['mujhe laptop ke liye 40000 jama karne hai','laptop','40000'],['mare 30 divas ma 10000 bachavva che','Savings','10000']]){const got=parse(text,now);assert.deepEqual([got.kind,got.title,got.amount],['goal',name,amount],text)}
assert.ok(parse('mare 30 divas ma 10000 bachavva che',now).day);assert.equal(parse('goa trip mate 500 bachavya',now).kind,'dream');
for(const [text,kind] of [['ba ne dava aapi','page'],['ba ne dava aapvi che','task'],['aaje kaam nathi karvu','page'],['chavi table par muki','thing']])assert.equal(parse(text,now).kind,kind,text);
for(const text of ['maru budget 5000 che aa mahine','5000 ma mahino kadhvano che','mari pase 5000 che aa mahina sudhi','આ મહિનાનું બજેટ 5000','इस महीने का बजट 5000 है'])assert.deepEqual([parse(text,now).kind,parse(text,now).amount,parse(text,now).day.slice(0,7)],['budget','5000',now.slice(0,7)],text);
for(const text of ['mari pase 3000 che','budget meeting 5 vage','budget phone 5000'])assert.notEqual(parse(text,now).kind,'budget',text);
// The number after a medicine is its strength, and tiredness is not work to do.
for(const text of ['dolo 650 lidhi','aaje thakelo chu','aaje gas no bottle lagavyo'])assert.equal(parse(text,now).kind,'page',text);assert.equal(parse('shirt 650 lidhu',now).kind,'spent');
// What comes every day, with its price, and money sent to someone, which in Gujarati and Hindi differ by one small word.
for(const [text,name,usual,rate,monthly] of [['dudh roj 2 liter 60 rupiya','Dudh','2','60',false],['milk 2 litre daily at 60','Milk','2','60',false],['દૂધ રોજ ૧ લિટર ૬૪','દૂધ','1','64',false],['दूध रोज़ 2 लीटर 60 रुपये','दूध','2','60',false],['bai ne mahine 3000','Bai','1','3000',true],['maid 4000 per month','Maid','1','4000',true]]){const got=parse(text,now);assert.equal(got.kind,'comer',text);assert.deepEqual([got.comes.name,got.comes.usual,got.comes.rate,got.comes.monthly],[name,usual,rate,monthly],text)}
for(const [text,kind] of [['roj 2 liter pani pivu','habit'],['rent 8000 per month','bill'],['milk 2 litre 120','spent'],['pappa ne 5000 mokalya','spent'],['papa ko 5000 bheje','spent'],['papa ne 5000 bheje','came'],['mane pappa e 5000 mokalya','came'],['aaje bai nathi aavi','page']])assert.equal(parse(text,now).kind,kind,text);
for(const [text,title,lasts] of [['30 BP tablets, 2 a day','BP tablets',['30','2',1,'']],['30 BP ni goli, roj 2','BP ni goli',['30','2',1,'']],['30 ગોળી, રોજ 2','ગોળી',['30','2',1,'']],['30 गोलियाँ, रोज़ 2','गोलियाँ',['30','2',1,'']],['5 kg rice, 1 a week','Rice',['5','1',7,'kg']],['1 gas cylinder, 1 a month','Gas cylinder',['1','1',30,'']],['30 goli roj ek','Goli',['30','1',1,'']]]){check(text,{kind:'supply',title});const got=parse(text,now).lasts;assert.deepEqual([got.amount,got.used,got.every_days,got.unit],lasts,text)}
for(const text of ['30 pushups, 10 a day','milk 2 a day','read 30 pages, 2 a day','30 tablets','buy 2 kg rice','2 BP tablets, 30 a day'])check(text,{lasts:null});
// Several things in one breath are parted only when each has a name and a day of its own.
const parts=text=>several(text,now)?.map(got=>[got.kind,got.title,got.day,got.clock||got.amount||''].join('|').replace(/\|$/,''))||null;
for(const [text,want] of [
 ['Physics 12 feb, Maths 14 feb, Chemistry 16 feb',['task|Physics|2027-02-12','task|Maths|2027-02-14','task|Chemistry|2027-02-16']],
 ['Mid sem exam: Physics 12 feb 10 am, Maths 14 feb 10 am',['meeting|Physics, Mid sem exam|2027-02-12|10:00','meeting|Maths, Mid sem exam|2027-02-14|10:00']],
 ['EXAM SCHEDULE\n1. Physics - 12/02/2027 10:00 am\n2. Maths - 14/02/2027 2 pm',['meeting|Physics exam|2027-02-12|10:00','meeting|Maths exam|2027-02-14|14:00']],
 ['Exam\n12 feb\nPhysics\n14 feb\nMaths',['task|Physics Exam|2027-02-12','task|Maths Exam|2027-02-14']],['Physics, 12 feb, Maths, 14 feb',['task|Physics|2027-02-12','task|Maths|2027-02-14']],
 ['Subject | Date\nPhysics | 12 Feb\nMaths | 14 Feb',['task|Physics|2027-02-12','task|Maths|2027-02-14']],
 ['Fees: tuition 5 feb 2000, bus 10 feb 500',['bill|tuition Fees|2027-02-05|2000','bill|bus Fees|2027-02-10|500']],['light bill 1,450 15 jan; gas bill 900 20 jan',['bill|light bill|2027-01-15|1450','bill|gas bill|2027-01-20|900']],
 ['maths mon wed 9 am, physics tue thu 10 am',['class|maths|2027-01-06|09:00','class|physics|2027-01-07|10:00']],['ફિઝિક્સ 12 ફેબ્રુઆરી, ગણિત 14 ફેબ્રુઆરી',['task|ફિઝિક્સ|2027-02-12','task|ગણિત|2027-02-14']],['भौतिकी 12 फरवरी, गणित 14 फरवरी',['task|भौतिकी|2027-02-12','task|गणित|2027-02-14']],
 ['Riya birthday 4 march, Karan birthday 9 may',['birthday|Riya birthday|2027-03-04','birthday|Karan birthday|2027-05-09']]])assert.deepEqual(parts(text),want,text);
for(const text of ['milk, eggs, bread','maths monday, wednesday 10:30','meeting 10 jan, 5 pm','Dear parents, the meeting is on 5 jan, please come before 4 jan','On 5 jan, I met Ravi, on 6 jan I came home','Ba wants to die 5 feb, maths 6 feb'])assert.equal(parts(text),null,text);
// Nobody asks to be woken in the evening, unless they say so.
for(const text of ['wake me up at 5','mne 5 vagye uthadje','મને 5 વાગ્યે ઉઠાડજે','5 बजे उठाना','alarm 5 vagye','kal savare panch vagye uthvu che'])check(text,{kind:'reminder',day:'2027-01-06',clock:'05:00'});
check('kal savare vehla uthvu che',{clock:'06:00'});check('wake me at 4 pm',{clock:'16:00'});check('5 vagye parcel uthavvanu',{clock:'17:00'});
// The hour as it is said aloud, in every language.
for(const [text,clock] of [['tran vagye meeting','15:00'],['sade panch vagye meeting','17:30'],['સાડા પાંચ વાગ્યે મીટિંગ','17:30'],['सवा छह बजे मीटिंग','18:15'],['pona aath vagye savare meeting','07:45'],['dodh vagye lunch meeting','13:30'],['ढाई बजे मीटिंग','14:30'],['sade 5 vagye meeting','17:30']])check(text,{kind:'meeting',clock});
for(const [text,title,day] of [['pandar divas pachi doctor','doctor','2027-01-20'],['પંદર દિવસ પછી ડૉક્ટર','ડૉક્ટર','2027-01-20'],['दो हफ्ते बाद डेंटिस्ट','डेंटिस्ट','2027-01-19'],['dentist in two weeks','dentist','2027-01-19'],['after 3 months blood test','blood test','2027-04-05'],['semester exam 10 march thi sharu','semester exam sharu','2027-03-10'],['somvar thi gym','gym','2027-01-11'],['સોમવારથી જીમ','જીમ','2027-01-11']])check(text,{kind:'task',title,day});
for(const text of ['do dhokla banavva','be kilo bataka','one piece cover'])check(text,{kind:'task',title:text,day:null,clock:null});
check('mangal thi shukra 9 vagye office',{kind:'class',title:'office',clock:'09:00'});check('ravi ane guru 5 vagye aavse',{kind:'reminder',title:'ravi ane guru aavse'});
// Done, missed or gone: a line about the day.
for(const text of ['raat ni goli lidhi','ba ni dava lidhi','dava levanu bhuli gayo','light gai che','आज बिजली चली गई'])check(text,{kind:'page'});
check('light bill bharvanu che',{kind:'task'});check('dava levani che',{kind:'task'});check('had a great day with friends',{kind:'good'});
check('drink water every 2 hours',{kind:'habit'});check('kal ni flight 6:40 savare',{title:'flight',clock:'06:40'});check('passport expires 12 march 2028',{kind:'thing',title:'passport',day:'2028-03-12'});
assert.deepEqual([parse('dada no blood test sugar fasting 128',now).near.value,parse('dada no blood test sugar fasting 128',now).near.words],['128','before food']);assert.equal(parse('my sugar fasting 128',now).reading.value,'128');check('ravi 2000 aapi gayo',{kind:'came',title:'ravi',amount:'2000'});
// A day's small spending said in one breath, and money that came by hand.
assert.deepEqual(parts('shakbhaji 120 ane dudh 60'),['spent|shakbhaji||120','spent|dudh||60']);
assert.deepEqual(several('kale petrol 500, chai 20, momos 80',now).map(got=>[got.kind,got.title,got.day,got.amount]),[['spent','petrol','2027-01-04','500'],['spent','chai','2027-01-04','20'],['spent','momos','2027-01-04','80']]);
// Said in passing: money already gone, what a shop is owed, where the car stands, a bare hour for a meeting.
for(const [text,want] of [
  ['mobile recharge 28 divas nu karyu 299',{kind:'spent',title:'mobile recharge',amount:'299'}],['tuition fees 3000 bharai gai',{kind:'spent',title:'tuition fees',amount:'3000'}],['paying guest deposit 5000 aapyu',{kind:'spent',amount:'5000'}],['आज 200 का पेट्रोल डलवाया',{kind:'spent',title:'पेट्रोल',amount:'200'}],
  ['Ravi e 200 pacha aapya',{kind:'came',title:'Ravi',amount:'200'}],['doodhwala na 1400 baki che',{kind:'debt',title:'doodhwala',amount:'1400'}],['light bill 900 baki che',{kind:'bill',amount:'900'}],
  ['gadi B2 pillar 14 park kari',{kind:'thing',title:'gadi',place:'B2 pillar 14'}],['umbrella Riya pase che',{kind:'thing',title:'umbrella',place:'Riya pase'}],['gadi service ma che',{kind:'thing',title:'gadi'}],['exam bahu pase che',{kind:'task'}],['mari pase time che',{kind:'task'}],
  ['meeting kale 5',{kind:'meeting',day:'2027-01-06',clock:'17:00'}],['interview tomorrow 11 at Infosys',{kind:'meeting',clock:'11:00'}],['meeting with 5 people tomorrow',{clock:null}],
  ['bahu sardard che 2 divas thi',{kind:'ache'}],['Riya mari sathe gussa che',{kind:'page'}],['locker number 45',{kind:'note'}],['electricity reading 4521',{kind:'note'}],
  ['I have a headache since morning',{kind:'ache',clock:null}],['savar thi mathu dukhe che',{kind:'ache'}],['mummy ne miss karu chu',{kind:'page'}],['bank ma 12000 che',{kind:'note'}]
])check(text,want);
assert.ok(asks('mane yaad nathi gadi kya park kari'));
// Several things to do, said in one breath. The day is said once. A list of names or food is not a list of work.
for(const [text,want] of [
  ['kale bank javanu che ane dudh lavvanu che ane mummy ne phone karvo',['task|bank javanu|2027-01-06','task|dudh lavvanu|2027-01-06','task|mummy ne phone karvo|2027-01-06']],
  ['milk lavvu, kale 5 vage doctor, Riya ne phone karvo',['bring|Milk|','meeting|doctor|2027-01-06|17:00','task|Riya ne phone karvo|']],
  ['buy milk and bread, call mom at 6 and pay rent',['bring|Milk, Bread|','reminder|call mom|2027-01-05|18:00','task|pay rent|']],
  ['kal subah 7 baje uthna hai, doctor se milna hai 5 baje, dawai leni hai',['reminder|uthna|2027-01-06|07:00','meeting|doctor se milna|2027-01-06|17:00','task|dawai leni|2027-01-06']],
  ['dudh ane bread lavvana che, bank javanu che',['bring|Dudh, Bread|','task|bank javanu|']],
  ['મારે કાલે બેંક જવાનું છે, દૂધ લાવવાનું છે અને બાને ફોન કરવાનો છે',['task|બેંક જવાનું|2027-01-06','task|દૂધ લાવવાનું|2027-01-06','task|બાને ફોન કરવાનો|2027-01-06']],
  ['कल बैंक जाना है, दूध लाना है और माँ को फ़ोन करना है',['task|बैंक जाना|2027-01-06','task|दूध लाना|2027-01-06','task|माँ को फ़ोन करना|2027-01-06']],
  ['aaje doctor 5 vage ane kale exam 9 vage',['meeting|doctor|2027-01-05|17:00','meeting|exam|2027-01-06|09:00']]
])assert.deepEqual(parts(text)?.map(line=>line.replace(/\|$/,'')),want.map(line=>line.replace(/\|$/,'')),text);
for(const text of ['milk, bread, eggs','Riya ane Ba ne phone karvo','dal ane bhaat banavva','go to bank and come back','ask Ravi and Meera','read chapter 3 and 4','roj walk karvu ane pani pivu','aaje bank gayo ane dudh lavyo','tell Ba that I love her and miss her','get well soon and take care','jivvu nathi ane marvu che','dava lo ane aaram karo','meeting 5 ane 6 vage'])assert.equal(several(text,now),null,text);
for(const text of ['physics 45 ane maths 50','dal 2 ane roti 4'])assert.equal(several(text,now),null,text);
for(const [text,title,amount] of [['papa e 2000 mokalya','papa','2000'],['મમ્મીએ 500 મોકલ્યા','મમ્મી','500'],['mne 500 malya','malya','500'],['salary 25000 aavi','salary','25000']])check(text,{kind:'came',title,amount});
check('aaje 340 no kharcho thayo',{kind:'spent',title:'kharcho'});check('electricity bill last date 18 jan amount 2340',{title:'electricity bill',amount:'2340'});
check('group meeting wed 5pm library',{kind:'meeting',title:'group meeting library',day:'2027-01-06'});check('sat at the back',{kind:'task',day:null});check('sat 5pm movie',{day:'2027-01-09'});
check('renew library books every 2 weeks',{kind:'thing',days:14});check('clean room this weekend',{day:'2027-01-09'});check('parents visiting next weekend',{day:'2027-01-16'});check('kaal thi vahelu uthvu che',{kind:'reminder',day:'2027-01-06',clock:'06:00'});
for(const text of ['aaje navi book sharu kari','aaje sapnu aavyu ke hu udi rahyo hato','dawai li'])check(text,{kind:'page'});check('aabhar ba no',{kind:'good'});check('thank you card for Riya',{kind:'task'});
for(const text of ['goli divas ma 2 var','દવા દિવસમાં બે વાર','take tablets twice a day','આંખના ટીપાં નાખવાના દિવસમાં 3 વાર'])check(text,{kind:'reminder',repeats:'daily',clock:null});
for(const [text,title] of [['ગાડીનો વીમો 15 ફેબ્રુઆરીએ પૂરો થાય છે','ગાડીનો વીમો'],['गाड़ी का बीमा 15 फरवरी को खत्म हो रहा है','गाड़ी का बीमा'],['gaadi no insurance 15 feb e pate che','gaadi no insurance']])check(text,{kind:'thing',title,day:'2027-02-15'});
check('exam puri thay 15 march',{kind:'task'});check('મંગળવારથી શુક્રવાર 9 વાગ્યે ઑફિસ',{kind:'class',title:'ઑફિસ',clock:'09:00'});check('પેન્શન 12000 આવ્યું',{kind:'came',title:'પેન્શન',amount:'12000'});
check('mock test sunday 10 to 1',{day:'2027-01-10',clock:'10:00',minutes:180});check('aaje 4 lecture bunk karya',{kind:'page'});
for(const text of ['aa athvadiye shu che','આ અઠવાડિયે શું છે','इस हफ्ते क्या है',"what's due this week"])assert.deepEqual(toward(text,now),{view:'calendar'},text);assert.equal(toward('do I have anything on friday',now)?.day,'2027-01-08');check('mane yaad karav',{kind:'reminder',unnamed:true,clock:null});
// A weight, a grade and an hour with a point in them are not dates, and a point with a real month still is.
for(const text of ['cgpa 8.5','walk 3.5 km'])check(text,{day:null});check('exam 15.3',{day:'2027-03-15'});
for(const text of ['had dinner','mari tabiyat saari nathi','bp vadhi gayu che','had a dream about the sea'])check(text,{kind:'page'});for(const text of ['had to call the bank','dream catcher buy'])check(text,{kind:'task'});
check('bai ne 2000 aapya',{kind:'spent',title:'bai'});check('Ramabai ne 2000 aapya',{kind:'debt'});check('dmart 1450',{kind:'spent',title:'dmart'});check('movie 300 riya sathe',{kind:'spent',amount:'300'});check('lunch friends sathe 450',{kind:'spent',amount:'450'});
assert.equal(parse('sugar vadhare aave che 280',now).reading.value,'280');check('loose motion thaya',{kind:'ache'});check('voter id drawer ma che',{kind:'thing',title:'voter id'});check('start gym from monday',{title:'start gym',day:'2027-01-11'});
for(const [text,title] of [['ગેસ 950 નો આવ્યો','ગેસ'],['गैस 950 का आया','गैस'],['shirt 700 nu aavyu','shirt']])check(text,{kind:'spent',title,amount:text.match(/\d+/)[0]});
// A long silence is kept among the people, in any of the words for it.
for(const [text,title] of [['ghana divas thi kaka sathe vaat nathi thai','kaka'],['ઘણા દિવસથી કાકા સાથે વાત નથી થઈ','કાકા'],["I haven't talked to Nana in weeks",'Nana'],['mama se baat nahi hui','mama']])check(text,{kind:'person',name:title});
check('kaka sathe vaat karvi che',{kind:'task'});
for(const text of ['aaje kai kari sakyo nahi','bahu stress che exam nu','padhvanu man nathi thatu','aaje varsad che','mara paper saru gayu physics nu'])check(text,{kind:'page'});
check('chasma no number -2.5',{kind:'note',day:null});check('ba nu blood group O+',{kind:'kin'});check('maro blood group B+',{kind:'fact'});check('vajan 5 kilo ghatadvu che',{kind:'task',reading:null});
check('gym 1500 monthly',{kind:'bill',title:'gym',amount:'1500'});check('har mahine 2 kg chokha',{kind:'thing'});check('gas nu bill aavyu 950',{kind:'bill',title:'gas nu bill'});
check('meeting with sir at half past three',{title:'meeting with sir',clock:'15:30'});assert.equal(toward('mare kale shu che',now)?.day,'2027-01-06');assert.equal(toward('kale kai meeting che',now)?.day,'2027-01-06');
console.log('PASS capture box: money spent, bills, meetings, people, reminders, tasks, notes and care in English, Gujarati and Hindi');

// A share from another app is read on the device and never put where a server could see it.
(async()=>{
  const fs=require('node:fs'),source=fs.readFileSync('service-worker.js','utf8'),start=source.indexOf('async function receiveShare');
  const receive=new Function('Response',source.slice(start,source.indexOf('self.addEventListener("fetch"',start))+';return receiveShare')({redirect:(url,status)=>({url,status})});
  const share=parts=>receive({formData:async()=>new Map(Object.entries(parts))});
  const full=await share({title:'Fees',text:'Pay 500 & more #1',url:'https://example.com/?a=1'});
  assert.equal(full.status,303);const [path,words]=full.url.split('#share=');assert.equal(path,'/dashboard');assert.equal(decodeURIComponent(words),'Fees\nPay 500 & more #1\nhttps://example.com/?a=1');
  assert.equal((await share({title:'',text:'  '})).url,'/dashboard#share-again');
  assert.equal((await receive({formData:async()=>{throw Error('broken')}})).url,'/dashboard#share-again');
  // Treatment that comes several days a week, a medicine twice a day, a shop's day, and where things are.
{const at='2027-01-05T10:00',many=text=>several(text,at)?.map(g=>[g.kind,g.title,g.day,g.clock,g.repeats].join(' ')),one=text=>{const g=parse(text,at);return [g.kind,g.title,g.amount||g.clock||g.place||''].join(' | ')};
assert.deepEqual(many('dialysis mangal guru shani savare 7'),['reminder dialysis 2027-01-12 07:00 weekly','reminder dialysis 2027-01-07 07:00 weekly','reminder dialysis 2027-01-09 07:00 weekly']);
assert.deepEqual(many('insulin roj savare 8 vage ane sanje 8 vage'),['reminder insulin 2027-01-06 08:00 daily','reminder insulin 2027-01-05 20:00 daily']);
assert.equal(many('maths 8 to 9 and physics 10 to 11'),undefined);assert.equal(many('Ravi ne mangal 6 vage'),undefined);
for(const [text,want] of [['aaj no vakro 6500','came | vakro | 6500'],['magfali vechi 24000','came | magfali vechi | 24000'],['500 no note Riya ne aapyo','debt | Riya | 500'],['gave 200 to the maid','spent | maid | 200'],['chaavi drawer ma muki che','thing | chaavi | drawer ma'],['the file is in progress','task | file is in progress | '],['remind me tomorrow 7 to call mom','reminder | call mom | 19:00'],['Mahesh bhai no udhar 1200 baki che','debt | Mahesh bhai | 1200'],['pet ma bale che','ache | pet ma bale | '],['walk 30 min kari','page | walk 30 min kari | ']])assert.equal(one(text),want,text);}
{const one=text=>{const g=parse(text,'2027-01-05T10:00');return [g.kind,g.title,g.amount||''].join(' | ')};for(const [text,want] of [['Ravi e 200 aapya','came | Ravi | 200'],['200 rs Ravi e aapya','came | Ravi | 200'],['Ravi ne 200 aapya','debt | Ravi | 200'],['mara 300 Ravi pase che','debt | Ravi | 300'],['5 litre petrol 550','spent | petrol | 550'],['doodh 64 x 2','spent | doodh | 128'],['job mali gai','page | job mali gai | '],['mari height 170','note | mari height 170 | ']])assert.equal(one(text),want,text)}
// The last day of the month, a wedding day and what the scale showed.
{const at='2027-02-05T10:00',rent=parse('mahina na chhella divase rent 8000',at);assert.deepEqual([rent.kind,rent.title,rent.day,rent.repeats,rent.amount,rent.month_end],['bill','rent','2027-02-28','monthly','8000',true]);
 const day=parse('Mummy Papa ni anniversary 12 march',at);assert.deepEqual([day.kind,day.day,day.months],['thing','2027-03-12',12]);assert.notEqual(parse('anniversary gift 500',at).repeats,'yearly');
 assert.deepEqual(parse('72.5 kg',at).reading,{kind:'weight',value:'72.5',second:null,meal:''});assert.equal(parse('5 kg',at).reading,null);assert.equal(parse('rice 50 kg',at).reading,null)}
// A tablet by the part of the day is for every day, each part its own. Fetching it is done once.
{const at='2027-01-05T10:00',row=text=>(several(text,at)||[parse(text,at)]).map(got=>[got.kind,got.title,got.clock||got.amount,got.repeats].join('|'));
 assert.deepEqual(row('BP ni goli savare ane raate'),['reminder|BP ni goli|09:00|daily','reminder|BP ni goli|21:00|daily']);assert.deepEqual(row('દવા સવારે અને સાંજે'),['reminder|દવા|09:00|daily','reminder|દવા|18:00|daily']);
 assert.deepEqual(row('metformin 500 savare jamya pachi'),['reminder|metformin 500 jamya pachi|09:00|daily']);for(const text of ['dawa lavvi sanje','aaje raate goli levani'])assert.match(row(text)[0],/\|$/,text);
 // What was paid, in the order people say it.
 assert.deepEqual(row('chai 10 samosa 20'),['spent|chai|10|','spent|samosa|20|']);assert.deepEqual(row('chokha 5 kilo 300'),['spent|chokha 5 kilo|300|']);assert.deepEqual(row('bus ma 40 rupiya'),['spent|bus|40|']);assert.equal(row('pension aavyu 12000')[0].split('|')[0],'came');assert.match(row('room 204 floor 12')[0],/^task/);
 for(const text of ['bahu thak lage che','aaje mood saras che','yoga karyu aaje','aaje kai khadhu nathi','mummy na report aavi gaya','bhukh nathi lagti','light nathi','doctor e mithu ochhu khavanu kahyu'])assert.equal(parse(text,at).kind,'page',text);
 for(const text of ['homework haju nathi karyu','electrician ne bolavvo','dudh nathi','kale office javanu che'])assert.equal(parse(text,at).kind,'task',text)}
{const at='2027-01-05T10:00';for(const text of ["it's my birthday today",'took my pills','woke up at 6'])assert.equal(parse(text,at).kind,'page',text);assert.equal(parse('हर महीने की 5 तारीख को किराया 8000',at).title,'किराया')}
// Words as they fall: a month's own end, the reason said last, oneself among friends, a shared ride.
for(const [text,day,title] of [['june sudhi project puro karvano che','2027-06-30','project puro karvano'],['31 march sudhi tax bharvano che','2027-03-31','tax bharvano'],['end of february rent','2027-02-28','rent'],['june 15 exam','2027-06-15','exam'],['monday is a holiday','2027-01-11','Day off'],['ફેબ્રુઆરી સુધી ચોપડી','2027-02-28','ચોપડી']]){const got=parse(text,now);assert.equal(got.day,day,text);assert.equal(got.title,title,text);assert.equal(got.text,text)}
for(const [text,way] of [['ravi pase thi 200 lidha pizza na','took'],['ravi ne 200 aapya pizza na','lent']])assert.deepEqual([parse(text,now).kind,parse(text,now).amount,parse(text,now).owed],['debt','200',{way,note:'Pizza'}],text);
assert.equal(parse('mummy ne 500 dedha',now).owed.way,'lent');assert.equal(parse('200 auto ma Meet sathe',now).kind,'spent');
assert.deepEqual(several('rent 8000 ravi, meet ane hu vahechi laishu',now).map(one=>one.amount),['2666.68','2666.66','2666.66']);
for(const [text,kind,amount] of [['notes xerox 40','spent','40'],['mandir ma 51 chadhavya','spent','51'],['pension aavi gai 12000','came','12000']])assert.deepEqual([parse(text,now).kind,parse(text,now).amount],[kind,amount],text);
assert.equal(parse('kale 7 vagye utthadje',now).clock,'07:00');assert.equal(parse('motor bandh karvani yaad apavje 10 minute ma',now).title,'motor bandh karvani');
for(const [text,subject,title,got,out] of [['maths ma 38/50 aavya','maths','','38','50'],['25 marks out of 30 in physics','physics','','25','30'],['physics internal 24/30','physics','Internal','24','30'],['sem 3 sgpa 8.2','SGPA','Sem 3','8.2','10'],['maths ma 50 mathi 38 aavya','maths','','38','50'],['ગણિતમાં ૩૮/૫૦ આવ્યા','ગણિત','','38','50'],['गणित में 50 में से 38 आए','गणित','','38','50'],['12th ma 84 percent aavya','12th','','84','100']]){const seen=parse(text,now);assert.equal(seen.kind,'result',text);assert.deepEqual(seen.marks,{subject,title,got,out},text)}
for(const text of ['physics exam 5/12','submit assignment 20/01','bp 120/130','india 180/200 match','doctor 12/15 5 vage','phone 84 percent','class 5/20','attendance 15/20'])assert.notEqual(parse(text,now).kind,'result',text);
console.log('PASS sharing from another app stays on the device');
})().catch(error=>{console.error(error);process.exitCode=1});
// What is seen in someone at home is theirs. What cannot wait still brings 112 first.
for(const [text,name,kind,what] of [['dadi ne sugar 180 aavyu','Dadi','sugar','180'],['papa nu bp 150/95 che','Papa','pressure','150'],['papa ni blood group O+ che','Papa','blood','O+'],['mara dikra nu vajan 12 kilo','Dikro','weight','12'],['mara dadi ne sugar che','Dadi','conditions','Sugar'],['ba ne penicillin ni allergy che','Ba','allergies','Penicillin'],['દાદીને સુગર 180 આવ્યું','દાદી','sugar','180'],['दादी को शुगर 180','दादी','sugar','180'],['Ravi bhai nu bp 130/80','Ravi Bhai','pressure','130'],['baby ne rasi apavi','Baby','rasi',''],['baby no janam 12 march 2026','Baby','born','2026-03-12'],['mummy ne 2 divas thi tav che','Mummy','ache','Tav'],['child ne 102 tav che','Child','temperature','102']]){const {near,kind:as}=parse(text,now);assert.deepEqual([as,near.name,near.kind,near.value||near.words||near.born||''],['kin',name,kind,what],text)}
for(const text of ['papa ne chest pain che','papa ne chhati ma dukhe che']){const got=parse(text,now);assert.ok(got.urgent&&got.kind!=='kin',text)}
for(const text of ['mummy ne 9 vage goli aapvani che','bhai ne 2000 aapya','papa no phone aavyo','baby ne rasi apavvani che 15 tarikhe','mane tav che','bp 130/80'])assert.notEqual(parse(text,now).kind,'kin',text);
// A price, wages given early, the weather, a quarrel and a date long gone.
for(const [text,kind,amount=null] of [['kamvali ne 500 upad aapyo','spent',500],['ek kilo tameta 40 rupiya','spent',40],['ghare jhagdo thay che roj','page'],['aaje thandi bov che','page'],['dadi ni umar 78 che','note'],['mara lagan ni tarikh 12 feb 2015','note']]){const got=parse(text,now);assert.equal(got.kind,kind,text);if(amount)assert.equal(Number(got.amount),amount,text)}
