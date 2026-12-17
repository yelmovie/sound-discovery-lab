import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, checkLesson, recordEvidence, blindOrder } from '../src/model.js';
import { lessons, legacyIndex } from '../src/data.js';
import { signals } from '../src/challenge-rules.js';
import { activity } from '../src/lesson-activity.js';

// 2026-12-17 (user request): 볼륨 경기장 was "hit harder, it gets louder" read off a label. It is now the bean drum:
// the two records come shuffled and unnamed, and the strength stays hidden until the answer is saved.
const observe=legacyIndex(2),compare=legacyIndex(3),pairs=[[1,2],[1,3],[2,1],[2,3],[3,1],[3,2]];
const helpers={playingUntil:0,lastObject:null,button:(label,action,attrs='',cls='')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`,icon:()=>'',prop:()=>'',toolGraphic:(id,beans)=>`<i data-tool="${id}" data-beans="${Boolean(beans)}"></i>`,wave:()=>'<i class="wave"></i>'};
function stateWith(a,b,work={}){
  const s=freshState();s.work[observe]={a,b,force:b};assert.equal(recordEvidence(s,observe).ok,true);
  s.work[compare]={heardA:true,heardB:true,pairKey:`${a},${b}`,...work};return s;
}

test('the shuffle puts the louder drum on each side for half of the strength pairs',()=>{
  const louderLeft=pairs.filter(([a,b])=>{const order=blindOrder({a,b});assert.deepEqual([...order].sort(),['a','b']);return (order[0]==='a'?a:b)>(order[0]==='a'?b:a);});
  assert.equal(louderLeft.length,3);
  // the order a learner is most likely to record (A hard, B softer) does not always land on the same side
  assert.notDeepEqual(blindOrder({a:3,b:1}),blindOrder({a:3,b:2}));
});

test('the compare screen names the drums 북 1 · 북 2 and keeps the strength secret until the answer is saved',()=>{
  for(const [a,b] of pairs){
    const s=stateWith(a,b),html=activity(compare,s.work[compare],{...helpers,state:s});
    assert.doesNotMatch(html,/약하게|보통|세게|실험 [AB]/,`${a},${b}: nothing on screen tells which record is which`);
    assert.match(html,/secret-card/);assert.match(html,/data-beans="true"/);
    const order=blindOrder({a,b}),slots=[...html.matchAll(/data-action="sample-play" data-slot="([ab])"/g)].map(m=>m[1]);
    assert.deepEqual(slots,order,'the cards follow the shuffled order');
    // the buttons read 북 1 · 북 2 in screen order and still save the record's own index (0 = A, 1 = B)
    const choices=[...html.matchAll(/data-choice="(\d)"[^>]*>북 (\d)</g)].map(m=>[Number(m[1]),Number(m[2])]);
    assert.deepEqual(choices,order.map((key,n)=>[key==='a'?0:1,n+1]));
  }
});

test('the saved answer keeps its meaning, and the cards turn over with the record and its strength',()=>{
  const s=stateWith(3,1,{choice:0});
  assert.equal(checkLesson(s,compare).basis,true,'the louder record is still choice 0 when A was hit harder');
  s.work[compare].basis=lessons[compare].basis.answer;assert.equal(recordEvidence(s,compare).ok,true);
  const html=activity(compare,s.work[compare],{...helpers,state:s});
  assert.match(html,/secret-card is-open[^>]*><small>실험 A<\/small><b>세게 쳤어<\/b>/);assert.match(html,/<small>실험 B<\/small><b>약하게 쳤어<\/b>/);
  const wrong=stateWith(3,1,{choice:1});assert.equal(checkLesson(wrong,compare).ok,false);assert.equal(checkLesson(wrong,compare).basis,undefined);
});

test('the bean drum is the observation: beans on the drum, a bean height in each record, a question about the beans',()=>{
  assert.match(lessons[observe].predict.question,/콩알/);
  const s=freshState();s.work[observe]={predict:0,a:1,b:3,force:3};
  const html=activity(observe,s.work[observe],{...helpers,state:s});
  assert.match(html,/data-tool="drum" data-beans="true"/);
  assert.deepEqual([...html.matchAll(/bean-gauge" data-level="(\d)"/g)].map(m=>Number(m[1])),[1,3]);
  for(const card of lessons[compare].basis.cards)assert.match(card,/콩알/);
});

test('each signal request names a real situation and never the loudness to use',()=>{
  assert.equal(signals.length,3);
  for(const t of signals){
    assert.ok(t.ask.length<=20,`${t.ask} fits one line`);assert.match(t.ask,/친구/);
    assert.doesNotMatch(t.ask,/작게|크게|살살|세게|보통|약하게/);
  }
});
