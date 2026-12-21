import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lockRules, lockGate, lookTarget, lockRedo, lockLeft, lookKey, redoTarget, lookActions } from '../src/choice-lock.js';
import { swingAt, swingHz } from '../src/ruler-swing.js';
import { lessons } from '../src/data.js';
import { runChallenge, checkChallenge, challengeMisses } from '../src/challenges.js';

// 2026-12-05 A8·F4: a wrong pick waits for one more observation; pressing the options in turn no longer passes.
test('a wrong pick locks the options until the activity is observed again',()=>{
  assert.equal(lockGate(false,2,'challenge-select',true),'lock');
  assert.equal(lockGate(true,2,'challenge-select'),'block','options wait while locked');
  assert.equal(lockGate(true,2,'challenge-check'),'pass','other presses are not options');
  assert.equal(lockGate(true,2,'challenge-listen'),'open','ringing again opens it');
  assert.equal(lockGate(false,2,'challenge-select'),'pass');
  assert.equal(lockGate(false,2,'challenge-select',false),'pass','a right pick never locks');
  assert.equal(lockGate(true,3,'challenge-ring',true),'pass','activities that build the answer are not locked');
});

test('every locked activity has a pick and an observation it already shows',async()=>{
  const sources=(await Promise.all(['../src/lesson-activity.js','../src/challenges.js'].map(f=>readFile(new URL(f,import.meta.url),'utf8')))).join('\n');
  for(const [index,rule] of Object.entries(lockRules)){
    const l=lessons[index];assert.ok(l,`lesson ${index}`);
    assert.ok(rule.pick.length&&rule.look.length&&rule.say,`lesson ${index}`);
    assert.ok(rule.say.split(/(?<=[.?!])\s+/).length<=2,'two sentences at most');
    for(const a of rule.look){
      if(a==='look'){assert.match(sources,/class="scene-question/);continue;}
      if(a==='ruler-length'){assert.match(sources,/id="ruler-length"/);continue;}
      const name=a.replace(/^challenge-/,'');
      assert.ok(sources.includes(`'${a}'`)||sources.includes(`'${name}'`),`lesson ${index}: ${a} is an existing control`);
    }
    assert.ok(lookTarget(rule).length>0);
  }
  for(const id of ['rhythm','sort','melody','mix','festival','signal'])
    assert.ok(!Object.keys(lockRules).some(i=>lessons[i].challenge===id),`${id} builds its answer and is not locked`);
});

test('pressing the options in turn does not solve a locked question, observing in between does',()=>{
  // Activity 3 (parts) with the lock in front, as app.js puts it in front of runChallenge.
  const w={},sound={play(){},sequence(){},stop(){}},locked=new Set(),i=2;
  const press=(action,value)=>{
    const gate=lockGate(locked.has(i),i,'challenge-'+action);
    if(gate==='open')locked.delete(i);
    if(gate==='block')return false;
    const misses=challengeMisses(w.challenge);
    runChallenge('parts',w,action,{value},sound);
    if(challengeMisses(w.challenge)>misses&&lockGate(false,i,'challenge-'+action,true)==='lock')locked.add(i);
    return true;
  };
  const proof=()=>w.challenge?.proof?.length||0;
  press('listen');
  for(let n=0;n<9;n++)press('select',n%3);
  assert.ok(proof()<=1,'in turn, only a lucky first pick can count');
  assert.ok(!checkChallenge('parts',w.challenge));
  if(!proof())assert.equal(press('select',0),false,'still waiting for ringing again');
  // Observing between picks always reaches the answer, so nobody is stuck.
  for(let guard=0;guard<20&&!checkChallenge('parts',w.challenge);guard++)
    for(const n of [0,1,2]){press('listen');const before=proof();press('select',n);if(proof()>before)break;}
  assert.ok(checkChallenge('parts',w.challenge),'listening again between picks always gets through');
});

test('app wires the lock into every pick path and keeps the help record as before',async()=>{
  const app=(await Promise.all(['app.js','app-actions.js','app-views.js'].map(f=>readFile(new URL('../src/'+f,import.meta.url),'utf8')))).join('\n');
  assert.match(app,/if\(rushedPick\(i,a,e\.auto\)\|\|heldByLock\(i,a,e\.auto,lookKey\(a,b\.dataset,work\(i\)\)\)\)\{updateView\(\);return;\}/,'taps');
  assert.match(app,/if\(heldByLock\(i,step\.action\)\)continue;/,'drags');
  assert.match(app,/heldByLock\(i,'ruler-length',false,`length:\$\{length\}`\)/,'the length slider counts as plucking again at that length');
  // A held-back press is not a miss: only missed() (one help step per wrong pick, as before) calls noteHelp for picks.
  // 2026-12-22: five pick paths (the second "how do you know?" card is gone).
  assert.equal((app.match(/missed\(i,(?!level,action\))/g)||[]).length,5);
  assert.match(app,/function missed\(i,level,action\)\{noteHelp\(state,i,level\);/);
  assert.match(app,/if\(choiceLocks\.has\(i\)\)\{[^]*?target:redoTarget\(i,lockSeen\[i\]\)\|\|lookTarget\(lockRules\[i\]\)\};\}/,'the glow moves to the observations still to redo');
});

// 2026-12-11 (Q4 ㉡): the lock opens only when the observation the hint points at is done again.
test('one press of any observation no longer opens a lock that asks for two',()=>{
  for(const [i,redo] of Object.entries(lockRedo)){
    assert.ok(lockRules[i],`lesson ${i} is a locked activity`);
    const seen=new Set();assert.ok(lockLeft(i,seen)>=2,`lesson ${i} asks for two observations`);
    const keys=redo.all||(Number(i)===0?['instrument:fork','instrument:drum']:['length:6','length:18']);
    seen.add(keys[0]);seen.add(keys[0]);assert.equal(lockLeft(i,seen),1,'the same observation twice is still one');
    assert.ok(redoTarget(i,seen).length>0,'the glow has somewhere to go');
    seen.add(keys[1]);assert.equal(lockLeft(i,seen),0);
  }
  // Activities without a redo rule (picture cards) open on one look, after the look-again moment.
  assert.equal(lockLeft(13,new Set()),1);assert.equal(lockLeft(13,new Set(['look'])),0);
  assert.equal(lookKey('instrument',{tool:'fork'}),'instrument:fork');assert.equal(lookKey('sample-play',{slot:'a'}),'sample-play:a');
  assert.equal(lookKey('pluck',{},{length:6}),'length:6');assert.equal(lookKey('pluck',{},{}),'length:18');assert.equal(lookKey('noise-before',{}),'noise-before');
  // After the first sample of activity 6 the glow is on the other one.
  assert.equal(redoTarget(5,new Set(['sample-play:a'])),'[data-action="sample-play"][data-slot="b"]');
  assert.doesNotMatch(redoTarget(0,new Set(['instrument:fork'])),/fork/);
});

test('the ruler picture swings in the heard ratio and dies away',()=>{
  assert.equal(swingHz(12)/swingHz(18),1.5);assert.equal(swingHz(6)/swingHz(18),2.5);
  assert.equal(swingAt(18,0),1);assert.equal(swingAt(18,1500),0);assert.equal(swingAt(6,-1),0);
  const reach=(length,from,to)=>{let m=0;for(let t=from;t<to;t++)m=Math.max(m,Math.abs(swingAt(length,t)));return m;};
  for(const length of [6,12,18])assert.ok(reach(length,900,1200)<reach(length,0,300)/2,'it dies away');
  assert.ok(reach(6,400,700)<reach(18,400,700),'a short ruler is still sooner');
});

// 2026-12-11: the pointing hand may rest on a group of observations, never on a group of options.
test('the pointing hand never rests on a group of options',async()=>{
 for(const rule of Object.values(lockRules))for(const pick of rule.pick)assert.equal(lookActions.has(pick),false,pick);
 for(const look of ['instrument','sample-play','medium'])assert.equal(lookActions.has(look),true,look);
 assert.match(await readFile(new URL('../src/app.js',import.meta.url),'utf8'),/pointed=targets\.every\(e=>lookActions\.has\(e\.dataset\.action\)\)\?group:null/);
});

// Moved from basis-step.test.mjs (2026-12-22, the second "어떻게 알았어?" card is gone).
test('a pick in a flurry of presses is not taken; an unhurried one is',async()=>{
  const {rushed,isPick,RUSH_MS}=await import('../src/choice-lock.js');
  const now=10_000;
  assert.equal(rushed([now-900,now-600,now-300],now),true,'the fourth press in a burst');
  assert.equal(rushed([now-600,now-300],now),false,'listen to A, listen to B, answer');
  assert.equal(rushed([now-RUSH_MS-1,now-600,now-300],now),false,'an old press does not count');
  assert.equal(isPick(0,'choice'),true);
  assert.equal(isPick(0,'instrument'),false,'observing is never held back');
  assert.equal(isPick(0,'predict'),false,'a prediction has no right answer');
  assert.equal(isPick(3,'challenge-ring'),false,'a rhythm is played fast');
});
