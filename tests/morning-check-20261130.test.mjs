// Morning check 2026-11-30: predict before ringing, answer with the recorded picture, where a vibration starts,
// one-variable listening on the same ruler, the plain-word noise reason, and map play kept apart from learning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalize, checkLesson, recordEvidence, checkFinal, evidenceCount, stageDone, canRoute } from '../src/model.js';
import { lessons, legacyIndex, LESSON_COUNT, finalTasks, noiseReasons } from '../src/data.js';
import { collectReadyEvidence, evidenceMatches } from '../src/progress.js';
import { activity } from '../src/lesson-activity.js';
import { runChallenge, challengeView } from '../src/challenges.js';
import { expectedProof } from '../src/challenge-rules.js';
import { coachFor } from '../src/companion.js';
import { mapStars, defeatedCount } from '../src/map-nodes.js';

const button=(label,action,attrs='',cls='btn')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const helpers=state=>({state,playingUntil:0,lastObject:null,button,icon:()=>'',prop:()=>'',toolGraphic:()=>'',wave:(...a)=>`<svg data-wave="${a.join('|')}"></svg>`,voiceButton:()=>'',challengeView});
const view=(state,i)=>activity(i,state.work[i]||{},helpers(state));
const count=(html,pattern)=>(html.match(pattern)||[]).length;
const legacyWork=[{seen:['rubber','fork'],choice:0,basis:1},{started:true,stopped:true,choice:1,basis:0},{a:1,b:3},{heardA:true,heardB:true,pairKey:'1,3',choice:1,basis:2},{lengths:[18,6],choice:0,basis:0},{targetHeard:true,pattern:[18,6,12]},{media:['air','water','solid'],choice:1,basis:1},{verified:{0:'air',1:'water',2:'solid'}},{heard:true,place:'library',situation:'reading',person:'reader'},{solutions:['pad'],before:true,after:true,afterKey:'pad',reason:'path',choice:0}];
function completeAll(s){
  for(let i=0;i<LESSON_COUNT;i++){
    const l=lessons[i];s.work[i]=l.challenge?{challenge:{proof:[...expectedProof[l.challenge]]}}:structuredClone(legacyWork[l.base]);
    assert.equal(recordEvidence(s,i).ok,true,`activity ${i}`);
  }
  return s;
}
const sound=()=>{const events=[];return {events,play:o=>events.push(['play',o]),sequence:n=>events.push(['sequence',n]),stop:()=>events.push(['stop'])};};

test('first observation: a prediction comes before any object can be rung, and it is never graded',()=>{
  const s=freshState();let html=view(s,0);
  assert.equal(count(html,/data-action="predict"/g),lessons[0].predict.choices.length);
  assert.equal(count(html,/data-action="instrument"[^>]*disabled/g),4,'no object rings before the prediction');
  assert.equal(coachFor(s,0).target,'[data-action="predict"]');
  for(const predict of [0,1,2]){
    s.work[0]={predict};html=view(s,0);
    assert.equal(count(html,/data-action="predict"/g),0);assert.equal(count(html,/data-action="instrument"[^>]*disabled/g),0);
    assert.ok(html.includes(lessons[0].predict.choices[predict]),'the learner sees their own prediction');
    s.work[0]={predict,seen:['rubber','fork'],choice:0,basis:1};assert.equal(checkLesson(s,0).ok,true,'any prediction can reach the evidence');
  }
  // A save made before this step existed already holds an observation and is not sent back.
  s.work[0]={seen:['rubber']};assert.equal(count(view(s,0),/data-action="instrument"[^>]*disabled/g),0);
  assert.equal(normalize(JSON.parse(JSON.stringify({...s,work:{0:{predict:2}}}))).work[0].predict,2,'the prediction survives a reload');
});

test('the common-point distractor needs the observation: the colour option is gone',()=>{
  assert.equal(lessons[0].choices.some(c=>c.includes('색')),false);
  const s=freshState();s.work[0]={predict:0,seen:['rubber','fork'],choice:1};
  assert.equal(collectReadyEvidence(s,0),false);assert.equal(s.evidence[0],undefined);
  s.work[0].choice=0;assert.equal(collectReadyEvidence(s,0),false,'since 12-11 the right conclusion is followed by how the learner knows');
  s.work[0].basis=1;assert.equal(collectReadyEvidence(s,0),true,'a wrong pick can be corrected');
});

test('fork comparison: the two recorded pictures are the answers, only after both are recorded',()=>{
  const s=freshState(),i=legacyIndex(1);
  s.work[i]={started:true};assert.equal(count(view(s,i),/data-action="choice"/g),0,'no answer before the grab');
  s.work[i]={started:true,stopped:true};const html=view(s,i);
  assert.equal(count(html,/data-action="choice"/g),2);assert.equal(count(html,/data-action="choice"[^>]*>.*?<svg data-wave/g),2,'each answer is a picture');
  s.work[i].choice=0;assert.equal(checkLesson(s,i).ok,false);assert.match(checkLesson(s,i).message,/누르기 전과 누른 뒤/);assert.equal(collectReadyEvidence(s,i),false);
  s.work[i].choice=1;assert.equal(collectReadyEvidence(s,i),false);
  const how=view(s,i);assert.equal(count(how,/data-action="choice"/g),0,'the pictures stay as the record');assert.equal(count(how,/data-action="basis"/g),3);
  s.work[i].basis=0;assert.equal(collectReadyEvidence(s,i),true);
});

test('ukulele: the body also resonates, so the question is where the vibration starts',()=>{
  const parts=lessons.findIndex(l=>l.challenge==='parts');assert.match(lessons[parts].task,/먼저 떨리기 시작한/);
  const w={},audio=sound();
  runChallenge('parts',w,'listen',{},audio);runChallenge('parts',w,'select',{value:0},audio);
  assert.equal(w.challenge.proof?.length||0,0);assert.equal(w.challenge.kind,'hint');assert.match(w.challenge.message,/몸통도.*함께 울려.*직접 튕긴/);
  runChallenge('parts',w,'select',{value:2},audio);assert.doesNotMatch(w.challenge.message,/몸통도/,'other parts keep the general retry');
  runChallenge('parts',w,'select',{value:1},audio);assert.deepEqual(w.challenge.proof,['1']);assert.match(w.challenge.message,/먼저 떨리기 시작했어.*몸통은.*함께 울려/);
});

test('same ruler: hear only the length change, or only the force change, without answering the request',()=>{
  const w={},audio=sound();
  runChallenge('mix',w,'length',{value:12},audio);runChallenge('mix',w,'force',{value:2},audio);audio.events.length=0;
  runChallenge('mix',w,'compare',{value:'pitch'},audio);
  let [[kind,notes]]=audio.events;assert.equal(kind,'sequence');assert.equal(notes.length,2);
  assert.equal(notes[0].level,notes[1].level,'same force');assert.notEqual(notes[0].frequency,notes[1].frequency,'different pitch');
  let html=challengeView('mix',w,helpers(freshState()));
  assert.match(html,/class="mix-compare"/);assert.equal(count(html,/<svg data-wave="[^"|]+\|[^"|]+"/g),2,'two still pictures: level and ripples only, no running time');
  assert.doesNotMatch(html,/pulse|waveform-live|next-target/,'the observation picture does not blink like an answer');
  audio.events.length=0;runChallenge('mix',w,'compare',{value:'force'},audio);
  [[kind,notes]]=audio.events;assert.equal(notes[0].frequency,notes[1].frequency,'same pitch');assert.notEqual(notes[0].level,notes[1].level,'different force');
  assert.deepEqual([w.challenge.length,w.challenge.force,w.challenge.proof?.length||0],[12,2,0],'sliders and proof untouched');
  runChallenge('mix',w,'compare',{value:'answer'},audio);assert.equal(audio.events.length,1,'unknown comparison is ignored');
  runChallenge('mix',w,'length',{value:6},audio);assert.equal(w.challenge.compare,undefined,'moving a slider returns to the live wave');
  runChallenge('mix',w,'force',{value:1},audio);runChallenge('mix',w,'check',{},audio);assert.deepEqual(w.challenge.proof,['6,1']);
});

test('noise: the learner names, in plain words, which observation made it quieter',()=>{
  for(const r of noiseReasons)assert.doesNotMatch(r.label,/공명|전달/,'no term to memorise');
  const s=freshState(),a=legacyIndex(8),b=legacyIndex(9);
  s.work[a]=structuredClone(legacyWork[8]);assert.equal(recordEvidence(s,a).ok,true);
  s.work[b]={solutions:['pad'],before:true,after:true,afterKey:'pad',choice:0};
  assert.equal(checkLesson(s,b).ok,false,'the right last answer alone does not pass');
  let html=view(s,b);assert.equal(count(html,/data-action="reason"/g),2);assert.equal(count(html,/data-action="choice"/g),0,'the reason comes first');
  s.work[b].reason='source';assert.equal(checkLesson(s,b).ok,false,'a reason for a tool that was not used');assert.equal(collectReadyEvidence(s,b),false);
  s.work[b].reason='path';assert.equal(count(view(s,b),/data-action="choice"/g),2);assert.equal(collectReadyEvidence(s,b),true);
  assert.equal(s.evidence[b].observation.reason,'path');
  s.work[b]={solutions:['pad','volume'],before:true,after:true,afterKey:'pad,volume',reason:'source',choice:0};assert.equal(checkLesson(s,b).ok,true,'either used tool can be the reason');
});

test('evidence earned before the reason step existed survives a reload; only a redo asks for the reason',()=>{
  const s=completeAll(freshState()),b=legacyIndex(9);
  delete s.work[b].reason;delete s.evidence[b].observation.reason;
  const saved=normalize(JSON.parse(JSON.stringify(s)));
  assert.equal(evidenceCount(saved),LESSON_COUNT);assert.equal(stageDone(saved,4),true);assert.equal(canRoute(saved,'final'),true);
  assert.equal(evidenceMatches(saved,b),false,'the activity itself invites the missing explanation');
});

test('wrong answers left in place never pass on one press of the final button',()=>{
  const s=completeAll(freshState());
  s.finalAnswers=Object.fromEntries(finalTasks.map((t,i)=>[i,t.answer]));s.finalAnswers[1]=1-finalTasks[1].answer;s.finalAnswers[4]=1-finalTasks[4].answer;
  assert.equal(Object.keys(s.finalAnswers).length,5,'5 / 5 chosen is not 5 / 5 right');
  for(let press=0;press<3;press++)assert.deepEqual(checkFinal(s),{ok:false,wrong:[1,4],eligible:true});
  const forged=normalize(JSON.parse(JSON.stringify({...s,restored:true,completedAt:'2026-11-30T00:00:00.000Z',lastRoute:'result'})));
  assert.equal(forged.restored,false);assert.equal(forged.lastRoute,'home');assert.equal(canRoute(forged,'result'),false);
  s.finalAnswers[1]=finalTasks[1].answer;assert.deepEqual(checkFinal(s).wrong,[4],'fixing one still leaves the other');
  s.finalAnswers[4]=finalTasks[4].answer;assert.equal(checkFinal(s).ok,true);
});

test('a wrong lesson answer keeps the next place closed, and a later wrong change removes the continue state',()=>{
  const s=freshState();s.work[0]={predict:0,seen:['rubber','fork'],choice:1};
  for(let press=0;press<3;press++)assert.equal(recordEvidence(s,0).ok,false);
  assert.equal(canRoute(s,'lesson/1'),false);
  s.work[0].choice=0;assert.equal(recordEvidence(s,0).ok,false,'one right pick is not enough');assert.equal(canRoute(s,'lesson/1'),false);
  s.work[0].basis=1;assert.equal(recordEvidence(s,0).ok,true);assert.equal(canRoute(s,'lesson/1'),true);
  s.work[0].choice=1;assert.equal(evidenceMatches(s,0),false);
});

test('timing attacks and learning are counted apart',()=>{
  const fights={0:3,1:3,2:3,3:3,4:3};
  // Fights alone: no evidence, no facility, no final route; and a save cannot keep fights of places not yet restored.
  const fresh=freshState();fresh.mapHits={...fights};
  assert.equal(defeatedCount(fresh.mapHits),5);assert.equal(evidenceCount(fresh),0);assert.equal(canRoute(fresh,'final'),false);
  for(let n=0;n<5;n++){assert.equal(stageDone(fresh,n),false);assert.equal(mapStars(fresh,n)[0],false,'the learning star ignores fights');}
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(fresh))).mapHits,{});
  // Learning alone: all twenty pieces of evidence, no fight, and the final check still reads only the five answers.
  const done=completeAll(freshState());
  assert.equal(defeatedCount(done.mapHits),0);for(let n=0;n<5;n++)assert.deepEqual(mapStars(done,n),[true,false,false]);
  done.mapHits={...fights};assert.equal(checkFinal(done).ok,false,'five won fights answer none of the five questions');
});
