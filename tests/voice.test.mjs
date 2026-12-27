import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createVoice,voiceLines,voiceFor,voicesFor,voiceAssets,voiceCue} from '../src/voice.js';
import {checkLesson,freshState,wrongStep} from '../src/model.js';
import {lessons,media,mediumMiss,solutions,transferCases} from '../src/data.js';
import {coachFor} from '../src/companion.js';
import {captureStrike} from '../src/progress.js';
import {lockRules,RUSH_SAY} from '../src/choice-lock.js';
import {adjustmentCue,cases,cheerRounds,expectedProof,melodies,mixes,parts,rhythms,sensorScenes,signals,situations,solutionTools} from '../src/challenge-rules.js';
import {challengeView,runChallenge} from '../src/challenges.js';
import {runGuide} from '../src/run-stage-rules.js';
const wait=()=>new Promise(resolve=>setTimeout(resolve,5));
function harness(){
 const instances=[],quiet=[],listeners={};let enabled=true;
 const old={Audio:globalThis.Audio,document:globalThis.document,window:globalThis.window};
 globalThis.Audio=class{constructor(src){this.src=src;this.paused=true;instances.push(this);}set volume(v){if(!Number.isFinite(v))throw TypeError('non-finite volume');this.v=v;}get volume(){return this.v??1;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(k){delete this[k];}load(){}finish(){this.paused=true;this.onended?.();}};
 globalThis.document={hidden:false,addEventListener:(name,fn)=>listeners[name]=fn};globalThis.window={addEventListener:(name,fn)=>listeners[name]=fn};
 const voice=createVoice({enabled:()=>enabled,quiet:v=>quiet.push(v)});
 return{voice,instances,quiet,listeners,mute:()=>enabled=false,restore:()=>{voice.stop();Object.assign(globalThis,old);}};
}
test('voice catalog has 369 unique local lines (hint-5-1·5-2 left out 2026-12-01: no screen shows them) and exact caption lookup',()=>{assert.equal(Object.keys(voiceLines).length,369);assert.equal(new Set(voiceAssets).size,369);assert(voiceAssets.every(p=>existsSync(new URL('../'+p,import.meta.url))));assert(voiceAssets.every(p=>/^media\/audio\/voices\/[a-z0-9-]+\.mp3$/.test(p)));for(const[id,line]of Object.entries(voiceLines))assert.equal(voiceFor(line.text),id);assert.equal(voiceFor('not a caption'),null);});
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
test('every line 삐오 can say in the other four facilities, the 3D run and the story cards has a recording',()=>{
 const sound={play(){},sequence(){},stop(){},effect(){}},said=new Set(),add=(...lines)=>lines.forEach(line=>line&&said.add(line));
 const korean=source=>[...source.matchAll(/'([^'\n]*[가-힣][^'\n]*[.?!])'/g)].map(m=>m[1]).filter(line=>!line.includes('${'));
 const read=name=>readFileSync(new URL(`../src/${name}`,import.meta.url),'utf8');
 // Lines written in the lesson bubble's own code, and the messages of its actions.
 add(...korean(read('app-views.js').match(/function lessonCue[\s\S]*?\nfunction playerLabel/)[0]));
 const actions=read('app-actions.js').split('\n').filter(line=>/a==='(case-choice|note|noise-after|solution)'/.test(line)).join('\n');
 // Left out: two messages no press can reach (the button is disabled, the material always has its own line).
 add(...korean(actions).filter(line=>!/^(해결책을 하나 이상|소리를 내는 물체와)/.test(line)));
 add(...[...read('app.js').matchAll(/(?:text:|leaveRunStage\()'([^'\n]*[가-힣][^'\n]*)'/g)].map(m=>m[1]),...solutions.map(s=>`「${s.label}」 도구를 썼어. ‘적용 후 듣기’를 눌러 달라진 점을 들어 봐.`));
 lessons.forEach((lesson,i)=>{
  if(lesson.predict)add(lesson.predict.question,...(lesson.base?lesson.predict.choices.map(c=>`내 예측: ${c} 이제 직접 해 보고 확인하자.`):[]));
  add(lockRules[i]?.say,...[1,2,3].map(miss=>wrongStep(i,miss)));
 });
 const works={0:[{},{predict:0},{seen:['drum']}],1:[{},{started:true}],8:[{},{predict:0},{lengths:[6]}],9:[{},{targetHeard:true}],12:[{},{predict:0},{media:['air']}],16:[{},{predict:0},{heard:true}],
  17:[{},{before:true},{before:true,solutions:['pad']},{before:true,after:true,solutions:['pad']},{before:true,after:true,solutions:['pad'],reason:'path'}]};
 const requests=[{},{challenge:{heard:true}},{challenge:{length:6}},{challenge:{length:6,force:1}},{challenge:{sequence:['울림'],sounding:false}}];
 for(const i of [0,1,2,3,8,9,10,11,12,13,14,15,16,17,18,19])for(const work of lessons[i].challenge?requests:works[i]||[{}])for(const level of [0,1,2])for(const evidence of [{},{16:{observation:{}}}]){
  const state={...freshState(),evidence};state.work[i]=structuredClone(work);add(coachFor(state,i,level).text);
 }
 // Every resident request, right and wrong. The last success is left out: the bubble says the activity is done.
 const play=(id,total,steps)=>{const w={challenge:{}};for(const [action,value] of steps){runChallenge(id,w,action,{value:value===undefined?value:String(value)},sound);if((w.challenge.proof?.length||0)<total)add(w.challenge.message);}assert.equal(w.challenge.proof?.length,total,id);};
 const three=step=>[step,step,step];
 play('parts',3,[['select',0],...parts.flatMap(p=>[['listen'],...[0,1,2].filter(n=>n!==p.answer).flatMap(n=>three(['select',n])),['select',p.answer]])]);
 play('rhythm',2,[['rest'],...rhythms.flatMap(round=>round.flatMap(s=>s==='울림'?[['ring']]:[...three(['ring']),['rest']]))]);
 for(const pos of [1,3]){const w={challenge:{proof:[rhythms[0].join(',')]}},beat=s=>runChallenge('rhythm',w,s==='울림'?'ring':'rest',{},sound);rhythms[1].slice(0,pos).forEach(beat);for(let n=0;n<3;n++){beat(rhythms[1][pos]==='울림'?'쉼':'울림');add(w.challenge.message);}}
 play('melody',2,[['note',6],...melodies.flatMap(m=>[['listen'],...three(m.map(x=>['note',x===6?12:6])).flat(),['clear'],...m.map(x=>['note',x])])]);
 play('mix',mixes.length,[['compare','pitch'],['compare','force'],...mixes.flatMap(m=>{const l=m.length===6?18:6,f=m.force===1?3:1;return [[l,f],[m.length,f],[l,m.force]].flatMap(([a,b])=>[['length',a],['force',b],...three(['check'])]).concat([['length',m.length],['force',m.force],['check']]);})]);
 play('sensor',sensorScenes.length,sensorScenes.flatMap(s=>[...media.filter(m=>m.id!==s.id).flatMap(m=>three(['zone',m.id])),['zone',s.id]]));
 play('classify',situations.length,situations.flatMap(s=>[...s.spots.map(([place])=>place).filter(place=>place!==s.way),s.spots[0][0],s.way].flatMap(place=>[['join'],['join'],['way',place]])));
 for(const proof of [[],['solid']])for(const c of [{},{sounding:true},{heard:true,after:true}])add(adjustmentCue('classify',{proof,...c}).text);
 add('소리가 지나가던 길이 어디였을까?');
 for(const turn of [0,1,2])play('solutions',cases.length,cases.flatMap(c=>{const no=solutionTools.filter(t=>t.id!==c.answer);return [...[0,1,2].map(n=>['solution',no[(n+turn)%3].id]),['solution',c.answer]];}));
 play('festival',1,[['music',0],['music',2],['announcement',3],['pads']]);
 for(const c of transferCases)add(`맞아! ${media.find(m=>m.id===c.answer).label}${c.answer==='water'?'을':'를'} 통해 전달됐어. ${c.why}`,c.text);
 add(...Object.values(mediumMiss),...sensorScenes.map(s=>s.text),...cases.flatMap(c=>[c.title,c.scene]));
 const scene=freshState();scene.evidence[16]={observation:{}};scene.work[17]={before:true,after:true,solutions:['pad'],afterKey:'pad',reason:'source'};add(checkLesson(scene,17).message);
 const tune=freshState();tune.work[9]={targetHeard:true,pattern:[6,6,6]};add(checkLesson(tune,9).message);
 // Order cards and the festival's requests are matched by the words on the card.
 const words=html=>html.replace(/<[^>]*>/g,''),blank=()=>'',h={button:blank,icon:blank,toolGraphic:blank,prop:blank,wave:blank};
 for(let k=0;k<mixes.length;k++){const card=challengeView('mix',{challenge:{proof:expectedProof.mix.slice(0,k)}},h).match(/class="request-card sound-order"><h2>(.*?)<\/h2>/)[1];add(words(card));}
 for(const m of challengeView('festival',{},h).matchAll(/-request">(.*?)<\/h3>/g))add(words(m[1]));
 for(const guide of Object.values(runGuide))for(const line of Object.values(guide))add(...(typeof line==='function'?[6,12,18].map(line):[line].flat()));
 add('위 화살표를 누른 채 점프해 봐.');
 // The bubble shows its own words here, so these lines of the hint table never appear.
 const unseen=['관찰한 물체의 공통점을 아래에서 골라 봐.'];
 assert.deepEqual([...said].filter(text=>!voicesFor(text).length&&!unseen.includes(text)),[]);
 assert.ok(said.size>200,String(said.size));
});
test('a standing prompt waits for the line before it',async()=>{const h=harness();try{h.voice.add('story-1');await wait();assert.equal(h.voice.playing,'story-1');h.voice.add(['story-2','nothing']);assert.equal(h.voice.playing,'story-1');h.instances[0].finish();assert.equal(h.voice.playing,'story-2');h.instances[1].finish();assert.equal(h.voice.playing,null);}finally{h.restore();}
 const w=harness();try{w.voice.say('story-1',15);w.voice.add('story-2');await new Promise(resolve=>setTimeout(resolve,25));assert.equal(w.voice.playing,'story-1','a line still waiting to start is not replaced');w.instances[0].finish();assert.equal(w.voice.playing,'story-2');}finally{w.restore();}});

test('the map can follow a specific voice through a guide handover and stop',async()=>{
 const h=harness(),id='villain-1-5';
 try{
  h.voice.say(id);assert.equal(h.voice.hasLine(id),true);
  await wait();assert.equal(h.voice.hasLine('villain-2-5'),false);
  h.voice.say('mission-2');assert.equal(h.voice.hasLine(id),true);
  h.instances[0].finish();assert.equal(h.voice.hasLine(id),false);
  h.voice.stop();assert.equal(h.voice.hasLine('mission-2'),false);
 }finally{h.restore();}
});
