// Activity polish 2026-12-01: a miss gets three steps that never name the answer, a tool that does not fit is not
// played as a fake result, the festival keeps its music on, and none of this adds a saved field.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runChallenge, challengeView, cleanChallenge, checkChallenge } from '../src/challenges.js';
import { cases, solutionTools, sensorScenes, situations, signals, festivalMarks } from '../src/challenge-rules.js';
import { lessons, legacyLessons, legacyIndex, media, transferCases } from '../src/data.js';
import { wrongStep } from '../src/model.js';

const button=(label,action,attrs='',cls='btn')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const h={button,icon:()=>'',prop:()=>'',toolGraphic:()=>'',wave:()=>'',playingUntil:0};
function trial(id){
  const w={},events=[];
  const sound={play:o=>events.push(['play',o]),sequence:n=>events.push(['sequence',n]),stop:()=>events.push(['stop'])};
  return {w,events,act:(action,value)=>runChallenge(id,w,action,{value},sound),view:()=>challengeView(id,w,h)};
}
const count=t=>t.w.challenge?.proof?.length||0;
const label=id=>media.find(m=>m.id===id).label;

test('a wrong answer walks through three different steps and never names the answer',()=>{
  const t=trial('sensor'),answer=label(sensorScenes[0].id),seen=[];
  for(const zone of ['water','solid','water']){t.act('zone',zone);seen.push(t.w.challenge.message);assert.equal(count(t),0);}
  assert.equal(new Set(seen).size,3,'three steps');
  for(const line of seen)assert.ok(!line.includes(answer),line);
  // Third miss (2026-12-11, Q4 ㉡): what was already tried only carries a mark. Nothing is dimmed or disabled, so
  // pressing the options in turn is no shortcut.
  const html=t.view();
  assert.doesNotMatch(html,/data-value="(water|solid|air)"[^>]*disabled/);
  assert.match(html,/class="[^"]*tried-before[^"]*"[^>]*data-value="water"/);assert.match(html,/class="[^"]*tried-before[^"]*"[^>]*data-value="solid"/);
  assert.doesNotMatch(html,/class="[^"]*tried-before[^"]*"[^>]*data-value="air"/);assert.doesNotMatch(html,/ruled-out/);
  assert.doesNotMatch(seen.join(' '),/흐리게/);
  t.act('zone','air');assert.equal(count(t),1);assert.ok(t.w.challenge.message.endsWith(sensorScenes[0].done),'the success line tells what happened');
  assert.doesNotMatch(t.view(),/disabled|tried-before/,'a new round starts clean');
});

test('a noise tool that does not fit never carries the green check, also after a reload',()=>{
  const t=trial('solutions'),wrong=cases[0].order.map(n=>solutionTools[n].id).filter(id=>id!==cases[0].answer);
  for(const tool of wrong){
    t.act('solution',tool);
    for(const html of [t.view(),challengeView('solutions',{challenge:cleanChallenge(JSON.parse(JSON.stringify(t.w.challenge)))},h)]){
      assert.doesNotMatch(html,/badge-check|solution selected/,tool);
      assert.match(html,new RegExp(`class="[^"]*is-rethink[^"]*"[^>]*data-value="${tool}"`));assert.equal(html.match(/골라 봤어/g).length,1);
    }
  }
  assert.equal(t.view().match(/tried-before/g).length,3,'the third hint still has its marks');
  t.act('solution',cases[0].answer);assert.equal(count(t),1);assert.doesNotMatch(t.view(),/골라 봤어|is-rethink|badge-check/,'the next scene starts clean');
});

test('round feedback is kept beside the saved object, not in it',()=>{
  const t=trial('sensor');t.act('zone','air');t.act('zone','solid');t.act('zone','water');
  const saved=JSON.parse(JSON.stringify(t.w.challenge));
  assert.deepEqual(Object.keys(saved).filter(key=>!(key in cleanChallenge(saved))),['message','kind']);
});

test('every scene explains why each other tool does not fit, without naming the fitting one',()=>{
  for(const scene of cases){
    const fitting=solutionTools.find(tool=>tool.id===scene.answer).name;
    for(const tool of solutionTools.filter(tool=>tool.id!==scene.answer)){
      assert.equal(typeof scene.no[tool.id],'string',`${scene.title} / ${tool.id}`);
      assert.ok(!scene.no[tool.id].includes(fitting),scene.no[tool.id]);
    }
  }
});

test('the festival is solved with the music a little quieter, not switched off',()=>{
  const t=trial('festival');
  t.act('pads');t.act('announcement',3);t.act('music',0);
  assert.equal(count(t),0,'music off does not meet "a little quieter"');assert.match(t.w.challenge.message,/심심/);
  assert.deepEqual(festivalMarks(t.w.challenge),{music:false,announcement:true,pads:true});
  assert.equal((t.view().match(/class="right-mark"/g)||[]).length,2,'met requests show a check');
  t.act('music',2);assert.equal(count(t),1);assert.equal(checkChallenge('festival',t.w.challenge),true);
});

test('a signal miss reports the friend\'s reaction, not the strength to use',()=>{
  const t=trial('signal');
  t.act('strike',3);assert.equal(count(t),0);assert.match(t.w.challenge.message,/깜짝/);assert.doesNotMatch(t.w.challenge.message,/살살|짧게/);
  assert.match(t.view(),/react-loud/);
  t.act('strike',1);assert.equal(count(t),1);assert.match(t.view(),/react-ok/);
  t.act('strike',1);assert.equal(count(t),1);assert.match(t.w.challenge.message,/못 들었/);
  for(const s of signals)assert.equal(s.spot.length,5);
});

test('choice questions have three steps and the closing line of 5 no longer answers 6',()=>{
  for(const [base,lesson] of legacyLessons.entries()){
    if(lesson.answer===undefined&&base!==3)continue;
    const i=legacyIndex(base),steps=[1,2,3,4].map(miss=>wrongStep(i,miss));
    assert.equal(new Set(steps.slice(0,3)).size,3,`activity ${i+1}`);assert.equal(steps[3],steps[2]);
    if(lesson.answer!==undefined)for(const step of steps)assert.ok(!step.includes(lesson.choices[lesson.answer]),step);
  }
  assert.doesNotMatch(lessons[legacyIndex(2)].discovery+lessons[legacyIndex(2)].summary,/큰 소리/);
  assert.match(lessons[legacyIndex(3)].discovery,/세게 치면 더 큰 소리/);
  for(const scene of transferCases)assert.equal(typeof scene.why,'string');
  // 2026-12-25: a request ends with what happened; the reason is left to the learner's own sentence.
  for(const scene of [...sensorScenes,...situations,...cases])assert.doesNotMatch(scene.done,/줄이니|붙이니|나누니|옮기니|사이에|이어져/);
});

test('a finished request shows what was done in each round',()=>{
  const html=challengeView('solutions',{challenge:{proof:cases.map(c=>c.answer)}},{...h,summary:lessons[18].summary});
  assert.match(html,/주민의 의뢰를 모두 해결했어!/);assert.equal((html.match(/class="recap-pic"/g)||[]).length,cases.length);
  assert.ok(html.includes(lessons[18].summary));
});

test('a footstep at the wrong strength is a miss with a reaction; a right beat is not',()=>{
  const t=trial('sort');
  t.act('beat',1);assert.equal(count(t),0);assert.deepEqual(t.w.challenge.sequence,[1]);
  const praise=t.w.challenge.message;assert.match(praise,/생쥐가 살금살금/);
  t.act('beat',1);assert.match(t.w.challenge.message,/코끼리 발소리가 너무 작아/,'too soft for the elephant');
  const first=t.w.challenge.message;
  t.act('beat',2);assert.notEqual(t.w.challenge.message,first,'the second miss is the second step');
  assert.deepEqual(t.w.challenge.sequence,[1],'a miss keeps the beats already landed');
  t.act('beat',3);assert.deepEqual(t.w.challenge.sequence,[1,3]);
  t.act('beat',3);assert.match(t.w.challenge.message,/강아지 발소리가 너무 커/,'too hard for the puppy');
});

// The 3D run counts melody rows from the first empty slot. After a third wrong melody only the matching slots are kept,
// so the run must still be able to finish the round from whatever is left.
test('after three wrong melodies the 3D run can still finish the round',async()=>{
  const {landingAction,runProgress}=await import('../src/run-stage-rules.js');
  const {melodies}=await import('../src/challenge-rules.js');
  for(const wrongNotes of [[6,6,6],[18,12,6],[12,12,18],[6,18,12]]){
    const t=trial('melody');t.act('listen');
    for(let n=0;n<3;n++)for(const length of wrongNotes)t.act('note',length);
    assert.equal(count(t),0);
    const kept=t.w.challenge.sequence;
    assert.ok(kept.every((length,index)=>!length||length===melodies[0][index]),`only matching slots stay: ${kept}`);
    for(let guard=0;guard<melodies[0].length&&count(t)===0;guard++){
      const at=runProgress('melody',t.w.challenge),move=landingAction('melody',t.w.challenge,{section:0,index:at.step,length:melodies[0][at.step]});
      assert.deepEqual(move,{action:'note',value:melodies[0][at.step]});
      t.act(move.action,move.value);
    }
    assert.equal(count(t),1,`round finishes from ${kept}`);
  }
});

test('a scene with its own recording plays it, and before/after differ only in level',async()=>{
  const {instrumentSamples}=await import('../src/samples.js');
  const {stat}=await import('node:fs/promises');
  // every transfer and noise scene now has the recording of what its picture shows (the table tap and the drum keep theirs)
  assert.deepEqual([...sensorScenes,...situations].map(scene=>scene.sound),['whistle','dolphin','hammer','metal','phone']);
  assert.deepEqual(cases.map(scene=>scene.sound),['chair','music',undefined,'cheer']);assert.deepEqual(transferCases.map(scene=>scene.sound),['hey','stones',undefined]);
  for(const scene of [...sensorScenes,...situations,...cases,...transferCases].filter(scene=>scene.sound)){
    const spec=instrumentSamples[scene.sound];assert.ok(spec,scene.sound);assert.equal(spec.pitch,false,'never re-pitched');
    assert.ok((await stat(new URL('..'+spec.src,import.meta.url))).size>4000,spec.src);
    assert.ok((spec.gain??1)>0&&(spec.gain??1)*.6<=1.2,'level stays in range');
  }
  const t=trial('sensor');t.act('zone','air');assert.deepEqual(t.events.at(-1),['play',{kind:'whistle',level:.4,duration:1.5}]);
  const s=trial('solutions');s.act('solution','pad');
  const notes=s.events.at(-1)[1];assert.deepEqual(notes.map(n=>n.kind),['chair','chair','chair','chair']);
  assert.ok(notes[2].level<notes[0].level,'after is the same sound, quieter');
  const f=trial('festival');f.act('pads');assert.equal(f.events.at(-1)[1].kind,'chair');
});
