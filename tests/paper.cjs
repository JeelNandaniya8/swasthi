const assert=require('node:assert/strict'),{thing,whole,PARTS}=require('../paper.js');
const item=(kind,more={})=>({kind,title:'Electricity',day:null,until:null,time:null,amount:null,out_of:null,quantity:null,weekdays:[],sure:true,...more});
const g=(kind,more)=>thing(item(kind,more));
assert.deepEqual([g('bill',{day:'2027-01-12',amount:'1240'}).kind,g('bill',{day:'2027-01-12',amount:'1240'}).amount],['bill','1240']);
// A day without an hour is something to do on that day, never an appointment at an invented hour.
assert.equal(g('event',{day:'2027-02-12'}).kind,'task');assert.deepEqual([g('event',{day:'2027-02-12',time:'19:00'}).kind,g('event',{day:'2027-02-12',time:'19:00'}).clock],['meeting','19:00']);
assert.deepEqual(g('ticket',{day:'2027-01-20',time:'06:10'}).trip,{first:'2027-01-20',last:'2027-01-20',clock:'06:10'});assert.deepEqual(g('bring',{title:'Milk',quantity:'2 litre'}).bring,[{name:'Milk',amount:'2 litre'}]);
assert.deepEqual(g('class',{weekdays:[0,2],time:'09:00'}).meets,[0,2]);assert.deepEqual(g('result',{amount:'38',out_of:'50'}).marks,{title:'',got:'38',out:'50'});
// What is not whole cannot be kept.
for(const bad of [item('bill',{amount:'5'}),item('spent'),item('ticket'),item('class',{weekdays:[1]}),item('thing'),item('result',{amount:'60',out_of:'50'}),item('task',{title:'  '})])assert.equal(whole(bad),false,bad.kind);
for(const good of [item('bill',{day:'2027-01-12'}),item('spent',{amount:'20'}),item('task'),item('event'),item('result',{amount:'38',out_of:'50'})])assert.equal(whole(good),true,good.kind);
for(const kind of ['bill','event','exam','ticket','spent','bring','task','class','thing','result'])assert.ok(PARTS[kind].length,kind);
console.log('PASS paper: each kind of paper lands in its place, and nothing unfinished is kept');
