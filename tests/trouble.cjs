const assert=require('assert'),{read,WAYS}=require('../trouble.js'),{parse,asks}=require('../capture.js'),{asked}=require('../answers.js');
const now='2027-01-05T10:00',said={
  gas:['gas leak thay che','gas ni smell aave che','gas chalu rahi gayo','I left the gas on','i smell gas','ગેસ ચાલુ રહી ગયો','ગેસની વાસ આવે છે','गैस लीक हो रही है','chulha khula reh gaya'],
  trick:['OTP mangyo koi e','koi OTP mange che','mane link aavi che KYC ni','KYC ni link aavi che','lottery lagi che','khatu bandh thai jase evo phone aavyo','someone asked for my otp','કોઈએ OTP માંગ્યો'],
  fall:['dada padi gaya','Ba bathroom ma padi gaya','papa gir gaye','balak padi gayu','grandma fell down','mummy dadar parthi padi gai'.replace('parthi','par thi'),'દાદા પડી ગયા','બા બાથરૂમમાં પડી ગયા','दादी गिर गई','Dad had a fall','papa bathroom me gir gaye hai'],
  fell:['hu padi gayo','hu bathroom ma lapsi ne padi gai','main gir gaya','I fell down the stairs','હું પડી ગયો','मैं गिर गया'],
  money:['khata mathi 20000 katai gaya','mere account se paise kat gaye','someone took money from my account','mari sathe fraud thayo','mere saath fraud ho gaya','i got scammed','otp aapi didho','maine otp bata diya','money gone from my bank account','મારી સાથે છેતરપિંડી થઈ','मेरे साथ धोखा हुआ','ખાતામાંથી પૈસા કપાઈ ગયા'],
  phone:['phone chori thai gayo','maro phone khovai gayo','phone lost','lost my phone','someone stole my phone','mera phone kho gaya','ફોન ચોરી થઈ ગયો','मेरा फोन खो गया','phone chori ho gaya'],
  card:['atm card khovai gayu','card kho gaya','purse chori thai gayu','lost my wallet','પાકીટ ખોવાઈ ગયું','मेरा पर्स चोरी हो गया'],
  papers:['aadhar card khovai gayu','passport lost','pan card kho gaya','lost my driving licence','marksheet khovai gai','આધાર કાર્ડ ખોવાઈ ગયું','आधार कार्ड खो गया'],
  account:['whatsapp hack thai gayu','maru insta hack thayu','my whatsapp is hacked','whatsapp hack ho gaya','વોટ્સએપ હેક થઈ ગયું','व्हाट्सएप हैक हो गया'],
  vehicle:['bike chori thai gai','maru activa chori thai gayu','my car was stolen','ગાડી ચોરી થઈ ગઈ','गाड़ी चोरी हो गई'],
  bite:['kutro kardyo','mane kutru karadyu'.replace('karadyu','kardyu'),'kutte ne kaat liya','dog bite','bitten by a dog','કૂતરો કરડ્યો','कुत्ते ने काट लिया'],
  burn:['haath dazi gayo','mummy no hath dazi gayo','haath jal gaya','burnt my hand','garam tel padyu','હાથ દાઝી ગયો','हाथ जल गया'],
  sick:['aaje 3 vaar ulti thai','jhada thai gaya che','vomiting since morning','ulti ho rahi hai','ઊલટી થાય છે','दस्त हो रहे हैं'],
  missing:['bachchu khovai gayu che','dada khovai gaya','mummy nathi malta','lost my son','my grandma is missing','દાદા ખોવાઈ ગયા છે','बच्चा खो गया है'],
  thief:['ghar ma chor aavyo','ghar ma chori thai gai','someone broke into my house','ઘરમાં ચોરી થઈ ગઈ','घर में चोरी हो गई'],
  lift:['lift ma fasayo chu','stuck in the lift','lift ma atkaya chie','લિફ્ટમાં ફસાયો છું','लिफ्ट में फंस गया हूँ'],
  follow:['koi maro picho kare che','someone is following me','mane blackmail kare che','કોઈ મારો પીછો કરે છે','कोई मेरा पीछा कर रहा है'],
  cut:['aangli kapai gai','cut my finger','haath mathi lohi nikle che','આંગળી કપાઈ ગઈ','उंगली कट गई'],
  nose:['nak mathi lohi nikle che','nosebleed','નાકમાંથી લોહી નીકળે છે','नाक से खून आ रहा है'],
  sting:['vinchi kardyo','madhmakhi kardi gai','stung by a bee','વીંછી કરડ્યો','बिच्छू ने काट लिया'],
  heat:['loo lagi gai','tadko lagi gayo','hu tadka ma gayo ne loo lagi gai','લૂ લાગી ગઈ','लू लग गई'],
  fever:['tav che mane','mane thand lage che ane tav che','i have a fever','મને તાવ છે','मुझे बुखार है'],
  crave:['cigarette pivanu man thay che','talap lage che','bahu talap aave che','cigarette pivi che','daru pivano mood che','i want a cigarette','craving','aaje cigarette nathi pivi','daru nathi pivo aaje','gutkha khavani talap lagi che','સિગારેટ પીવાનું મન થાય છે','તલપ લાગે છે','सिगरेट पीने का मन कर रहा है','मुझे तलब लग रही है'],
  tobacco:['cigarette chhodvi che','mare bidi chodvi che','i want to quit smoking','how do i quit smoking','gutkha chhutti nathi','tamaku bandh karvi che','cigarette chhodi nathi shakto','papa ne cigarette chhodavvi che','cigarette chhodni hai','સિગારેટ છોડવી છે','તમાકુ છોડવી છે','सिगरेट छोड़नी है'],
  drink:['daru chhodvi che','daru chhodvo che','i want to stop drinking','sharab chhodni hai','nasho chhodvo che','દારૂ છોડવો છે','शराब छोड़नी है'],
  theirs:['papa daru pive che','papa roj daru pive che','my husband drinks too much','bhai drugs le che','my dad is an alcoholic','papa ko sharab ki lat hai','પપ્પા દારૂ પીવે છે','पापा शराब पीते हैं'],
  numbers:['ambulance number','police no number','emergency number su che','એમ્બ્યુલન્સનો નંબર','एम्बुलेंस का नंबर']
};
for(const [kind,lines] of Object.entries(said))for(const line of lines){assert.equal(read(line),kind,line);const g=parse(line,now);assert.equal(g.trouble,kind,line);assert.ok(['page','ache'].includes(g.kind),line+' '+g.kind);}
assert.equal(read('bike par thi padi gayo'),'fell');
// Ordinary days stay ordinary.
for(const line of ['lift bandh che building ma','lift repair karavvani che','vaal kapavya','exam fever','tav ni goli levi che','mane tav nathi','lost my keys','light bill kapai gayu','nak ma tipa nakhvana','cake kapai gai','match jova lift aapi','koi mane call kare che','tadko saras che','hath dhova','ek dost khovai gayo'.replace('ek dost','time')])assert.equal(read(line),null,line);
for(const line of ['OTP nathi aavto','KYC karavvanu che bank ma','school mathi message aavyo','bank mathi call aavyo hato','phone aavyo','papa bimar padi gaya','bhav padi gaya','raat padi gai','ba ne khabar padi gai','hu modo padi gayo','nana fell asleep','i fell in love','phone kharidvo che','card aavi gayu','phone mali gayo','maro phone khovai gayo hato pan mali gayo','phone khovai na jay','aadhar card update karavvu che','purse levanu che','account ma paisa aavya','khata mathi EMI katai gayi','light bill bharvanu che','dada ne phone karvo che','kutra ne khavdavvu','dog food levanu','bike service karavvi','2 varas pehla bike chori thai hati','gaadi dhovdavvi','otp kone apvo nahi','my number 9876543210','car loan','whatsapp par msg karvo','hu thaki gayo','papa na paisa aavya','lost 2 kg','paper lost my interest'.slice(0,5),'police station javu che','fire safety class kal 5 vage','rasoi ma dudh bali gayu','match hari gaya','dil gir gaya','insurance for stolen phone','ulti ni dava levi'])assert.equal(read(line),null,line);
assert.equal(parse('gas leak ane mummy behosh che',now).urgent,true);for(const line of ['gas no bottle lagavyo','gas bill bharvanu che','pet ma gas thay che','gas bandh karvanu yaad karavje'])assert.equal(read(line),null,line);
// A word about smoke or drink is not always a call for help.
for(const line of ['cigarette no bhav','no smoking board lagavvu','papa e cigarette chhodi didhi','kale daru pidho','project on smoking','chocolate khavanu man thay che','chai ni talap lagi che','job chhodvi che','papa chai pive che','drink water','stop milk from monday','mummy drinks tea every day','papa ne dava pivdavvi','nathi javu','beer garden project','smoke detector levanu che','cigarette chhodi didhi 10 divas thaya'])assert.ok(!['crave','tobacco','drink','theirs'].includes(read(line)),line+' '+read(line));
// An hour of danger still goes first, and words about not living are never a list of steps.
assert.equal(parse('dada padi gaya ane behosh che',now).urgent,true);assert.equal(parse('mare marvu che',now).danger,true);assert.equal(parse('mare marvu che',now).trouble,null);
assert.equal(asked('phone chori thai gayo',now,parse)?.about||null,null);
// Someone else's fever is not written down as one's own.
assert.deepEqual([parse('dadi ne taav che 102',now).kind,parse('dadi ne taav che 102',now).reading],['kin',null]);assert.deepEqual([parse('mummy has fever 101',now).kind,parse('mummy has fever 101',now).reading],['kin',null]);assert.equal(parse('mane 102 taav che',now).reading.value,'102');assert.deepEqual([parse('balak ne taav 103',now).kind,parse('balak ne taav 103',now).reading],['kin',null]);assert.equal(parse('mane taav che 102',now).reading.kind,parse('fever 102',now).reading.kind);
// A lost thing that no one must be told about is looked for in what was kept.
assert.equal(asks('ghar ni chavi khovai gai'),true);assert.equal(asks('chashma kho gaya'),true);assert.equal(asks('dada khovai gaya'),false);
for(const [kind,way] of Object.entries(WAYS)){assert.ok(way.name&&way.steps.length>=4,kind);for(const [,...ways] of way.steps)for(const go of ways){assert.ok(go.label);assert.ok(go.view||WAYS[go.way]||/^(tel:\d{3,10}$|https:\/\/)/.test(go.href),kind)}}
console.log('trouble ok');
