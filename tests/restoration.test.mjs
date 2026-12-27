import test from 'node:test';import assert from 'node:assert/strict';import {freshState,normalize} from '../src/model.js';import {strikeSignalNote,signalOrder,nextNote} from '../src/signal-restoration.js';
test('celebration notes cannot open a locked stage or award evidence',()=>{const s=freshState();assert.equal(strikeSignalNote(s,0,0),false);assert.deepEqual(s.evidence,{});assert.deepEqual(s.restoration,{});});
test('old saves normalize and unearned celebration data is discarded',()=>{const s=freshState();delete s.restoration;s.restoration={0:[0,1,2]};assert.deepEqual(normalize(s).restoration,{0:[],1:[],2:[],3:[],4:[]});});
// 2026-12-25: after 조율 공방 the bars are asked for by pitch.
const finished=(...stages)=>{const s=freshState();for(const n of stages)for(let i=n*4;i<n*4+4;i++)s.evidence[i]={summary:'',observation:{},at:''};return s;};
test('before the pitch facility any order lights the signal',()=>{const s=finished(0);assert.equal(signalOrder(s,0),null);for(const n of [2,0,1])assert.equal(strikeSignalNote(s,0,n),true);assert.deepEqual(s.restoration[0],[2,0,1]);});
test('after it only the asked order completes, and a wrong bar changes nothing',()=>{const s=finished(0,1,2);
 assert.equal(strikeSignalNote(s,2,2),false);assert.equal(strikeSignalNote(s,2,1),false);assert.equal(s.restoration[2],undefined);
 for(const n of [0,1,2])assert.equal(strikeSignalNote(s,2,n),true);
 for(const n of [2,1,0])assert.equal(strikeSignalNote(s,1,n),true);assert.deepEqual(s.restoration,{1:[2,1,0],2:[0,1,2]});});
test('a signal finished or half played in an old save goes on from there',()=>{const s=finished(0,1,2);s.restoration={0:[2,1,0],1:[1]};
 assert.equal(nextNote(s,0),null);assert.equal(strikeSignalNote(s,0,0),false);assert.deepEqual(s.restoration[0],[2,1,0]);
 assert.equal(strikeSignalNote(s,1,0),false);assert.equal(strikeSignalNote(s,1,2),true);assert.equal(strikeSignalNote(s,1,0),true);assert.equal(s.restoration[1].length,3);});

test('settings and empty signal lists do not trigger a reset prompt, real attempts still do',async()=>{
  const {hasLearningProgress}=await import('../src/model.js');
  const saved=freshState();
  saved.settings.muted=true;
  saved.settings.allowAutoplay=true;
  const state=normalize(saved);
  assert.equal(hasLearningProgress(state),false);
  assert.equal(hasLearningProgress({...state,restoration:{0:[0]}}),true);
  for(const partial of [{previousCompletion:'2026-12-01T00:00:00Z'},{resumeLesson:0},{work:{0:{started:true}}},{evidence:{0:{}}},{mapHits:{0:1}},{finalAnswers:{0:0}},{restored:true}]){
    assert.equal(hasLearningProgress({...state,...partial}),true);
  }
});
