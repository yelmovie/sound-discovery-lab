import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { freshState, normalize, checkLesson, recordEvidence, basisStep } from '../src/model.js';
import { lessons, legacyIndex } from '../src/data.js';
import { evidenceMatches, collectReadyEvidence } from '../src/progress.js';
import { lockRules, lockGate, rushed, isPick, RUSH_MS } from '../src/choice-lock.js';

// 2026-12-11 (Q4 ㉠): after the right conclusion the learner says how they know, from what they observed.
// One lucky pick no longer earns the evidence, and a pick made in a flurry of presses is not taken.
const works={0:{seen:['rubber','drum'],choice:0},1:{started:true,stopped:true,choice:1},4:{lengths:[6,18],choice:0},6:{media:['air','water','solid'],choice:1}};
const withBasis=Object.keys(works).map(Number).map(legacyIndex).concat(legacyIndex(3));

test('the five conclusion activities ask how the learner knows, with three short observation cards',()=>{
  assert.deepEqual(lessons.flatMap((l,i)=>l.basis?[i]:[]),[...withBasis].sort((a,b)=>a-b));
  for(const i of withBasis){
    const {cards,answer}=lessons[i].basis;
    assert.equal(cards.length,3);assert.ok(cards[answer]);
    for(const card of cards)assert.ok(card.length<=16,`${card} fits a tablet button`);
  }
  assert.ok(new Set(withBasis.map(i=>lessons[i].basis.answer)).size>1,'the right card is not always in the same place');
});

test('a right conclusion alone does not earn the evidence',()=>{
  for(const [base,work] of Object.entries(works)){
    const i=legacyIndex(Number(base)),s=freshState();s.work[i]=structuredClone(work);
    const waiting=checkLesson(s,i);
    assert.equal(waiting.ok,false,lessons[i].title);assert.equal(waiting.basis,true);
    assert.equal(basisStep(s,i),true,'the second question is on screen');
    assert.equal(collectReadyEvidence(s,i),false);assert.equal(s.evidence[i],undefined);
    const {answer}=lessons[i].basis;
    s.work[i].basis=(answer+1)%3;
    assert.equal(checkLesson(s,i).ok,false,'an observation that was not made does not pass');
    s.work[i].basis=answer;
    assert.equal(recordEvidence(s,i).ok,true);assert.equal(s.evidence[i].observation.basis,answer);
    assert.equal(evidenceMatches(s,i),true);
    assert.equal(normalize(JSON.parse(JSON.stringify(s))).evidence[i].observation.basis,answer,'the card survives a reload');
  }
});

test('a wrong conclusion is still a wrong conclusion, not a missing card',()=>{
  const s=freshState();s.work[0]={seen:['rubber','drum'],choice:1};
  assert.equal(checkLesson(s,0).ok,false);assert.equal(checkLesson(s,0).basis,undefined);assert.equal(basisStep(s,0),false);
});

test('the comparison activity asks for the card after its own A/B answer',()=>{
  const s=freshState(),a=legacyIndex(2),b=legacyIndex(3);
  s.work[a]={a:1,b:3};assert.equal(recordEvidence(s,a).ok,true);
  s.work[b]={heardA:true,heardB:true,pairKey:'1,3',choice:1};
  assert.equal(checkLesson(s,b).basis,true);
  s.work[b].basis=lessons[b].basis.answer;assert.equal(recordEvidence(s,b).ok,true);
});

test('evidence earned before this step existed stays earned and is not asked again',()=>{
  const s=freshState();s.work[0]={seen:['rubber','drum'],choice:0};
  s.evidence[0]={summary:lessons[0].summary,observation:structuredClone(s.work[0]),at:''};
  const loaded=normalize(JSON.parse(JSON.stringify(s)));
  assert.ok(loaded.evidence[0]);assert.equal(checkLesson(loaded,0).ok,true);
  assert.equal(evidenceMatches(loaded,0),true);assert.equal(basisStep(loaded,0),false);
});

test('a wrong card locks like a wrong conclusion: observe again, then choose',()=>{
  for(const i of withBasis){
    assert.ok(lockRules[i].pick.includes('basis'),lessons[i].title);
    assert.equal(lockGate(false,i,'basis',true),'lock');assert.equal(lockGate(true,i,'basis'),'block');
  }
});

test('a pick in a flurry of presses is not taken; an unhurried one is',()=>{
  const now=10_000;
  assert.equal(rushed([now-900,now-600,now-300],now),true,'the fourth press in a burst');
  assert.equal(rushed([now-600,now-300],now),false,'listen to A, listen to B, answer');
  assert.equal(rushed([now-RUSH_MS-1,now-600,now-300],now),false,'an old press does not count');
  assert.equal(isPick(0,'choice'),true);assert.equal(isPick(0,'basis'),true);
  assert.equal(isPick(0,'instrument'),false,'observing is never held back');
  assert.equal(isPick(0,'predict'),false,'a prediction has no right answer');
  assert.equal(isPick(6,'challenge-strike'),true,'the signal drum');
  assert.equal(isPick(3,'challenge-ring'),false,'a rhythm is played fast');
});

test('the coach line for the second question is wired with its imports',async()=>{
  const views=await readFile(new URL('../src/app-views.js',import.meta.url),'utf8');
  assert.match(views,/import \{[^}]*\bcheckLesson\b[^}]*\} from '\.\/model\.js';/);
  assert.match(views,/checkLesson\(state,i\)\.basis\)return \{text:'[^']{1,30}',target:'\[data-action="basis"\]'\}/,'one short sentence, pointing at the cards');
});
