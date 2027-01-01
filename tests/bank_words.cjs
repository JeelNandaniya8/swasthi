const assert=require('assert'),{read}=require('../bank-words.js'),{parse,several,ready,asks}=require('../capture.js'),today='2027-01-01';
// Written by hand after the shapes Indian banks use. No real person's message is here.
for(const [text,kind,amount,title,day] of [
  ['Rs.250.00 debited from A/c XX1234 on 01-01-27 to VPA ramesh@okaxis RAMESH TEA STALL. UPI Ref 700112345678. Not you? Call 18002586161 -HDFC Bank','spent','250','Ramesh Tea Stall','2027-01-01'],
  ['Dear UPI user A/C X1234 debited by 120.0 on date 01Jan27 trf to KIRAN STORES Refno 700112345679. If not u? call 1800111109. -SBI','spent','120','Kiran Stores','2027-01-01'],
  ['ICICI Bank Acct XX123 debited for Rs 1,300.00 on 31-Dec-26; JIO PREPAID credited. UPI:700112345680. Call 18002662 for dispute. SMS BLOCK 123 to 9215676766.','spent','1300','Jio Prepaid','2026-12-31'],
  ['Rs.5000.00 credited to HDFC Bank A/c XX1234 on 31-12-26 from VPA nita.patel@oksbi (UPI 700112345681)','came','5000','Nita Patel','2026-12-31'],
  ['Your A/C XXXXX1234 is credited by Rs.25000 on 01Jan27 by NEFT from ACME LTD. Avl Bal Rs.31,200.50 -SBI','came','25000','Acme Ltd','2027-01-01'],
  ['INR 899.00 spent using ICICI Bank Card XX9001 on 01-Jan-27 on AMAZON PAY IN. Avl Limit: INR 41,101.00. If not you, call 1800 2662.','spent','899','Amazon Pay In','2027-01-01'],
  ['Sent Rs.60.00\nFrom HDFC Bank A/C *1234\nTo MILK DAIRY\nOn 01/01/27\nRef 700112345682\nNot You?\nCall 18002586161','spent','60','Milk Dairy','2027-01-01'],
  ['Rs.2000 withdrawn from A/c XX1234 at ATM on 30-12-26. Avl bal Rs.8,000','spent','2000',null,'2026-12-30'],
  ['Avl Bal Rs.8,000. A/c XX1234 debited Rs.75 on 30-12-26 to Chemist Shop. UPI Ref 700112345683','spent','75','Chemist Shop','2026-12-30'],
]){const got=read(text,today);assert.ok(got,text);assert.deepEqual([got.kind,String(Number(got.amount)),got.day],[kind,amount,day],text);if(title)assert.equal(got.title,title,text);assert.doesNotMatch(got.title,/\d{3}/,text);
  const one=parse(text,today+'T16:00');assert.deepEqual([one.kind,one.amount,one.day,one.title],[kind,got.amount,day,got.title]);assert.ok(ready(kind,one));assert.ok(!asks(text),'The bank asks "Not you?", the person does not');assert.equal(several(text,today+'T16:00'),null,'One message is one thing')}
// A secret code is never kept, by any name.
for(const text of ['482913 is your OTP for txn of Rs 2,500.00 at FLIPKART on card XX9001. Do not share with anyone.','Your one-time password is 48291. It is valid for 10 minutes.','Use verification code 771204 to sign in to your account.']){assert.deepEqual(read(text,today),{code:true},text);const one=parse(text,today+'T16:00');for(const kind of ['task','note','spent','page','thing'])assert.ok(!ready(kind,one),kind)}
// Money that has not moved, and everything a person writes, is left alone.
for(const text of ['Rs 500 will be debited from A/c XX1234 on 05-01-27 for your SIP mandate','Your electricity bill of Rs 1,240 is due on 10-01-27. Pay now at torrentpower.com','You are eligible for a loan of Rs 5,00,000. Apply now. A/c XX1234','Payment of Rs 300 to A/c XX1234 failed. UPI Ref 70011','paid 250 to Ramesh from the bank account today','spent 40 on tea','Riya ne 500 aapya upi thi','change the otp settings on my phone tomorrow','ask the bank about my card on 5 January 2027'])assert.equal(read(text,today),null,text);
assert.equal(read('Rs.50 debited from A/c XX1234 on 05-01-28 to TEA. UPI Ref 1','2027-01-01').day,null,'A day that has not come is not believed');
console.log('Bank messages: who, how much and which day; secret codes refused');
