// Achievement record 2026-12-01: misses and help steps are saved under one new key, the level is worked out, an older
// save opens unchanged and its finished activities are shown as done without a claim about help.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalize, recordEvidence } from '../src/model.js';
import { lessons, LESSON_COUNT } from '../src/data.js';
import { standardGoals, cleanAchievement, noteHelp, closeRun, openRun, activityLevel, standardLevel } from '../src/achievement.js';

const finished=()=>{const s=freshState();s.work[0]={predict:0,seen:['rubber','fork'],choice:0,basis:1};assert.equal(recordEvidence(s,0).ok,true);return s;};
const reload=s=>normalize(JSON.parse(JSON.stringify(s)));

test('every activity belongs to exactly one standard and no standard is left out',()=>{
  assert.deepEqual(standardGoals.map(g=>g.code),[...new Set(lessons.flatMap(l=>l.standards))]);
  assert.deepEqual(standardGoals.flatMap(g=>g.lessons),Array.from({length:LESSON_COUNT},(_,i)=>i));
});

test('misses and the highest help step are kept for the open run and survive a reload',()=>{
  const s=freshState();
  noteHelp(s,0,1);noteHelp(s,0,2);noteHelp(s,0,1,false);
  assert.deepEqual(s.achievement[0].run,{tries:2,help:2});
  assert.deepEqual(reload(s).achievement[0].run,{tries:2,help:2});
  assert.equal(activityLevel(s,0),'trying','no evidence yet');
});

test('level rule: up to the second help step is solo, the third is helped, and it is never saved',()=>{
  const s=finished();noteHelp(s,0,1);noteHelp(s,0,2);closeRun(s,0);
  assert.deepEqual(s.achievement[0],{tries:2,help:2});assert.equal(activityLevel(s,0),'solo');
  const t=finished();for(const step of [1,2,3])noteHelp(t,0,step);closeRun(t,0);
  assert.equal(activityLevel(t,0),'helped');
  assert.equal(activityLevel(reload(t),0),'helped');
  assert.ok(!JSON.stringify(reload(t)).includes('helped'),'the level itself is not stored');
});

test('trying again keeps the run that needed the least help and never lowers the record',()=>{
  const s=finished();for(const step of [1,2,3])noteHelp(s,0,step);closeRun(s,0);
  assert.equal(closeRun(s,0),true,'a clean second run is better');assert.equal(activityLevel(s,0),'solo');
  for(const step of [1,2,3])noteHelp(s,0,step);
  assert.equal(closeRun(s,0),false);assert.deepEqual(s.achievement[0],{tries:0,help:0});
});

test('an older save opens as before: finished activities are done, with no claim about help',()=>{
  const old=finished();delete old.achievement;
  const s=reload(old);
  assert.deepEqual(s.achievement,{});assert.ok(s.evidence[0]);
  assert.equal(activityLevel(s,0),'done');assert.equal(activityLevel(s,1),'trying');
});

test('a standard is solo only when all its activities are; unknown help stays done',()=>{
  const s=freshState(),group=standardGoals[0];
  for(const i of group.lessons){s.evidence[i]={};s.achievement[i]={tries:0,help:1};}
  assert.equal(standardLevel(s,group),'solo');
  s.achievement[2].help=3;assert.equal(standardLevel(s,group),'helped');
  s.achievement[2].help=0;delete s.achievement[1];assert.equal(standardLevel(s,group),'done');
  delete s.evidence[3];assert.equal(standardLevel(s,group),'trying');
});

test('broken or hand-made values are dropped, not trusted',()=>{
  assert.deepEqual(cleanAchievement({0:{tries:-4,help:99},1:'x',99:{tries:1,help:1},2:{run:{tries:1.5,help:'3'}},3:[]}),{0:{tries:0,help:3},2:{run:{tries:0,help:0}}});
  assert.deepEqual(reload({...freshState(),achievement:'oops'}).achievement,{});
});

test('a replay without a single miss is still a run: it replaces a helped record and survives a reload',()=>{
  const s=finished();for(const step of [1,2,3])noteHelp(s,0,step);closeRun(s,0);
  assert.equal(activityLevel(s,0),'helped');
  openRun(s,0);assert.deepEqual(reload(s).achievement[0].run,{tries:0,help:0});
  assert.equal(closeRun(s,0),true);assert.equal(activityLevel(reload(s),0),'solo');
});
