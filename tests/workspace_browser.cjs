// Exercise the real pages in Chromium with owned, local fixture responses only.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve('.'),base='http://localhost:8765';
const original={id:1,role:'user',content:'Search',created_at:'2026-09-19T08:00:00Z',attachments:[],ai_mode:'normal'};
const answer={id:2,role:'assistant',content:'Search <script>not executable</script> ગુજરાતી',created_at:original.created_at,source_pages:[],memory_labels:['Requested classroom for this reply','Search']};
const task={id:1,title:'Search',details:'Saved user writing',priority:'high',completed:false,due_at:null};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 try{
  for(const width of [1280,768,390,360,320]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<=390,isMobile:width<=390,serviceWorkers:'block'}),page=await context.newPage(),errors=[],requests=[];
   let chatProfilePending=false,historyWhileProfilePending=false,profileFields=[],planSaves=0,replanSaves=0,classroomAdds=0,classroomConnected=true,careSaves=[],careEdits=[],sharedStatus="pending",classroomExplains=0,classroomSchedules=0,ocrReads=0;
   const examDay=days=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date(Date.now()+days*864e5)),examStops=[{id:71,title:'Recall: Algebra of reactions',due_at:examDay(-3)+'T12:30:00Z',completed:true},{id:72,title:'Recall: Salts',due_at:examDay(-2)+'T12:30:00Z',completed:false},{id:73,title:'Practice: Salts',due_at:examDay(3)+'T12:30:00Z',completed:false}];
   let inlineSaved=null,inlineJobs=[],cardCorrections=0,conversationCreateGate=null;
   let fixtureNote={id:3,title:'Search',content:'Search',updated_at:original.created_at,version:1};
   let chatPlanSaves=0,actionSaves=0,inlineGenerations=0,inlineSubmits=0,contextPrefs={tasks:false,reminders:false,classroom:false};
   let dishes=[],supplies=[],needs=[],moons=[],hopes=[],kin=[],kinNotes=[],walked=[],lamps=[],hung=[],comers=[],results=[],trips=[],chances=[],presents=[],fridge=false,lived=[{id:1,kind:'broke',words:'',cost:null,km:null,day:'2027-01-03'}];
   let language='en',familyLit=false,focus=null,failMindmaps=!process.env.SAATHI_UI_REVIEW,searches=0,fixtureTasks=[{...task}],failClassroomExplain=false,classroomSyncs=0,classroomSelections=0,failClassroomSync=false,classroomError=null,classroomConnects=0;
   const chatPlan={kind:'plan',title:'DNA recall',text:'Two sessions',items:[{kind:'task',title:'DNA Day 1',text:'Recall\nDuration: 15 minutes',duration_minutes:15,at:'2026-10-17T12:30:00Z'},{kind:'task',title:'DNA Day 2',text:'Practice\nDuration: 15 minutes',duration_minutes:15,at:'2026-10-18T12:30:00Z'}]};
   const user=()=>({id:1,name:'Search',username:'fixture',email:'fixture@example.test',plan:'free',timezone:'Asia/Kolkata',language});
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());if(url.origin!==base)return route.abort();
    const pathname=url.pathname;requests.push(pathname);
    if(pathname==='/dashboard-mindmaps.js'&&failMindmaps){failMindmaps=false;return route.abort()}
    if(/^\/api\/classroom\/files\/[a-f0-9-]+\/download$/.test(pathname))return route.fulfill({
     status:200,contentType:'application/pdf',headers:{'X-Saathi-File-Name':'Synthetic.pdf','X-Saathi-File-Modified':'1000','Cache-Control':'private, no-store'},body:'%PDF-1.4\nSynthetic'
    });
    if(pathname.startsWith('/api/')){
     let data={},status=200;const method=route.request().method(),body=()=>route.request().postDataJSON();if(pathname==='/api/conversations'&&method==='POST')assert.ok(route.request().headers()['x-csrf-token'],'New chat waits for session readiness');
     if(pathname==='/api/me'&&new URL(page.url()).pathname==='/chat'){chatProfilePending=true;await new Promise(resolve=>setTimeout(resolve,350));chatProfilePending=false}
     if(pathname==='/api/conversations/7/messages'){if(chatProfilePending)historyWhileProfilePending=true;await new Promise(resolve=>setTimeout(resolve,850))}
     if(pathname==='/api/mock-tests/generate'){inlineGenerations++;if(inlineGenerations===1){status=503;data={error:'Fixture creation failed'}}else data={test:{id:53,topic:body().topic,expires_at:new Date(Date.now()+900000).toISOString(),questions:Array.from({length:body().question_count},(_,i)=>({id:i+1,question:'Fixture question '+(i+1),options:Object.fromEntries(['A','B','C','D'].map(letter=>[letter,'Choice '+letter+' '+(i+1)]))}))}};assert.ok(body().job_id);const {job_id,...input}=body();inlineJobs.unshift({id:job_id,kind:'mock',request:input,status:status===503?'failed':'ready',result_id:status===503?null:53,error:status===503?'Fixture creation failed':null});if(data.test)inlineSaved=data.test}
     else if(/^\/api\/conversations\/\d+\/cancel$/.test(pathname)){assert.ok(body().request_id);data={cancelled:true}}
     else if(pathname==='/api/study-allowance')data={allowance:{kind:url.searchParams.get('kind'),remaining:2,reset_local:'2026-10-15, 05:30 AM · Asia/Kolkata'}};
     else if(pathname==='/api/study-jobs')data={jobs:inlineJobs.filter(job=>job.kind===url.searchParams.get('kind'))};
     else if(pathname==='/api/mock-tests/53')data={test:inlineSaved,...(inlineSubmits?{result:{attempt:{score:1,total_questions:5},review:[]}}:{})};
     else if(pathname==='/api/mock-tests/53/submit'){inlineSubmits++;assert.equal(body().answers['1'],'A');data={attempt:{score:1,total_questions:5},review:[{id:1,question:'Fixture question 1',user_answer:'A',correct_answer:'A',explanation:'Literal <script>unsafe</script> explanation'}]}}
     else if(pathname==='/api/mindmaps/generate')data={mindmap:{id:62,topic:body().topic,data:{summary:'Saved map summary',root:{label:'Chat map root',desc:'Topic-specific explanation',children:[{label:'Chat map branch',desc:'Actual detail <script>unsafe</script>',children:[]}]}}}};
     else if(pathname==='/api/chat-context'){if(method==='PATCH')contextPrefs=body();data={permissions:contextPrefs}}
     else if(pathname==='/api/chat-actions/992'){if(method==='POST'){assert.equal(body().automatic,undefined);assert.equal(body().confirmed,true);chatPlanSaves++}data=chatPlanSaves?{saved:true,receipt:{kind:'plan',resource_id:10,resource_ids:[10,11]},resource:{count:2,items:chatPlan.items.map((item,index)=>({id:10+index,title:item.title,due_at:item.at,completed:false}))},content:'Study plan saved to Planner.\n<SAATHI_ACTION>'+JSON.stringify(chatPlan)+'</SAATHI_ACTION>'}:{saved:false,action:chatPlan}}
     else if(pathname==='/api/chat-actions/999'){if(method==='POST'){assert.equal(body().confirmed,true);assert.equal(body().action.title,'Edited chat task');actionSaves++;data={saved:true,receipt:{kind:'task',resource_id:9}}}else data=actionSaves?{saved:true,receipt:{kind:'task',resource_id:9}}:{saved:false,action:{kind:'task',title:'Chat task',text:'User requested details',at:null,priority:'medium',recurrence:'once'}}}
     else if(pathname==='/api/me')data={user:user(),csrf_token:'fixture',chat_modes:[{id:'normal',label:'Normal',description:'A balanced everyday reply'},{id:'quiz',label:'Quiz',description:'Practice questions'}],chat_attachments:{enabled:true,per_message:3,max_bytes:8388608,total_max_bytes:8388608,remaining_today:5}};
     else if(pathname==='/api/preferences'){language=body().language;data={user:user()}}
     else if(pathname==='/api/workspace/preferences')data={preferences:{onboarding_done:true,timezone:'Asia/Kolkata',language,notification_mode:'immediate',quiet_enabled:false,celebrations:false}};
     else if(pathname==='/api/family/light')familyLit=route.request().method()==='PUT';
     else if(pathname==='/api/workspace/today')data={tasks:fixtureTasks.filter(item=>!item.completed),revision_due:2,recent_chat:{id:7,title:'Search'},next_exam:{id:4,title:'Owned upcoming exam',days_left:2},open_tasks:3,family:{people:1,mine:familyLit,lit:0,thoughts:0,asked:0},people:[{id:1,name:'Ba',days:12,due:false,birthday:false,phone:'+919800000000'},{id:2,name:'Riya',days:2,due:false,birthday:false,phone:''}],money:{today_left:'228',over:false,short:'0'},stars:[{id:21,today:true},{id:22,today:false}],day:[{kind:'task',id:1,title:'Timed fixture',at:new Date(Date.now()+19800000).toISOString().slice(0,10)+'T23:50:00+05:30'}]};
     else if(pathname==='/api/overview')data={pending_tasks:1,conversations:1,active_reminders:0,active_memories:0};
     else if(pathname==='/api/memories')data={memories:[]};
     else if(pathname==='/api/week/year'){const back=Number(url.searchParams.get('back')||0);data=back?{back,earlier:true,start:'2025-02-01',days:365,name:'',months:{},marks:[]}:{back,earlier:true,start:'2026-02-01',days:365,name:'Ba',months:{'2026-10':{count:31,talks:5,good:'The evening walk with a deliberately long description of everything that was seen'},'2026-11':{count:1,talks:1,good:''}},marks:Array.from({length:200},(_,n)=>[(n*37)%365,n%5,1+n%6])}}
     else if(pathname==='/api/week'){const back=Number(url.searchParams.get('back')||0);data=back?{start:'2026-12-23',end:'2026-12-29',back,earlier:true,stars:[]}:{start:'2026-12-30',end:'2027-01-05',back,earlier:true,stars:[...Array.from({length:9},(_,n)=>({kind:'task',title:'A deliberately long finished thing with many words '+n,day:'2026-12-30',minute:600+n})),{kind:'talk',title:'Ba',day:'2027-01-02',minute:null},{kind:'journal',title:'',day:'2027-01-05',minute:1380}]}}
     else if(pathname==='/api/journal')data={entries:['Rain on the terrace','A deliberately long name for a day that had too much in it','The train home','Papa called first','Diwali','The new room','Before the exam','The old road'].map((title,n)=>({id:40-n,title,content:title+' and more.\n\nAnother line.',entry_date:'2026-'+String(12-n).padStart(2,'0')+'-04'}))};
     else if(pathname==='/api/calendar'){const asked=url.searchParams.get('month')||'2027-01';data={today:'2027-01-05',month:asked,items:asked==='2027-01'?[{day:'2027-01-05',time:null,kind:'bill',title:'Electricity',view:'bills',quiet:false},{day:'2027-01-05',time:'16:30',kind:'meeting',title:'A deliberately long meeting name with the whole project team',view:'meetings',quiet:false},{day:'2027-01-06',time:'18:30',kind:'reminder',title:'Water the plants',view:'reminders',quiet:true},{day:'2027-01-22',time:null,kind:'birthday',title:'Ba',view:'people',quiet:false}]:[]}}
     else if(pathname==='/api/family')data={light:null,people:[{id:1,state:'close',name:'Ba',email:'',mine:{light:true,bills:false,home:false,health:false},theirs:{light:true,bills:true,home:true,health:true},light:{at:'2027-01-05T02:40:00Z',days:0,words:'A deliberately long line about the garden and the new neighbours'},thought:false,sent_today:false},{id:2,state:'invited',name:'',email:'a.deliberately.long.address@example.com',mine:{light:true,bills:false,home:false,health:false},theirs:{},light:null,thought:false,sent_today:false},{id:3,state:'close',name:'Riya with a long family name',email:'',mine:{light:false,bills:false,home:false,health:false},theirs:{light:true},light:{at:'2027-01-01T02:40:00Z',days:4,words:''},thought:false,sent_today:true}]};
     else if(pathname==='/api/family/1/shared')data={bills:[{title:'Electricity',day:'2027-01-06',days:1}],home:[{title:'Passport',place:'Blue cupboard',day:null,days:null}],supplies:[{id:4,title:'BP tablets',day:'2027-01-07',days:2},{id:5,title:'Rice',day:'2027-03-01',days:55}],health:{facts:{blood:'B+'},readings:[{kind:'pressure',value:'130',second:'85',meal:'',taken_at:'2027-01-05T04:00:00Z'}]}};
     else if(pathname==='/api/tasks')data={tasks:fixtureTasks};
     else if(pathname==='/api/tasks/1'){fixtureTasks[0]={...fixtureTasks[0],...body()};data={task:fixtureTasks[0]}}
     else if(pathname==='/api/check-ins')data={check_ins:[{id:1,created_at:'2026-10-08T09:00:00Z',mood:3,energy:4,note:'Private summary fixture'}]};
     else if(pathname==='/api/reminders')data={reminders:[]};
     else if(pathname==='/api/care/shares')data={enabled:false,user_id:2,contacts:[],shares:[{id:1,owner_id:1,recipient_id:2,owner_name:'Owner',recipient_name:'Receiver',fields:['status'],status:sharedStatus,version:1,expires_at:'2026-11-01T00:00:00Z'}]};
     else if(pathname==='/api/care/shares/1/respond'){assert.equal(body().confirmed,true);assert.equal(body().action,'revoke');assert.equal(body().version,1);sharedStatus='revoked';data={ok:true}}
     else if(pathname==='/api/care/prescription-draft'){assert.match(route.request().headers()['content-type'],/^multipart\/form-data; boundary=/);assert.match(route.request().postData(),/ai_confirmed/);ocrReads++;data={draft:'Original prescription [unclear] <script>unsafe</script>',verified:false,saved:false}}
     else if(pathname==='/api/care/routines/status')data={enabled:true,delivery_configured:false};
     else if(pathname==='/api/care/routines'){
      if(method==='POST'){careSaves.push(body());if(careSaves.length===1){status=503;data={error:'Temporary save failure'}}else data={id:1}}
      else data={routines:careSaves.length>=2?[{id:1,title:'Existing schedule',note:careEdits.length?'Reviewed instruction':'User confirmed clinician instructions',active:true,recurrence:'daily',care_schedule:{timezone:'UTC',version:careEdits.length+1},next_run_at:'2026-10-09T08:00:00Z',current_scheduled_for:'2026-10-09T08:00:00Z'}]:[],occurrences:[],deliveries:[]};
     }
     else if(pathname==='/api/care/routines/1'){assert.equal(body().action,'edit_instructions');assert.equal(body().version,1);assert.equal(body().confirmed,true);careEdits.push(body());data={ok:true}}
     else if(pathname==='/api/habits')data={habits:[]};
     else if(pathname==='/api/meetings')data={meetings:[{id:1,title:'Project review with a deliberately long meeting name',kind:null,asks:[],place:'https://meet.example.com/abc',minutes:60,repeats:'weekly',remind_minutes:60,starts_at:'2030-01-05T10:30:00Z',over:false},{id:2,title:'Doctor',kind:'doctor',asks:[{id:5,words:'Is it all right to take both tablets together, or should one wait until after dinner?',done:false},{id:6,words:'The cough',done:true}],place:'Clinic, second floor',minutes:30,repeats:'once',remind_minutes:null,starts_at:'2030-01-05T11:00:00Z',over:false},...['Physics exam','Interview with a long company name','Dentist','Parents'].map((title,n)=>({id:20+n,title,kind:null,asks:[],place:'',minutes:30,repeats:'once',remind_minutes:null,starts_at:`2030-01-0${6+n}T04:30:00Z`,over:false}))],past:[{meeting_id:3,title:'Teacher',asks:[{id:9,words:'The deadline',done:false},{id:10,words:'The topic',done:true}],held_at:'2026-12-30T10:00:00Z',note:'',next_step:'',open:true},{meeting_id:4,title:'Bank',asks:[],held_at:'2026-12-20T10:00:00Z',note:'Bring the passbook.',next_step:'Find the passbook',open:false}]};
     else if(pathname==='/api/people')data={today:'2027-01-05',people:[{id:1,name:'Ba',phone:'+919800000000',every_days:7,since:'2026-12-20',last:'2026-12-24',days:12,due:true,due_on:'2026-12-31',paused:false,talked_today:false,asked:['How did you get your name?'],birthday:null,birthday_in:null},{id:2,name:'A deliberately long name for an old school friend',phone:'',every_days:30,since:'2027-01-05',last:'2027-01-05',days:0,due:false,due_on:'2027-02-04',paused:false,talked_today:true}]};
     else if(pathname==='/api/money')data={where:[{month:'2027-01-01',whole:'640',names:[{note:'Petrol',amount:'500',many:1},{note:'Chai',amount:'140',many:7}]}],today:'2027-01-05',period:{id:1,starts_on:'2027-01-01',ends_on:'2027-01-31',amount:'9000',left:'7400',over:false,days:27,kept:'1240.50',unknown:1,spent_today:'0',share:'228',today_left:'228',later:'228',short:'0',bills:[{title:'Electricity',amount:'1240.50',due_date:'2027-01-05'}]},entries:[{id:4,kind:'spent',amount:'320',note:'A deliberately long note about books for the new term',day:'2027-01-04'},{id:3,kind:'came',amount:'500',note:'',day:'2027-01-02'}],days:{'2027-01-02':'180','2027-01-04':'320'}};
     else if(pathname==='/api/classes'){const names=['Physics','Mathematics for computer engineers','Chemistry lab','English','Computer science','Workshop practice','Economics','Drawing'],seen=[[40,36,8],[38,30,2],[20,14,-4],[18,15,7],[30,23,0],[0,0,null],[12,12,4],[10,4,-14]];data={today:'2027-01-05',weekday:1,classes:names.map((name,n)=>({id:n+1,name,place:n%2?'':'Room '+n,need:75,held:seen[n][0],there:seen[n][1],spare:seen[n][2]>=0?seen[n][2]:null,climb:seen[n][2]<0?-seen[n][2]:null,times:[{weekday:1,starts:'09:00'},{weekday:3,starts:'11:30'}].slice(0,n%3)})),day:[{class_id:2,day:'2027-01-05',starts:'09:00',state:'there',begun:true},{class_id:3,day:'2027-01-05',starts:'09:00',state:null,begun:true},{class_id:3,day:'2027-01-05',starts:'23:50',state:null,begun:false}],left:[]}}
     else if(pathname==='/api/ahead')data={today:'2027-01-05',items:[{day:'2027-01-05',time:'09:00',title:'Physics',kind:'class',view:'classes',quiet:true}]};
     else if(pathname==='/api/stories')data={more:true,people:[{id:1,name:'Ba',phone:'+919800000000',asked:['How did you get your name?']},{id:2,name:'A deliberately long name for an old school friend',phone:'',asked:[]}],stories:[['Ba','How did you get your name?','After the midwife who walked through the rain.\n\nNobody else came.'],['A deliberately long name for an old school friend','','He gave me his only pen before the exam.'],['Ba','What did you eat on festival days?','Puran poli, and nobody counted.'],['Dada','Which journey do you never forget?','Dwarka, on foot.'],['Ba','Which song takes you back?','The one from the wedding.']].map(([who,question,words],n)=>({id:41-n*3,person_id:who==='Ba'?1:null,who,question,words,day:'2026-12-'+(28-n)}))};
     else if(pathname==='/api/moments')data={more:true,moments:['Ba laughed on the phone','A deliberately long good moment about a stranger who carried the bags up two floors and refused even water','Chai in the rain','Found a seat','Slept well','The mango tree has flowers','Papa called first'].map((words,n)=>({id:31-n*4,words,day:n<4?'2027-01-0'+(4-n):'2026-12-2'+(9-n)}))};
     else if(pathname==='/api/dreams')data={today:'2027-01-05',dreams:[['Laptop','45000.00','19500.50','2027-10-01',null,'2834'],['A journey with a deliberately long name','12000.00','12000.00',null,null,null],['Wedding','80000.00','9000.00','2026-10-01',null,null],['Cycle','6500.00','0',null,null,null],['Books','900.00','300.00',null,null,null],['Phone','15000.00','8000.00',null,null,null],['Shoes','2000.00','2000.00',null,'2026-12-01',null]].map(([name,amount,saved,hoped_by,came_true,monthly],n)=>({id:n+1,name,amount,saved,hoped_by,came_true,monthly}))};
     else if(pathname==='/api/debts')data={today:'2027-01-05',debts:[['lent','Ravi','500.00','0.00','cinema tickets'],['lent','Meera with a deliberately long name','2000.00','1200.00',''],['took','Kaka','3000.00','0.00','college fee'],['took','Riya','450.00','300.00',''],['lent','Dev','120000.50','0.00',''],['lent','Asha','90.00','0.00',''],['took','Nani','700.00','0.00',''],['lent','Canteen','60.00','60.00','']].map(([way,name,amount,returned,note],n)=>({id:n+1,way,name,amount,returned,note,since:'2026-12-20',closed:n===7?'even':null,closed_on:n===7?'2027-01-02':null}))}
     else if(pathname==='/api/sleep'){const dawn=Date.parse(new Date(Date.now()+198e5).toISOString().slice(0,10))-198e5,back=n=>dawn-(n-(Date.now()>dawn+234e5?1:0))*864e5;data={nights:[[1,-.5,6.5],[2,-1.6,6],[3,1.4,6.6],[4,-2,7.2],[5,.2,5.1],[6,-.8,6.1],[7,13,14.2]].map(([n,a,b])=>({id:n,slept_at:new Date(+back(n)+a*36e5).toISOString(),woke_at:new Date(+back(n)+b*36e5).toISOString()}))}}
     else if(pathname==='/api/keys')data={keys:[{kind:'call',words:'Bhavesh.\n\nThen Meena.',checked:'2027-01-02T04:00:00Z',old:false},{kind:'bank',words:'SBI, Paldi. '+'A deliberately long line about the locker. '.repeat(6),checked:'2025-11-02T04:00:00Z',old:true}]};
     else if(pathname==='/api/home/events'&&method==='POST'){const sent=body();lived.unshift({id:lived.length+1,...sent,words:sent.words||'',day:sent.day||'2027-01-05'});data={id:lived[0].id,event:lived[0],title:'Fridge',warranty:null}}
     else if(/^\/api\/home\/\d+\/events$/.test(pathname))data={events:lived};
     else if(pathname==='/api/home')data={today:'2027-01-05',things:[...(fridge?[{id:8,title:'<b>Fridge</b>',place:'',next_on:null,broke_on:lived[0].kind==='broke'?'2027-01-03':null,times:1,cost:'0',km:null},{id:9,title:'<b>Fridge</b> warranty',place:'',next_on:'2027-09-01'},{id:10,title:'Car',place:'',next_on:null,times:2,cost:'4200.00',km:42500,km_on:'2027-01-02',km_next:45000,km_near:'2027-03-21',last_on:'2026-12-20'}]:[]),{id:1,title:'Gas cylinder',place:'Kitchen',next_on:'2027-01-05',every_months:2,remind_days:1,done_on:null},{id:2,title:'A deliberately long name for the scooter insurance',place:'Papers file in the steel cupboard',next_on:'2027-02-12',every_months:12,remind_days:7,done_on:'2026-02-10'},{id:3,title:'Passport',place:'Blue cupboard, top shelf',next_on:null,every_months:null,remind_days:null,done_on:null}]};
     else if(pathname==='/api/body')data={facts:{blood:'B+',medicines:'A deliberately long medicine name 500 mg, morning and night'},aches:[{id:1,words:'A deliberately long thing that hurts, behind the left knee when climbing',began_on:'2027-01-02',ended_on:null,days:4},{id:2,words:'Headache',began_on:'2026-12-20',ended_on:'2026-12-22',days:3}],readings:[{id:3,kind:'pressure',value:'130',second:'85',meal:'',taken_at:'2027-01-05T04:00:00Z'},{id:2,kind:'pressure',value:'128',second:'82',meal:'',taken_at:'2027-01-02T04:00:00Z'},{id:5,kind:'pressure',value:'141',second:'92',meal:'',taken_at:'2026-12-20T04:00:00Z'},{id:1,kind:'sugar',value:'142.5',second:null,meal:'after',taken_at:'2027-01-01T04:00:00Z'}]};
     else if(pathname==='/api/bills')data={today:'2027-01-05',bills:[{id:1,title:'Electricity',amount:'1240.50',due_date:'2027-01-05',repeats:'monthly',remind_days:1},{id:2,title:'A deliberately long society maintenance bill name',amount:null,due_date:'2027-01-03',repeats:'monthly',remind_days:1}],paid:[{bill_id:1,title:'Electricity',amount:'1180',due_date:'2026-12-05',paid_at:'2026-12-04T09:00:00Z',latest:true}]};
     else if(pathname==='/api/push/config')data={enabled:false};
     else if(pathname==='/api/referrals')data={referral_code:'fixture',referral_url:base,invited:0,qualified:0,bonus_days:0};
     else if(pathname==='/api/mock-tests/history')data={tests:[]};
     else if(pathname==='/api/mindmaps/history')data={mindmaps:[]};
     else if(pathname==='/api/mindmaps/62')data={mindmap:{id:62,topic:'Exact linked map',data:{summary:'Persisted map, outside history',root:{id:'linked-root',label:'Exact linked root',desc:'Stored content',children:[{id:'readable-branch',label:'Probability',desc:'A saved branch stays readable',children:[]}]}}}};
     else if(pathname==='/api/quick-notes/3'){
      if(method==='PATCH'){assert.equal(body().version,fixtureNote.version);fixtureNote={...fixtureNote,...body(),version:fixtureNote.version+1}}
      data={note:fixtureNote};
     }
     else if(pathname==='/api/quick-notes')data={notes:[fixtureNote]};
     else if(pathname==='/api/workspace/search'){searches++;data={items:[{kind:'task',id:1,title:'Search',excerpt:'<img src=x onerror=alert(1)>'}]}}
     else if(pathname==='/api/focus'){
      if(method==='POST')focus={id:1,status:'running',version:1,task_id:body().task_id,duration_seconds:body().minutes*60,remaining_seconds:body().minutes*60};
      data={session:focus};
     }else if(pathname==='/api/focus/1'){
      const action=body().action;focus={...focus,status:action==='pause'?'paused':action==='resume'?'running':'cancelled',version:focus.version+1};data={session:focus};
     }else if(pathname==='/api/messages/991/flashcards/0'){assert.equal(method,'PATCH');assert.equal(body().expected_back,'5′→3′');assert.equal(body().back,'3′→5′');cardCorrections++;data={content:'[FLASHCARDS]\nFront: Template reading?\nBack: 3′→5′\n[/FLASHCARDS]',study_progress:{kind:'flashcards',progress:{corrected_indices:[0],review_indices:[0],known_indices:[]}}}}
     else if(pathname==='/api/conversations'&&method==='POST'){if(conversationCreateGate)await conversationCreateGate;else await new Promise(resolve=>setTimeout(resolve,350));data={conversation:{id:8,title:'New conversation',updated_at:original.created_at}};}
     else if(pathname==='/api/conversations')data={conversations:[{id:7,title:'Search',preview:'Search',updated_at:original.created_at,is_archived:false}]};
     else if(pathname==='/api/conversations/7/messages')data={messages:[original,answer],has_more:false,conversation:{id:7,title:'Search'}};
     else if(pathname==='/api/response-timings')data={summary:{attempts:0,completed:0,errors:0,cancelled:0},recent:[]};
     else if(pathname==='/api/subject-spaces')data={spaces:[]};
     else if(pathname==='/api/revision')data={spaces:[],items:[],due:0,upcoming:0,next_at:null};
     else if(pathname==='/api/classroom/status')data={configured:true,scheduler_ready:true,connected:classroomConnected,connection:{last_sync:null,last_error:classroomError,version:1,auto_sync_enabled:!!classroomSchedules}};
     else if(pathname==='/api/classroom/connect'){assert.deepEqual(body(),{confirmed:true,reconnect:true,version:1});classroomConnects++;data={url:'https://not-google.example/blocked'}}
     else if(pathname==='/api/classroom/courses')data={courses:[{id:'course1',name:'English'}],selected:['course1'],version:1};
     else if(pathname==='/api/classroom/select'){assert.equal(body().confirmed,true);assert.deepEqual(body().courses,['course1']);assert.equal(body().version,1);classroomSelections++;data={ok:true}}
     else if(pathname==='/api/classroom/sync'){assert.equal(body().confirmed,true);classroomSyncs++;if(failClassroomSync){failClassroomSync=false;classroomError='reconnect_required';status=503;data={error:'Classroom could not complete this action. Your imported work is retained.',error_code:'reconnect_required'}}else{classroomError=null;data={ok:true}}}
     else if(pathname==='/api/classroom/assignments')data={assignments:[{id:1,course_id:'course1',submission_state:'NEW',title:'Essay',instructions:'Original teacher instructions <script>unsafe</script>',original_url:'https://classroom.google.com/c/1',due_at:null,available:true,task_id:classroomAdds?9:null}]};
     else if(pathname==='/api/classroom/assignments/1/planner'){assert.equal(body().confirmed,true);classroomAdds++;data={task_id:9}}
     else if(pathname==='/api/classroom/schedule'){assert.equal(body().confirmed,true);assert.equal(body().enabled,true);assert.equal(body().version,1);classroomSchedules++;data={ok:true}}
     else if(pathname==='/api/classroom/assignments/1/explain'){assert.deepEqual(Object.keys(body()).sort(),['ai_confirmed','confirmed','language']);assert.equal(body().ai_confirmed,true);assert.equal(body().language,await page.locator('html').getAttribute('lang'));classroomExplains++;if(failClassroomExplain){failClassroomExplain=false;status=503;data={error:'Raw provider detail must not appear',code:'AI_BUSY'}}else data={explanation:'Useful steps <script>unsafe</script>',saved:false,verified:false}}
     else if(pathname==='/api/classroom/disconnect'){assert.equal(body().confirmed,true);assert.equal(body().remove_imports,true);classroomConnected=false;data={ok:true,revoked:true}}
     else if(pathname==='/api/personal-context')data={fields:profileFields};
     else if(pathname==='/api/personal-context/care/conditions'){
      if(method==='PUT')profileFields=[{...body(),category:'care',field:'conditions',source:'user_reported',version:1,reviewed_at:new Date().toISOString()}];
      else profileFields=[];data={ok:true};
     }
     else if(pathname==='/api/personal-context/revoke'){profileFields=profileFields.map(x=>({...x,use_in_ai:false,version:x.version+1}));data={ok:true}}
     else if(pathname==='/api/exam-plans/preview')data={plan:{...body(),preview_token:'fixture-plan',coverage_limited:false,rest_date:examDay(11),items:[{date:examDay(1),phase:'recall',topic:'Algebra',minutes:25},{date:examDay(3),phase:'practice',topic:'Algebra',minutes:25}]}};
     else if(/^\/api\/gifts(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/').find(part=>/^\d+$/.test(part))),names=[...new Set(presents.map(one=>one.name))],last=(name,way)=>presents.filter(one=>one.name===name&&one.way===way).at(-1)||null;
      if(pathname.endsWith('/home')){const wanted=new URL(route.request().url()).searchParams.get('name');data={gifts:presents.filter(one=>one.name===wanted).reverse()}}
      else if(method==='GET')data={today:examDay(0),homes:names.map(name=>({name,times:1,gave:last(name,'gave'),got:last(name,'got')})),days:presents.length>2?[{occasion:'Wedding',day:examDay(-3),homes:2,total:'1601'}]:[]};
      else if(method==='POST'){const sent=body(),items=sent.items||[sent];for(const item of items)presents.push({...item,id:presents.length+1});data={gift:presents.at(-1),count:items.length}}
      else if(method==='PUT'){const one=presents.find(item=>item.id===id);Object.assign(one,body());data={gift:one}}
      else{presents=presents.filter(item=>item.id!==id);data={ok:true}}}
     else if(/^\/api\/applications(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/').find(part=>/^\d+$/.test(part)));
      if(method==='GET')data={today:examDay(0),applications:[...chances].reverse()};
      else if(method==='POST'&&body().news&&chances.some(item=>item.place===body().place)){const one=chances.find(item=>item.place===body().place),before={...one};one.stage=body().stage;data={application:one,before}}
      else if(method==='POST'){const one={id:chances.length+1,role:'',day:null,at:null,note:'',remind:true,moved_on:examDay(0),...body()};chances.push(one);data={application:one}}
      else if(method==='PUT'){const one=chances.find(item=>item.id===id);Object.assign(one,body());data={application:one}}
      else{chances=chances.filter(item=>item.id!==id);data={ok:true}}}
     else if(/^\/api\/trips(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/').find(part=>/^\d+$/.test(part))),thing=/\/things\/\d+$/.test(pathname),bag=(one,names)=>{for(const name of names)one.things.push({id:trips.length*100+one.things.length+Math.floor(Math.random()*1e6)*1000,name,done:false})};
      if(method==='GET')data={today:examDay(0),trips:trips.map(one=>({...one,meanwhile:[{title:'<i>Light bill</i>',kind:'bill',view:'bills',day:one.leaves_on}]})),been:[{id:900,place:'Surat',leaves_on:examDay(-9),back_on:examDay(-8)}],usual:['Spectacles'],medicines:true,comers:['Milk']};
      else if(method==='POST'&&!id){const {things=[],...rest}=body(),one={id:trips.length+1,things:[],...rest};bag(one,things);trips.push(one);data={trip:one}}
      else if(method==='POST'){const one=trips.find(item=>item.id===id);bag(one,body().names);data={trip:one}}
      else if(thing){for(const one of trips){if(method==='PUT')for(const item of one.things)if(item.id===id)item.done=body().done;if(method==='DELETE')one.things=one.things.filter(item=>item.id!==id)}data={ok:true}}
      else if(method==='PUT'){const one=trips.find(item=>item.id===id);Object.assign(one,body());data={trip:one}}
      else{trips=trips.filter(item=>item.id!==id);data={ok:true}}}
     else if(/^\/api\/results(?:\/|$)/.test(pathname)){
      const sum=(one,key)=>one.tests.reduce((all,test)=>all+Number(test[key]),0),seen=one=>({...one,got:String(sum(one,'got')),out_of:String(sum(one,'out_of')),percent:'80',left:one.total?String(one.total-sum(one,'out_of')):null,need:one.total?String(Math.max(0,one.total*one.aim/100-sum(one,'got'))):null,best:one.total?'94':null}),id=Number(pathname.split('/').pop());
      if(method==='GET')data={today:examDay(0),subjects:results.map(seen)};
      else if(method==='POST'){const {subject,title,got,out_of,day}=body();let one=results.find(item=>item.name===subject);if(!one){one={id:results.length+1,name:subject,total:null,aim:null,tests:[]};results.push(one)}one.tests.push({id:90+one.tests.length,title,got,out_of,day:day||examDay(0)});data={id:89+one.tests.length,subject:seen(one)}}
      else if(method==='PUT'){const one=results.find(item=>item.id===id);Object.assign(one,body());data={subject:seen(one)}}
      else{for(const one of results)one.tests=one.tests.filter(test=>test.id!==id);data={ok:true}}}
     else if(/^\/api\/daily(?:\/|$)/.test(pathname)){
      const [id,verb]=pathname.split('/').slice(3),now=examDay(0),month=now.slice(0,7),item=comers.find(one=>one.id===Number(id)),last=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
      const seen=one=>{const days=Array.from({length:last},(_,n)=>{const day=month+'-'+String(n+1).padStart(2,'0'),rests=one.rest_days.includes(new Date(day+'T00:00:00Z').getUTCDay()),usual=rests?'0':one.usual,marked=day in one.marks;return {day,usual,rests,marked,amount:marked?one.marks[day]:usual}}),past=days.filter(day=>day.day<=now),count=past.reduce((sum,day)=>sum+Number(day.amount),0);return {...one,month,days,count:String(count),came:past.filter(day=>Number(day.amount)).length,away:past.filter(day=>!day.rests&&!Number(day.amount)).length,total:String(one.monthly?one.rate:count*one.rate),due:one.due,paid:null}};
      if(method==='GET')data={today:now,month,comers:comers.map(seen)};else if(method==='DELETE'){comers.splice(comers.indexOf(item),1);data={ok:true}}
      else if(verb==='mark'){const was=item.marks[body().day]??null;if(body().amount===null)delete item.marks[body().day];else item.marks[body().day]=body().amount;data={comer:seen(item),was}}
      else if(verb==='paid'){item.paidFor=body();item.due=null;data={comer:seen(item)}}
      else{const {client_id,since,...rest}=body();assert.ok(client_id&&since==='month');const one={id:comers.length+1,marks:{},due:comers.length?{month:'2026-12',total:'3000.00',count:'25',came:25,away:2}:null,began_on:'2026-12-01',ended_on:null,...rest};comers.push(one);data={comer:seen(one)}}}
     else if(/^\/api\/cycles(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/')[3]),one=moons.find(item=>item.id===id),today=examDay(0),gone=day=>Math.round((Date.parse(today)-Date.parse(day))/864e5);moons.sort((a,b)=>b.began_on.localeCompare(a.began_on));
      if(method==='GET')data={today,cycles:moons,now:moons.length?{day:gone(moons[0].began_on)+1,open:!moons[0].ended_on,usual:moons[1]?28:null,bleeds:moons[1]?5:null,from:moons[1]?examDay(25):null,to:moons[1]?examDay(31):null,late:0,counted:moons.length-1,signs:[]}:null};
      else if(pathname==='/api/cycles'){const {client_id,...sent}=body();assert.ok(client_id);const made={ended_on:null,note:'',...sent,id:moons.length+1};moons.push(made);data={cycle:made}}
      else if(pathname==='/api/cycles/ended'){const before={...moons[0]};moons[0].ended_on=body().day;data={cycle:moons[0],before}}
      else if(method==='PUT'){Object.assign(one,body());data={cycle:one}}else{moons=moons.filter(item=>item!==one);data={cycle:one}}}
     else if(/^\/api\/pegs(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/')[3]),one=hung.find(item=>item.id===id);
      if(method==='GET')data={today:'2027-01-05',away:hung.filter(item=>!item.back_on),home:hung.filter(item=>item.back_on)};
      else if(pathname.endsWith('/back')){one.back_on=body().back?'2027-01-05':null;data={peg:one}}
      else if(method==='POST'){hung.push({since:'2027-01-05',due_on:null,...body(),id:hung.length+1,back_on:null});data={peg:hung.at(-1)}}
      else if(method==='DELETE'){hung=hung.filter(item=>item.id!==id);data={peg:one}}
      else{Object.assign(one,body());data={peg:one}}
     }
     else if(pathname==='/api/balance')data={today:'2027-01-05',span:28,parts:[['work',18,12],['home',6,5],['body',4,9],['people',3,8],['joy',2,0],['quiet',0,1]].map(([part,days,before])=>({part,days,before,week:Math.min(days,2),last:days?'2027-01-05':null,kinds:days?[{kind:{work:'task',home:'bill',body:'move',people:'talk',joy:'good'}[part],days}]:[]}))};
     else if(/^\/api\/nights(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/').at(-1));
      if(method==='GET')data={today:lamps.at(-1)?.day||'2027-01-05',weeks:8,days:lamps.reduce((all,one)=>({...all,[one.day]:(all[one.day]||0)+Number(one.minutes)}),{}),entries:[...lamps].reverse(),subjects:lamps.filter(one=>one.subject).map(one=>({name:one.subject,minutes:one.minutes}))};
      else if(method==='POST'){lamps.push({...body(),timed:false,id:lamps.length+1});data={entry:lamps.at(-1)}}
      else if(method==='DELETE'){lamps=lamps.filter(one=>one.id!==id);data={ok:true}}
      else{Object.assign(lamps.find(one=>one.id===id),body());data={entry:lamps.find(one=>one.id===id)}}
     }
     else if(/^\/api\/moves(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/').at(-1)),sum=key=>walked.reduce((all,one)=>all+Number(one[key]||0),0);
      if(method==='GET')data={today:'2027-01-05',entries:[...walked].reverse(),weeks:walked.length?[{week:'2027-01-04',km:String(sum('km')),minutes:sum('minutes'),steps:sum('steps'),days:1}]:[],year:{km:walked.some(one=>one.km||one.steps)?String(sum('km')):null,minutes:sum('minutes'),steps:sum('steps'),nearly:false,n:walked.length,days:1}};
      else if(method==='POST'){walked.push({...body(),id:walked.length+1});data={entry:walked.at(-1)}}
      else if(method==='DELETE'){walked=walked.filter(one=>one.id!==id);data={ok:true}}
      else{Object.assign(walked.find(one=>one.id===id),body());data={entry:walked.find(one=>one.id===id)}}
     }
     else if(/^\/api\/kin(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/').at(-1)),mine=one=>kinNotes.filter(note=>note.kin===one.id).reverse(),given=one=>mine(one).find(note=>note.kind==='rasi'),steps=one=>one.born_on?[{step:'birth',day:one.born_on,given:given(one)?.day||null},{step:'6w',day:'2099-01-01',given:null}]:[];
      if(method==='GET')data={today:'2027-01-05',people:kin.map(one=>({...one,notes:mine(one),rasi:steps(one),next:steps(one).find(step=>!step.given)||null}))};
      else if(pathname==='/api/kin'){const sent=body();kin.push({id:kin.length+1,name:sent.name,born_on:sent.born_on||null});data={person:kin.at(-1),before:null}}
      else if(pathname==='/api/kin/notes'){const {name,...sent}=body();let one=kin.find(item=>item.name===name);if(!one){one={id:kin.length+1,name,born_on:null};kin.push(one)}kinNotes.push({...sent,id:kinNotes.length+1,kin:one.id});data={note:kinNotes.at(-1),kin_id:one.id}}
      else{kinNotes=kinNotes.filter(note=>note.id!==id);data={ok:true}}}
     else if(/^\/api\/someday(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/')[3]),one=hopes.find(item=>item.id===id);
      if(method==='GET')data={wishes:[...hopes].sort((a,b)=>Number(!!a.lived_on)-Number(!!b.lived_on)||b.id-a.id)};
      else if(pathname==='/api/someday'){const sent=body();hopes.push({told_by:'',...sent,id:hopes.length+1,lived_on:null});data={wish:hopes.at(-1)}}
      else if(pathname.endsWith('/lived')){one.lived_on=body().lived?'2027-01-05':null;data={wish:one}}
      else if(method==='PUT'){Object.assign(one,body());data={wish:one}}else{hopes=hopes.filter(item=>item!==one);data={wish:one}}}
     else if(/^\/api\/bring(?:\/|$)/.test(pathname)){
      const id=Number(pathname.split('/')[3]),one=needs.find(item=>item.id===id),bare=({id,name,amount})=>({id,name,amount});
      if(method==='GET')data={items:needs.filter(item=>!item.on).map(bare),brought:needs.filter(item=>item.on).map(item=>({...bare(item),by:null,jar:null})),usual:['Tea'],low:[{name:'Rice',days:2}],shared:[{name:'<i>Ba</i>',items:[{id:900,name:'Balm',amount:''}]}]};
      else if(pathname==='/api/bring'){for(const item of body().items)needs.push({...item,id:needs.length+1});data={items:needs}}
      else if(pathname.endsWith('/brought')){if(one)one.on=body().brought;data={ok:true}}
      else if(method==='PUT'){Object.assign(one,body());data={ok:true}}else{needs=needs.filter(item=>item!==one);data={ok:true}}}
     else if(/^\/api\/supplies(?:\/|$)/.test(pathname)){const [id,more]=pathname.split('/').slice(3),item=supplies.find(one=>one.id===Number(id)),count=one=>{one.days=Math.floor(one.left*one.every_days/one.used);one.ends_on=examDay(one.days-1);return one};if(method==='GET')data={supplies:[...supplies].sort((a,b)=>a.days-b.days)};else if(method==='DELETE'){supplies.splice(supplies.indexOf(item),1);data={ok:true}}else if(more){assert.equal(body().ends_on,item.ends_on);item.left=item.filled=String(Number(item.left)+Number(body().amount));data={supply:count(item)}}else{const {amount,client_id,...rest}=body(),one=item||{id:supplies.length+1};if(!item){assert.ok(client_id);supplies.push(one)}Object.assign(one,rest,{left:amount,filled:amount});data={supply:count(one)}}}
     else if(/^\/api\/food(?:\/|$)/.test(pathname)){const [id,eaten]=pathname.split('/').slice(3),dish=dishes.find(one=>one.id===Number(id));if(method==='POST'&&!id)for(const one of body().dishes)dishes.push({id:dishes.length+1,needs:[],...one,since:examDay(0),eaten:[]});else if(eaten)dish.eaten=method==='POST'?[...dish.eaten,body()]:dish.eaten.filter(one=>one.on!==body().on||one.meal!==body().meal);else if(method==='PUT')Object.assign(dish,body());else if(method==='DELETE')dishes.splice(dishes.indexOf(dish),1);data={dishes}}
     else if(pathname==='/api/exam-plans'){if(method==='POST'){planSaves++;assert.equal(body().preview_token,'fixture-plan');assert.deepEqual(body().topics,['Algebra','Number theory']);data={id:9,created:2}}else data={plans:[{id:3,title:'Chemistry',exam_date:examDay(5),timezone:'Asia/Kolkata',stops:examStops},{id:4,title:'Mathematics for computer engineers, second paper',exam_date:examDay(30),timezone:'Asia/Kolkata',stops:[]},{id:5,title:'English',exam_date:examDay(-9),timezone:'Asia/Kolkata',stops:[]}],noted:[{title:'Physics, Mid sem exam',at:examDay(20)+'T04:30:00+00:00'}]}}
     else if(pathname==='/api/exam-plans/3/replan/preview'){assert.equal(body().confirmed,true);data={plan:{items:[{id:72,title:'Recall: Salts',from:examDay(-2)+'T12:30:00Z',due_at:examDay(2)+'T12:30:00Z'}],unscheduled:0,preserved:[],exam_date:body().exam_date,rest_date:examDay(4),date_changed:false,outside_window:0,preview_token:'replan-fixture'}}}
     else if(pathname==='/api/exam-plans/3/replan/apply'){assert.equal(body().preview_token,'replan-fixture');assert.equal(body().exam_date,examDay(5));replanSaves++;examStops[1].due_at=examDay(2)+'T12:30:00Z';data={ok:true,moved:1}}
     else {status=404;data={error:'Unmocked fixture endpoint: '+pathname}}
     return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
    }
    const filename=pathname==='/'?'saathi.html':pathname==='/dashboard'?'dashboard.html':pathname==='/chat'?'chat.html':pathname.slice(1),local=path.resolve(root,filename);
    if(!local.startsWith(root+path.sep)||!fs.existsSync(local)||!fs.statSync(local).isFile())return route.fulfill({status:404,body:''});
    const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
    return route.fulfill({contentType:types[path.extname(local)]||'application/octet-stream',body:fs.readFileSync(local)});
   });
   if(process.env.SAATHI_NOTES_REVIEW){await require('./notes_mobile.cjs')(page,width,base,true);await require('./notes_mobile.cjs')(page,width,base);await context.close();assert.deepEqual(errors,[]);continue}
   if(process.env.SAATHI_UI_REVIEW){await require('./workspace_ui.cjs')(page,width,base);if(width===1280){language='en';await require('./morning_brief.cjs')(page,base)}await context.close();assert.deepEqual(errors,[],'No uncaught errors during UI review');continue}
   await page.goto(base+'/dashboard');
   await page.locator('#todayTasks .hub-task-title').waitFor();
   await page.waitForFunction(()=>document.querySelector('#workspaceStatus').hidden);
   assert.equal(await page.evaluate(()=>scrollY),0,'Greeting stays visible on startup');
   // Account text styles must never override the avatar's centering or typography.
   for(const [name,initial] of [['Nihar Chocha','N'],['Jeel Nandaniya','J']]){
    const avatar=await page.evaluate(name=>{
     const node=document.querySelector('#sideAvatar');SaathiWorkspace.renderAvatar(node,{name});
     const css=getComputedStyle(node),box=node.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(node);const letter=range.getBoundingClientRect();
     return {text:node.textContent,display:css.display,align:css.alignItems,justify:css.justifyItems,font:css.fontSize,margin:css.marginTop,offset:Math.abs((letter.left+letter.right-box.left-box.right)/2)};
    },name);
    assert.equal(avatar.text,initial);assert.equal(avatar.display,'grid');assert.equal(avatar.align,'center');assert.equal(avatar.justify,'center');assert.equal(avatar.font,'14px');assert.equal(avatar.margin,'0px');assert.ok(avatar.offset<1,'Initial stays horizontally centered');
   }
   await page.evaluate(()=>SaathiWorkspace.renderAvatar(document.querySelector('#sideAvatar'),{name:'Search'}));

   assert.equal(await page.locator('.nav > button[data-view]').count(),2,'Today and Planner are directly reachable');
   assert.equal(await page.locator('.nav > button[data-view="tasks"]').count(),1);
   assert.equal(await page.locator('.nav > [data-quick-notes]').count(),1);
   assert.equal(await page.locator('.nav > a[href="/chat"]').count(),1);
   assert.equal(await page.locator('#moreNavigation [data-view="study"],#moreNavigation [data-view="healer"]').count(),2,'Study and Care remain reachable');
   assert.equal(await page.locator('.nav-group').count(),7,'Places are grouped by the part of life they belong to');
   await page.locator('button.day-line',{hasText:'Your exam is in 2 days.'}).waitFor();
   assert.ok(await page.locator('.day-moment').first().evaluate(node=>node.getBoundingClientRect().bottom+scrollY<innerHeight),'The next timed action is in view without scrolling');
   assert.ok(await page.evaluate(()=>{const before=document.documentElement.dataset.theme;document.documentElement.dataset.theme='light';const light=getComputedStyle(document.body).getPropertyValue('--paper').trim();document.documentElement.dataset.theme='dark';const dark=getComputedStyle(document.body).getPropertyValue('--paper').trim();if(before)document.documentElement.dataset.theme=before;else delete document.documentElement.dataset.theme;return Boolean(light&&dark&&light!==dark)}),'Light and dark workspace surfaces are distinct');
   assert.ok(!requests.some(url=>/dashboard-(study|care|mindmaps)\.js/.test(url)),'Heavy tools must not load on Today');
   assert.ok(!requests.includes('/locale-gu.js'),'English must not download Gujarati catalog');
   assert.equal(await page.locator('#account .invite').count(),1);
   await page.evaluate(()=>openView('account'));
   // The menu: what waits and what is used stand near, and every other place is one press away in large words.
   await page.locator('#menuButton').click();await page.waitForFunction(()=>document.querySelector('.sidebar').getBoundingClientRect().left>-1);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.view),'account','The menu opens on the place you are in');assert.equal(await page.locator('.nav-head[aria-expanded="true"]').count(),1);
   assert.ok(await page.locator('#navNear [data-near="study"] small').textContent(),'What waits says why, in words');
   const places=await page.evaluate(()=>{const lists=[...document.querySelectorAll('.nav-group > div')],was=lists.map(list=>list.hidden);lists.forEach(list=>list.hidden=false);const seen=[...document.querySelectorAll('.nav-group [data-view]')].map(node=>{const box=node.getBoundingClientRect();return [node.dataset.view,box.width>0&&box.left>=0&&box.right<=document.querySelector('.sidebar').getBoundingClientRect().right+1,box.height>=44,parseFloat(getComputedStyle(node).fontSize)>=18]});lists.forEach((list,index)=>list.hidden=was[index]);return seen});
   assert.equal(places.length,44);assert.deepEqual(places.filter(([,...good])=>good.includes(false)),[],'Each place can be read and pressed');
   assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.nav .waiting')].map(node=>[node.dataset.view,node.getAttribute('aria-description')]).find(([view])=>view==='study')),['study','Something is waiting here'],'An exam in two days lights Study in the menu');
   await page.locator('#navFind').fill('udhar');assert.deepEqual(await page.locator('#navNear button').evaluateAll(all=>all.map(node=>node.dataset.near)),['debts'],'A place answers to the word people use for it');await page.locator('#navFind').fill('');
   await page.evaluate(()=>{const side=document.querySelector('.sidebar');side.scrollTop=side.scrollHeight});
   assert.ok(await page.evaluate(()=>{const chip=document.querySelector('.account-chip').getBoundingClientRect(),bar=document.querySelector('.workspace-bottom-nav').getBoundingClientRect();return chip.bottom<=(bar.height?bar.top:innerHeight)+1}),'The end of the menu is not under the bottom bar');
   await page.keyboard.press('Escape');
   await page.locator('#selfList [data-key="look"]').click();await page.locator('[data-large-text]').click();
   assert.equal(await page.locator('html').getAttribute('data-text-size'),'large');
   assert.equal(await page.locator('[data-large-text]').getAttribute('aria-pressed'),'true');
   assert.ok(await page.locator('#account [data-i18n="textSizeHint"]').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=20,'Large text is larger than the normal 17px');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Large text fits the workspace');
   assert.equal(await page.evaluate(()=>localStorage.getItem('saathi-large-text')),'on');
   await page.locator('[data-large-text]').click();
   // Simple view: one thing, the people to call, a way back from every page, and a way out.
   await page.locator('#account [data-simple-view]').click();
   assert.deepEqual(await page.evaluate(()=>[document.documentElement.dataset.view,document.documentElement.dataset.textSize,state.currentView]),['simple','large','overview']);
   assert.ok(await page.locator('#plainSay #captureText').isVisible(),'The writing box stands among the large buttons');assert.equal(await page.locator('.topbar').isVisible(),false);
   assert.equal(await page.locator('#plainToday .plain-help').getAttribute('href'),'tel:112');assert.ok((await page.locator('#plainToday .plain-help').boundingBox()).height>=70);
   await page.locator('#plainWell').getByRole('button',{name:'I am well',exact:true}).click();await page.locator('#plainWell .plain-lit').waitFor();assert.equal(familyLit,true);
   const callBa=page.locator('#plainPeople a');assert.equal(await callBa.count(),1,'Only people with a number get a button');
   assert.equal(await callBa.getAttribute('href'),'tel:+919800000000');assert.equal(await callBa.textContent(),'Call Ba');assert.ok((await callBa.boundingBox()).height>=70);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Simple view fits');
   await callBa.evaluate(link=>link.addEventListener('click',event=>event.preventDefault()));await callBa.click();
   await page.locator('#plainPeople .plain-ask').waitFor();assert.equal(await page.locator('#plainPeople .plain-ask').textContent(),'Did you talk to Ba?');await page.locator('#plainPeople').getByRole('button',{name:'Not yet',exact:true}).click();await callBa.waitFor();
   for(const view of ['bills','account','tasks']){await page.evaluate(id=>openView(id),view);assert.ok(await page.locator('#backToToday').isVisible(),'A way back from '+view);await page.locator('#backToToday').click()}
   await page.locator('#plainToday [data-simple-view]').click();assert.ok(await page.locator('#daySky + #captureForm #captureText').isVisible(),'The box goes back to its own place');
   // A pasted exam timetable becomes one line for each paper, and any of them can be left out before saving.
   await page.evaluate(()=>{const paste=new DataTransfer(),box=document.getElementById('captureText');paste.setData('text/plain','Mid sem exam\n1. Physics - 12/02/2099 10:00 am\n2. Maths - 14/02/2099 10:00 am');box.focus();box.dispatchEvent(new ClipboardEvent('paste',{clipboardData:paste,bubbles:true,cancelable:true}))});
   assert.deepEqual(await page.locator('#captureList strong').allTextContents(),['Physics, Mid sem exam','Maths, Mid sem exam']);assert.equal(await page.locator('#captureDetail').textContent(),'2 things will be kept.');assert.equal(await page.locator('#captureKinds button').count(),0);
   await page.locator('#captureList input').first().uncheck();assert.equal(await page.locator('#captureDetail').textContent(),'1 thing will be kept.');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The list fits');
   await page.locator('#captureList').getByRole('button',{name:'Keep it as one',exact:true}).click();assert.equal(await page.locator('#captureKinds [aria-pressed=true]').textContent(),'Note');await page.locator('#captureText').fill('');
   await page.evaluate(()=>{SaathiTextSize.apply(false);openView('account')});await page.locator('#selfBack').click();
   await page.locator('#languageSelect').selectOption('gu');
   await page.waitForFunction(()=>document.querySelector('[data-care-routines]').textContent==='દવાની નોંધ ખોલો');
   await page.waitForFunction(()=>document.querySelector('[data-focus-session]').textContent.includes('ધ્યાન'));
   assert.equal(await page.locator('.self-you b').textContent(),'Search','User names must remain unchanged');
   await page.evaluate(()=>openView('overview'));
   assert.equal(await page.locator('#todayTasks .hub-task-title').textContent(),'Search','User task names must remain unchanged');
   await page.locator('[data-focus-session]').click();
   const focusDialog=page.locator('dialog[open]');await focusDialog.getByRole('button',{name:'ધ્યાનથી કામ શરૂ કરો',exact:true}).waitFor();
   assert.notEqual(await focusDialog.locator('button.sky-primary').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
   await focusDialog.getByRole('button',{name:'ધ્યાનથી કામ શરૂ કરો',exact:true}).click();
   await focusDialog.getByRole('button',{name:'વિરામ આપો',exact:true}).click();
   await focusDialog.getByRole('button',{name:'ફરી ચાલુ કરો',exact:true}).waitFor();
   await focusDialog.getByRole('button',{name:'બંધ કરો',exact:true}).click();
   await page.locator('[data-focus-session]').click();
   await page.locator('dialog[open]').getByRole('button',{name:'ફરી ચાલુ કરો',exact:true}).waitFor();
   await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'detached'});
   await page.evaluate(()=>SaathiHub.search());
   await page.locator('dialog[open] input').fill('Search');
   await page.locator('.hub-result').waitFor();assert.equal(await page.locator('.hub-result img').count(),0);
   assert.equal(searches,1);await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'detached'});
   await page.evaluate(()=>openView('mindmaps'));
   await page.waitForFunction(()=>document.querySelector('#workspaceStatusText').textContent.includes('લોડ થયું નથી'));
   // The notice and the small messages stand over the page, at its foot, where a thumb reaches them.
   for(const shown of ['#workspaceStatus','#toast']){if(shown==='#toast')await page.evaluate(()=>toast('Saved.'));const at=await page.locator(shown).evaluate(item=>{const box=item.getBoundingClientRect();return {middle:(box.top+box.bottom)/2,bottom:box.bottom,left:box.left,right:box.right,height:innerHeight,width:innerWidth}});assert.ok(at.middle>at.height*.5&&at.bottom<=at.height&&at.left>=0&&at.right<=at.width+1,shown+' must stay at the foot of the screen: '+JSON.stringify(at))}
   await page.locator('#retryWorkspace').click();
   await page.waitForFunction(()=>document.querySelector('#workspaceStatus').hidden);
   assert.equal(requests.filter(url=>url==='/dashboard-mindmaps.js').length,2,'A failed lazy load must be retryable');
   await page.evaluate(()=>openView('mocktests'));
   await page.waitForFunction(()=>document.querySelector('#workspaceStatus').hidden);
   await page.waitForFunction(()=>state.loadedSections?.has('mocktests'));assert.ok(requests.includes('/dashboard-study.js'));
   await page.evaluate(()=>openView('healer'));
   await page.waitForFunction(()=>typeof window.stopCare==='function');
   await page.evaluate(()=>openView('account'));
   await page.locator('#languageSelect').selectOption('hi');
   await page.waitForFunction(()=>document.querySelector('[data-care-routines]').textContent==='दवा का रिकॉर्ड खोलें');
   await page.waitForFunction(()=>SaathiI18n.t('Please log in first.')==='पहले लॉग इन करें।');
   assert.ok(requests.includes('/locale-hi.js'));
   await page.locator('#languageSelect').selectOption('en');
   await page.waitForFunction(()=>document.querySelector('[data-care-routines]').textContent==='Open medication log');
   await page.waitForFunction(()=>!/[\u0900-\u0aff]/.test(document.querySelector('[data-focus-session]').textContent));
   await page.evaluate(()=>openView('checkins'));
   await page.locator('.checkin-share summary').click();
   const [summaryFile]=await Promise.all([page.waitForEvent('download'),page.locator('#downloadCheckinSummary').click()]);
   const summaryText=fs.readFileSync(await summaryFile.path(),'utf8');
   assert.ok(summaryText.includes('Mood: 3/5'));assert.ok(!summaryText.includes('Private summary fixture'));
   await page.locator('#checkinIncludeNotes').check();
   const [withNotes]=await Promise.all([page.waitForEvent('download'),page.locator('#downloadCheckinSummary').click()]);
   assert.ok(fs.readFileSync(await withNotes.path(),'utf8').includes('Private summary fixture'));
   await page.locator('#checkinIncludeNotes').uncheck();
   await page.locator('#checkins [data-schedule-checkin]').click();
   assert.equal(await page.locator('#reminderTitle').inputValue(),'How are you feeling today?');
   assert.equal(await page.locator('#reminderTime').inputValue(),'','No timing is inferred');
   assert.equal(await page.locator('#reminderRecurrence').inputValue(),'once');
   await page.locator('#reminderTitle').fill('Keep my draft');await page.keyboard.press('Escape');
   await page.evaluate(()=>openView('healer'));
   await page.locator('#healer .care-more > summary').click();await page.locator('#healer [data-schedule-checkin]').click();await page.evaluate(()=>{document.querySelector('#healer .care-more').open=false});
   assert.equal(await page.locator('#reminderTitle').inputValue(),'Keep my draft');
   await page.evaluate(()=>{cancelReminderEdit();openView('account')});
   // Actual forms: off-by-default health consent, revoke and preview-before-save.
   await page.locator('#selfList [data-key="keeps"]').click();await page.locator('#account [data-personal-context]').click();
   // A letter about oneself: no line is read by the AI until that line is allowed, and one press takes it all back.
   const letter=page.locator('dialog.letter');await letter.locator('[data-line="conditions"]').click();
   await page.locator('#letterWords').fill('User-provided detail');assert.equal(await letter.locator('.letter-allow input').isChecked(),false);
   await page.keyboard.press('Escape');assert.ok(await letter.isVisible(),'Escape closes the line, not the letter');assert.equal(await page.evaluate(()=>document.activeElement.dataset.line),'conditions');
   await letter.locator('[data-line="conditions"]').click();assert.equal(await page.locator('#letterWords').inputValue(),'User-provided detail','The words wait in the line');
   await letter.getByLabel('Swasthi may read this line when we talk about my health.',{exact:true}).check();await letter.getByRole('button',{name:'Save',exact:true}).click();
   await letter.getByText('User-provided detail',{exact:true}).waitFor();assert.equal(profileFields[0].use_in_ai,true);assert.equal(await letter.locator('.letter-state').textContent(),'Swasthi may read this line.');
   assert.ok(await letter.evaluate(node=>node.getBoundingClientRect().width<=innerWidth&&node.scrollWidth<=node.clientWidth+1),'The letter fits');
   await letter.getByRole('button',{name:'Let Swasthi read none of it',exact:true}).click();await letter.getByText('Only you can read this line.',{exact:true}).waitFor();assert.equal(profileFields[0].use_in_ai,false);
   await letter.getByRole('button',{name:'About my studies',exact:true}).click();assert.equal(await letter.locator('.letter-line').count(),5);await letter.getByRole('button',{name:'Fold the letter',exact:true}).click();await letter.waitFor({state:'detached'});
   // An exam is a journey: what was missed moves ahead in one press, and a new plan is shown before it is saved.
   await page.evaluate(()=>openView('study'));await page.getByRole('button',{name:/^Plan for an exam/}).click();
   await page.waitForFunction(()=>document.getElementById('examsTitle').textContent==='Chemistry is 5 days away.');assert.equal(await page.locator('#examsSay').textContent(),'1 stop was not reached on its day. It can move to the days ahead.');
   assert.equal(await page.locator('#examBoardName').textContent(),'Recall: Salts');await page.evaluate(()=>applyLanguage('gu'));await page.waitForFunction(()=>document.getElementById('examBoardName').textContent==='યાદ કરો: Salts');await page.evaluate(()=>applyLanguage('en'));await page.waitForFunction(()=>document.getElementById('examBoardName').textContent==='Recall: Salts');assert.equal(await page.locator('#examsList .light').count(),2,'A past exam is not ahead');assert.equal(await page.locator('.exam-past li').count(),1);
   assert.ok(await page.evaluate(()=>{const board=document.getElementById('examBoard').getBoundingClientRect(),stage=document.getElementById('examsStage').getBoundingClientRect();return board.left>=stage.left-1&&board.right<=stage.right+1&&board.bottom<=stage.bottom+1&&document.documentElement.scrollWidth<=innerWidth+1}),'The board stays in the scene');
   assert.equal(replanSaves,0);await page.getByRole('button',{name:'Move them ahead',exact:true}).click();await page.waitForFunction(()=>document.activeElement?.id==='examsTitle');assert.equal(replanSaves,1);assert.match(await page.locator('#examsSay').textContent(),/^The next stop is for .+ 1 of 3 are behind you\.$/);
   await page.locator('.exam-noted button').click();assert.equal(await page.locator('#examName').inputValue(),'Physics, Mid sem exam');await page.locator('#examClose').click();
   await page.locator('#examsAdd').click();await page.locator('#examName').fill('Semester exam');await page.locator('#examDate').fill(examDay(12));await page.locator('#examTopics').fill('1. Algebra\n- Number theory\nalgebra');
   await page.locator('#examSave').click();await page.locator('#examLaid').getByText(/^2 stops, from /).waitFor();assert.equal(planSaves,0);assert.equal(await page.locator('#examSave').textContent(),'Start the journey');
   assert.ok(await page.locator('#examSheet').evaluate(el=>el.getBoundingClientRect().width<=innerWidth),'The sheet fits mobile');
   await page.locator('#examName').fill('Semester exams');assert.equal(await page.locator('#examSave').textContent(),'Lay the track','A change asks for a new look');await page.locator('#examSave').click();await page.locator('#examLaid').getByText(/^2 stops/).waitFor();
   await page.locator('#examSave').click();await page.waitForFunction(()=>!document.getElementById('examSheet').open);assert.equal(planSaves,1);
   await page.evaluate(()=>openView('study'));
   await page.locator('[data-classroom]').click();
   const classroom=page.getByRole('dialog',{name:'Google Classroom',exact:true});
   await classroom.getByText('No confirmed deadline',{exact:true}).waitFor();
   await classroom.getByText('Not submitted',{exact:true}).waitFor();
   await classroom.getByRole('article').getByText('English',{exact:true}).waitFor();
   assert.equal(await classroom.locator('script').count(),0);
   await classroom.getByRole('button',{name:'Explain requirements and steps',exact:true}).click();assert.equal(classroomExplains,0);
   await classroom.getByLabel('Send only this assignment to the AI provider for an explanation. No profile, memory or other assignments.',{exact:true}).check();
   await classroom.getByRole('button',{name:'Explain requirements and steps',exact:true}).click();
   await classroom.getByText('Useful steps <script>unsafe</script>',{exact:true}).waitFor();assert.equal(classroomExplains,1);assert.equal(await classroom.locator('script').count(),0);
   await classroom.getByLabel('Refresh my selected courses about every six hours. Updates can be delayed. Changing courses turns this off.',{exact:true}).check();
   await classroom.getByRole('button',{name:'Save sync preference',exact:true}).click();
   await page.waitForFunction(()=>!document.querySelector('dialog[open]').dataset.saving);assert.equal(classroomSchedules,1);
   const addAssignment=classroom.getByRole('button',{name:'Add to Planner',exact:true});
   await addAssignment.click();assert.equal(classroomAdds,0);
   await classroom.getByRole('button',{name:'Confirm: Add to Planner',exact:true}).click();
   await classroom.getByText('Already in Planner',{exact:true}).waitFor();assert.equal(classroomAdds,1);
   await classroom.getByRole('button',{name:'Close',exact:true}).click();
   // Connected provider fixtures exercise the actual dialog in all supported
   // languages, including busy -> retry with selected-assignment consent kept.
   for(const labels of [
    {lang:'en',close:'Close',pending:'Not submitted',due:'No confirmed deadline',save:'Save selection',sync:'Sync selected courses',added:'Already in Planner',consent:'Send only this assignment to the AI provider for an explanation. No profile, memory or other assignments.',explain:'Explain requirements and steps',busy:'AI is busy. Your request is kept. Retry shortly.'},
    {lang:'gu',close:'બંધ કરો',pending:'Submit કરેલું નથી',due:'નક્કી કરેલી છેલ્લી તારીખ નથી',save:'પસંદગી સેવ કરો',sync:'પસંદ કરેલા courses sync કરો',added:'Plannerમાં ઉમેરેલું છે',consent:'સમજાવવા માટે ફક્ત આ અસાઇનમેન્ટ AIને મોકલો. Profile, memory કે બીજી અસાઇનમેન્ટ નહીં.',explain:'જરૂરિયાત અને પગલાં સમજાવો',busy:'AI વ્યસ્ત છે. તમારી વિનંતી રાખી છે. થોડી વારમાં ફરી પ્રયત્ન કરો.'},
    {lang:'hi',close:'बंद करें',pending:'Submit नहीं किया',due:'पक्की समयसीमा नहीं',save:'चयन सेव करें',sync:'चुने पाठ्यक्रम सिंक करें',added:'Planner में पहले से है',consent:'समझाने के लिए केवल यह असाइनमेंट AI को भेजें। Profile, memory या अन्य असाइनमेंट नहीं।',explain:'आवश्यकताएँ और चरण समझाएँ',busy:'AI व्यस्त है। आपका अनुरोध रखा है। थोड़ी देर में फिर कोशिश करें।'}
   ]){
    const recovery={en:['Reconnect Classroom','I agree to connect and store selected assignment information.','Google authorization needs renewal. Reconnect Classroom below; your selected courses and imports stay. Previous imports are retained; they are not a current pending list.'],gu:['Classroom ફરી જોડો','પસંદ કરેલી અસાઇનમેન્ટ માહિતી જોડવા અને સંગ્રહની મંજૂરી આપું છું.','Googleની મંજૂરી ફરી લેવી જરૂરી છે. નીચે Classroom ફરી જોડો; પસંદ કરેલા courses અને imports રહેશે. અગાઉનાં imports રાખ્યાં છે; તે હાલનાં બાકી કામની યાદી નથી.'],hi:['Classroom फिर जोड़ें','चुने असाइनमेंट की जानकारी जोड़ने और रखने की अनुमति देता/देती हूँ।','Google की अनुमति फिर चाहिए। नीचे Classroom फिर जोड़ें; चुने पाठ्यक्रम और imports रहेंगे। पिछले imports रखे गए हैं; वे अभी के बाकी काम की सूची नहीं हैं।']}[labels.lang];
    await page.evaluate(lang=>SaathiI18n.setLanguage(lang),labels.lang);
    await page.locator('[data-classroom]').click();
    await classroom.getByText(labels.pending,{exact:true}).waitFor();
    await classroom.getByText(labels.due,{exact:true}).waitFor();
    assert.equal(await classroom.getByLabel('English',{exact:true}).isChecked(),true);
    const connectsBefore=classroomConnects;failClassroomSync=true;
    await classroom.getByRole('button',{name:labels.sync,exact:true}).click();
    await classroom.getByText(recovery[2],{exact:true}).waitFor();
    await classroom.getByRole('button',{name:recovery[0],exact:true}).click();
    await classroom.getByRole('alert').filter({hasText:recovery[1]}).waitFor();
    assert.equal(classroomConnects,connectsBefore,'Reauthorization cannot start without explicit consent');
    await classroom.getByLabel(recovery[1],{exact:true}).check();
    await classroom.getByRole('button',{name:recovery[0],exact:true}).click();
    const invalidLink={en:'The connection link could not be verified. Try again.',gu:'જોડાણની link ચકાસી શકાઈ નથી. ફરી પ્રયત્ન કરો.',hi:'कनेक्शन की लिंक जाँची नहीं जा सकी। फिर कोशिश करें।'}[labels.lang];
    await classroom.getByText(invalidLink,{exact:true}).waitFor();assert.equal(classroomConnects,connectsBefore+1);
    assert.equal(new URL(page.url()).origin,base,'A bad authorization URL cannot navigate away');
    assert.equal(await classroom.getByLabel('English',{exact:true}).isChecked(),true);
    assert.equal(await classroom.getByText('Original teacher instructions <script>unsafe</script>',{exact:true}).count(),1);
    const selectionsBefore=classroomSelections,syncsBefore=classroomSyncs;
    await classroom.getByRole('button',{name:labels.save,exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('dialog[open]').dataset.saving);
    assert.equal(classroomSelections,selectionsBefore+1);
    await classroom.getByRole('button',{name:labels.sync,exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('dialog[open]').dataset.saving);
    assert.equal(classroomSyncs,syncsBefore+1);
    await classroom.getByText(labels.added,{exact:true}).waitFor();assert.equal(classroomAdds,1,'Reopen/sync cannot duplicate the Planner task');
    assert.equal(await classroom.getByRole('article').getByText('Essay',{exact:true}).count(),1);
    assert.equal(await classroom.getByText('Original teacher instructions <script>unsafe</script>',{exact:true}).count(),1);
    const attemptsBefore=classroomExplains;
    await classroom.getByRole('button',{name:labels.explain,exact:true}).click();
    await classroom.getByRole('alert').filter({hasText:labels.consent}).waitFor();assert.equal(classroomExplains,attemptsBefore);
    await classroom.getByLabel(labels.consent,{exact:true}).check();failClassroomExplain=true;
    await classroom.getByRole('button',{name:labels.explain,exact:true}).click();
    await classroom.getByRole('alert').filter({hasText:labels.busy}).waitFor();
    assert.equal(await classroom.getByLabel(labels.consent,{exact:true}).isChecked(),true);
    assert.equal(await classroom.getByText('Raw provider detail must not appear',{exact:true}).count(),0);
    await classroom.getByRole('button',{name:labels.explain,exact:true}).click();
    await classroom.getByText('Useful steps <script>unsafe</script>',{exact:true}).waitFor();
    assert.equal(classroomExplains,attemptsBefore+2);assert.equal(classroomAdds,1);assert.equal(await classroom.locator('script').count(),0);
    await classroom.getByRole('button',{name:labels.close,exact:true}).click();
   }
   await page.evaluate(()=>SaathiI18n.setLanguage('en'));
   await page.locator('[data-classroom]').click();await classroom.getByText('Already in Planner',{exact:true}).waitFor();
   await classroom.getByLabel('Also remove imported assignments. Planner tasks stay.',{exact:true}).check();
   await classroom.getByRole('button',{name:'Disconnect',exact:true}).click();
   await classroom.getByRole('button',{name:'Confirm: Disconnect',exact:true}).click();
   await classroom.getByRole('button',{name:'Connect Classroom',exact:true}).waitFor();
   await classroom.getByRole('button',{name:'Close',exact:true}).click();
   // Explicit health consent, retained input and stable retry IDs on both viewports.
   await page.evaluate(()=>openView('reminders'));
   await page.locator('[data-care-routines]').click();
   const medication=page.locator('dialog[open]');
   await medication.getByText('In-app only: server delivery is not configured.',{exact:true}).waitFor();
   await medication.locator('summary').filter({hasText:'Read prescription text'}).click();
   await medication.getByLabel('Prescription image or PDF',{exact:true}).setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from('local transcription fixture')});
   await medication.getByRole('button',{name:'Read prescription text',exact:true}).click();assert.equal(ocrReads,0);
   await medication.getByLabel('I permit this file to be sent to the configured AI provider for unverified transcription. No schedule will be saved.',{exact:true}).check();
   await medication.getByRole('button',{name:'Read prescription text',exact:true}).click();
   await medication.getByText(/Original prescription \[unclear\]/).waitFor();assert.equal(ocrReads,1);assert.equal(careSaves.length,0);assert.equal(await medication.locator('script').count(),0);
   await medication.locator('summary').filter({hasText:'Add confirmed schedule'}).click();
   await medication.getByLabel('Medicine / schedule name',{exact:true}).fill('Existing schedule');
   await medication.getByLabel('Exact clinician-provided instructions',{exact:true}).fill('User confirmed clinician instructions');
   await medication.getByLabel('First date and time',{exact:true}).fill('2026-10-09T08:00');
   await medication.getByRole('button',{name:'Add another confirmed time',exact:true}).click();
   await medication.getByLabel('First date and time',{exact:true}).nth(1).fill('2026-10-09T20:00');
   await medication.locator('form').filter({has:page.getByLabel('Medicine / schedule name',{exact:true})}).locator('button[type=submit]').click();assert.equal(careSaves.length,0);
   await medication.getByLabel('I confirm these existing instructions and schedule, and consent to save this private health information.',{exact:true}).check();
   await medication.locator('form').filter({has:page.getByLabel('Medicine / schedule name',{exact:true})}).locator('button[type=submit]').click();
   await medication.getByText('Temporary save failure',{exact:true}).waitFor();
   assert.equal(await medication.getByLabel('Medicine / schedule name',{exact:true}).inputValue(),'Existing schedule');
   await medication.locator('form').filter({has:page.getByLabel('Medicine / schedule name',{exact:true})}).locator('button[type=submit]').click();
   await medication.getByText('Temporary save failure',{exact:true}).waitFor({state:'hidden'});
   await page.waitForFunction(()=>!document.querySelector('dialog[open]').dataset.saving);
   assert.equal(careSaves.length,2);assert.equal(careSaves[0].client_id,careSaves[1].client_id);
   assert.equal(careSaves[1].confirmed,true);assert.equal(careSaves[1].starts_at.length,2);
   const editInstructions=medication.locator('details').filter({hasText:'Review instructions'});
   await editInstructions.locator('summary').click();
   await editInstructions.getByLabel('Exact clinician-provided instructions',{exact:true}).fill('Reviewed instruction');
   await editInstructions.locator('button[type=submit]').click();assert.equal(careEdits.length,0);
   await editInstructions.getByLabel('I confirm these existing instructions and schedule, and consent to save this private health information.',{exact:true}).check();
   await editInstructions.locator('button[type=submit]').click();
   await medication.getByText('Reviewed instruction',{exact:true}).first().waitFor();assert.equal(careEdits.length,1);
   assert.ok(await medication.evaluate(el=>el.getBoundingClientRect().width<=innerWidth));
   await medication.getByRole('button',{name:'Close',exact:true}).click();
   // A hard day: what can wait is set down by choice, and a match asks for two minutes only.
   {const today=new Date(Date.now()+36e5).toISOString(),later=new Date(Date.now()+864e5+198e5).toISOString().slice(0,10)+'T06:30:00.000Z';let moves=[],finished=[],refuse=true,things=[{id:71,title:'Close <b>',due_at:today,proposed_at:later,priority:'medium'},{id:72,title:'Call the bank',due_at:today,proposed_at:later,priority:'low'}];
   const json=(route,data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
   await page.route('**/api/care/plan-preview',route=>json(route,{tasks:things,timezone:'Asia/Kolkata'}));
   await page.route('**/api/care/lighten-plan',route=>{if(refuse){refuse=false;things=things.slice(0,1);return json(route,{error:'A selected task changed. Review the current plan before applying changes.'},409)}const {items}=route.request().postDataJSON();moves.push(items);return json(route,{ok:true,moved:items.length})});
   await page.route('**/api/tasks',route=>json(route,{tasks:[{id:71,title:'Close <b>',due_at:today,completed:false}]}));
   await page.route('**/api/tasks/71',route=>{finished.push(route.request().postDataJSON());return json(route,{task:{id:71,title:'Close <b>',completed:true}})});
   await page.evaluate(()=>{openView('healer');document.querySelector('#healer .care-more').open=true});await page.locator('#careLightenPlan').click();
   const air=page.locator('.balloon-room'),sacks=air.locator('.balloon-things button'),lift=()=>air.locator('.balloon').evaluate(e=>e.style.getPropertyValue('--lift')),go=air.getByRole('button',{name:'Until tomorrow',exact:true});await air.waitFor();
   assert.equal(await sacks.count(),2);assert.equal(await sacks.first().locator('b').textContent(),'Close <b>');assert.equal(Number(await lift()),0);assert.equal(await go.isVisible(),false,'Nothing is chosen for the person');
   await sacks.nth(0).click();await sacks.nth(1).click();assert.equal(Number(await lift()),1);assert.match(await sacks.nth(1).locator('span').textContent(),/^Tomorrow, /);await sacks.nth(1).click();assert.equal(Number(await lift()),.5);await sacks.nth(1).click();
   await go.click();await air.getByRole('alert').getByText(/A selected task changed/).waitFor();await page.waitForFunction(()=>document.querySelectorAll('.balloon-things button').length===1);assert.equal(moves.length,0);
   assert.ok(await air.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'The balloon room fits the screen');
   await go.click();await air.getByRole('heading',{name:'Lighter now.'}).waitFor();assert.deepEqual(moves,[[{id:71,due_at:today,proposed_at:later}]]);assert.equal(await air.locator('p').first().textContent(),'One thing will wait until tomorrow.');
   await air.getByRole('button',{name:'Close',exact:true}).click();await air.waitFor({state:'detached'});
   things=[];await page.locator('#careLightenPlan').click();await air.getByRole('heading',{name:'Your day is already light.'}).waitFor();await page.keyboard.press('Escape');await air.waitFor({state:'detached'});
   await page.locator('#careSmallStep').click();const dark=page.locator('.match-room');await dark.getByRole('heading',{name:'Close <b>: only two minutes.'}).waitFor();
   await dark.getByRole('button',{name:'Something else'}).click();assert.equal(await dark.getByText('One small thing for the body. There is nothing to write down.').count(),1);
   await dark.getByRole('button',{name:'Strike the match'}).click();assert.equal(await dark.locator('.match.lit').count(),1);await dark.getByRole('button',{name:'Blow it out'}).click();await dark.getByRole('heading',{name:'It is out. You began, and that counts.'}).waitFor();assert.equal(await dark.locator('.match.lit').count(),0);assert.equal(finished.length,0);
   await page.keyboard.press('Escape');await dark.waitFor({state:'detached'});await page.locator('#careSmallStep').click();await dark.getByRole('button',{name:'Strike the match'}).click();await dark.getByRole('button',{name:'It is done'}).click();await dark.getByRole('heading',{name:'You did it.'}).waitFor();assert.deepEqual(finished,[{completed:true}]);assert.ok(await dark.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await dark.getByRole('button',{name:'Rest',exact:true}).click();await dark.waitFor({state:'detached'});for(const path of ['**/api/care/plan-preview','**/api/care/lighten-plan','**/api/tasks','**/api/tasks/71'])await page.unroute(path);await page.evaluate(()=>{document.querySelector('#healer .care-more').open=false;openView('overview')})}
   await page.evaluate(()=>openView('healer'));assert.equal(await page.locator('#healer .care-more').evaluate(e=>e.open),false);await page.locator('#healer .care-more > summary').click();await page.getByRole('button',{name:/^What shall we eat/}).click();
   await page.evaluate(()=>{openView('account');document.querySelector('[data-response-timings]').click()});const wait=page.getByRole('dialog',{name:'How quickly it answers'});await wait.getByText('You have not asked Swasthi anything lately, so there is nothing to tell.').waitFor();assert.equal(await wait.getByRole('button',{name:'Forget these times'}).count(),0);await wait.getByRole('button',{name:'Close',exact:true}).click();await wait.waitFor({state:'detached'});await page.evaluate(()=>openView('food'));
   // The longest wait is offered first, one press answers the question, and it can be taken back.
   const plate=page.locator('#foodActs');await plate.getByRole('button',{name:'Khichdi',exact:true}).click();await plate.getByRole('button',{name:'Poha',exact:true}).click();await plate.getByRole('button',{name:'Thepla',exact:true}).click();await plate.getByRole('button',{name:'Poha',exact:true}).click();
   await page.waitForFunction(()=>document.querySelectorAll('#foodList .bowl').length===2);await plate.getByRole('button',{name:'Put these on the plate',exact:true}).click();await page.waitForFunction(()=>document.activeElement?.id==='foodTitle'&&!document.querySelector('#foodAdd').hidden);assert.deepEqual(dishes.map(one=>one.name),['Khichdi','Thepla']);
   await page.locator('#foodAdd').click();await page.locator('#foodName').fill('Dal <b>dhokli</b>');await page.locator('#foodNeeds').fill('wheat flour, tuver dal, ');await page.locator('#foodSheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='foodTitle');
   assert.deepEqual(dishes[2].needs,['wheat flour','tuver dal']);assert.match(await page.locator('#foodTitle').textContent(),/^Dal <b>dhokli<\/b> (?:this morning|for lunch|tonight)\?$/);assert.match(await page.locator('#foodSay').textContent(),/It needs wheat flour, tuver dal\.$/);
   await plate.getByRole('button',{name:'Yes, this one',exact:true}).click();await page.waitForFunction(()=>document.getElementById('foodTitle').textContent==='Dal <b>dhokli</b> it is.');assert.equal(dishes[2].eaten.length,1);assert.equal(await page.locator('#foodList .chosen small').textContent(),'Today');assert.equal(await page.locator('#foodRows li').last().locator('b').textContent(),'Dal <b>dhokli</b>','What was eaten goes to the back of the line');
   await plate.getByRole('button',{name:'Something else after all',exact:true}).click();await page.waitForFunction(()=>!document.getElementById('foodTitle').textContent.includes('dhokli'));assert.equal(dishes[2].eaten.length,0);
   const offered=await page.locator('#foodTitle').textContent();await plate.getByRole('button',{name:'Something else',exact:true}).click();assert.notEqual(await page.locator('#foodTitle').textContent(),offered);
   await page.evaluate(()=>applyLanguage('gu'));await page.waitForFunction(()=>document.querySelector('#foodActs .sky-primary').textContent==='હા, આ જ');await page.evaluate(()=>applyLanguage('en'));
   // What runs out: the day is shown while it is written, more is added to what is left, and the words stay as they were written.
   await page.evaluate(()=>openView('supplies'));const shelf=page.locator('#suppliesActs');await shelf.getByRole('button',{name:'Gas cylinder',exact:true}).click();assert.equal(await page.locator('#supplyName').inputValue(),'Gas cylinder');assert.equal(await page.evaluate(()=>document.activeElement.id),'supplyAmount');await page.locator('#supplyAmount').fill('1');assert.match(await page.locator('#suppliesEnough').textContent(),/^Enough for 30 days, through /);await page.locator('#suppliesSheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='suppliesTitle'&&document.querySelectorAll('#suppliesList .jar-name').length===1);
   await page.locator('#suppliesAdd').click();await page.locator('#supplyName').fill('BP <b>tablets</b>');await page.locator('#supplyAmount').fill('૧૦');await page.locator('#supplyUsed').fill('2');await page.locator('#suppliesSheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='suppliesTitle'&&document.querySelectorAll('#suppliesList .jar-name').length===2);assert.equal(supplies[1].left,'10');assert.equal(supplies[1].remind_days,3);assert.equal(await page.locator('#suppliesTitle').textContent(),'BP <b>tablets</b>: enough for 5 days.');
   await shelf.getByRole('button',{name:'I bought more',exact:true}).click();await page.locator('#supplyAdded').fill('30');await page.locator('#suppliesMoreSheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='suppliesTitle'&&document.getElementById('suppliesTitle').textContent.endsWith('20 days.'));await page.evaluate(()=>applyLanguage('gu'));await page.waitForFunction(()=>document.getElementById('suppliesTitle').textContent.endsWith('20 દિવસ ચાલશે.')&&document.querySelector('#suppliesList small').textContent.endsWith('દિવસ'));await page.evaluate(()=>applyLanguage('en'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   // To bring: written as it is said, sorted by shop, marked with one touch, kept when the shop has no internet.
   await page.evaluate(()=>openView('bring'));await page.locator('#bringInput').fill('milk, 5 kg <b>rice</b>, tomatoes and crocin');await page.locator('#bringAdd').click();await page.waitForFunction(()=>document.querySelectorAll('.bring-part .bring-tick[aria-pressed=false]').length===5);
   assert.equal(await page.locator('#bringTitle').textContent(),'4 things to bring');assert.deepEqual(await page.locator('#bringList>.bring-part h2').allTextContents(),['Vegetables and fruit','For the kitchen and the house','Medicine','Other things'].filter(name=>name!=='Other things'));assert.ok((await page.locator('.bring-tick').allTextContents()).some(text=>text==='<b>rice</b>5 kg'));assert.equal(await page.locator('.bring-other>h2').textContent(),'<i>Ba</i> needs these');
   await page.locator('.bring-tick',{hasText:'Tomatoes'}).click();await page.waitForFunction(()=>document.getElementById('bringTitle').textContent==='3 things to bring');assert.equal(await page.evaluate(()=>document.activeElement.className),'bring-tick');
   await page.route('**/api/bring/*/brought',route=>route.abort());await page.evaluate(()=>Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false}));await page.locator('.bring-tick',{hasText:'Milk'}).click();await page.waitForFunction(()=>document.getElementById('bringTitle').textContent==='2 things to bring'&&!document.getElementById('bringAway').hidden);
   await page.unroute('**/api/bring/*/brought');await page.evaluate(()=>{delete navigator.onLine;dispatchEvent(new Event('online'))});await page.waitForFunction(()=>document.getElementById('bringAway').hidden&&!localStorage.getItem('swasthi-brought'));assert.equal(needs.filter(item=>item.on).length,2);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The list fits');
   // Saying where to go, or how it should look, does it.
   await page.evaluate(()=>openView('overview'));for(const [words,save] of [['akshar mota karo','Change it'],['akshar nana karo','Change it'],['bills kholo','Open it']]){await page.locator('#captureText').fill(words);assert.equal(await page.locator('#captureSave').textContent(),save);await page.locator('#captureSave').click();if(words.startsWith('akshar'))assert.equal(await page.locator('html').getAttribute('data-text-size'),words.includes('mota')?'large':'normal')}assert.equal(await page.evaluate(()=>state.currentView),'bills');
   for(const [words,save] of [['timer 10 minute','Light it'],['explain gravity','Ask']]){await page.locator('#captureText').evaluate((box,line)=>{openView('overview');box.value=line;box.dispatchEvent(new Event('input',{bubbles:true}))},words);assert.equal(await page.locator('#captureSave').textContent(),save,words)}
   await page.locator('#captureText').fill('OTP mangyo koi e');assert.match(await page.locator('#captureWay').textContent(),/Say no code/);await page.locator('#captureText').fill('');
   // A bill without a day asks for it with a touch, and a new habit can follow something that is already done.
   await page.locator('#captureText').fill('school fee 12000 bharvani che');assert.ok(await page.locator('#captureSave').isDisabled());await page.locator('#captureWhenList').getByRole('button',{name:'Tomorrow',exact:true}).click();assert.equal(await page.locator('#captureSave').isDisabled(),false);assert.ok(await page.locator('#captureWhen').isHidden());
   await page.locator('#captureText').fill('read 20 pages daily');await page.locator('#captureAnchorList').getByRole('button',{name:'After tea',exact:true}).click();assert.match(await page.locator('#captureTitle').inputValue(),/, after tea$/);await page.locator('#captureText').fill('');
   // Family health: someone is added, a number becomes a patch, a patch opens and goes, and a child's vaccines are marked.
   // A thing that was lent leaves its outline on the wall, and comes home with one press.
   await page.evaluate(()=>openView('pegs'));await page.locator('#pegsActs').getByRole('button',{name:'Write one',exact:true}).click();await page.locator('#pegsName').fill('<b>Umbrella</b>');await page.locator('#pegsWho').fill('Priya');await page.locator('#pegsForm [type=submit]').click();
   await page.locator('.wall-peg.out').click();assert.equal(await page.locator('#pegsTitle').textContent(),'<b>Umbrella</b>');assert.match(await page.locator('#pegsSay').textContent(),/^Priya has it since \d/);await page.getByRole('button',{name:'It is back',exact:true}).click();await page.locator('#pegsHome li').waitFor();assert.equal(await page.locator('.wall-peg').count(),0);assert.equal(await page.locator('#pegsTitle').textContent(),'Everything is in its place.');
   // An hour with books lights the window of its day, is changed there, and can be put out again.
   // The mobile leans to the side that took the days, a part opens, and a wish for more stays on this device.
   await page.evaluate(()=>openView('balance'));await page.locator('#balanceTitle').filter({hasText:'These weeks leaned towards doing'}).waitFor();await page.locator('.toy.people').click();assert.equal(await page.locator('#balanceTitle').textContent(),'People');await page.getByRole('button',{name:'I want more of this',exact:true}).click();assert.equal(await page.evaluate(()=>localStorage.getItem('swasthi-balance')),'people');await page.getByRole('button',{name:'The whole mobile',exact:true}).click();await page.locator('.balance-wish').filter({hasText:'In the last 7 days, 2 days.'}).waitFor();
   await page.evaluate(()=>openView('nights'));await page.locator('#nightsActs').getByRole('button',{name:'Write one',exact:true}).click();await page.locator('#nightsSubject').fill('<b>maths</b>');await page.locator('#nightsForm [type=submit]').click();assert.ok(await page.locator('#nightsError').textContent());await page.locator('#nightsHours').fill('2');await page.locator('#nightsForm [type=submit]').click();
   await page.locator('.pane.on').click();assert.equal(await page.locator('#nightsDay b').textContent(),'<b>maths</b>');await page.locator('#nightsDay').getByRole('button',{name:'Change it',exact:true}).click();await page.locator('#nightsMinutes').fill('30');await page.locator('#nightsForm [type=submit]').click();await page.locator('#nightsSay').filter({hasText:'2 hours 30 min'}).waitFor();
   // A walk stands beside the road as a stone, is changed, and is taken away again.
   await page.evaluate(()=>openView('moves'));await page.locator('#movesActs').getByRole('button',{name:'Write one',exact:true}).click();await page.locator('#movesKind').selectOption('game');await page.locator('#movesWhat').fill('<b>kabaddi</b>');await page.locator('#movesForm [type=submit]').click();await page.locator('#movesMinutes').fill('75');await page.locator('#movesForm [type=submit]').click();
   await page.locator('.milestone').click();assert.equal(await page.locator('#movesTitle').textContent(),'<b>kabaddi</b>, 1 hour 15 min');await page.getByRole('button',{name:'Change it',exact:true}).click();await page.locator('#movesKind').selectOption('walk');await page.locator('#movesKm').fill('3');await page.locator('#movesMinutes').fill('');await page.locator('#movesForm [type=submit]').click();await page.locator('.milestone').filter({hasText:'3 km'}).waitFor();
   await page.evaluate(()=>openView('kin'));await page.locator('#kinActs').getByRole('button',{name:'Add someone',exact:true}).click();await page.locator('#kinName').fill('<b>Dadi</b>');await page.locator('#kinBorn').fill('2026-12-01');await page.locator('#kinWhoForm [type=submit]').click();
   await page.waitForFunction(()=>document.getElementById('kinTitle').textContent==='<b>Dadi</b>');await page.getByRole('button',{name:'Write what you saw',exact:true}).click();await page.locator('#kinKind').selectOption('pressure');await page.locator('#kinValue').fill('150');await page.locator('#kinSecond').fill('95');await page.locator('#kinForm [type=submit]').click();
   await page.locator('.kin-patch').click();assert.equal(await page.locator('#kinTitle').textContent(),'150/95');await page.locator('#kinActs').getByRole('button',{name:'Remove',exact:true}).click();await page.locator('#kinActs').getByRole('button',{name:'Undo',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.kin-patch').length===1);
   await page.locator('#kinSteps').getByRole('button',{name:'Given',exact:true}).first().click();await page.locator('#kinForm [type=submit]').click();await page.locator('#kinSteps .given').waitFor();assert.equal(await page.locator('.kin-patch').count(),2);
   // Someday: a wish without a date, called near by chance, lived, and taken back.
   await page.evaluate(()=>openView('someday'));for(const [kind,name] of [['watch','<b>Dangal</b>'],['go','Ladakh']]){await page.locator('#somedayActs').getByRole('button',{name:'Write one',exact:true}).click();await page.locator('#somedayKind').selectOption(kind);await page.locator('#somedayName').fill(name);await page.locator('#somedaySheet [type=submit]').click();await page.waitForFunction(name=>[...document.querySelectorAll('#somedayList b')].some(node=>node.textContent===name),name)}
   assert.equal(await page.locator('#somedayTitle').textContent(),'2 things wait for a free evening');await page.getByRole('button',{name:'Pick one for me',exact:true}).click();const came=await page.locator('#somedayTitle').textContent();await page.getByRole('button',{name:'Show me another',exact:true}).click();assert.notEqual(await page.locator('#somedayTitle').textContent(),came);
   await page.locator('#somedayKinds').getByRole('button',{name:'To watch',exact:true}).click();await page.locator('.firefly').first().click();assert.equal(await page.locator('#somedayTitle').textContent(),'<b>Dangal</b>');await page.getByRole('button',{name:'I watched it',exact:true}).click();await page.waitForFunction(()=>document.getElementById('somedayTitle').textContent==='<b>Dangal</b>. You did it.');
   await page.locator('#somedayActs').getByRole('button',{name:'Undo',exact:true}).click();await page.waitForFunction(()=>document.getElementById('somedayTitle').textContent==='<b>Dangal</b>');await page.getByRole('button',{name:'Give it a day',exact:true}).click();assert.match(await page.locator('#somedayDay').inputValue(),/^\d{4}-/);await page.keyboard.press('Escape');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The fireflies fit');
   // The cycle: told with one press, ended, taken back, written by hand, and never among the places that stand near in the menu.
   await page.evaluate(()=>openView('cycle'));await page.getByRole('button',{name:'It began today',exact:true}).click();await page.waitForFunction(()=>document.getElementById('cycleTitle').textContent==='Day 1 of your period');await page.getByRole('button',{name:'It ended today',exact:true}).click();await page.waitForFunction(()=>document.getElementById('cycleTitle').textContent!=='Day 1 of your period');
   await page.locator('#cycleActs').getByRole('button',{name:'Undo',exact:true}).click();await page.waitForFunction(()=>document.getElementById('cycleTitle').textContent==='Day 1 of your period');assert.equal(await page.locator('#cycleRing .jasud').count(),1);
   await page.locator('.cycle-strand').first().click();await page.locator('#cycleNote').fill('<b>Tea</b>');await page.locator('#cycleSheet [type=submit]').click();await page.waitForFunction(()=>document.querySelector('.cycle-strand p')?.textContent==='<b>Tea</b>');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The garland fits');assert.equal(await page.evaluate(()=>(localStorage.getItem('swasthi-places')||'').includes('cycle')),false);
   // Home: what broke, if its warranty still runs, and the day it works again.
   fridge=true;await page.evaluate(async()=>{openView('home');await window.SaathiSky.reload('home')});await page.waitForFunction(()=>document.getElementById('homeTitle').textContent==='<b>Fridge</b>'&&document.querySelector('.light.window.broken'));assert.match(await page.locator('#homeSay').textContent(),/^Not working since 3 January\. Its warranty runs until 1 September/);
   await page.getByRole('button',{name:'It works again',exact:true}).click();assert.equal(await page.locator('#homeLifeKm').isVisible(),false,'A fridge has no meter');await page.locator('#homeSaid').fill('<i>Compressor</i>');await page.locator('#homeCost').fill('1500');await page.locator('#homeLifeSheet [type=submit]').click();await page.waitForFunction(()=>document.querySelectorAll('#homePast li').length===2&&!document.querySelector('.light.window.broken'));assert.deepEqual([lived[0].kind,lived[0].cost,lived[0].km,lived[0].thing_id],['fixed','1500',null,8]);assert.match(await page.locator('#homePast').textContent(),/<i>Compressor<\/i>.*1,500/);
   await page.evaluate(()=>SaathiHome.show(10));assert.match(await page.locator('#homeSay').textContent(),/42,500 km on the meter\. Next service at 45,000 km, around 21 March\. ₹4,200 so far/);await page.getByRole('button',{name:'Write what happened',exact:true}).click();await page.locator('#homeWay').selectOption('km');assert.equal(await page.locator('#homeLifeCost').isVisible(),false);assert.ok(await page.locator('#homeKm').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.locator('#homeLifeClose').click();fridge=false;
   // Gift book: one leaf for every home, and a whole wedding written at once.
   await page.evaluate(()=>openView('gifts'));await page.getByRole('button',{name:'Write a whole wedding',exact:true}).click();await page.locator('#giftsLines').fill('1. <b>Ramesh</b> kaka 1,100\nMeera masi: 501/-\nSharma family');await page.locator('#giftsWholeSheet [type=submit]').click();await page.waitForFunction(()=>/Sharma family/.test(document.getElementById('giftsWholeError').textContent));await page.locator('#giftsLines').fill('1. <b>Ramesh</b> kaka 1,100\nMeera masi: 501/-\nSharma family: clock');assert.match(await page.locator('#giftsCount').textContent(),/^3 homes, ₹1,601/);await page.locator('#giftsWholeSheet [type=submit]').click();
   await page.waitForFunction(()=>document.querySelectorAll('.toran-leaf').length===3);assert.equal(await page.locator('#giftsTitle').textContent(),'3 homes are on your toran');await page.locator('.toran-leaf').first().click();await page.waitForFunction(()=>document.querySelectorAll('#giftsPast li').length===1);assert.equal(await page.locator('#giftsTitle').textContent(),'<b>Ramesh</b> kaka');
   await page.getByRole('button',{name:'I gave them',exact:true}).click();assert.equal(await page.locator('#giftsName').inputValue(),'<b>Ramesh</b> kaka');await page.locator('#giftsAmount').fill('2100');await page.locator('#giftsSheet [type=submit]').click();await page.waitForFunction(()=>document.querySelectorAll('#giftsPast li').length===2&&document.querySelector('.toran-leaf[aria-pressed=true] .leaf.green'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The toran fits');
   // Applications: kites that climb as the answers come.
   await page.evaluate(()=>openView('applications'));await page.locator('#applicationsActs').getByRole('button',{name:'Let a kite go',exact:true}).click();await page.locator('#applicationsPlace').fill('<b>TCS</b>');await page.locator('#applicationsRole').fill('Internship');await page.locator('#applicationsSent').fill(examDay(-20));await page.locator('#applicationsSheet [type=submit]').click();
   await page.waitForFunction(()=>document.activeElement?.id==='applicationsTitle'&&document.querySelector('.kite-row.sent .kite[aria-pressed=true]'));assert.equal(await page.locator('#applicationsTitle').textContent(),'<b>TCS</b>');assert.ok(await page.locator('#applicationsStrings path.held').count(),'The chosen kite is held');
   await page.getByRole('button',{name:'Ask them kindly',exact:true}).click();assert.match(await page.locator('#applicationsPen').inputValue(),/Internship at <b>TCS<\/b>/);await page.locator('#applicationsWays').getByRole('button',{name:'Close',exact:true}).click();
   await page.getByRole('button',{name:'They called me',exact:true}).click();assert.equal(await page.locator('#applicationsStageOf').inputValue(),'called');await page.locator('#applicationsDay').fill(examDay(3));await page.locator('#applicationsSheet [type=submit]').click();await page.waitForFunction(()=>document.querySelector('.kite-row.called .kite'));
   assert.equal(await page.locator('#applicationsSteps button').count(),6);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The sky fits');
   await page.getByRole('button',{name:'They said no',exact:true}).click();await page.waitForFunction(()=>!document.getElementById('applicationsBelow').hidden);assert.equal(await page.locator('.kite-row').count(),0);assert.match(await page.locator('#applicationsGone').textContent(),/<b>TCS<\/b>/);
   await page.getByRole('button',{name:'Fly again',exact:true}).click();assert.equal(await page.locator('#applicationsStageOf').inputValue(),'ready');await page.locator('#applicationsSheet [type=submit]').click();await page.waitForFunction(()=>document.querySelector('.kite-row.ready .kite'));
   // Journeys: a train whose windows light up as things are packed.
   await page.evaluate(()=>openView('trips'));await page.locator('#tripsActs').getByRole('button',{name:'Add a journey',exact:true}).click();await page.locator('#tripsPlace').fill('<b>Goa</b>');await page.locator('#tripsFrom').fill(examDay(3));assert.equal(await page.locator('#tripsUntil').inputValue(),examDay(3));await page.locator('#tripsUntil').fill(examDay(6));await page.locator('#tripsSheet [type=submit]').click();
   await page.waitForFunction(()=>document.activeElement?.id==='tripsTitle');assert.equal(await page.locator('#tripsTitle').textContent(),'<b>Goa</b> in 3 days');await page.getByRole('button',{name:'Spectacles',exact:true}).click();await page.locator('#tripsThing').fill('Ticket, <i>Charger</i>');await page.locator('#tripsAdd [type=submit]').click();
   await page.waitForFunction(()=>document.querySelectorAll('#tripsWindows .pane').length===3);for(const pane of await page.locator('#tripsWindows .pane').all()){await pane.click();await page.waitForFunction(node=>node.getAttribute('aria-pressed')==='true',await pane.elementHandle())}
   assert.equal(await page.locator('#tripsHint').textContent(),'Every window is lit. Go without worry.');assert.ok(await page.locator('#tripsTrain.ready').count());assert.match(await page.locator('#tripsBehind').textContent(),/<i>Light bill<\/i>/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The train fits');
   await page.locator('#tripsWindows .pane-off').first().click();await page.waitForFunction(()=>document.querySelectorAll('#tripsWindows .pane').length===2);
   // Results: a sentence becomes a ring, an aim says what is still needed, and a ring can be taken away.
   await page.evaluate(()=>openView('results'));await page.locator('#resultsActs').getByRole('button',{name:'Write a result',exact:true}).click();await page.locator('#resultsSubject').fill('<b>Maths</b>');await page.locator('#resultsName').fill('Internal');await page.locator('#resultsGot').fill('૨૪');await page.locator('#resultsOut').fill('30');await page.locator('#resultsSheet [type=submit]').click();
   await page.waitForFunction(()=>document.activeElement?.id==='resultsTitle');assert.equal(await page.locator('#resultsTitle').textContent(),'<b>Maths</b>: 24 of 30.');assert.equal(await page.locator('#resultsFloor .full').count(),7);
   await page.locator('#resultsActs').getByRole('button',{name:'What do I need?',exact:true}).click();assert.equal(await page.locator('#resultsTotal').inputValue(),'100');await page.locator('#resultsAimSheet [type=submit]').click();await page.getByText('16 more from the 70 that are left make 40%.',{exact:true}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Results fit');
   await page.locator('#resultsRings button').click();await page.getByRole('button',{name:'Remove',exact:true}).last().click();await page.getByText('<b>Maths</b> is waiting for its first result.',{exact:true}).waitFor();
   // What comes every day: one tap marks the day that was different, Undo takes it back, and a month is settled.
   await page.evaluate(()=>openView('daily'));const wall=page.locator('#dailyActs');await wall.getByRole('button',{name:'Milk',exact:true}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'dailyRate');await page.locator('#dailyRate').fill('૬૦');await page.locator('#dailyUsual').fill('2');await page.locator('#dailySheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='dailyTitle'&&document.querySelector('#dailyGrid .today'));assert.equal(comers[0].rate,'60');assert.equal(comers[0].unit,'litre');
   const sum=await page.locator('#dailyTitle').textContent();await wall.getByRole('button',{name:'It did not come today',exact:true}).click();await page.locator('#dailyGrid .today.none svg').waitFor();assert.match(await page.locator('#dailyGrid .today').getAttribute('aria-label'),/did not come$/);assert.match(await page.locator('#dailySaid').textContent(),/^Milk: did not come\./);await page.locator('#dailySaid').getByRole('button',{name:'Undo',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#dailyGrid .none'));assert.equal(await page.locator('#dailyTitle').textContent(),sum);
   await page.locator('#dailyGrid .today').click();await page.locator('#dailyCame').fill('3.5');await page.locator('#dailyDaySheet [type=submit]').click();await page.locator('#dailyGrid .today.other').waitFor();assert.equal(Object.values(comers[0].marks)[0],'3.5');
   await page.locator('#dailyAdd').click();await page.locator('#dailyName').fill('<b>Savita</b>');await page.locator('#dailyWay').selectOption('month');assert.equal(await page.locator('#dailyUsual').count(),0);await page.locator('#dailyRate').fill('3000');await page.locator('#dailyRest input').first().check();await page.locator('#dailySheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='dailyTitle'&&document.getElementById('dailyTitle').textContent.startsWith('<b>Savita</b>'));assert.deepEqual(comers[1].rest_days,[0]);assert.match(await page.locator('#dailySay').textContent(),/Swasthi never cuts it/);
   await wall.getByRole('button',{name:'Settle this month',exact:true}).click();assert.equal(await page.locator('#dailyPaid').inputValue(),'3000');await page.locator('#dailyPaid').fill('3200');await page.locator('#dailyPaidSheet [type=submit]').click();await page.waitForFunction(()=>document.activeElement?.id==='dailyTitle');assert.deepEqual(comers[1].paidFor,{month:'2026-12',amount:'3200'});await page.evaluate(()=>applyLanguage('gu'));await page.waitForFunction(()=>document.getElementById('dailySay').textContent.includes('કાપતું નથી'));await page.evaluate(()=>applyLanguage('en'));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.evaluate(()=>{openView('healer');document.querySelector('#healer .care-more').open=true});await page.locator('[data-care-share]').click();
   const share=page.getByRole('dialog',{name:'Care sharing',exact:true});await share.getByText('Clinical beta is off. Existing access can still be revoked.',{exact:true}).waitFor();
   await share.getByRole('button',{name:'Revoke access',exact:true}).click();assert.equal(sharedStatus,'pending');
   await share.getByRole('button',{name:'Confirm: Revoke access',exact:true}).click();await share.getByText(/Revoked/).waitFor();assert.equal(sharedStatus,'revoked');
   await share.getByRole('button',{name:'Close',exact:true}).click();
   // Full hierarchy, keyboard/collapse and PNG export use real DOM/canvas.
   await page.evaluate(()=>{openView('mindmaps');const root={id:'root',label:'Root',desc:String.raw`Overview \(\frac{1}{2}\)`,children:Array.from({length:4},(_,i)=>({id:'p'+i,label:'Branch '+i,desc:'Description',children:Array.from({length:5},(_,j)=>({id:'s'+i+j,label:'Detail '+j,desc:'ગુજરાતી example'}))}))};state.activeMindmap={topic:'Fixture',data:{root}};displayMindmap(state.activeMindmap)});await page.locator('.mm-desc mfrac').first().waitFor();
   assert.equal(await page.locator('.mm-node').count(),25);
   const mapFit=await page.evaluate(()=>({scale:state.mmZoom,w:state.mmLayout.width*state.mmZoom,h:state.mmLayout.height*state.mmZoom,vw:document.querySelector('#mmViewport').clientWidth,vh:document.querySelector('#mmViewport').clientHeight}));assert.ok(mapFit.scale>=12/14&&mapFit.scale<=1,'Opening a map preserves readable labels');const pan=await page.evaluate(()=>{const vp=document.querySelector('#mmViewport');vp.scrollLeft=1e6;vp.scrollTop=1e6;return {x:vp.scrollLeft+vp.clientWidth,y:vp.scrollTop+vp.clientHeight,w:vp.scrollWidth,h:vp.scrollHeight}});assert.ok(pan.x>=pan.w-1&&pan.y>=pan.h-1&&pan.w>=mapFit.w-1&&pan.h>=mapFit.h-1,'All map regions remain reachable by scrolling');
   assert.equal(await page.locator('.mm-desc mfrac').count(),1);
   await page.getByRole('button',{name:'Collapse Branch 0',exact:true}).click();assert.equal(await page.locator('.mm-node').count(),20);
   await page.getByRole('button',{name:'Expand Branch 0',exact:true}).click();assert.equal(await page.locator('.mm-node').count(),25);
   const download=page.waitForEvent('download');await page.evaluate(()=>exportMindmapPng());const png=await download;
   const bytes=fs.readFileSync(await png.path());assert.equal(bytes.toString('ascii',1,4),'PNG');assert.ok(bytes.readUInt32BE(16)>1000&&bytes.readUInt32BE(20)>1000);

   await page.evaluate(()=>openView('overview'));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Dashboard must fit mobile width');
   await page.evaluate(()=>openView('tasks'));await page.waitForFunction(()=>state.loadedSections?.has('tasks'));
   await page.evaluate(()=>openView('overview'));
   await page.locator('#todayTasks').getByRole('button',{name:'Complete',exact:true}).click();
   await page.locator('#todayTasks .hub-task').waitFor({state:'detached'});
   assert.equal(await page.locator('#todayFocusTitle').textContent(),'Choose your next task.','Completing the focused task removes the stale focus title');
   await page.locator('#todayFocusStart').click();
   assert.ok(await page.locator('#taskEditor').evaluate(editor=>editor.open),'The empty-state action opens the actual task editor');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'taskTitle','The empty-state action focuses task entry');
   assert.ok(await page.locator('#tasks').isVisible(),'Empty focus leads to the working planner');
   await page.keyboard.press('Escape');
   await page.evaluate(()=>openView('tasks'));
   if(!await page.locator('#tasks .band.done').evaluate(band=>band.open))await page.locator('#tasks .band.done > summary').click();
   await page.locator('#tasks .band.done .band-rows > *').first().waitFor();
   await page.addInitScript(()=>addEventListener('DOMContentLoaded',()=>document.getElementById('newChat')?.click()));
   await page.goto(base+'/chat?conversation=7');
   await page.waitForFunction(()=>!document.querySelector('#chatInput').disabled);await page.locator('#chatInput').fill('Draft typed while history loads');assert.equal(await page.locator('#sendButton').isDisabled(),true,'Send waits for consistent saved history');
   await page.locator('.message.user').waitFor();assert.equal(await page.locator('#chatInput').inputValue(),'Draft typed while history loads');await page.locator('#chatInput').fill('');
   assert.equal(historyWhileProfilePending,true,'History should load concurrently with the profile');
   assert.equal(await page.evaluate(()=>!!window.katex),false,'The formula library waits for a formula');
   const late=await page.evaluate(async()=>{const box=document.createElement('div');SaathiMarkup.render(box,'$x^2$');const first=box.textContent;await SaathiMarkup.ready();await new Promise(done=>setTimeout(done));return [first,box.querySelectorAll('math').length]});assert.deepEqual(late,['x^2',1]);
   const math=await page.evaluate(()=>{const box=document.createElement('div');document.body.append(box);SaathiMarkup.render(box,"## Study\n- First\n- Second\n\n\\(P(E)=\\frac{1}{\\sqrt{4}}\\)\n\\[\\frac{a+b}{c}\\]\nBare: \\frac{x}{y}\n`\\frac{x}{y}`\n<img src=x onerror=alert(1)>\n\\(\\href{javascript:alert(1)}{x}\\)\n\n```js\nconst x = 1;\n```");const result={fractionFont:parseFloat(getComputedStyle(box.querySelector('mfrac').closest('.math-inline')).fontSize),fractions:box.querySelectorAll('mfrac').length,roots:box.querySelectorAll('msqrt').length,heading:box.querySelector('h2')?.textContent,list:box.querySelectorAll('li').length,code:box.querySelector('pre code')?.textContent,unsafe:box.querySelectorAll('img,script,a[href^="javascript:"]').length};box.remove();return result});
   const formatting=await page.evaluate(()=>{const box=document.createElement('div');SaathiMarkup.render(box,'#### Recall\n\n---\n###### Details');return{head:box.querySelector('h4')?.textContent,detail:box.querySelector('h6')?.textContent,rules:box.querySelectorAll('hr').length,front:parseFlashcards('[FLASHCARDS]\nFront: DNA question?\n---\nBack: Answer\n[/FLASHCARDS]').cards[0].front}});assert.deepEqual(formatting,{head:'Recall',detail:'Details',rules:1,front:'DNA question?'});
   const table=await page.evaluate(()=>{const box=document.createElement('div');SaathiMarkup.render(box,'| Formula | Meaning |\n| --- | --- |\n| $P(A|B)=\\frac{P(A\\cap B)}{P(B)}$ | Conditional |\n| \\(P(A|B)\\) | `a|b` |');return{columns:[...box.querySelectorAll('tbody tr')].map(row=>row.children.length),formulas:box.querySelectorAll('math').length,raw:box.textContent.includes('$'),errors:box.querySelectorAll('.math-error').length}});assert.deepEqual(table,{columns:[2,2],formulas:2,raw:false,errors:0});
   const nestedMath=await page.evaluate(()=>{
    const box=document.createElement('div');box.className='message-content';document.body.append(box);
    SaathiMarkup.render(box,['**Sample space ($S$):**','*Probability: $\\frac{3}{6}=\\frac{1}{2}$*','__Given \\(A\\)__ and _\\(B\\)_','**Literal `$S$` and \\$5**','**<img src=x onerror=alert(1)>**'].join('\n\n'));
    const fraction=box.querySelector('mfrac').closest('.math-inline');
    const result={strongMath:box.querySelectorAll('strong math').length,emMath:box.querySelectorAll('em math').length,code:box.querySelector('code')?.textContent,codeMath:box.querySelectorAll('code math').length,literal:box.querySelectorAll('strong')[2].textContent,unsafe:box.querySelectorAll('img,script,a[href^="javascript:"]').length,errors:box.querySelectorAll('.math-error').length,verticalOverflow:fraction.scrollHeight>fraction.clientHeight+1};
    const geometry={client:[fraction.clientWidth,fraction.clientHeight],scroll:[fraction.scrollWidth,fraction.scrollHeight],mathHeight:fraction.querySelector('math').getBoundingClientRect().height};
    box.remove();return{result,geometry};
   });
   assert.deepEqual(nestedMath.result,{strongMath:2,emMath:2,code:'$S$',codeMath:0,literal:'Literal $S$ and $5',unsafe:0,errors:0,verticalOverflow:false},'Fraction geometry: '+JSON.stringify(nestedMath.geometry));
   const failedCard=await page.evaluate(()=>visibleMessage({failed:true,content:'[FLASHCARDS]\nFront: Wrong?\nBack: Wrong.\n[/FLASHCARDS]'}));assert.ok(!failedCard.flash,'A failed generation must not look like saved cards');
   await page.evaluate(()=>{state.messages.push({id:991,role:'assistant',content:'[FLASHCARDS]\nFront: Template reading?\nBack: 5′→3′\n[/FLASHCARDS]',study_progress:{kind:'flashcards',progress:{known_indices:[0]}}});renderMessages()});
   await page.getByRole('button',{name:'Correct card',exact:true}).click();await page.getByLabel('Back',{exact:true}).fill('3′→5′');await page.getByRole('button',{name:'Save correction',exact:true}).click();await page.getByText('Corrected by you',{exact:false}).waitFor();assert.equal(cardCorrections,1);
   await page.getByRole('button',{name:'Reveal flashcard answer',exact:true}).click();assert.match(await page.locator('.flashcard-text').textContent(),/3′→5′/);
   await page.evaluate(()=>{state.messages=state.messages.filter(message=>message.id!==991);renderMessages()});
   assert.ok(math.fractionFont>=20,'Inline fractions stay readable within dense text');assert.equal(math.fractions,3);assert.equal(math.roots,1);assert.equal(math.heading,'Study');assert.equal(math.list,2);assert.equal(math.code,'const x = 1;');assert.equal(math.unsafe,0);
   await page.evaluate(()=>{const host=document.createElement('div');host.id='audit-note-link';document.body.append(host);SaathiChatActions.attach(host,{id:996,role:'assistant',content:'Saved to Notes. <SAATHI_ACTION>{"kind":"note","title":"Search","text":"Search"}</SAATHI_ACTION>',action_receipt:{kind:'note',resource_id:3},action_resource:{id:3}})});
   await page.locator('#audit-note-link a').click();await page.waitForFunction(()=>document.querySelector('[data-qn="content"]')?.value==='Search');assert.equal(await page.locator('[data-qn="content"]').inputValue(),'Search');assert.equal(new URL(page.url()).pathname,'/chat','Exact note opens without navigating to Today');await page.locator('[data-qn="close"]').click();await page.locator('#audit-note-link').evaluate(node=>node.remove());

   assert.equal(await page.locator('#chatMode').evaluate(node=>Boolean(node.closest('.composer-actions'))),true,'Mode shares the compact composer action row');
   const layout=await page.evaluate(()=>{const composer=document.querySelector('#composer').getBoundingClientRect(),toolbar=document.querySelector('.composer-toolbar').getBoundingClientRect(),send=document.querySelector('#sendButton').getBoundingClientRect();return {height:composer.height,bottom:composer.bottom,toolbarBottom:toolbar.bottom,sendBottom:send.bottom,overflow:document.documentElement.scrollWidth>innerWidth+1}});
   assert.ok(layout.height<165,'Empty composer leaves room for the conversation: '+JSON.stringify(layout));assert.ok(layout.toolbarBottom<=layout.bottom&&layout.sendBottom<=layout.bottom,'Mode and Send remain inside the compact composer');assert.equal(layout.overflow,false,'Chat fits every screen width');
   await page.locator('.quick-actions summary').click();assert.equal(await page.locator('.quick-action').first().isVisible(),true,'Learning actions remain reachable');await page.locator('.quick-actions summary').click();

   assert.equal(requests.filter(p=>p==='/api/conversations/7/messages').length,1,'Startup history must not be fetched twice');
   assert.equal(await page.locator('#voiceOpenBtn').evaluate(el=>Boolean(el.closest('#composer'))),true,'Voice belongs in composer');
   if(width<=900)await page.locator('#openSidebar').click();
   await page.waitForFunction(()=>Math.abs(document.querySelector('#sidebar').getBoundingClientRect().right-innerWidth)<1);
   const sidebar=await page.locator('#sidebar').boundingBox(),main=await page.locator('.main').boundingBox();
   assert.ok(sidebar.x>0&&Math.abs(sidebar.x+sidebar.width-width)<1,'Chat history is anchored to the right edge');
   if(width>900)assert.ok(main.x+main.width<=sidebar.x+1,'Desktop history sits to the right without overlapping the conversation');
   assert.equal(await page.locator('#sidebar .brand img').getAttribute('src'),'/saathi-icon.svg','Chat uses the existing Saathi logo');
   await page.locator('#closeSidebar').click();
   assert.equal(await page.locator('#sidebar').isVisible(),false);
   await page.locator('#openSidebar').click();
   assert.equal(await page.locator('#sidebar').isVisible(),true,'History can be reopened from the right-side control');
   if(width<=900)await page.keyboard.press('Escape');

   await page.locator('#chatInput').fill('Keep my draft');
   await page.route('**/api/conversations/7/messages?limit=100',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Temporary fixture failure'})}));
   await page.evaluate(()=>selectConversation(7));
   await page.getByRole('button',{name:'Retry loading conversation',exact:true}).waitFor();
   assert.equal(await page.locator('#chatInput').isDisabled(),false,'Typing remains usable after a history failure');
   assert.equal(await page.locator('#sendButton').isDisabled(),true);
   await page.unroute('**/api/conversations/7/messages?limit=100');
   await page.getByRole('button',{name:'Retry loading conversation',exact:true}).click();
   await page.locator('.message.user').waitFor();
   assert.equal(await page.locator('#chatInput').inputValue(),'Keep my draft');
   await page.reload();await page.locator('.message.user').waitFor();
   assert.equal(await page.locator('#chatInput').inputValue(),'Keep my draft','Draft survives browser reload');
   await page.locator('#chatInput').fill('');
   assert.equal(await page.locator('.message.user .message-content').textContent(),'Search');
   assert.equal(await page.locator('.memory-used summary').textContent(),'Sources read when this reply was created: 2');
   for(const [locale,read,requested,preparing,pageLabel] of [
    ['gu','આ જવાબ બનાવતી વખતે વાંચેલા સ્ત્રોત','આ જવાબ માટે માંગેલી Classroom માહિતી','તમારી ફાઇલ તૈયાર થઈ રહી છે…','પાનું'],
    ['hi','यह जवाब बनाते समय पढ़े गए स्रोत','इस जवाब के लिए माँगी गई Classroom जानकारी','आपकी फ़ाइल तैयार हो रही है…','पृष्ठ']
   ]){
    await page.evaluate(locale=>SaathiI18n.setLanguage(locale),locale);
    await page.evaluate(()=>{renderMessages();showRequestProgress('Preparing your upload…')});
    assert.equal(await page.locator('.memory-used summary').textContent(),read+': 2');
    assert.deepEqual(await page.locator('.memory-used li').allTextContents(),[requested,'Search'],'Only the fixed Classroom metadata is translated');
    assert.equal(await page.locator('#uploadCopy').textContent(),preparing);
    assert.equal(await page.locator('.message.user .message-content').textContent(),'Search');
    await page.evaluate(()=>{const n=state.messages.length;state.messages.push({role:'user',attachments:[{id:31,name:'Search.pdf',mime_type:'application/pdf',page_count:2}]});const body=document.createElement('div');body.id='localized-citation-fixture';addDisclosures(body,{source_pages:[{name:'Search.pdf',page:2},{name:'Search.pdf',page:99}]},n+1);state.messages.pop();document.body.append(body)});
    assert.equal(await page.locator('#localized-citation-fixture a').count(),1,'Only a valid page of the owned file becomes a link');
    assert.equal(await page.locator('#localized-citation-fixture a').textContent(),'Search.pdf · '+pageLabel+' 2');
    assert.equal(await page.locator('#localized-citation-fixture a').getAttribute('href'),'/api/attachments/31/view#page=2');
    await page.locator('#localized-citation-fixture').evaluate(node=>node.remove());
    const native=locale==='gu'?{welcome:'આજે શું સમજવું છે?',caption:'એક કરી શકાય એવું પગલું શોધો.',prompt:'આ અઠવાડિયા માટે ધ્યાનથી અનુસરી શકાય તેવી અભ્યાસ યોજના બનાવવામાં મદદ કરો.',today:'આજ',remove:'Search.pdf દૂર કરો',pages:'શોધી શકાય એવાં 2 પાનાં'}:{welcome:'आज क्या समझना है?',caption:'एक सहज अगला कदम खोजें।',prompt:'इस सप्ताह के लिए ध्यान से पढ़ने की योजना बनाने में मदद करें।',today:'आज',remove:'Search.pdf हटाएँ',pages:'2 खोजने योग्य पृष्ठ'};
    await page.evaluate(()=>{document.body.append(emptyView());renderConversations();state.selectedFiles=[{file:new File(['fixture'],'Search.pdf',{type:'application/pdf'})}];renderSelectedFiles();const fixture=messageElement({id:800,role:'user',content:'Search',attachments:[{id:31,name:'Search.pdf',mime_type:'application/pdf',size_bytes:7,extracted_page_count:2,url:'/api/attachments/31'}]},0);fixture.id='native-file-fixture';document.body.append(fixture)});
    await page.waitForFunction(text=>document.querySelector('.empty h2')?.textContent===text,native.welcome);
    assert.equal(await page.locator('.empty .prompt small').nth(1).textContent(),native.caption);
    await page.locator('.empty .prompt').nth(1).click();assert.equal(await page.locator('#chatInput').inputValue(),native.prompt,'The selected prompt is sent in the saved language');
    assert.equal(await page.evaluate(()=>formatDateGroup(new Date().toISOString())),native.today);
    assert.equal(await page.locator('.selected-file button').getAttribute('aria-label'),native.remove);
    assert.ok((await page.locator('#native-file-fixture .attachment-copy small').textContent()).includes(native.pages));
    assert.equal(await page.locator('#native-file-fixture .attachment-copy b').textContent(),'Search.pdf','Literal filenames stay untouched');
    assert.equal(await page.locator('#native-file-fixture .message-name').textContent(),locale==='gu'?'તમે':'आप');
    assert.notEqual(await page.locator('#closeSidebar').getAttribute('aria-label'),'Collapse sidebar');
    assert.notEqual(await page.locator('.conversation-menu').first().getAttribute('aria-label'),'Options for Search');
    await page.evaluate(()=>{document.querySelector('.empty').remove();document.querySelector('#native-file-fixture').remove();clearSelectedFiles();el.input.value='';updateComposer()});

   }
   await page.evaluate(()=>{setBusy(false);return SaathiI18n.setLanguage('en')});
   await page.evaluate(()=>SaathiI18n.setLanguage('gu'));
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('.message-tool')).some(el=>el.textContent==='બદલીને ફરી મોકલો'));
   assert.equal(await page.locator('.message.user .message-content').textContent(),'Search');
   assert.ok((await page.locator('.message.assistant .message-content').textContent()).includes('not executable'));
   await page.getByRole('button',{name:'બદલીને ફરી મોકલો',exact:true}).click();
   await page.locator('#editMessageText').fill('Revised question');await page.locator('#cancelMessageEdit').click();
   assert.equal(await page.locator('.message.user').count(),1);
   assert.equal(await page.locator('.message-more').count(),1);
   assert.equal(await page.locator('.message-more[open]').count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Chat must fit mobile width');
   let releaseCreate;conversationCreateGate=new Promise(resolve=>{releaseCreate=resolve});
   const creatingRequest=page.waitForRequest(request=>new URL(request.url()).pathname==='/api/conversations'&&request.method()==='POST');
   const creating=page.evaluate(()=>createConversation());await creatingRequest;
   try{
    assert.equal(await page.locator('#attachButton').isDisabled(),true,'A file cannot be selected while the new chat would discard it');
    assert.equal(await page.locator('#fileInput').isDisabled(),true,'The native file input follows the same readiness guard');
   }finally{releaseCreate();await creating;conversationCreateGate=null}
   assert.equal(await page.locator('#attachButton').isDisabled(),false,'Attachment selection resumes after the conversation exists');
   await page.waitForFunction(()=>document.querySelector('#archiveLabel').textContent==='આર્કાઇવ કરેલી વાતચીતો');
   assert.equal(await page.locator('.message').count(),0);
   assert.ok(!requests.includes('/api/conversations/8/messages'),'A newly created empty chat needs no extra history request');
   await page.locator('#chatInput').fill('Hello');
   let releaseReply;
   const replyGate=new Promise(resolve=>{releaseReply=resolve});
   await page.route('**/api/conversations/8/messages/stream',async route=>{
    await replyGate;
    await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'error',error:'Fixture finished'})+'\n'});
   });
   await page.locator('#sendButton').click();
   await page.locator('.request-stage').waitFor();assert.equal(await page.locator('.request-stage').textContent(),'Checking…','No AI-wait claim before the server identifies the work');assert.equal(await page.locator('.thinking-dots').count(),0);
   await page.evaluate(()=>setRequestStage('classroom'));
   assert.equal(await page.locator('.request-stage').textContent(),'Checking Google Classroom…');
   assert.equal(await page.locator('#sendButton').isDisabled(),false,'Stop stays available while Classroom is checked');
   assert.equal(await page.locator('#uploadStatus').isVisible(),false,'Text replies must not show upload status');
   assert.equal(await page.locator('.upload-progress').isVisible(),false,'No stray progress line');
   await page.screenshot({path:'/tmp/saathi-chat-'+width+'.png'});
   await page.locator('#chatInput').fill('Draft while waiting');await page.locator('#sendButton').click();
   await page.locator('.message.failed').waitFor();assert.equal(await page.locator('#chatInput').inputValue(),'Draft while waiting','Stop preserves a newer draft');releaseReply();
   await page.evaluate(()=>SaathiI18n.setLanguage('en'));
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   let toolsDialog=page.getByRole('dialog',{name:'Study tools',exact:true});
   await toolsDialog.getByText('Open workspace · keeps chat open',{exact:true}).click();
   assert.equal(await toolsDialog.getByRole('link',{name:'Study & Classroom',exact:true}).getAttribute('href'),'/dashboard#study');
   assert.equal(await toolsDialog.getByRole('link',{name:'Mock tests',exact:true}).getAttribute('target'),'_blank');
   assert.equal(await toolsDialog.getByRole('button',{name:'Deep study',exact:true}).isDisabled(),true);
   await toolsDialog.getByRole('button',{name:'Quiz',exact:true}).click();
   assert.equal(await page.locator('#chatMode').inputValue(),'quiz');
   await page.locator('#chatInput').fill('Keep this draft');
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByText('Save with a preview',{exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('button',{name:'Add a task',exact:true}).click();
   assert.equal(await page.locator('#chatInput').inputValue(),'Keep this draft');
   await page.locator('#chatInput').fill('');
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByText('Save with a preview',{exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('button',{name:'Add a task',exact:true}).click();
   assert.match(await page.locator('#chatInput').inputValue(),/Help me add a Planner task/);
   assert.equal(await page.locator('#chatMode').inputValue(),'normal');
   await page.locator('#chatInput').fill('');
   assert.equal(requests.filter(p=>p==='/chat-study.js').length,0,'Study generation loads only when requested');
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('button',{name:'Mock Test',exact:true}).click();
   const inlineTest=page.getByRole('dialog',{name:'Mock Test',exact:true});
   await inlineTest.getByLabel('Topic',{exact:true}).fill('Fractions');
   assert.equal(inlineGenerations,0,'Opening a tool never spends an AI call');
   await inlineTest.getByText('2 mock tests left today. New ones come 2026-10-15, 05:30 AM · Asia/Kolkata.',{exact:true}).waitFor();
   await inlineTest.getByRole('button',{name:'Generate and save',exact:true}).click();
   await inlineTest.getByText('Fixture creation failed',{exact:true}).first().waitFor();
   assert.equal(await inlineTest.getByLabel('Topic',{exact:true}).inputValue(),'Fractions');
   await inlineTest.getByRole('button',{name:'Generate and save',exact:true}).click();
   await inlineTest.getByRole('radio',{name:'A. Choice A 1',exact:true}).check();
   await inlineTest.getByRole('button',{name:'Submit answers',exact:true}).click();
   await inlineTest.getByRole('heading',{name:'Score: 1 / 5',exact:true}).waitFor();
   assert.equal(inlineGenerations,2);assert.equal(inlineSubmits,1);
   assert.equal(await inlineTest.locator('script').count(),0);
   assert.equal(new URL(page.url()).pathname,'/chat');
   await inlineTest.getByRole('button',{name:'Close',exact:true}).click();
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('button',{name:'Mock Test',exact:true}).click();
   const reopenedTest=page.getByRole('dialog',{name:'Mock Test',exact:true});
   await reopenedTest.getByText('Ready',{exact:true}).waitFor();
   await reopenedTest.getByRole('button',{name:'Open result',exact:true}).click();
   await reopenedTest.getByRole('heading',{name:'Score: 1 / 5',exact:true}).waitFor();
   assert.equal(inlineGenerations,2,'Reopening a saved job does not regenerate');
   await reopenedTest.getByRole('button',{name:'Close',exact:true}).click();
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('button',{name:'Mindmap',exact:true}).click();
   const inlineMap=page.getByRole('dialog',{name:'Mindmap',exact:true});
   await inlineMap.getByLabel('Topic',{exact:true}).fill('Newton laws');
   await inlineMap.getByRole('button',{name:'Generate and save',exact:true}).click();
   await inlineMap.getByText('Chat map branch',{exact:true}).waitFor({timeout:5000}).catch(async error=>{
    console.error('INLINE_MAP_FAILURE',JSON.stringify({width,errors,dialogs:await page.locator('dialog[open]').allTextContents(),requests:requests.slice(-20)}));
    throw error;
   });
   assert.equal(await inlineMap.locator('script').count(),0);
   assert.equal(requests.filter(p=>p==='/chat-study.js').length,1,'Both tools reuse one lazy module');
   await inlineMap.getByRole('button',{name:'Close',exact:true}).click();
   const composerDraft=await page.locator('#chatInput').inputValue();
   await page.locator('#chatInput').fill('Search');
   for(const [lang,tools,map,topic,close,inputLabel,sendLabel] of [['gu','અભ્યાસ સાધનો','માઇન્ડમેપ','વિષય','બંધ કરો','Swasthiને સંદેશ લખો','સંદેશ મોકલો'],['hi','पढ़ाई के साधन','माइंडमैप','विषय','बंद करें','Swasthi को संदेश भेजें','संदेश भेजें']]){
    await page.evaluate(lang=>SaathiI18n.setLanguage(lang),lang);
    assert.equal(await page.locator('#chatInput').getAttribute('aria-label'),inputLabel);
    assert.equal(await page.locator('#chatInput').inputValue(),'Search','Language changes cannot translate the student draft');
    await page.evaluate(()=>updateComposer());
    assert.equal(await page.locator('#sendButton').getAttribute('aria-label'),sendLabel,'Typing must keep the localized accessible name');
    await page.getByRole('button',{name:tools,exact:true}).click();
    await page.getByRole('dialog',{name:tools,exact:true}).getByRole('button',{name:map,exact:true}).click();
    await page.getByRole('dialog',{name:map,exact:true}).getByLabel(topic,{exact:true}).waitFor();
    await page.getByRole('dialog',{name:map,exact:true}).getByRole('button',{name:close,exact:true}).click();
   }
   await page.evaluate(()=>SaathiI18n.setLanguage('en'));
   await page.locator('#chatInput').fill(composerDraft);
   // The exam page opens beside the conversation, never in its place.
   await page.getByRole('button',{name:'Study tools',exact:true}).click();
   const examLink=page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('link',{name:'Plan for an exam',exact:true});
   assert.deepEqual(await examLink.evaluate(link=>[link.getAttribute('href'),link.target,link.rel]),['/dashboard#exams','_blank','noopener']);
   await page.getByRole('dialog',{name:'Study tools',exact:true}).getByRole('button',{name:'Close',exact:true}).click();
   await page.getByRole('button',{name:'Chat context',exact:true}).click();
   let chatContext=page.getByRole('dialog',{name:'Chat context',exact:true});
   assert.equal(await chatContext.getByLabel('Planner tasks',{exact:true}).isChecked(),false);
   assert.equal(await chatContext.getByLabel('Saved notes',{exact:true}).count(),0);
   await chatContext.getByLabel('Planner tasks',{exact:true}).check();await chatContext.getByRole('button',{name:'Save',exact:true}).click();
   await chatContext.getByText('Saved to your account',{exact:true}).waitFor();assert.equal(contextPrefs.tasks,true);assert.equal(contextPrefs.notes,undefined);assert.equal(contextPrefs.classroom,false);
   await chatContext.getByRole('button',{name:'Close',exact:true}).click();
   await page.evaluate(()=>{const box=document.createElement('div');document.querySelector('#messageList').append(box);SaathiChatActions.attach(box,{id:999,content:'Review this <SAATHI_ACTION>{"kind":"task"}</SAATHI_ACTION>'})});
   await page.getByRole('button',{name:'Review save preview',exact:true}).click();
   let actionDialog=page.getByRole('dialog',{name:'Review before saving',exact:true});
   await actionDialog.getByLabel('Title',{exact:true}).fill('Edited chat task');assert.equal(actionSaves,0);
   await actionDialog.getByRole('button',{name:'Save',exact:true}).click();await actionDialog.getByText('Saved to your account',{exact:true}).waitFor();assert.equal(actionSaves,1);
   assert.ok(await actionDialog.evaluate(e=>e.getBoundingClientRect().width<=innerWidth));await actionDialog.getByRole('button',{name:'Close',exact:true}).click();
   await page.evaluate(()=>{const box=document.createElement('div');box.id='confirmed-chat-map';document.querySelector('#messageList').append(box);SaathiChatActions.attach(box,{id:994,content:'Mindmap created and saved.',action_receipt:{kind:'mindmap',resource_id:62},action_resource:{summary:'Saved study map',root:{label:String.raw`\(P(E)\)`,desc:String.raw`## Chance
- Formula: \(\frac{1}{2}\)
<img src=x onerror=alert(1)>`,children:[]}}})});
   await page.locator('#confirmed-chat-map mfrac').first().waitFor();assert.equal(await page.locator('#confirmed-chat-map mfrac').count(),1);
   assert.equal(await page.locator('#confirmed-chat-map li').count(),1);
   assert.equal(await page.locator('#confirmed-chat-map img').count(),0);
   await page.evaluate(()=>{const box=document.createElement('div');box.id='failed-markerless-action';document.querySelector('#messageList').append(box);SaathiChatActions.attach(box,{id:993,content:'Failed: Nothing was saved.\nRetry when ready.',action_error:'Nothing was saved.'})});
   assert.equal(await page.locator('#failed-markerless-action').getByRole('button',{name:'Retry',exact:true}).count(),1);
   assert.equal(await page.locator('#failed-markerless-action').getByRole('button',{name:'Review save preview',exact:true}).count(),0);
   const actionWrites=actionSaves;
   await page.evaluate(()=>{const box=document.createElement('div');box.id='confirmed-chat-memory';document.querySelector('#messageList').append(box);SaathiChatActions.attach(box,{id:998,auto_action:true,action_receipt:{kind:'memory',resource_id:12},content:'Details prepared. <SAATHI_ACTION>{"kind":"memory","title":"Home city","text":"Ahmedabad <script>window.injected=true</script>"}</SAATHI_ACTION>'})});
   await page.locator('#confirmed-chat-memory').getByText('Saved · Memory',{exact:true}).waitFor();
   await page.locator('#confirmed-chat-memory summary').click();
   assert.ok((await page.locator('#confirmed-chat-memory').innerText()).includes('Ahmedabad <script>'));
   assert.equal(await page.evaluate(()=>window.injected),undefined);
   assert.equal(actionSaves,actionWrites,'Server-confirmed actions must not be executed again by the browser');
   assert.equal(await page.locator('#confirmed-chat-memory a').getAttribute('href'),'/dashboard?memory=12#memory');
   const reminderStatus=await page.evaluate(()=>{const box=document.createElement('div');document.body.append(box);const past=new Date(Date.now()-86400000).toISOString(),future=new Date(Date.now()+86400000).toISOString(),message={id:990,content:'Reminder saved. <SAATHI_ACTION>'+JSON.stringify({kind:'reminder',title:'Revision',at:past})+'</SAATHI_ACTION>',action_receipt:{kind:'reminder',resource_id:90},action_resource:{title:'Revision',active:true,at:past}};SaathiChatActions.attach(box,message);const overdue=box.textContent;box.replaceChildren();message.action_resource.at=future;SaathiChatActions.attach(box,message);const rescheduled=box.textContent;box.remove();return{overdue,rescheduled}});assert.ok(reminderStatus.overdue.includes('Overdue'));assert.ok(reminderStatus.rescheduled.includes('Scheduled')&&!reminderStatus.rescheduled.includes('Overdue'),'Receipt status uses the current saved schedule');
   await page.evaluate(plan=>{state.messages.push({id:992,role:'assistant',created_at:new Date().toISOString(),auto_action:true,action_error:'Automatic save was not authorised.',content:'Failed: Automatic save was not authorised.\nRetry when ready.\n<SAATHI_ACTION>'+JSON.stringify(plan)+'</SAATHI_ACTION>'});renderMessages()},chatPlan);
   assert.equal(chatPlanSaves,0,'An unsaved preview must wait for user confirmation');
   const planMessage=page.locator('.message[data-message-id="992"]');
   await planMessage.getByRole('button',{name:'Review save preview',exact:true}).click();
   actionDialog=page.getByRole('dialog',{name:'Review before saving',exact:true});
   await actionDialog.getByLabel('Title',{exact:true}).waitFor();
   const planPreview=await actionDialog.innerText();assert.ok(planPreview.includes('Asia/Kolkata')&&planPreview.includes('17')&&planPreview.includes('18'));assert.equal((planPreview.match(/15 minutes/g)||[]).length,2);
   await actionDialog.getByRole('button',{name:'Save',exact:true}).click();await actionDialog.getByText('Saved to your account',{exact:true}).waitFor();
   assert.equal(chatPlanSaves,1);assert.ok(!(await planMessage.innerText()).includes('Failed'));assert.ok(!(await planMessage.innerText()).includes('Not saved'));assert.equal(await planMessage.getByRole('button',{name:'Retry',exact:true}).count(),0);
   assert.equal(await page.evaluate(()=>state.messages.find(message=>message.id===992).action_error),undefined);
   await actionDialog.getByRole('button',{name:'Close',exact:true}).click();
   await page.evaluate(()=>{state.conversations[0].preview='Ready to review <SAATHI_ACTION>{\"kind\":\"task\"}</SAATHI_ACTION>';renderConversations()});
   assert.ok(!(await page.locator('#history').textContent()).includes('SAATHI_ACTION'),'Sidebar previews must hide action metadata');
   const beforeCreate=requests.filter(p=>p==='/api/conversations').length;
   if(!await page.locator('#newChat').isVisible())await page.locator('#openSidebar').click();
   await page.locator('#newChat').click();
   assert.equal(await page.locator('#chatInput').isDisabled(),true);assert.equal(await page.locator('#sendButton').isDisabled(),true);
   await page.evaluate(()=>document.querySelector('#newChat').click());
   await page.waitForFunction(()=>state.creatingConversation===false&&state.activeId===8);
   assert.equal(requests.filter(p=>p==='/api/conversations').length-beforeCreate,1,'Double-click must create only one conversation');
   await page.goto(base+'/dashboard#mocktests');await page.waitForFunction(()=>typeof renderTestResults==='function');
   await page.evaluate(()=>renderTestResults({attempt:{score:1,total_questions:1,accuracy_percentage:100,time_spent_seconds:20,excluded_questions:1,created_at:new Date().toISOString()},review:[{id:1,question:'Dice probability',options:{B:'\\frac{5}{108}',C:'10/216'},user_answer:'C',correct_answer:'B',accepted_answers:['B','C'],graded:true,is_correct:true,answer_verified:true,explanation:'10 equally likely favourable outcomes out of 216.'},{id:2,question:'Unresolved key',options:{A:'First',B:'Second'},user_answer:'B',correct_answer:null,graded:false,is_correct:null,quality_note:'The key and explanation disagree.'}]}));
   assert.equal(await page.locator('#reviewQuestionsList .review-status-pill.wrong').count(),0);assert.equal(await page.locator('#reviewQuestionsList .review-status-pill.correct').count(),1);assert.match(await page.locator('#reviewQuestionsList').textContent(),/Not scored/);assert.ok(await page.locator('#reviewQuestionsList mfrac').count()>0);assert.equal(await page.locator('#resHeroTitle').textContent(),'You knew 1 of 1.');assert.equal(await page.locator('[onclick="downloadScorecardPng()"]').count(),1);
   await page.goto(base+'/dashboard?task=1#tasks');await page.waitForFunction(()=>state.linkedResourceHandled?.has('task'));assert.equal(await page.locator('[data-record-kind="task"][data-record-id="1"]').count(),1);assert.equal(await page.evaluate(()=>state.currentView),'tasks');
   const mapGenerations=requests.filter(url=>url==='/api/mindmaps/generate').length;
   await page.goto(base+'/dashboard?mindmap=62#mindmaps');
   await page.locator('#mindmapViewerWrap').waitFor({state:'visible'});
   assert.equal(await page.locator('#mindmapActiveTitle').textContent(),'Exact linked map');
   assert.ok((await page.locator('#mmNodes').textContent()).includes('Exact linked root'));
   assert.equal(requests.filter(url=>url==='/api/mindmaps/62').length,1,'A cold receipt link loads the exact record once');
   assert.equal(requests.filter(url=>url==='/api/mindmaps/generate').length,mapGenerations,'Reopening never regenerates or charges quota');
   await page.goto(base+'/chat?classroom_file=11111111-1111-4111-8111-111111111111');
   await page.waitForFunction(()=>state.ready&&!state.loadingConversation);
   await page.locator('.classroom-file-review').waitFor();
   await page.evaluate(()=>{clearSelectedFiles();el.input.value='Keep this exact message';updateComposer()});
   const sendsBeforeClassroom=requests.filter(url=>/\/api\/conversations\/\d+\/messages$/.test(url)).length;
   await page.locator('.classroom-file-review button').first().click();
   await page.waitForFunction(()=>state.selectedFiles.length===1);
   assert.equal(await page.locator('#chatInput').inputValue(),'Keep this exact message');
   assert.equal(await page.locator('#fileOnly').isChecked(),true);
   assert.equal(await page.locator('.selected-copy').textContent(),'Synthetic.pdf18 B');
   assert.equal(await page.locator('.classroom-file-review').count(),0);
   assert.equal(requests.filter(url=>/\/api\/conversations\/\d+\/messages$/.test(url)).length,sendsBeforeClassroom,'File preparation never sends to AI');
   const classroomFit=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert(classroomFit.scroll<=classroomFit.width+1,'Classroom attachment must fit '+width+'px');
   await page.goto(base+'/');
   await page.locator('#heroCta').waitFor();
   for(const screen of [320,360,390,768,1280]){
    await page.setViewportSize({width:screen,height:900});
    const fit=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].map(el=>({tag:el.tagName,cls:el.className,rect:el.getBoundingClientRect()})).filter(x=>x.rect.width&&x.rect.height&&(x.rect.right>innerWidth+1||x.rect.left< -1)).slice(0,12).map(x=>({tag:x.tag,cls:x.cls,left:x.rect.left,right:x.rect.right}))}));
    assert.ok(fit.scroll<=fit.width+1,'Landing must fit '+screen+'px: '+JSON.stringify(fit));
    assert.ok(await page.locator('#heroCta').isVisible(),'Primary action remains visible');
    assert.ok(await page.locator('#navCta').isVisible(),'The way in stays in the header');
   }
   await page.locator('[data-ask="ba"]').click();
   assert.equal(await page.locator('[data-told]:visible .sentence').textContent(),'You last talked to Ba on Sunday, 20 December.','One question shows its one answer');
   assert.deepEqual(await page.locator('[data-ask]:visible').evaluateAll(all=>all.map(one=>one.dataset.ask)),['gas','food','paid'],'The other questions stay in reach');
   await page.locator('[data-lang="gu"]').click();
   await page.waitForFunction(()=>document.getElementById('navCta').textContent==='Swasthi ખોલો');
   assert.match(await page.locator('#heroH1').textContent(),/શાંત જગ્યા/);assert.equal(await page.locator('#morning h2').textContent(),'એક વાક્ય પૂરતું છે.');
   assert.match(await page.locator('[data-told]:visible .sentence').textContent(),/^બા સાથે છેલ્લે/,'An open answer follows the chosen language');
   assert.equal(await page.locator('#people img').getAttribute('src'),'/landing-people-gu.webp','Screens follow the chosen language');
   await page.locator('[data-lang="hi"]').click();
   assert.equal(await page.locator('#navCta').textContent(),'Swasthi खोलें');
   assert.match(await page.locator('#heroH1').textContent(),/शांत जगह/);assert.equal(await page.locator('#bills img').getAttribute('src'),'/landing-bills-hi.webp');
   await page.locator('[data-waitlist]').click();assert.ok(await page.locator('#waitlistDialog').isVisible());await page.keyboard.press('Escape');
   await page.route('**/api/me',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({user:null,csrf_token:'fixture'})}));
   await page.goto(base+'/account.html?tab=login&lang=gu');await page.waitForFunction(()=>document.getElementById('title').textContent.includes('તમારો દિવસ'));
   for(const screen of [320,390,768,1280]){await page.setViewportSize({width:screen,height:760});for(const tab of ['signup','login']){await page.evaluate(value=>switchTab(value),tab);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Account must fit '+screen+'px')}}
   await page.locator('#loginPassword').fill('visible-1');await page.locator('#loginForm .password-visibility').click();assert.equal(await page.locator('#loginPassword').getAttribute('type'),'text');
   assert.deepEqual(errors,[],'No uncaught errors in real pages');
   console.log('PASS: real Chromium '+width+'px, deferred tools/retry, English/Gujarati, private user text, focus reopen, search escaping and chat edit cancellation');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
