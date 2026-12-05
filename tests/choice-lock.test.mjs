import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lockRules, lockGate, lookTarget } from '../src/choice-lock.js';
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
  assert.match(app,/if\(heldByLock\(i,a,e\.auto\)\)\{updateView\(\);return;\}/,'taps');
  assert.match(app,/if\(heldByLock\(i,step\.action\)\)continue;/,'drags');
  assert.match(app,/heldByLock\(i,'ruler-length'\)/,'the length slider counts as plucking again');
  // A held-back press is not a miss: only missed() (one help step per wrong pick, as before) calls noteHelp for picks.
  assert.equal((app.match(/missed\(i,(?!level,action\))/g)||[]).length,5);
  assert.match(app,/function missed\(i,level,action\)\{noteHelp\(state,i,level\);/);
  assert.match(app,/if\(choiceLocks\.has\(i\)\)return \{text:.*target:lookTarget\(lockRules\[i\]\)\};/,'the glow moves to the observation');
});
