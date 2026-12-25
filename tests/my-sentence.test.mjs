import test from 'node:test';import assert from 'node:assert/strict';
import {freshState,normalize,recordEvidence} from '../src/model.js';import {lessons} from '../src/data.js';import {expectedProof} from '../src/challenge-rules.js';
import {sentences,layCard,mySentence,sentenceBoard} from '../src/my-sentence.js';import {recordView,recordPrintDocument} from '../src/achievement-view.js';
const button=(label,action,attrs='',cls='')=>`<button data-action="${action}" class="${cls}" ${attrs}>${label}</button>`;
test('each facility has several true sentences; a pair that does not fit keeps nothing and gives the second card back',()=>{
 for(const [stage,s] of sentences.entries()){
  assert.equal(new Set(s.fits).size,s.first.length,'every first card has its own ending');
  for(const first of s.first.keys())for(const second of s.second.keys()){
   const state=freshState();assert.equal(layCard(state,stage,'second',second),'');const laid=layCard(state,stage,'first',first);
   assert.equal(laid,s.fits[first]===second?'made':'again');
   assert.equal(mySentence(state,stage),laid==='made'?`${s.first[first][0]} ${s.second[second]}`:'');
   if(laid==='again'){assert.match(sentenceBoard(stage,button),new RegExp(`is-laid">${s.first[first][0]}`));assert.equal(layCard(state,stage,'second',s.fits[first]),'made');}
  }
  assert.ok(!s.second.some(text=>s.look.includes(text.replace('.',''))),'the hint does not name the answer');
 }
 assert.equal(layCard(freshState(),0,'first',9),'');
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
