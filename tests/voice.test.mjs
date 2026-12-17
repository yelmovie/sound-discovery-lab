import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createVoice,voiceLines,voiceFor,voicesFor,voiceAssets,voiceCue} from '../src/voice.js';
import {freshState,wrongStep} from '../src/model.js';
import {lessons} from '../src/data.js';
import {coachFor} from '../src/companion.js';
import {captureStrike} from '../src/progress.js';
import {lockRules,RUSH_SAY} from '../src/choice-lock.js';
import {signals,cheerRounds} from '../src/challenge-rules.js';
import {runChallenge} from '../src/challenges.js';
const wait=()=>new Promise(resolve=>setTimeout(resolve,5));
function harness(){
 const instances=[],quiet=[],listeners={};let enabled=true;
 const old={Audio:globalThis.Audio,document:globalThis.document,window:globalThis.window};
 globalThis.Audio=class{constructor(src){this.src=src;this.paused=true;instances.push(this);}set volume(v){if(!Number.isFinite(v))throw TypeError('non-finite volume');this.v=v;}get volume(){return this.v??1;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(k){delete this[k];}load(){}finish(){this.paused=true;this.onended?.();}};
 globalThis.document={hidden:false,addEventListener:(name,fn)=>listeners[name]=fn};globalThis.window={addEventListener:(name,fn)=>listeners[name]=fn};
 const voice=createVoice({enabled:()=>enabled,quiet:v=>quiet.push(v)});
 return{voice,instances,quiet,listeners,mute:()=>enabled=false,restore:()=>{voice.stop();Object.assign(globalThis,old);}};
}
test('voice catalog has 189 unique local lines (hint-5-1·5-2 left out 2026-12-01: no screen shows them) and exact caption lookup',()=>{assert.equal(Object.keys(voiceLines).length,189);assert.equal(new Set(voiceAssets).size,189);assert(voiceAssets.every(p=>existsSync(new URL('../'+p,import.meta.url))));assert(voiceAssets.every(p=>/^media\/audio\/voices\/[a-z0-9-]+\.mp3$/.test(p)));for(const[id,line]of Object.entries(voiceLines))assert.equal(voiceFor(line.text),id);assert.equal(voiceFor('not a caption'),null);});
test('voice queue plays sequentially and restores other sound at its end',async()=>{const h=harness();try{h.voice.say(['story-1','story-2']);await wait();assert.equal(h.voice.playing,'story-1');h.instances[0].finish();assert.equal(h.voice.playing,'story-2');assert(h.instances[0].paused);h.instances[1].finish();assert.equal(h.voice.playing,null);assert.equal(h.quiet.at(-1),false);}finally{h.restore();}});
test('a new line cancels the previous line and queue',async()=>{const h=harness();try{h.voice.say(['story-1','story-2']);await wait();h.voice.say('title-bubble');await wait();assert.equal(h.voice.playing,'title-bubble');assert(h.instances[0].paused);h.instances.at(-1).finish();assert.equal(h.voice.playing,null);assert.equal(h.instances.length,2);}finally{h.restore();}});
test('muted or hidden state cannot start narration',async()=>{const h=harness();try{h.mute();h.voice.say('story-1');await wait();assert.equal(h.instances.length,0);assert.equal(h.voice.playing,null);}finally{h.restore();}const h2=harness();try{document.hidden=true;h2.voice.say('story-1');await wait();assert.equal(h2.instances.length,0);}finally{h2.restore();}});
test('hiding the page or stopping clears queued voice and releases quiet state',async()=>{const h=harness();try{h.voice.say(['story-1','story-2']);await wait();document.hidden=true;h.listeners.visibilitychange();assert(h.instances[0].paused);assert.equal(h.voice.playing,null);assert.equal(h.quiet.at(-1),false);await wait();assert.equal(h.instances.length,1);}finally{h.restore();}});
test('explicit stop cancels delayed narration',async()=>{const h=harness();try{h.voice.say('story-1',15);h.voice.stop();await new Promise(resolve=>setTimeout(resolve,25));assert.equal(h.instances.length,0);assert.equal(h.quiet.at(-1),false);}finally{h.restore();}});

test('request completion reads its heading before either next-step cue',()=>{assert.deepEqual(voiceCue('lesson-done',true),['quest-done','lesson-done']);assert.deepEqual(voiceCue('stage-done',true),['quest-done','stage-done']);assert.deepEqual(voiceCue('lesson-done',false),['lesson-done']);assert.deepEqual(voiceCue('retry',true),['retry']);});
test('a line waits for an experiment sound to end instead of cutting it',async()=>{
 const instances=[],old={Audio:globalThis.Audio,document:globalThis.document,window:globalThis.window};let left=40;
 globalThis.Audio=class{constructor(src){this.src=src;this.paused=true;instances.push(this);}set volume(v){if(!Number.isFinite(v))throw TypeError('non-finite volume');this.v=v;}get volume(){return this.v??1;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(){}load(){}};
 globalThis.document={hidden:false,addEventListener(){}};globalThis.window={addEventListener(){}};
 const quiet=[],voice=createVoice({enabled:()=>true,quiet:v=>quiet.push(v),wait:()=>left});
 try{voice.say('hint-2-1');await wait();assert.equal(instances.length,0);assert.deepEqual(quiet,[false]);
  left=0;await new Promise(resolve=>setTimeout(resolve,140));assert.equal(voice.playing,'hint-2-1');assert.equal(quiet.at(-1),true);
 }finally{voice.stop();Object.assign(globalThis,old);}
});
test('a villain line never cuts another character: it waits for the line to end, or is skipped after 2 s',async()=>{
 const h=harness();
 try{h.voice.say('mission-1');await wait();const pio=h.instances[0];
  h.voice.say('villain-1-2');await wait();assert.equal(h.voice.playing,'mission-1');assert.equal(pio.paused,false);
  pio.finish();await new Promise(resolve=>setTimeout(resolve,150));assert.equal(h.voice.playing,'villain-1-2','starts after the line ends');
  const villain=h.instances.at(-1);
  h.voice.say('mission-2');await wait();assert.equal(villain.paused,false,'a guide line does not cut the villain line');assert.notEqual(h.voice.playing,'mission-2');
  villain.finish();await new Promise(resolve=>setTimeout(resolve,150));assert.equal(h.voice.playing,'mission-2','then the guide line plays');
  h.voice.say('villain-1-3');await new Promise(resolve=>setTimeout(resolve,2300));assert.equal(h.voice.playing,'mission-2','skipped after 2 s');
 }finally{h.restore();}
});

test('Pio\'s 13 quieter recordings play from level-matched copies; the originals stay (earshot 2026-12-05)',()=>{
 const copies=Object.entries(voiceLines).filter(([,l])=>l.src.endsWith('-20261205.mp3')).map(([id])=>id);
 assert.equal(copies.length,13);assert.ok(copies.includes('guide-4')&&copies.includes('welcome'));
 for(const id of copies)assert.ok(existsSync(new URL(`..${voiceLines[id].src}`,import.meta.url)),id);
});
test('every line 삐오 can say in the volume arena, right, wrong or with reduced motion, has a recording',()=>{
 const sound={play(){},sequence(){},stop(){},effect(){}},said=new Set([RUSH_SAY,lockRules[5].say,lessons[4].predict.question,...signals.map(s=>s.ask),...lessons[4].predict.choices.map(c=>`내 예측: ${c} 이제 직접 해 보고 확인하자.`)]);
 const state=freshState(),drum=state.work[4]={};
 said.add(coachFor(state,4).text);drum.predict=0;said.add(coachFor(state,4).text);
 for(const force of [1,1,2]){said.add(captureStrike(drum,force));}
 said.add(captureStrike({a:1,b:2},1));
 for(const miss of [1,2,3])said.add(wrongStep(5,miss));
 for(const level of [1,2])said.add(coachFor({...freshState(),evidence:{4:{observation:{a:1,b:3}}}},5,level).text);
 for(const calm of [false,true]){
  if(calm)globalThis.matchMedia=()=>({matches:true});
  try{
   for(const index of [6,7])for(const level of [0,1,2])said.add(coachFor(freshState(),index,level).text);
   for(const [id,action,rounds] of [['signal','strike',signals.map(s=>[s.target])],['sort','beat',cheerRounds.map(r=>r.order)]]){
    const w={challenge:{}};
    for(const round of rounds)for(const right of round){
     for(const wrong of [1,2,3].filter(n=>n!==right))for(let n=0;n<3;n++){runChallenge(id,w,action,{value:String(wrong)},sound);said.add(w.challenge.message);}
     runChallenge(id,w,action,{value:String(right)},sound);if((w.challenge.proof?.length||0)<rounds.length)said.add(w.challenge.message);
    }
   }
  }finally{delete globalThis.matchMedia;}
 }
 assert.deepEqual([...said].filter(text=>!voicesFor(text).length),[]);
 assert.ok(said.size>40,String(said.size));
 assert.deepEqual(voicesFor('두 북을 모두 다시 듣고 골라 봐. (1/2)'),[],'a counter is not read');
});
