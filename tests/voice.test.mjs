import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoice,voiceLines,voiceFor,voiceAssets,voiceCue} from '../src/voice.js';
const wait=()=>new Promise(resolve=>setTimeout(resolve,5));
function harness(){
 const instances=[],quiet=[],listeners={};let enabled=true;
 const old={Audio:globalThis.Audio,document:globalThis.document,window:globalThis.window};
 globalThis.Audio=class{constructor(src){this.src=src;this.paused=true;instances.push(this);}set volume(v){if(!Number.isFinite(v))throw TypeError('non-finite volume');this.v=v;}get volume(){return this.v??1;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(k){delete this[k];}load(){}finish(){this.paused=true;this.onended?.();}};
 globalThis.document={hidden:false,addEventListener:(name,fn)=>listeners[name]=fn};globalThis.window={addEventListener:(name,fn)=>listeners[name]=fn};
 const voice=createVoice({enabled:()=>enabled,quiet:v=>quiet.push(v)});
 return{voice,instances,quiet,listeners,mute:()=>enabled=false,restore:()=>{voice.stop();Object.assign(globalThis,old);}};
}
test('voice catalog has 138 unique local lines (hint-5-1·5-2 left out 2026-12-01: no screen shows them) and exact caption lookup',()=>{assert.equal(Object.keys(voiceLines).length,138);assert.equal(new Set(voiceAssets).size,138);assert(voiceAssets.every(p=>/^media\/audio\/voices\/[a-z0-9-]+\.mp3$/.test(p)));for(const[id,line]of Object.entries(voiceLines))assert.equal(voiceFor(line.text),id);assert.equal(voiceFor('not a caption'),null);});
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
