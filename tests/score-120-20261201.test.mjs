// 2026-12-01 score-120 (docs/SCORE-120-20261201.md): every facility opens with a prediction, and a wrong material gets its own line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons, media, mediumMiss, stageLessons } from '../src/data.js';
import { needsGuess } from '../src/model.js';

test('each facility opens with a prediction that waits for the learner, and old or finished work goes straight on',()=>{
 for(let stage=0;stage<5;stage++)assert.ok(lessons[stageLessons(stage)[0]].predict,`facility ${stage+1}`);
 for(const i of [4,8,12,16]){
  assert.equal(needsGuess(i,{}),true);
  assert.equal(needsGuess(i,{predict:2}),false);
  assert.equal(needsGuess(i,{},true),false);
 }
 assert.equal(needsGuess(4,{a:2}),false);assert.equal(needsGuess(8,{lengths:[6]}),false);
 assert.equal(needsGuess(12,{media:['air']}),false);assert.equal(needsGuess(16,{heard:true}),false);
 assert.equal(needsGuess(0,{}),false); // the first facility keeps its own gate
});
test('a wrong material names only the one picked and never the answer',()=>{
 const lines=media.map(m=>mediumMiss[m.id]);
 assert.equal(new Set(lines).size,media.length);
 for(const m of media)for(const other of media)if(other!==m)assert.equal(mediumMiss[m.id].includes(other.label+'를')||mediumMiss[m.id].includes(other.label+'을'),false);
});
