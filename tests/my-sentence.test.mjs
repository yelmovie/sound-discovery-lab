import test from 'node:test';import assert from 'node:assert/strict';
import {freshState,normalize,recordEvidence} from '../src/model.js';import {lessons} from '../src/data.js';import {expectedProof} from '../src/challenge-rules.js';
import {sentences,layCard,mySentence,sentenceBoard,sentenceAsk,openBoard,boardOpen,boardMissed,chooseAgain} from '../src/my-sentence.js';import {isPick} from '../src/choice-lock.js';import {recordView,recordPrintDocument} from '../src/achievement-view.js';
const wave=()=>'<svg></svg>';
const button=(label,action,attrs='',cls='')=>`<button data-action="${action}" class="${cls}" ${attrs}>${label}</button>`;
test('each facility has several true sentences; a pair that does not fit keeps nothing and gives the second card back',()=>{
 for(const [stage,s] of sentences.entries()){
  assert.equal(new Set(s.fits).size,s.first.length,'every first card has its own ending');
  for(const first of s.first.keys())for(const second of s.second.keys()){
   const state=freshState();openBoard(stage);if(first!==s.laid)layCard(state,stage,'first',first);const laid=layCard(state,stage,'second',second);
   assert.equal(laid,s.fits[first]===second?'made':'again');
   assert.equal(mySentence(state,stage),laid==='made'?`${s.first[first][0]} ${s.second[second]}`:'');
   assert.equal(boardOpen(stage),laid==='again');assert.equal(boardMissed(stage),laid==='again');
   if(laid==='again'){
    // The experiment is shown instead of the cards until the learner asks to choose again.
    const seen=sentenceBoard(stage,button,wave);assert.match(seen,/<figure>/);assert.match(seen,/word-again/);assert.doesNotMatch(seen,/word-card/);
    chooseAgain();assert.match(sentenceBoard(stage,button,wave),/word-card/);assert.match(sentenceBoard(stage,button),new RegExp(`is-laid">${s.first[first][0]}`));assert.equal(layCard(state,stage,'second',s.fits[first]),'made');}
  }
  assert.ok(!s.second.some(text=>s.look.includes(text.replace('.',''))),'the hint does not name the answer');
 }
 assert.equal(layCard(freshState(),0,'first',9),'');
});
test('the board waits for its button, one facility starts with its first card laid, and a flurry of cards is not taken',()=>{
 for(const [stage,s] of sentences.entries()){
  assert.equal(boardOpen(stage),false,'closed until asked for');openBoard(stage);assert.equal(boardOpen(stage),true);
  assert.equal((sentenceBoard(stage,button,wave).match(/data-slot="first"/g)||[]).length,s.laid===undefined?s.first.length:0);
  for(const first of s.first.keys())for(const [picture,caption] of s.seen(first,wave)){assert.ok(picture&&caption);assert.ok(!s.second.some(text=>text.includes(caption)));}
 }
 assert.deepEqual(sentences.map(s=>s.laid),[undefined,0,undefined,undefined,undefined]);assert.notEqual(sentenceAsk(1),sentenceAsk(0));
 for(const i of [3,7,11,15,19])assert.equal(isPick(i,'word-card'),true);assert.equal(isPick(3,'word-again'),false);
});
test('the sentence survives saving in the old format, a replay and an old save, and shows on the achievement record and its print',()=>{
 const state=freshState();for(const n of [0,1,2])state.evidence[n]={summary:'',observation:{},at:''};
 const i=3;state.work[i]={challenge:{proof:expectedProof[lessons[i].challenge]}};assert.equal(recordEvidence(state,i).ok,true);
 assert.equal(mySentence(normalize(structuredClone(state)),0),'','a facility finished before this step has none and stays finished');
 layCard(state,0,'first',1);layCard(state,0,'second',0);
 const back=normalize(JSON.parse(JSON.stringify(state)));assert.equal(mySentence(back,0),'떨림을 멈추면 소리가 멈춰.');
 for(const html of [recordView(back),recordPrintDocument(back,'','')])assert.match(html,/내가 알아낸 것<\/b><span>떨림을 멈추면 소리가 멈춰\./);
 assert.doesNotMatch(recordView(freshState()),/내가 알아낸 것/);
 for(const basis of [0,1,2,99,122,130,-5])assert.equal(mySentence({work:{3:{basis}}},0),'',String(basis));
});
