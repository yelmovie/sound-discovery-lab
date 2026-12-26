import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lockRules, lockGate, lookTarget, lockRedo, lockLeft, lookKey, redoTarget, lookActions } from '../src/choice-lock.js';
import { swingAt, swingHz } from '../src/ruler-swing.js';
import { lessons } from '../src/data.js';
import { runChallenge, checkChallenge, challengeMisses, missNote } from '../src/challenges.js';
import { voicesFor } from '../src/voice.js';

// 2026-12-05 A8·F4: a wrong pick waits for one more observation; pressing the options in turn no longer passes.
test('a wrong pick locks the options until the activity is observed again',()=>{
  assert.equal(lockGate(false,2,'challenge-select',true),'lock');
  assert.equal(lockGate(true,2,'challenge-select'),'block','options wait while locked');
  assert.equal(lockGate(true,2,'challenge-check'),'pass','other presses are not options');
  assert.equal(lockGate(true,2,'challenge-listen'),'open','ringing again opens it');
  assert.equal(lockGate(false,2,'challenge-select'),'pass');
  assert.equal(lockGate(false,2,'challenge-select',false),'pass','a right pick never locks');
  assert.equal(lockGate(true,11,'challenge-check',true),'pass','mix builds its answer and is not locked');
});

test('every locked activity has a pick and an observation it already shows',async()=>{
  const sources=(await Promise.all(['../src/lesson-activity.js','../src/challenges.js'].map(f=>readFile(new URL(f,import.meta.url),'utf8')))).join('\n');
  for(const [index,rule] of Object.entries(lockRules)){
    const l=lessons[index];assert.ok(l,`lesson ${index}`);
    assert.ok(rule.pick.length&&rule.look.length&&rule.say,`lesson ${index}`);
    assert.ok(rule.say.split(/(?<=[.?!])\s+/).length<=2,'two sentences at most');
    for(const a of rule.look){
      if(a==='look'){assert.match(sources,rule.card?new RegExp({'.signal-score':'signal-score"','.puppet.is-target':"now\\?'is-target'",'.signal-friends':'class="signal-friends"'}[rule.card]):/class="scene-question/);continue;}
      if(a==='ruler-length'){assert.match(sources,/id="ruler-length"/);continue;}
      const name=a.replace(/^challenge-/,'');
      assert.ok(sources.includes(`'${a}'`)||sources.includes(`'${name}'`),`lesson ${index}: ${a} is an existing control`);
    }
    assert.ok(lookTarget(rule).length>0);
  }
  for(const id of ['mix','festival'])
    assert.ok(!Object.keys(lockRules).some(i=>lessons[i].challenge===id),`${id} builds its answer and is not locked`);
});

test('while the options wait, the line sends the learner to the evidence, not to the options, and every word is recorded',()=>{
  const sound={play(){},sequence(){},stop(){}},controls=/어느 단추|북을 쓸어|쳐 본 세기|세기 칸|세기로 쳐|세기를 골라|그 칸에|끌어다|자를 하나씩|다른 도구를/;
  const cases={3:['rhythm',[['ring']]],6:['signal',[['strike',2],['strike',3]]],7:['sort',[['beat',2],['beat',3]]],10:['melody',[['note',6]]],14:['sensor',[['zone','solid'],['zone','water']]],18:['solutions',[['solution','volume'],['solution','time'],['solution','place']]]};
  for(const [i,[id,picks]] of Object.entries(cases))for(const [action,value] of picks){
    const w={challenge:{heard:true,...(id==='rhythm'&&{sequence:['울림'],sounding:true})}};let misses=0;
    for(let n=0;n<12&&misses<3;n++){
      runChallenge(id,w,action,{value},sound);
      if(challengeMisses(w.challenge)===misses)continue;
      misses=challengeMisses(w.challenge);
      const {why}=missNote(w.challenge),line=why?`${why} ${lockRules[i].say}`:w.challenge.message;
      assert.doesNotMatch(line,controls,`${id} miss ${misses}`);
      assert.ok(voicesFor(line).length,`recorded: ${line}`);
    }
    assert.equal(misses,3,`${id} ${value}`);
  }
  // Listening again wipes the message, so the melody's how-to waits beside it until the next ruler is pressed.
  const w={challenge:{heard:true}};for(let n=0;n<3;n++)runChallenge('melody',w,'note',{value:6},sound);
  runChallenge('melody',w,'listen',{},sound);assert.equal(w.challenge.message,'');assert.match(missNote(w.challenge).how,/칸을 눌러 비우거나/);
  runChallenge('melody',w,'note',{value:6},sound);assert.equal(missNote(w.challenge).how,undefined);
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
  assert.match(app,/if\(rushedPick\(i,a,e\.auto\)\|\|heldByLock\(i,a,e\.auto,lookKey\(a,b\.dataset\)\)\)\{updateView\(\);return;\}/,'taps');
  assert.match(app,/if\(heldByLock\(i,step\.action\)\)continue;/,'drags');
  // A held-back press is not a miss: only missed() (one help step per wrong pick, as before) calls noteHelp for picks.
  // 2026-12-26: six pick paths (the three notes of activity 10 joined).
  assert.equal((app.match(/missed\(i,(?!level,action\))/g)||[]).length,6);
  assert.match(app,/function missed\(i,level,action\)\{noteHelp\(state,i,level\);/);
  assert.match(app,/if\(choiceLocks\.has\(i\)\)\{[^]*?target:redoTarget\(i,lockSeen\[i\]\)\|\|lookTarget\(lockRules\[i\]\)\};\}/,'the glow moves to the observations still to redo');
});

// 2026-12-11 (Q4 ㉡): the lock opens only when the observation the hint points at is done again.
test('one press of any observation no longer opens a lock that asks for two',()=>{
  for(const [i,redo] of Object.entries(lockRedo)){
    assert.ok(lockRules[i],`lesson ${i} is a locked activity`);
    const seen=new Set();assert.ok(lockLeft(i,seen)>=2,`lesson ${i} asks for two observations`);
    const keys=redo.all||['instrument:fork','instrument:drum'];
    seen.add(keys[0]);seen.add(keys[0]);assert.equal(lockLeft(i,seen),1,'the same observation twice is still one');
    assert.ok(redoTarget(i,seen).length>0,'the glow has somewhere to go');
    seen.add(keys[1]);assert.equal(lockLeft(i,seen),0);
  }
  // Activities without a redo rule (picture cards) open on one look, after the look-again moment.
  assert.equal(lockLeft(13,new Set()),1);assert.equal(lockLeft(13,new Set(['look'])),0);
  assert.equal(lookKey('instrument',{tool:'fork'}),'instrument:fork');assert.equal(lookKey('sample-play',{slot:'a'}),'sample-play:a');
  assert.equal(lookKey('noise-before',{}),'noise-before');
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

// 2026-12-26: pressing the same few buttons over and over no longer finishes the rhythm, the footsteps or the melody.
function player(i,id,sound={play(){},sequence(){},stop(){}}){
  const w={},locked=new Set();
  return {w,done:()=>checkChallenge(id,w.challenge),press(action,value){
    const gate=lockGate(locked.has(i),i,'challenge-'+action);
    if(gate==='open')locked.delete(i);
    if(gate==='block')return false;
    const misses=challengeMisses(w.challenge);runChallenge(id,w,action,{value},sound);
    if(challengeMisses(w.challenge)>misses&&lockGate(false,i,'challenge-'+action,true)==='lock')locked.add(i);
    return true;
  },look(){locked.delete(i);}};
}
test('the played requests do not finish on repeated presses, and finish for a learner who looks again',async()=>{
  const {rhythms,cheerRounds,melodies}=await import('../src/challenge-rules.js');
  const alternate=player(3,'rhythm');for(let n=0;n<200;n++)alternate.press(n%2?'rest':'ring');
  assert.equal(alternate.done(),false,'울리기 · 쉼 in turn');assert.deepEqual(alternate.w.challenge.proof,['울림,쉼,울림']);
  const mash=player(7,'sort');for(let n=0;n<2000;n++)mash.press('beat',1+n%3);
  assert.equal(mash.done(),false,'the drum over and over');
  const tune=player(10,'melody');tune.press('listen');for(let n=0;n<200;n++)tune.press('note',[6,12,18][Math.floor(n/3)%3]);
  assert.equal(tune.done(),false,'one ruler for the whole melody, then the next');
  // A right answer never waits, and after a miss one look is enough: nobody is stuck.
  const good=player(3,'rhythm');for(const beat of rhythms.flat())assert.equal(good.press(beat==='울림'?'ring':'rest'),true);assert.ok(good.done());
  const slip=player(3,'rhythm');slip.press('ring');slip.press('ring');assert.equal(slip.press('rest'),false);slip.look();for(const beat of rhythms.flat().slice(1))slip.press(beat==='울림'?'ring':'rest');assert.ok(slip.done());
  const show=player(7,'sort');show.press('beat',3);show.look();for(const n of cheerRounds.flatMap(r=>r.order))show.press('beat',n);assert.ok(show.done());
  const song=player(10,'melody');for(const m of melodies){song.press('listen');for(const n of [...m].reverse())song.press('note',n);song.press('listen');song.press('clear');for(const n of m)song.press('note',n);}assert.ok(song.done());
});
test('old saves of the alternating signal stay finished, and a half-played one starts that signal again',()=>{
  assert.ok(checkChallenge('rhythm',{proof:['울림,쉼,울림','울림,쉼,울림,쉼,울림']}));
  const w={challenge:{proof:['울림,쉼,울림'],sequence:['울림','쉼','울림','쉼']}};
  runChallenge('rhythm',w,'ring',{},{play(){},stop(){}});
  assert.deepEqual(w.challenge.sequence,['울림']);assert.deepEqual(w.challenge.proof,['울림,쉼,울림']);
});
test('the core opens its options again only through the evidence note',async()=>{
  const read=f=>readFile(new URL('../src/'+f,import.meta.url),'utf8');
  assert.match(await read('app-actions.js'),/if\(a==='final-retry'\)\{set\.finalRetry\(finalStep\);return notebook\(finalStep\);\}/);
  assert.match(await read('app.js'),/if\(finalRetry!==null\)\{delete state\.finalAnswers\[finalRetry\];/);
});
