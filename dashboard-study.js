/* Mock tests. Each test is a ring of small stars, one for every question: lit where the person knew it, dim where they do not know it yet. */
const testSky=window.SaathiSky,testFields={};
const testSay=(template,values={})=>Object.entries(values).reduce((text,[key,value])=>text.replace('{'+key+'}',value),testSky.t(template));
function saveMockDraft(){
  if(!state.activeTest||state.lastAttemptResult?.test?.id===state.activeTest.id)return;
  window.SaathiRecovery?.saveDraft('mock',state.activeTest.id,{answers:state.activeTestAnswers,flags:[...state.activeTestFlags],index:state.activeTestIndex});
}
function restoreMockDraft(){
  const draft=window.SaathiRecovery?.getDraft('mock',state.activeTest?.id);if(!draft)return;
  const ids=new Set((state.activeTest.questions||[]).map((q,i)=>String(q.id||i+1)));
  state.activeTestAnswers=Object.fromEntries(Object.entries(draft.answers||{}).filter(([id,answer])=>ids.has(id)&&['A','B','C','D'].includes(answer)));
  state.activeTestFlags=new Set((Array.isArray(draft.flags)?draft.flags:[]).filter(id=>ids.has(String(id))));
  state.activeTestIndex=Number.isInteger(draft.index)?Math.max(0,Math.min(draft.index,ids.size-1)):0;
}
function testStars(total,known,size=74){
  const shown=Math.max(1,Math.min(30,total)),lit=Math.round(shown*Math.min(1,known/Math.max(1,total))),radius=size/2-6,dot=Math.min(size/(size>100?24:16),radius*2.4/shown);
  const spots=Array.from({length:shown},(_,n)=>{const angle=n/shown*Math.PI*2-Math.PI/2;return [(size/2+radius*Math.cos(angle)).toFixed(1),(size/2+radius*Math.sin(angle)).toFixed(1)]});
  return `<svg class="test-stars" viewBox="0 0 ${size} ${size}" aria-hidden="true"><path d="M${spots.map(spot=>spot.join(' ')).join('L')}Z"/>`+spots.map(([x,y],n)=>`<circle class="${n<lit?'lit':''}" cx="${x}" cy="${y}" r="${(n<lit?dot:dot*.62).toFixed(1)}"/>`).join('')+'</svg>';
}
const testCount=test=>test.graded_count??test.question_count;
const testOver=test=>test.score==null&&new Date(test.created_at).getTime()+test.time_limit_minutes*60000<=Date.now();
function testLine(test){return test.score!=null?testSay('{known} of {total}',{known:test.score,total:testCount(test)}):testSky.t(testOver(test)?'Time ran out':'Not finished')}

function drawTests(){
  const stage=$('testStage'),width=stage.clientWidth,height=stage.clientHeight;if(!width)return;
  const phone=width<560,across=phone?2:3,rows=Math.max(1,Math.min(3,Math.floor((height-(phone?40:110))/136))),tests=(state.mockTests||[]).slice(0,across*rows),cell=width/across,w=Math.min(cell-10,180),step=Math.min(176,(height-(phone?40:110))/rows),lead=Math.max(28,(height-(phone?20:90)-step*Math.ceil(tests.length/across))/2);
  // Before the first test, the ring that is waiting to be lit.
  const hint=$('testHint');hint.hidden=!!tests.length;if(!tests.length&&!hint.firstChild)hint.innerHTML=testStars(7,0,150);
  testSky.lights($('testList'),tests.map((test,n)=>({key:test.id,x:cell*(n%across+.5),y:lead+step*Math.floor(n/across)+(n%across%2?phone?0:22:0),w,name:test.topic,line:testLine(test),chosen:test.id===state.mockChosen,cls:'ring',vars:{'--near':'0'}})),id=>{state.mockChosen=id;renderMockTestHistory(false);testSky.focus($('testTitle'),$('testSky'))});
  for(const button of $('testList').querySelectorAll('.ring')){const test=tests.find(item=>String(item.id)===button.dataset.key),mark=testCount(test)+'/'+(test.score??0);if(button.dataset.mark!==mark){button.dataset.mark=mark;button.firstChild.innerHTML=testStars(testCount(test),test.score??0)}}
}
function testWords(){
  const {t,own,action}=testSky,title=$('testTitle'),line=$('testSay'),acts=$('testActs'),test=(state.mockTests||[]).find(item=>item.id===state.mockChosen);acts.replaceChildren();for(const node of [title,line]){node.removeAttribute('data-user-content');node.textContent=''}
  if(test){
    const day=new Intl.DateTimeFormat((document.documentElement.lang||'en')+'-IN',{timeZone:window.SaathiClock?.zone?.()||undefined,day:'numeric',month:'long'}).format(new Date(test.attempted_at||test.created_at));
    own(title).textContent=test.topic;line.textContent=(test.score!=null?testSay('You knew {known} of {total}.',{known:test.score,total:testCount(test)}):testSky.t(testOver(test)?'The time for this one ran out.':'This one is waiting for you.'))+' '+day+'.';
    if(!testOver(test))acts.append(action(test.score!=null?'See the answers':'Go on with it',()=>quickStartFromHistory(test),'sky-primary'));
    acts.append(action('Ask me again',()=>prepareFreshPractice(test),testOver(test)?'sky-primary':'sky-link'),action('All of them',()=>{state.mockChosen=null;renderMockTestHistory(false);title.focus()}));return;
  }
  title.textContent=t('Find out what you already know.');
  line.textContent=t(state.mockHistoryError||(!state.mockHistoryReady?'Loading saved mock tests…':'A few questions on anything. What you miss comes back in Study when it is time.'));
  acts.append(action('Ask me questions',()=>openTestSheet(),'sky-primary'));
}
function testSentence(){
  const {t,field,choices,sentence}=testSky,make=(tag,id,options)=>testFields[id]||=field(tag,id,options);
  const topic=make('input','testTopic',{maxLength:150,required:true,autocomplete:'off'}),count=make('select','testCount'),level=make('select','testDifficulty'),time=make('select','testTimeLimit'),language=make('select','testLanguage'),fresh=!count.options.length;
  choices(count,[5,10,20],value=>value);choices(level,['easy','medium','hard'],value=>t({easy:'easy ones',medium:'exam-like ones',hard:'hard ones'}[value]));choices(time,[5,10,15,30],value=>testSay('{count} minutes',{count:value}));choices(language,['en','gu','hi'],value=>({en:'English',gu:'ગુજરાતી',hi:'हिन्दी'}[value]));
  if(fresh){count.value='5';level.value='medium';time.value='10';language.value=state.user?.language||'en'}
  topic.placeholder=t('Photosynthesis');for(const [node,label] of [[topic,'Topic'],[count,'How many questions'],[level,'How hard'],[time,'How long'],[language,'Language']])node.setAttribute('aria-label',t(label));
  sentence($('testSentence'),'Ask me {count} questions about {topic}: {level}, in {language}, with {time}.',{count,topic,level,time,language});
}
function openTestSheet(){testSentence();$('testError').textContent='';if(!$('testSheet').open)$('testSheet').showModal();$('testTopic').focus()}
function showTestPart(name){for(const [part,id] of Object.entries({creator:'mockTestCreatorBox',runner:'mockTestRunnerBox',results:'mockTestResultsBox'}))$(id).style.display=part===name?'block':'none'}

function renderMockTestHistory(refresh=true){
  testSentence();testWords();drawTests();if(!refresh)return;
  window.SaathiJobs?.showAllowance($('mockAllowance'),'mock',api,allowance=>{state.mockRemaining=allowance?.remaining??null;if($('testSubmitBtn'))$('testSubmitBtn').disabled=state.testGenerating||!allowance||allowance.remaining<=0});
  const box=$('mockTestHistoryList');state.mockJobsStop?.();box.replaceChildren();
  if(window.SaathiJobs)state.mockJobsStop=SaathiJobs.render(box,{kind:'mock',api,visible:job=>job.status!=='ready'||!(state.mockTests||[]).some(test=>Number(test.id)===Number(job.result_id)),open:(_result,job)=>quickStartFromHistory({id:job.result_id}),retry:request=>{openTestSheet();for(const [key,id] of Object.entries({topic:'testTopic',difficulty:'testDifficulty',question_count:'testCount',time_limit_minutes:'testTimeLimit',language:'testLanguage'}))$(id).value=request[key];return generateMockTest()}});
}

function prepareFreshPractice(test){
  if(state.testSubmitting||state.testGenerating)return;
  state.testLoadSequence=(state.testLoadSequence||0)+1;clearInterval(state.testTimerInterval);
  state.activeTest=null;state.lastAttemptResult=null;showTestPart('creator');openTestSheet();
  $('testTopic').value=test.topic;$('testCount').value=test.question_count;$('testDifficulty').value=test.difficulty;$('testTimeLimit').value=test.time_limit_minutes;$('testLanguage').value=test.language||state.user?.language||'en';
}

function openTestRun(test,seconds){
  if($('testSheet').open)$('testSheet').close();showTestPart('runner');$('runnerTopicTitle').textContent=test.topic;
  state.testTotalSeconds=(test.time_limit_minutes||10)*60;state.testSecondsLeft=seconds??state.testTotalSeconds;
  restoreMockDraft();startTestTimer();renderQuestion(state.activeTestIndex);$('qTextDisplay').focus();scrollTo({top:0});
}
async function quickStartFromHistory(test){
  if(state.testSubmitting||state.testGenerating)return;const sequence=state.testLoadSequence=(state.testLoadSequence||0)+1;clearInterval(state.testTimerInterval);
  try{
    const response=await api('/api/mock-tests/'+test.id);if(sequence!==state.testLoadSequence)return;
    state.activeTest=response.test;state.activeTestAnswers={};state.activeTestFlags=new Set();state.activeTestIndex=0;
    if(response.result){window.SaathiRecovery?.removeDraft('mock',test.id);state.lastAttemptResult=response.result;renderTestResults(response.result);return}
    const remaining=Math.ceil((new Date(response.test.expires_at).getTime()-Date.now())/1000);
    if(remaining<=0){prepareFreshPractice(response.test);toast(testSky.t('The time for this one ran out.'));return}
    openTestRun(response.test,remaining);
  }catch(error){if(sequence===state.testLoadSequence)toast(error.message,'error')}
}

async function generateMockTest(event){
  if(event)event.preventDefault();
  if(state.testSubmitting||state.testGenerating)return;state.testGenerating=true;state.testLoadSequence=(state.testLoadSequence||0)+1;
  const btn=$('testSubmitBtn'),say=text=>window.SaathiI18n?.t(text)||text,originalText=btn.textContent;
  btn.disabled=true;btn.textContent=say('Checking allowance…');$('testError').textContent='';
  const payload={
    topic:$('testTopic').value.trim(),
    question_count:parseInt($('testCount').value,10)||10,
    difficulty:$('testDifficulty').value||'medium',
    time_limit_minutes:parseInt($('testTimeLimit').value,10)||10,
    language:$('testLanguage').value||'en'
  };
  try{
    const res=window.SaathiJobs?await SaathiJobs.create('mock',payload,api,phase=>{btn.textContent=say(phase==='waiting'?'Waiting for result…':'Generating exam with AI…')}):await api('/api/mock-tests/generate',{method:'POST',body:JSON.stringify(payload)});
    if(!res.test?.questions?.length)throw new Error('This test has no questions. Please retry.');
    state.activeTest=res.test;state.activeTestAnswers={};state.activeTestFlags=new Set();state.activeTestIndex=0;
    openTestRun(res.test);
  }catch(error){
    $('testError').textContent=say(error.message);if(!$('testSheet').open)toast(error.message,'error');
  }finally{
    state.testGenerating=false;btn.disabled=state.mockRemaining==null||state.mockRemaining<=0;
    btn.textContent=originalText;
  }
}

function startTestTimer(){
  clearInterval(state.testTimerInterval);
  updateTimerDisplay();
  state.testTimerInterval=setInterval(()=>{
    state.testSecondsLeft=Math.max(0,Math.ceil((new Date(state.activeTest.expires_at).getTime()-Date.now())/1000));
    updateTimerDisplay();
    if(state.testSecondsLeft<=0){
      clearInterval(state.testTimerInterval);
      toast(testSky.t('Time is up. Your answers are being checked.'));
      submitMockTest(true);
    }
  },1000);
}

function updateTimerDisplay(){
  const display=$('runnerTimerDisplay');if(!display)return;
  const left=state.testSecondsLeft,clock=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
  display.textContent=testSay('{time} left',{time:clock});display.classList.toggle('soon',left<=120);
}

function renderQuestion(index){
  const questions=state.activeTest?.questions||[],{t}=testSky;if(!questions.length)return;
  index=Math.max(0,Math.min(questions.length-1,index));state.activeTestIndex=index;saveMockDraft();
  const q=questions[index],qId=q.id||(index+1),current=state.activeTestAnswers[qId],later=state.activeTestFlags.has(qId);
  $('qNumberDisplay').textContent=testSay('Question {number} of {total}',{number:index+1,total:questions.length});
  SaathiMarkup.render($('qTextDisplay'),q.question);
  $('qFlagBtn').textContent=t(later?'Marked to look at again':'Look at this again later');$('qFlagBtn').setAttribute('aria-pressed',String(later));
  $('qOptionsWrap').replaceChildren(...['A','B','C','D'].map(letter=>{
    const button=document.createElement('button'),name=document.createElement('b'),words=document.createElement('span');button.type='button';button.className='test-option'+(current===letter?' selected':'');button.setAttribute('aria-pressed',String(current===letter));
    name.textContent=letter;SaathiMarkup.inline(words,q.options?.[letter]||'');button.append(name,words);button.onclick=()=>selectOption(qId,letter);return button;
  }));
  $('qPrevBtn').hidden=index===0;$('qNextBtn').textContent=t(index===questions.length-1?'Finish':'Next question');
  renderPalette();
}

function selectOption(qId,letter){
  if(state.testSubmitting||Date.now()>=new Date(state.activeTest.expires_at).getTime())return;
  state.activeTestAnswers[qId]=letter;renderQuestion(state.activeTestIndex);
  $('qOptionsWrap').querySelector('.selected')?.focus();
}

function toggleFlagCurrentQuestion(){
  const q=state.activeTest?.questions?.[state.activeTestIndex];if(state.testSubmitting||!q)return;
  const qId=q.id||(state.activeTestIndex+1);if(!state.activeTestFlags.delete(qId))state.activeTestFlags.add(qId);renderQuestion(state.activeTestIndex);
}

function navQuestion(delta){
  const target=state.activeTestIndex+delta;if(target>=(state.activeTest?.questions||[]).length)return confirmSubmitTest();
  renderQuestion(target);$('qTextDisplay').focus();
}

function renderPalette(){
  $('paletteGrid').replaceChildren(...(state.activeTest?.questions||[]).map((q,index)=>{
    const qId=q.id||(index+1),answered=Boolean(state.activeTestAnswers[qId]),later=state.activeTestFlags.has(qId),here=index===state.activeTestIndex,button=document.createElement('button');
    button.type='button';button.className='test-dot'+(answered?' answered':'')+(later?' later':'')+(here?' here':'');button.append(document.createElement('i'));button.onclick=()=>{renderQuestion(index);$('qTextDisplay').focus()};
    button.setAttribute('aria-label',testSay('Question {number}',{number:index+1})+', '+testSky.t(answered?'answered':'not answered')+(later?', '+testSky.t('Marked to look at again'):''));if(here)button.setAttribute('aria-current','step');return button;
  }));
}

async function confirmSubmitTest(){
  const total=state.activeTest?.questions?.length||0,open=total-Object.keys(state.activeTestAnswers).length;
  if(await confirmAction({title:testSky.t('Finish now?'),message:open?testSay(open===1?'One question has no answer yet.':'{count} questions have no answer yet.',{count:open}):testSky.t('Every question has an answer.'),confirmLabel:testSky.t('Finish')}))return submitMockTest();
}

async function submitMockTest(){
  const testId=state.activeTest?.id;if(!testId||state.testSubmitting)return;
  state.testSubmitting=true;saveMockDraft();clearInterval(state.testTimerInterval);
  const finish=$('runnerSubmitBtn');finish.disabled=true;
  try{
    const res=await api(`/api/mock-tests/${testId}/submit`,{method:'POST',body:JSON.stringify({answers:state.activeTestAnswers,time_taken_seconds:Math.max(1,state.testTotalSeconds-state.testSecondsLeft)})});
    window.SaathiRecovery?.removeDraft('mock',testId);state.lastAttemptResult=res;renderTestResults(res);
    if(!res.attempt.excluded_questions&&res.review.every(item=>item.answer_verified))playChime()
    state.loadedSections?.delete('study');
    api('/api/mock-tests/history').then(data=>{state.mockTests=data.tests||[];state.mockHistoryReady=true;state.mockHistoryError=null;renderMockTestHistory()}).catch(()=>{});
  }catch(error){
    toast(error.message,'error');if(Date.now()<new Date(state.activeTest.expires_at).getTime())startTestTimer();
  }finally{state.testSubmitting=false;finish.disabled=false}
}

function renderTestResults(data){
  const {t,own,el}=testSky,attempt=data.attempt,review=data.review||[],total=attempt.total_questions,test=state.activeTest,missed=review.some(item=>item.graded!==false&&item.is_correct===false);
  showTestPart('results');$('resultStars').innerHTML=testStars(total,attempt.score,260);
  $('resHeroTitle').textContent=total?testSay('You knew {known} of {total}.',{known:attempt.score,total}):t('Nothing could be scored.');
  $('resHeroSub').textContent=[missed?t('What slipped will come back in Study when it is time.'):'',attempt.excluded_questions?testSay('{count} left out, because the question itself was doubtful.',{count:attempt.excluded_questions}):'',t('AI wrote these, so check anything important in your book.')].filter(Boolean).join(' ');
  $('reviewQuestionsList').replaceChildren(...review.map((item,index)=>{
    const row=el('article',null,'test-answer'),mark=el('span',null,'review-status-pill'),question=el('h3'),lines=el('dl'),why=el('div',null,'test-why');
    const [cls,words]=item.graded===false?['','Not scored, needs another look']:item.is_correct?['correct',item.answer_verified?'You knew this':'Same as the AI answer']:item.user_answer?[item.answer_verified?'wrong':'',item.answer_verified?'Not yet':'Different from the AI answer']:['','No answer'];
    if(cls)mark.classList.add(cls);mark.textContent=(index+1)+'. '+t(words);SaathiMarkup.render(question,item.question);
    const line=(label,value)=>{const name=el('dt',t(label)),text=el('dd');SaathiMarkup.render(text,value);lines.append(name,text)};
    if(item.user_answer)line('You said',item.user_answer+': '+(item.options?.[item.user_answer]||''));
    if(item.graded!==false&&!(item.is_correct&&(item.accepted_answers||[]).length<2))line(item.answer_verified?'The answer':'The AI answer',(item.accepted_answers||[item.correct_answer]).map(letter=>letter+': '+(item.options?.[letter]||'')).join('\n'));
    SaathiMarkup.render(why,item.graded===false?item.quality_note:item.explanation||'');own(question);own(why);row.append(mark,question,lines,why);return row;
  }));
  drawTestPicture(data);$('resHeroTitle').focus();scrollTo({top:0});
}

/** The picture someone may keep or send. It holds the topic and the stars, never a name. */
function drawTestPicture(data){
  const canvas=$('scorecardCanvas'),pen=canvas?.getContext('2d');if(!pen)return;
  const {score,total_questions:total}=data.attempt,face=getComputedStyle(document.body).fontFamily,sky=pen.createLinearGradient(0,0,0,1350),spread=value=>{const x=Math.sin(value)*43758.5453;return x-Math.floor(x)};
  sky.addColorStop(0,'#050d18');sky.addColorStop(.62,'#12304a');sky.addColorStop(1,'#8a7a72');pen.globalAlpha=1;pen.fillStyle=sky;pen.fillRect(0,0,1080,1350);
  for(let n=1;n<170;n++){pen.globalAlpha=.1+.5*spread(n*3.7)**3;pen.fillStyle='#dcebf4';pen.beginPath();pen.arc(1080*spread(n*12.9),1000*spread(n*78.2),1+1.6*spread(n*37.7),0,7);pen.fill()}
  pen.globalAlpha=1;pen.fillStyle='#06131b';pen.beginPath();pen.ellipse(540,1720,1300,520,0,0,7);pen.fill();
  const shown=Math.max(1,Math.min(30,total)),lit=Math.round(shown*score/Math.max(1,total));
  const at=n=>{const angle=n/shown*Math.PI*2-Math.PI/2;return [540+300*Math.cos(angle),520+300*Math.sin(angle)]};pen.strokeStyle='rgba(159,192,212,.35)';pen.lineWidth=3;pen.beginPath();for(let n=0;n<shown;n++)pen.lineTo(...at(n));pen.closePath();pen.stroke();
  for(let n=0;n<shown;n++){const on=n<lit;pen.beginPath();pen.arc(...at(n),on?17:10,0,7);pen.shadowColor=on?'rgba(255,200,110,.8)':'transparent';pen.shadowBlur=on?46:0;pen.fillStyle=on?'#ffd588':'#5d7f95';pen.fill()}
  pen.shadowBlur=0;pen.textAlign='center';pen.fillStyle='#f2f7f9';pen.font='600 92px '+face;pen.fillText(testSay('{known} of {total}',{known:score,total}),540,552,480);
  pen.font='500 52px '+face;pen.fillText(state.activeTest?.topic||'',540,960,920);pen.fillStyle='#cfdfe7';pen.font='400 34px '+face;pen.fillText('Swasthi',540,1272);
}
function downloadScorecardPng(){
  const link=document.createElement('a');link.download='swasthi-'+((state.activeTest?.topic||'test').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'test')+'.png';link.href=$('scorecardCanvas').toDataURL('image/png');link.click();
}
async function shareOnWhatsApp(){
  const {score,total_questions:total}=state.lastAttemptResult.attempt,text=testSay('I knew {known} of {total} on {topic}.',{known:score,total,topic:state.activeTest?.topic||''})+'\n'+location.origin;
  try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(testSky.t('Copied. You can paste it in a message.'),'success')}}
  catch(error){if(error.name!=='AbortError')toast(testSky.t('This phone could not share it.'),'error')}
}
function retakeOrNewTest(){state.mockChosen=null;showTestPart('creator');renderMockTestHistory(false);$('testTitle').focus();scrollTo({top:0})}

testSentence();$('testClose').onclick=()=>$('testSheet').close();testSky.watch($('testSky'),$('testStage'),drawTests);
window.SaathiTests={render:()=>renderMockTestHistory(false)};
