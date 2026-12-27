import {mountCertificateWax} from './certificate-wax.js';
let disposeNpc;
import { stages, lessons, lengths, LESSON_COUNT, stageLessons, finalTasks } from './data.js';
import { readState, createSaveSession, evidenceCount, stageDone, canLesson, canRoute, lessonFromRoute, checkFinal } from './model.js';
import { SoundEngine } from './audio.js';
import { connectRewardCards, awardRewardCards, rewardCardHold } from './map-reward-cards.js';
import { mySentence } from './my-sentence.js';
import { createVoice, voiceFor, voicesFor, voiceCue } from './voice.js';
import { conceptTerms, emphasize } from './concepts.js';
import { collectReadyEvidence, evidenceMatches, captureStrike } from './progress.js';
import { noteHelp, closeRun, openRun } from './achievement.js';
import { lockRules, lockGate, lockLeft, lookActions, LOOK_AGAIN_MS, rushed, isPick, RUSH_TAPS, RUSH_SAY } from './choice-lock.js';
import { swingRuler } from './ruler-swing.js';
import { placeTapCue, aimPio } from './tap-cue.js';
import { button, icon, icons, esc, arr } from './app-markup.js';
import { topic, mapViewLabel, playerLabel, lessonCue, header, home, mapPage, finalPage, resultPage, lessonPage, adminDock, adminTargets, markChoiceLock, fitExperiment } from './app-views.js';
import { residentDialogue } from './app-dialogs.js';
import { manipulationOptions, handleClick } from './app-actions.js';
import { parts, roundOf } from './challenge-rules.js';
import { bindFingerTaps } from './finger-taps.js';

const app=document.querySelector('#app'),modalRoot=document.querySelector('#modal-root');
let storage;try{storage=window.localStorage;}catch{storage={getItem(){throw Error();},setItem(){throw Error();}};}
let dialogueStage=null;
const loaded=readState(storage);let state=loaded.state,route=state.lastRoute,warning=loaded.warning;
const persistence=createSaveSession(storage,loaded);
let studentState=null;
// Older builds persisted teacher unlock. Always return to student mode on load.
state.settings.admin=false;if(!canRoute(state,route))route='map';
let map=null,feedback=null,liveTimer=null,playingUntil=0,visualForce=0,returnFocus=null,trail=[],soundText='',soundProblem='',muteNoted=false,failNoted=false,lastObject='';
let finalStep=0,finalRetry=null,notebookStage=0,mapView='follow',mapNoteTimer=null;
let inputLockedUntil=0;
// app-actions.js assigns these through here: an imported binding can be read live but not assigned.
const set={state:v=>state=v,route:v=>route=v,warning:v=>warning=v,studentState:v=>studentState=v,feedback:v=>feedback=v,playingUntil:v=>playingUntil=v,returnFocus:v=>returnFocus=v,trail:v=>trail=v,soundProblem:v=>soundProblem=v,muteNoted:v=>muteNoted=v,failNoted:v=>failNoted=v,lastObject:v=>lastObject=v,finalStep:v=>finalStep=v,finalRetry:v=>finalRetry=v,inputLockedUntil:v=>inputLockedUntil=v,previewVisual:v=>previewVisual=v,dialogueStage:v=>dialogueStage=v,classicRun:v=>classicRun=v,disposeNpc:v=>disposeNpc=v,pendingMapTravel:v=>pendingMapTravel=v};
const hintLevels={};
// Wrong choices in a row on this screen (2026-12-01): picks the step of the wrong-answer guidance. Never saved.
const misses={},caseTries={};
const caseTry=(i,k)=>caseTries[`${i}:${k}`]??={miss:0,tried:[]};
// Activities whose options wait for one more observation after a wrong pick (choice-lock.js). Never saved.
const choiceLocks=new Set();
// 2026-12-11 (Q4 ㉡): the observations redone since the wrong pick, and picture cards being looked at again. Never saved.
const lockSeen={},lookHolds={};
function missed(i,level,action){noteHelp(state,i,level);if(lockGate(choiceLocks.has(i),i,action,true)==='lock'){choiceLocks.add(i);lockSeen[i]=new Set();}}
function openLock(i){choiceLocks.delete(i);delete lockSeen[i];clearTimeout(lookHolds[i]);delete lookHolds[i];}
/** Another learner's record (a reset, the teacher's demo) starts without the locks, hint steps and marks of the one before. */
function forgetTries(){choiceLocks.forEach(openLock);for(const kept of [hintLevels,misses,caseTries])for(const k in kept)delete kept[k];}
// True when the press is held back by the lock. An observation opens it; the autoplay demo never waits on it.
function heldByLock(i,action,auto=false,key=action){const gate=lockGate(choiceLocks.has(i),i,action);
 if(auto&&gate!=='pass')openLock(i);
 // The lock opens when the hinted observation is done again (choice-lock.js lockRedo).
 else if(gate==='open'&&choiceLocks.has(i)){const seen=lockSeen[i]??=new Set();seen.add(key);
  // The options light up a moment after the last observation: time to listen or look before choosing.
  if(!lockLeft(i,seen))lookHolds[i]??=setTimeout(()=>{openLock(i);if(route===`lesson/${i}`)updateView();},LOOK_AGAIN_MS);}
 if(gate!=='block'||auto)return false;lockNudge=true;if(feedback?.kind!=='error')feedback={kind:'hint',text:lockRules[i].say};return true;}
// A held press keeps the miss hint on screen (it says what to look for) and nudges the look-again control instead.
let lockNudge=false;
// 2026-12-11 (Q4 ㉠): when the last presses on an activity were made. A pick that lands in a flurry is not taken;
// 삐오 asks to slow down. The autoplay demo never picks. Never saved, nothing counted.
const presses=[];
function rushedPick(i,action,auto=false){if(auto)return false;const now=Date.now(),fast=rushed(presses,now);presses.push(now);if(presses.length>RUSH_TAPS)presses.shift();
 if(!fast||!isPick(i,action))return false;if(feedback?.kind!=='error')feedback={kind:'hint',text:RUSH_SAY};return true;}
const sound=new SoundEngine();configureSound();
// Voices (characters, narration, villain lines, concept captions) have their own switch since 2026-11-20.
function voiceOn(){return !state.settings.muted&&state.settings.voice;}
// While a caption line is read over a concept film, the film's own sound (experiment recordings, no narration)
// drops to 0.3 of its level and comes back when the line ends, over 0.2 s (a GainNode where Web Audio runs, for iPad).
function duckFilm(on){
 const video=modalRoot.querySelector('#concept-video'),base=Number(video?.dataset.volume);if(!video||!Number.isFinite(base))return;
 sound.mediaVolume(video,base*(on?.3:1),.2);
}
document.addEventListener('map-finale',e=>sound.setMapFinale(e.detail));
// Achievement cards use the effect voice (mute, effects switch, one cue at a time) and wait for voices and experiment sounds.
// The last villain's hit always earns a card whose full-set jingle is the celebration, so the map plays its plain exit cue there.
connectRewardCards({sound:name=>void sound.effect(`card-${name}`),masked:()=>sound.masked,onMap:()=>route==='map',hits:()=>state.mapHits});
// A line that would start while an experiment sound or an answer chime plays waits for it, so a coach hint never cuts them.
const voice=createVoice({enabled:voiceOn,quiet:value=>sound.setQuiet(value),wait:()=>sound.voiceWait,onSpeaking:id=>{
 duckFilm(Boolean(id));
 const dialog=modalRoot.querySelector('dialog.modal-npc');
 if(dialog)dialog.dataset.speaking=String(Boolean(id&&dialog.dataset.voiceLines?.split(',').includes(id)));
}});
function villainVoice(text){
 const id=voiceFor(text);
 if(!id)return;
 voice.say(id);
 return ()=>voice.hasLine(id);
}
const voiceChains={story:['story-1','story-2','story-3'],guide:['guide-1','guide-2','guide-3','guide-4'],final:['final-title','final-core'],ending:['ending-1','ending-2']};
let voiceSeen={route:'',text:''};const heardMissions=new Set();
let autoSession=0,previewVisual=null,autoplayDispatch=false,fitObserver=null,currentExperimentStep=null;
let experimentPointer=null,pointerReleaseTimer=null;
let experimentPlayer,experimentPlan,EXPERIMENT_SPEEDS,activity,noiseLevel,liveWave,rulerKey,vibeChip,challengeView,runChallenge,challengeDone,challengeMisses,missNote;
let experimentLoad,challengeLoad,mapLoad,mapRevision=0,renderRevision=0,mapFailed=false,mapModuleFailed=false,pendingMapTravel=null;
const idlePlayer={state:'idle',playing:false,speed:1,message:''};
// 3D run stage for two requests. The 2D request stays underneath as the fallback (no WebGL, reduced motion,
// teacher's choice) and is the only screen the automatic experiment uses. The choice is not saved.
const runStageIds=['rhythm','melody','signal','sensor','solutions'];
let runStage=null,runStageLoad=null,runStageFailed=false,classicRun=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
function closeRunStage(){
 if(!runStage)return;
 const entry=runStage;runStage=null;entry.closed=true;entry.stage?.destroy();entry.host.remove();
 app.querySelector('main[inert]')?.removeAttribute('inert');
}
function leaveRunStage(text){
 closeRunStage();if(text)feedback={kind:'hint',text};
 if(route.startsWith('lesson/'))render();
}
function syncRunStage(){
 const i=route.startsWith('lesson/')?Number(route.split('/')[1]):-1,id=lessons[i]?.challenge;
 if(!runStageIds.includes(id)||classicRun||runStageFailed||!challengeDone){closeRunStage();return;}
 if(runStage?.lesson!==i){
  closeRunStage();
  if(challengeDone(id,work(i).challenge))return;
  const host=document.createElement('section'),entry={lesson:i,host,stage:null,closed:false};
  host.className='run-stage';host.setAttribute('aria-label',`${lessons[i].title} 3D 달리기`);document.body.append(host);runStage=entry;
  placeTapCue(null); // the 2D hand must not lie on top of the run
  const fail=()=>{if(entry.closed)return;runStageFailed=true;leaveRunStage('3D 달리기를 열지 못해 기존 방식으로 진행해. 지금까지 만든 신호는 그대로야.');};
  host.addEventListener('webglcontextlost',event=>{event.preventDefault();fail();},true);
  host.innerHTML='<p class="run-loading" role="status">달리기 무대를 준비하고 있어…</p>';
  within(runStageLoad??=import('./run-stage.js')).then(module=>{
   if(entry.closed)return;
   entry.stage=module.openRunStage(host,{id,sound,voice,unlock:()=>void sound.unlock(),challenge:()=>work(i).challenge??={},
    // 2026-12-26: a miss waits here too, until the target, the wave or the picture is looked at or heard again (choice-lock.js).
    waiting:()=>choiceLocks.has(i)?(lookHolds[i]?'looking':'look'):'',look:()=>void heldByLock(i,'look'),
    // Same path as a button of the 2D request: runTrial judges, finishInteraction records the evidence.
    act:(action,value)=>{if(route!==`lesson/${i}`)return;hintLevels[i]=0;feedback=null;voice.stop();if(heldByLock(i,`challenge-${action}`))return updateView();runTrial(i,action,{value,round:work(i).challenge?.proof?.length||0});finishInteraction(i);},
    // A standing prompt (after) waits for the line before it; a reaction cuts in.
    say:(text,after)=>(after?voice.add:voice.say)(voicesFor(text),300),
    onClassic:()=>{voice.stop();classicRun=true;leaveRunStage();app.querySelector('[data-action="run-stage-open"]')?.focus({preventScroll:true});},
    onDone:()=>{closeRunStage();syncLessonCue(voice.add);app.querySelector('.activity-footer [data-action="continue"]')?.focus({preventScroll:true});},
    onFail:fail});
  }).catch(()=>{runStageLoad=null;fail();});
 }
 app.querySelector('main.lesson-page')?.toggleAttribute('inert',Boolean(runStage));
}
function within(load){
 let timer;
 return Promise.race([load,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Screen load timed out')),10000);})]).finally(()=>clearTimeout(timer));
}
function prepareExperiment(){
 return experimentLoad??=Promise.all([import('./lesson-activity.js'),import('./experiment-player.js'),import('./manipulations.js')]).then(([lesson,player,tools])=>{
  ({activity,noiseLevel}=lesson);({experimentPlan,EXPERIMENT_SPEEDS}=player);({liveWave,rulerKey,vibeChip}=tools);
  experimentPlayer=player.createExperimentPlayer({getContext:()=>`${route}|${autoSession}`,perform:performExperimentStep,onUpdate:syncExperimentPlayer});
  tools.bindManipulations(app,manipulationOptions);
 });
}
function prepareChallenge(){
 return challengeLoad??=import('./challenges.js').then(module=>{({challengeView,runChallenge,challengeMisses,missNote}=module);challengeDone=(id,c)=>module.checkChallenge(id,module.alignProof(id,structuredClone(c||{})));});
}
function configureSound(){sound.configure({...state.settings,bgmVolume:state.settings.bgmVolume/100,sfxVolume:state.settings.sfxVolume/100});}
function save(){
 state.lastRoute=route;
 if(!studentState)saveRecord(state);
}
function saveRecord(record){
 const result=persistence.save(record);
 if(!result.ok){warning=result.warning;const el=document.querySelector('#save-status');if(el)el.textContent=warning;}
}

function work(i){return state.work[i]??=( {} );}
function setWork(i,patch){Object.assign(work(i),patch);save();}
function finishInteraction(i){
 // The evidence chime waits for the experiment sound (and, if it is still playing then, for its end) so it never masks it.
 if(collectReadyEvidence(state,i)){closeRun(state,i);feedback=null;delete misses[i];const here=route,wait=lessons[i].challenge==='solutions'?2700:700;sound.chime('success',wait,()=>route===here);}
 // A replay that ends with the same proof keeps the evidence as it was; its run is still closed and compared.
 else if(state.achievement?.[i]?.run&&evidenceMatches(state,i))closeRun(state,i);
 save();updateView();
}
function runTrial(i,action,data){
 const w=work(i),before=w.challenge?.proof?.length||0,id=lessons[i].challenge;
 const wasSounding=w.challenge?.sounding;
 const strikeForce=Number(data.value)||w.challenge?.force||1,missesBefore=challengeMisses?.(w.challenge)||0;
 if(data.round!==undefined&&Number(data.round)!==before)return;
 if(id==='parts'&&action==='select')void sound.effect('pin');
 if(action==='replay'&&state.evidence[i])openRun(state,i);
 runChallenge(id,w,action,data,sound);
 // A miss gets the soft retry cue; it stays out of the way while an experiment sound is being compared.
 if((challengeMisses?.(w.challenge)||0)>missesBefore){missed(i,challengeMisses(w.challenge),'challenge-'+action);void sound.effect('retry',{polite:true});}
 // 2026-12-11: the ruler that was just plucked swings at its own length; a harder pluck swings wider.
 if(id==='melody'&&action==='note')swingRuler(`.length-card[data-value="${data.value}"] .illustrated-ruler`,.8);
 if(id==='mix'&&['check','length','force'].includes(action))swingRuler('.mix-device .illustrated-ruler',(Number(app.querySelector('#mix-force')?.value)||1)/3);
 if(id==='parts'&&action==='listen'&&w.challenge?.heard)playVisualFor((parts[roundOf(id,w.challenge)]?.ring??1.1)*1000);
 if(id==='signal'&&action==='strike')playVisualFor(900,strikeForce);
 if(id==='sort'&&action==='beat'&&[1,2,3].includes(Number(data.value)))playVisualFor(700,strikeForce);
 if(id==='rhythm'){
  if(action==='ring'&&!wasSounding&&w.challenge?.sounding)playVisualFor(4000);
  if(!w.challenge?.sounding){clearTimeout(liveTimer);playingUntil=0;}
 }
 // 2026-12-22: choosing a tool no longer clicks ('drop'): the choice starts the before → after sounds at the same instant,
 // and the click covered the first 0.35 s of the sound being compared (measured with qa-audio-tap).
 if((w.challenge?.proof?.length||0)>before){
  if(id==='parts'){clearTimeout(liveTimer);playingUntil=0;}
  inputLockedUntil=Date.now()+500;
  // The sparkle waits for the experiment sound (the before/after pair is longer) so it never masks what is compared.
  const here=route,wait=id==='solutions'?2700:id==='melody'||id==='sort'?1100:850;
  if(!collectReadyEvidence(structuredClone(state),i))sound.chime('success',wait,()=>route===here);
 }
}
function playVisualFor(duration,force=0){
 const here=route;visualForce=force;
 clearTimeout(liveTimer);playingUntil=Date.now()+duration;
 // Re-rendering under a finger that is still down swallows that tap, so the end waits until it lifts.
 const end=()=>{if(experimentPointer!==null){liveTimer=setTimeout(end,50);return;}playingUntil=0;if(route===here)updateView();};
 liveTimer=setTimeout(end,duration);
}
function strikeAndCapture(w,force){
 feedback={kind:'hint',text:captureStrike(w,force)};
 playVisualFor(1000,force);
 sound.play({kind:'drum',frequency:150,level:force/3,duration:1});
}
// Only show lock guidance after the learner requests a closed destination.
function lockedNote(n){const text=document.querySelector('#map-status');if(!text)return;void sound.effect('hint');text.textContent=n===5?'증거 20개를 모으면 소리 코어가 열려.':`${stages[n].name}${topic(stages[n].name)} 앞 시설을 복구하면 열려.`;clearTimeout(mapNoteTimer);mapNoteTimer=setTimeout(()=>{text.textContent='';},3500);}
function syncMapView(view){mapView=view;for(const tool of document.querySelectorAll('.map-tool')){const mode=tool.dataset.view;tool.setAttribute('aria-pressed',String(view===mode));tool.setAttribute('aria-label',mapViewLabel(view,mode));tool.title=mapViewLabel(view,mode);}}
function syncMapTravel(stage){const b=document.querySelector('.map-next');if(!b)return;b.disabled=stage!==null;b.setAttribute('aria-busy',String(stage!==null));}
function stopExperiment(){
 const active=(experimentPlayer?.status()||idlePlayer).state!=='idle'||previewVisual;
 autoSession++;previewVisual=null;currentExperimentStep=null;experimentPlayer?.stop();if(active){clearTimeout(liveTimer);playingUntil=0;sound.stop();}
}
// A preview is a demonstration, not the learner's saved settings. The first
// manual gesture restores those settings; a second, explicit gesture acts on them.
function handOffExperiment(target){
 if(!previewVisual)return false;
 const control=target?.closest('button,input,select');
 const selector=control?.id?`#${CSS.escape(control.id)}`:control?.dataset.action?`button${[...control.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('')}`:'';
 stopExperiment();clearTimeout(liveTimer);playingUntil=0;
 feedback={kind:'hint',text:'자동실험을 멈췄어. 내 설정으로 돌아왔으니 직접 조절하고 조작해 봐.'};
 render();if(selector)app.querySelector(selector)?.focus({preventScroll:true});
 return true;
}
function syncExperimentPlayer(ps=(experimentPlayer?.status()||idlePlayer)){
 // Keep the pressed control in place until its click/drop has a target. Hiding
 // player controls here can cross a container-query breakpoint during a tap.
 if(experimentPointer!==null)return;
 const controls=app.querySelector('.autoplay-controls');if(!controls)return;
 controls.dataset.playerState=ps.state;
 const b=controls.querySelector('[data-action="auto-play"]'),label=b?.querySelector('.autoplay-state');
 b?.setAttribute('aria-pressed',String(ps.playing));const glyph=b?.querySelector('.icon path');glyph?.setAttribute('d',icons[ps.playing?'pause':'play']);
 if(label){label.textContent=playerLabel(ps);label.dataset.step=String(ps.currentStep);}
 const stop=controls.querySelector('[data-action="auto-stop"]');if(stop)stop.hidden=ps.state==='idle';
 const speed=controls.querySelector('select');if(speed)speed.value=String(ps.speed);
 if(['waiting','complete','idle'].includes(ps.state)&&previewVisual){previewVisual=null;render();return;}
 syncLessonCue();
}
function releaseExperimentPointer(){
 if(experimentPointer===null)return;
 clearTimeout(pointerReleaseTimer);experimentPointer=null;syncExperimentPlayer();
}
function syncLessonCue(tell=voice.say){
 if(!route.startsWith('lesson/')){placeTapCue(null);return;}
 const i=Number(route.split('/')[1]),ps=(experimentPlayer?.status()||idlePlayer),cue=lessonCue(i,work(i),evidenceMatches(state,i));
 const text=app.querySelector('#coach-hint');if(text)text.textContent=ps.state!=='idle'&&ps.message?ps.message:feedback?.text||cue.text;
 // 2026-12-17: a prediction question or a resident's request, story or order with a recording is read too: when it appears, and last on replay.
 const said=voicesFor(text?.textContent),asked=[...app.querySelectorAll('#predict-question,.request-card h2,.way-ask,.scene-copy :is(h2,p),.festival-controls h3:not(:has(.right-mark))')].map(e=>voiceFor(e.textContent)).filter(Boolean),replay=app.querySelector('.next-instruction .voice-replay');
 if(replay){const lines=[...said,...asked];replay.hidden=!lines.length;replay.dataset.voice=lines.join(' ');}
 // 2026-12-11: 삐오's bubble pops when its line changes, so a new hint is noticed without reading the corner.
 const bubble=text?.closest('.next-instruction'),locked=choiceLocks.has(i);
 if(voiceSeen.route!==route){voiceSeen={route,text:text?.textContent||'',asked,locked};bubble?.classList.add('is-fresh');if(asked.length)voice.say(asked,900);}
 // The 3D run covers this bubble and reads its own lines; the bubble's line is read when the run closes.
 else if(!runStage&&text){
  // When the lock opens the reason has just been read, so only what is new is read.
  const fresh=voiceSeen.locked&&!locked?said.filter(id=>!voicesFor(voiceSeen.text).includes(id)):said;
  const changed=text.textContent!==voiceSeen.text,lines=changed?fresh.flatMap(id=>voiceCue(id,Boolean(app.querySelector('.challenge-complete')))):[];
  if(ps.state==='idle')lines.push(...asked.filter(id=>!voiceSeen.asked.includes(id)));
  voiceSeen={route,text:text.textContent,asked,locked};if(changed)bubble?.classList.add('is-fresh');
  if(lines.length)tell(lines,said[0]==='retry'?150:1300);
 }
 app.querySelectorAll('.next-target,.next-choice-group').forEach(e=>e.classList.remove('next-target','next-choice-group'));
 markChoiceLock(i);
 const selector=ps.state!=='idle'&&ps.nextSelector?ps.nextSelector:cue.target;
 const pio=app.querySelector('.coach-pio');
 if(!selector){placeTapCue(null);aimPio(pio);return;}
 const targets=[...app.querySelectorAll(selector)].filter(e=>!e.disabled);
 let pointed=targets[0],look=targets[0];
 if(targets.length>1){
  let group=targets[0].closest('fieldset,.instruments,.medium-grid,.sample-pair,.challenge-tools,.medium-choices,.sort-slots,.sort-cards,.sensor-zones,.way-spots,.context-cards,.length-options,.solution-grid');
  if(group&&!targets.every(e=>group.contains(e)))group=null;
  if(!group){group=targets[0].parentElement;while(group&&!targets.every(e=>group.contains(e)))group=group.parentElement;}
  group?.classList.add('next-choice-group');look=group||look;
  // A hand resting on a set of options would read as pointing at one of them, so it only rests on things to observe.
  pointed=targets.every(e=>lookActions.has(e.dataset.action))?group:null;
  // The middle of a pair is the empty gap between its two cards: rest on the first card instead.
  if(pointed?.matches('.sample-pair'))pointed=[...pointed.children].find(e=>e.contains(targets[0]))||pointed;
 }
 else targets[0]?.classList.add('next-target');
 aimPio(pio,look);
 // The hand waits out the idle seconds; it stays away while the demo plays itself, a window is open or the 3D run covers the page.
 placeTapCue(ps.state==='idle'&&!runStage&&!modalRoot.querySelector('dialog')?pointed:null,lockNudge||choiceLocks.has(i));
 if(lockNudge){lockNudge=false;for(const e of targets){e.classList.remove('lock-nudge');void e.offsetWidth;e.classList.add('lock-nudge');}}
}
async function performExperimentStep(step,meta){
 if(!meta.isCurrent())return;
 currentExperimentStep=step;previewVisual=null;
 if(step.type==='preview'){
  previewVisual=step.visual||{};sound.stop();
  if(step.sound)sound.play(step.sound);
  if(['rhythm','signal'].includes(previewVisual.kind)){
   clearTimeout(liveTimer);playingUntil=0;
   if(step.sound)playVisualFor(step.sound.duration*1000,previewVisual.challenge?.force);
  }
  render();return;
 }
 if(step.type==='range'){
  const input=app.querySelector(`#${step.id}`);if(!input)throw Error('Experiment control unavailable');
  autoplayDispatch=true;try{input.value=String(step.value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}finally{autoplayDispatch=false;}return;
 }
 if(step.type==='action'){
  const i=Number(route.split('/')[1]);if(step.data?.round!==undefined&&Number(step.data.round)!==(work(i).challenge?.proof?.length||0)){experimentPlayer?.stop();syncLessonCue();return;}
  const b=app.querySelector(step.selector);if(!b||b.disabled)throw Error('Experiment action unavailable');
  await handleClick({target:b,detail:1,auto:true});
 }
}

function render(){
 placeTapCue(null); // the hand of the screen being left must not stay on the next one
 const revision=++renderRevision;mapRevision++;fitObserver?.disconnect();
 disposeNpc?.();disposeNpc=null;map?.destroy();map=null;mapFailed=false;mapModuleFailed=false;pendingMapTravel=null;
 const requested=route,n=route.startsWith('lesson/')?Number(route.split('/')[1]):-1;
 if(n>=0&&(!experimentPlayer||lessons[n].challenge&&!challengeView)){
  closeRunStage();
  app.innerHTML=header()+`<main class="route-loading"><p role="status">소리 실험을 준비하고 있어…</p>${button('지도 보기','goto','data-route="map"','btn secondary')}</main>`;
  within(Promise.all([prepareExperiment(),lessons[n].challenge?prepareChallenge():null])).then(()=>{
   if(revision===renderRevision&&route===requested){render();if(!modalRoot.querySelector('dialog')){const title=app.querySelector('main h1');title?.setAttribute('tabindex','-1');title?.focus({preventScroll:true});}}
  },()=>{
   if(revision!==renderRevision||route!==requested)return;
   app.innerHTML=header()+`<main class="route-loading"><h1 tabindex="-1">실험을 열지 못했어</h1>${button('다시 열기','reload-screen','','btn primary')}${button('지도 보기','goto','data-route="map"','btn secondary')}</main>`;
   app.querySelector('main h1')?.focus({preventScroll:true});
  });return;
 }
 const entering=voiceSeen.route!==route;if(entering&&route==='final')finalStep=checkFinal(state).wrong[0]??4;sound.setScene(route.startsWith('lesson/')?'lesson':route);app.innerHTML=header()+(route==='home'?home():route==='map'?mapPage():route==='final'?finalPage():route==='result'?resultPage():lessonPage(Number(route.split('/')[1])))+adminDock()+(route==='home'?'':`<footer class="statusbar"><span id="audio-status" role="status">${esc(soundText||'소리 준비됨')}</span><span id="save-status" role="status">${esc(studentState?'교사용 시연 · 학생 기록에 저장하지 않음':warning||'이 브라우저에 자동 저장 중')}</span></footer>`)+`${warning?`<div class="save-warning" role="alert">${esc(warning)}</div>`:''}`;if(route.startsWith('lesson/')){syncLessonCue();const n=Number(route.split('/')[1]);if(entering&&lessons[n].base===8&&!state.evidence[n])whenActive(wait=>voice.say(['reader-complaint',...voiceSeen.asked],wait||700));fitExperiment();fitObserver??=new ResizeObserver(fitExperiment);fitObserver.disconnect();fitObserver.observe(app.querySelector('.experiment-board'));}if(route==='map')openMap(entering&&voiceSeen.route.startsWith('lesson/')?lessons[Number(voiceSeen.route.split('/')[1])].stage:null);
 if(route==='result')mountCertificateWax(app.querySelector('.cert-paper'),{label:'울림도시\n탐험 인증',onImpact:()=>void sound.effect('hit2')});
 if(entering&&!route.startsWith('lesson/')){voiceSeen={route,text:''};if(route==='home')sayTitle();if(route==='final')whenActive(wait=>voice.say(voiceChains.final,wait||500));if(route==='result'&&state.restored&&evidenceCount(state)===LESSON_COUNT)whenActive(wait=>voice.say(voiceChains.ending,wait||1600));}
 syncRunStage();
}
// Map places (facilities 0-4 and the sound core 5) already open when this page was loaded or last shown on the map.
// One that opened since then gets the unlock sound once on the next map visit; a reload starts from what is saved,
// so nothing replays. Teacher preview (everything open) neither plays it nor changes the record.
const openPlaces=()=>[0,1,2,3,4].filter(n=>canLesson(state,n*4)).concat(canRoute(state,'final')?[5]:[]);
let placesShown=new Set(openPlaces());
function announceOpened(){
 if(state.settings.admin)return false;
 const now=openPlaces(),fresh=now.some(n=>!placesShown.has(n));placesShown=new Set(now);
 if(fresh)setTimeout(()=>{if(route==='map')sound.unlockCue();},150);
 return fresh;
}
function enterMapStage(n){
 if(n===5?!canRoute(state,'final'):!canLesson(state,n*4))return lockedNote(n);
 navigate(n===5?'final':`lesson/${stageLessons(n).find(i=>!state.evidence[i])??n*4}`);
}
function openMap(stand){
 const page=app.querySelector('.map-page'),canvas=page.querySelector('#world'),revision=++mapRevision;
 const current=()=>route==='map'&&revision===mapRevision&&page.isConnected;
 const status=document.createElement('div');status.className='map-load-state map-recovery';page.querySelector('.map-viewport').append(status);
 status.innerHTML='<p role="status">마을로 가는 길을 준비하고 있어…</p>';
 const fail=(moduleFailed=false)=>{
  if(!current())return;
  mapFailed=true;mapModuleFailed=moduleFailed;pendingMapTravel=null;syncMapTravel(null);
  const next=stages.findIndex((_,i)=>!stageDone(state,i)),target=next<0?5:next;
  status.hidden=false;
  status.innerHTML=`<p role="status">지도를 불러오지 못했어. 탐구 기록은 그대로야.</p>${button('지도 다시 열기','retry-map','','btn secondary')}${button(target===0?'첫 소리 실험 시작':'다음 탐험 시작','map-direct',`data-stage="${target}"`,'btn primary')}`;
 };
 mapLoad??=Promise.all([import('./map.js'),import('./signal-restoration.js')]).then(([world,signals])=>({world,signals}));
 within(mapLoad).then(({world,signals})=>{
  if(!current())return;
  status.hidden=true;
  try{
   const clearStage=dialogueStage;dialogueStage=null;
   map=world.mountMap(canvas,state,enterMapStage,{stand,clearStage,onMapHit:patch=>{const before=state.mapHits;state.mapHits={...before,...patch};save();awardRewardCards(before,state.mapHits);},encounterHold:rewardCardHold,encounterTone:(kind,hits)=>void(kind==='perfect'?sound.layer('perfect'):sound.effect(kind==='hit'?`hit${hits}`:kind==='contact'?'bump':kind==='victory'?'exit':kind)),mapEffect:name=>void sound.layer(name),onView:syncMapView,onTravel:syncMapTravel,onLoad:()=>{if(current()){mapFailed=false;status.hidden=true;}},onError:()=>fail(),onStep:()=>void sound.step(),residentLine:n=>stages[n].restored,onResidentNear:n=>voice.say(`restored-${n+1}`,300),villainVoice,residentLabel:n=>stages[n].name+' 주민과 대화하기',onTalk:residentDialogue});
   map.setView(mapView);
   if(modalRoot.querySelector('dialog')){pendingMapTravel=null;map.pause();}
   if(pendingMapTravel!==null){const target=pendingMapTravel;pendingMapTravel=null;map.walk(target);}
   const next=stages.findIndex((_,i)=>!stageDone(state,i)),mission=next<0?'mission-core':`mission-${next+1}`,opened=announceOpened();
   // The unlock sound comes first (from 0.15 s, about 0.9 s long); the mission line then starts 0.4 s later than usual, after it.
   // A line asked for before the first tap or key (a reload on the map) waits for it, and only counts as heard once said.
   if(!heardMissions.has(mission))whenActive(wait=>{if(heardMissions.has(mission))return;heardMissions.add(mission);voice.say(mission,wait||(opened?1100:700));});
   signals.mountSignalRestoration(page,state,save,frequency=>sound.play({frequency,kind:'fork',duration:.5}));
  }catch{fail();}
 },()=>fail(true));
}
// Opening or reloading the app is not a gesture: the browser refuses sound until the first tap or key. A line asked
// for before then waits for that input (0.3 s after it) and is dropped if the input changed the screen or opened a popup.
function whenActive(run){
 if(navigator.userActivation?.hasBeenActive!==false)return run(0);
 const here=route,revision=renderRevision;
 const first=e=>{
  if(e.type==='keydown'&&(e.repeat||navigator.userActivation?.isActive===false))return;
  removeEventListener('pointerup',first,true);removeEventListener('keydown',first,true);
  setTimeout(()=>{if(route===here&&revision===renderRevision&&!modalRoot.querySelector('dialog'))run(300);},0);
 };
 addEventListener('pointerup',first,true);addEventListener('keydown',first,true);
}
// Opening the app is not a gesture, so the title line waits for the first tap or key (once). A tap on the guide
// button plays its own welcome line instead.
let titleWaiting=false;
function sayTitle(){
 if(navigator.userActivation?.hasBeenActive)return voice.say('title-bubble',400);
 if(titleWaiting)return;titleWaiting=true;
 const first=e=>{
  if(e.type==='keydown'&&(e.repeat||navigator.userActivation?.isActive===false))return;
  removeEventListener('pointerdown',first,true);removeEventListener('keydown',first,true);titleWaiting=false;
  if(route!=='home'||e.target?.closest?.('.npc-stage-button,[data-action]')||modalRoot.querySelector('dialog'))return;
  voice.say('title-bubble',400);
 };
 addEventListener('pointerdown',first,true);addEventListener('keydown',first,true);
}
function navigate(next){soundProblem='';failNoted=false;sound.lastExperiment=null;voice.stop();stopExperiment();inputLockedUntil=Date.now()+300;if(!canRoute(state,next))next='map';if(next!==route)trail.push(route);const lesson=lessonFromRoute(state,next);if(lesson!==null){state.resumeLesson=lesson;collectReadyEvidence(state,lesson);}else if(next==='map'&&state.evidence[state.resumeLesson])state.resumeLesson=null;route=next;feedback=null;lastObject='';clearTimeout(liveTimer);playingUntil=0;sound.stop();closeModal(false);save();render();void sound.effect('tap');window.scrollTo(0,0);document.querySelector('main h1')?.setAttribute('tabindex','-1');document.querySelector('main h1')?.focus({preventScroll:true});syncHistory();}
function syncAudioNotice(){const notice=app.querySelector('.experiment-audio-notice');if(!notice)return;notice.hidden=!soundProblem;notice.querySelector('p').textContent=soundProblem;const retry=notice.querySelector('[data-action="audio-retry"]');retry.disabled=!sound.lastExperiment;retry.hidden=/꺼짐/.test(soundProblem);fitExperiment();}
sound.onStatus=text=>{soundText=text;const el=document.querySelector('#audio-status');if(el)el.textContent=text;if(/못했어|녹음 대신/.test(text)){if(!failNoted)soundProblem=text+' · 다시 듣거나 그림과 글로 계속해도 돼.';}else if(/꺼짐/.test(text)){if(!muteNoted)soundProblem=text;}else if(/^(소리|신호) 재생 중/.test(text))soundProblem='';syncAudioNotice();};
// 2026-12-22: the sound-off line above was written to an element that never existed. It now shows in the notice bar the first
// time a sitting asks for an experiment sound with the sound off (muteNoted), and 「그림·글로 계속」 puts it away for good.
// A sound that failed to play is said again only in the next activity once that button is pressed (failNoted, 2026-12-26).
// The first loud experiment sound of a sitting waits here: the learner sets the device volume, then hears the held sound.
try{sound.volumeChecked=sessionStorage.getItem('ullim-volume-ok')==='1';}catch{}
sound.onLoud=()=>{
 if(document.querySelector('.volume-notice'))return;
 const dialog=document.createElement('dialog');dialog.className='volume-notice';dialog.setAttribute('aria-label','음량 확인');
 dialog.innerHTML=`<div class="modal-heading"><h2>${icon('volume')} 큰 소리가 날 차례야</h2></div><div class="modal-body"><p>기기 음량을 먼저 알맞게 맞춰 줘. 준비되면 방금 낸 소리를 들려줄게.</p></div><div class="modal-footer"><button type="button" class="btn quiet" value="">나중에 들을게</button><button type="button" class="btn primary" value="ok">음량 맞췄어 · 듣기</button></div>`;
 dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(b)dialog.close(b.value);});
 dialog.addEventListener('close',()=>{dialog.remove();const ok=dialog.returnValue==='ok';if(ok)try{sessionStorage.setItem('ullim-volume-ok','1');}catch{}void sound.answerLoud(ok);},{once:true});
 document.body.append(dialog);dialog.showModal();dialog.querySelector('.primary').focus({preventScroll:true});syncHistory();
};
function updateView(){const focus=document.activeElement,id=focus?.id;const action=focus?.dataset?.action,key=['tool','length','medium','slot','choice','case','solution','field','value','question','step'].map(k=>focus?.dataset?.[k]?`[data-${k}="${focus.dataset[k]}"]`:'').join('');render();if(id||action)app.querySelector(id?`#${CSS.escape(id)}`:`[data-action="${action}"]${key}`)?.focus({preventScroll:true});}
function showFeedback(text,kind='hint'){feedback={text,kind};if(kind==='error')void sound.effect('retry',{polite:true});updateView();}
function openModal(content,label,footer=button('닫기','close','','btn primary'),kind='standard'){const hadPreview=Boolean(previewVisual);stopExperiment();if(hadPreview)render();if(!modalRoot.querySelector('dialog'))returnFocus=document.activeElement;modalRoot.innerHTML=`<dialog class="modal-${kind}" aria-label="${label}"><div class="modal-heading"><h2>${label}</h2>${kind==='settings'?'':button(icon('close'),'close','aria-label="닫기"','icon-btn')}</div><div class="modal-body">${content}</div><div class="modal-footer${kind==='settings'?' science-settings-footer':''}">${footer}</div></dialog>`;const dialog=modalRoot.querySelector('dialog');dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal();});dialog.addEventListener('click',e=>{if(e.target===dialog&&kind!=='settings'){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});map?.pause(true);if(kind!=='concept'&&kind!=='film')void sound.effect(kind==='discovery'?'success':'open');dialog.showModal();(dialog.querySelector('.modal-heading button')||dialog.querySelector('.modal-footer [data-action="close"]'))?.focus({preventScroll:true});syncHistory();}
function closeModal(focus=true){voice.stop();modalRoot.querySelector('video')?.pause();sound.setScene(route.startsWith('lesson/')?'lesson':route);modalRoot.querySelector('dialog')?.close();modalRoot.innerHTML='';map?.pause(false);if(focus&&returnFocus?.isConnected)returnFocus.focus();
 // The note was opened by 「증거 노트 보고 다시 고르기」: looking at it once opens the options of that question.
 if(finalRetry!==null){delete state.finalAnswers[finalRetry];finalRetry=null;save();if(route==='final'){feedback={kind:'hint',text:finalTasks[finalStep].hint};updateView();app.querySelector('.final-task .choice')?.focus({preventScroll:true});}}
 syncHistory();}
function notebook(stage=route.startsWith('lesson/')?lessons[Number(route.split('/')[1])].stage:notebookStage){
 notebookStage=stage;
 openModal(`<nav class="notebook-tabs" aria-label="시설별 증거">${stages.map((s,n)=>button(s.short,'notebook-stage',`data-stage="${n}" aria-pressed="${stage===n}"`,`chapter ${stage===n?'current':''}`)).join('')}</nav><div class="notebook-summary"><span>전체 증거 ${evidenceCount(state)} / ${LESSON_COUNT}</span>${button('나의 성취 기록','record','','btn quiet record-open')}${button(`${icon('play')} 16초 개념 영상`,'concept',`data-stage="${stage}"`,'btn quiet')}</div><div class="evidence-list">${stageLessons(stage).map(i=>{const l=lessons[i];return `<article class="${state.evidence[i]?'collected':''}"><span class="evidence-number">${state.evidence[i]?icon('check'):i%4+1}</span><div><h3>${l.phase} · ${l.title}</h3>${state.evidence[i]?`<p>${emphasize(i%4===3&&mySentence(state,l.stage)||state.evidence[i].summary,conceptTerms[l.stage])}</p>`:''}</div>${button(state.evidence[i]?'다시 실험':'실험하기','goto',`data-route="lesson/${i}" ${canLesson(state,i)?'':'disabled'}`,'btn quiet')}</article>`;}).join('')}</div>`,'내 증거 노트',button('닫기','close','','btn primary'),'notebook');
}

modalRoot.addEventListener('input',e=>{if(e.target.id==='bgm-volume'){state.settings.bgmVolume=Number(e.target.value);configureSound();save();modalRoot.querySelector('#bgm-value').textContent=e.target.value;}if(e.target.id==='sfx-volume'){state.settings.sfxVolume=Number(e.target.value);configureSound();save();modalRoot.querySelector('#sfx-value').textContent=e.target.value;}});

app.addEventListener('input',e=>{
 const param=e.target.dataset.challengeParam;if(!param)return;
 const value=Number(e.target.value),out=app.querySelector(`[data-param-output="${param}"]`);
 if(out)out.textContent=param==='length'?`${value} cm`:['music','announcement'].includes(param)?['끔','작게','보통','크게'][value]:['','약하게','보통','세게'][value];
 const length=Number(app.querySelector('[data-challenge-param="length"]')?.value)||12,force=Number(app.querySelector('[data-challenge-param="force"]')?.value)||1;
 const mix=app.querySelector('#mix-length'),scope=app.querySelector('.challenge-live-wave');if(scope)scope.innerHTML=liveWave(force/3,param==='length'||mix?(length===6?9:length===12?6:3):5)+(mix?'':vibeChip('size',force));
 app.querySelectorAll('.mixer-channel .vibe-chip').forEach(chip=>{chip.outerHTML=vibeChip(chip.dataset.vibe,chip.dataset.vibe==='speed'?(24-length)/6:force);});const device=app.querySelector('.mix-device');if(device&&param==='length')device.innerHTML=rulerKey(length);
});
app.addEventListener('change',e=>{
 const param=e.target.dataset.challengeParam;if(!param||!route.startsWith('lesson/'))return;
 const i=Number(route.split('/')[1]);if(Date.now()<inputLockedUntil){updateView();return;}voice.stop();runTrial(i,param,{value:e.target.value,round:e.target.dataset.round});finishInteraction(i);app.querySelector(`[data-challenge-param="${param}"]`)?.focus({preventScroll:true});
});
app.addEventListener('input',e=>{if(e.target.id==='ruler-length'){const n=Number(route.split('/')[1]),value=Number(e.target.value);setWork(n,{length:value});document.querySelector('#ruler-value').textContent=`${value} cm`;e.target.setAttribute('aria-valuetext',`${value} 센티미터`);const ruler=document.querySelector('.illustrated-bench .illustrated-ruler');ruler.style.setProperty('--free',value/18);ruler.setAttribute('aria-label',`같은 자에서 떨리는 길이 ${value} 센티미터`);document.querySelector('#ruler-scope').innerHTML=liveWave(.65,value===6?9:value===12?6:3)+vibeChip('speed',(24-value)/6);return;}if(e.target.id==='force'){const n=Number(route.split('/')[1]);setWork(n,{force:Number(e.target.value)});const text=['','약하게','보통','세게'][Number(e.target.value)];document.querySelector('#force-value').textContent=text;e.target.setAttribute('aria-valuetext',text);const scope=document.querySelector('#force-scope');if(scope)scope.innerHTML=liveWave(Number(e.target.value)/3,5)+vibeChip('size',e.target.value);feedback=null;syncLessonCue();}});
app.addEventListener('change',e=>{
 if(e.target.id!=='ruler-length'||!route.startsWith('lesson/'))return;
 const i=Number(route.split('/')[1]),w=work(i),length=Number(e.target.value);
 w.length=length;w.lengths=[...new Set([...arr(w.lengths),length])];
 voice.stop();sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5});finishInteraction(i);swingRuler('.ruler-bench .illustrated-ruler');
 app.querySelector('#ruler-length')?.focus({preventScroll:true});
});

bindFingerTaps(window);
app.addEventListener('click',handleClick);modalRoot.addEventListener('click',handleClick);
// Keyboard-only use starts the music too, and restarts it after a hidden tab. A key the browser does not count as
// a user action (Escape, Shift alone) is skipped, so audio is never opened early; the next key or click tries again.
document.addEventListener('keydown',e=>{if(!e.repeat&&navigator.userActivation?.isActive!==false)void sound.unlock();},{capture:true});
// The 'look again' picture card is not a native button, so Enter and Space press it.
app.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target instanceof Element&&e.target.matches('[role="button"][data-action]')){e.preventDefault();e.target.click();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){const hadPreview=Boolean(previewVisual);stopExperiment();modalRoot.querySelector('video')?.pause();for(const w of Object.values(state.work))if(w.challenge)w.challenge.sounding=false;sound.stop();playingUntil=0;clearTimeout(liveTimer);if(hadPreview||route.startsWith('lesson/'))render();}});
document.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||modalRoot.querySelector('dialog')||runStage)return;
 if(e.target instanceof Element&&e.target.closest('input,select,textarea,[contenteditable="true"]'))return;
 const t=state.settings.admin&&adminTargets(),next=t&&(e.key==='ArrowLeft'?t.prev:t.next);
 if(next){e.preventDefault();navigate(next);}
});
window.addEventListener('pagehide',()=>{const hadPreview=Boolean(previewVisual);stopExperiment();clearTimeout(liveTimer);playingUntil=0;for(const w of Object.values(state.work))if(w.challenge)w.challenge.sounding=false;sound.stop();map?.destroy();if(hadPreview||route.startsWith('lesson/'))render();});
render();
// Browser back stays inside the app (2026-11-21): one app history entry sits above the page's own entry.
// Back closes an open window first, otherwise goes lesson → map → home; from home the next back leaves as usual.
// 2026-12-22: a window opened on the title screen (settings, the opening film, the guide voice) holds the entry too, so Back
// closes it instead of leaving the app; windows outside #modal-root (a resident's scene, the map finale) close the same way.
// The address never changes and nothing here touches the saved progress.
var skipPop=false;
const parentRoute=r=>r.startsWith('lesson/')?'map':r==='home'?null:'home';
function syncHistory(){try{const inside=route!=='home'||Boolean(document.querySelector('dialog[open]'));if(inside&&!history.state?.ullim)history.pushState({ullim:1,route},'');else if(inside)history.replaceState({ullim:1,route},'');else if(history.state?.ullim&&!skipPop){skipPop=true;history.back();}}catch{}}
addEventListener('popstate',e=>{
 // Our own step back has landed. A window opened while it was on its way (the guide voice replaces the settings) still needs its entry.
 if(skipPop){skipPop=false;syncHistory();return;}
 if(e.state?.ullim){if(e.state.route&&e.state.route!==route&&canRoute(state,e.state.route))navigate(e.state.route);return;}
 const open=[...document.querySelectorAll('dialog[open]')].pop();
 if(open||document.querySelector('.rc-layer')){if(open&&modalRoot.contains(open))closeModal();else open?.close();syncHistory();return;}
 const parent=parentRoute(route);if(parent)navigate(parent);
});
syncHistory();
// A window that closes itself (its own button, Esc, Android's back gesture) gives the entry back; 'close' does not bubble.
document.addEventListener('close',()=>syncHistory(),true);
// Offline cache for classroom Wi-Fi drops; skipped on local dev unless ?sw is added.
if('serviceWorker' in navigator&&location.protocol!=='file:'&&(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||new URLSearchParams(location.search).has('sw'))){
 const register=()=>navigator.serviceWorker.register('/sw.js').catch(()=>{});
 if(document.readyState==='complete')register();else addEventListener('load',register,{once:true});
}

app.addEventListener('pointerdown',e=>{if(!e.target.closest('.experiment-board'))return;if(handOffExperiment(e.target)){e.preventDefault();e.stopImmediatePropagation();return;}clearTimeout(pointerReleaseTimer);experimentPointer=e.pointerId;stopExperiment();},{capture:true});
document.addEventListener('pointerup',e=>{if(e.pointerId===experimentPointer)pointerReleaseTimer=setTimeout(releaseExperimentPointer,0);},{capture:true});
document.addEventListener('click',releaseExperimentPointer,{capture:true});
document.addEventListener('pointercancel',releaseExperimentPointer,{capture:true});
window.addEventListener('blur',releaseExperimentPointer);
app.addEventListener('keydown',e=>{if(e.target.matches('.experiment-board input[type="range"]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key)&&handOffExperiment(e.target)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
app.addEventListener('input',e=>{if(e.target.id==='experiment-speed'){if(state.settings.allowAutoplay)experimentPlayer?.setSpeed(Number(e.target.value));return;}if(!autoplayDispatch){if(handOffExperiment(e.target)){e.stopImmediatePropagation();return;}stopExperiment();}},{capture:true});
window.addEventListener('resize',()=>{syncExperimentPlayer();fitExperiment();});
window.visualViewport?.addEventListener('resize',fitExperiment);
document.fonts.ready.then(fitExperiment);
// Shared with the modules split out of this file (2026-12-05): app-markup, app-views, app-dialogs, app-actions.
export { set, forgetTries, syncHistory, voice, map, state, route, sound, render, app, work, mapView, activity, hintLevels, choiceLocks, lockSeen, lookHolds, rushedPick, playingUntil, EXPERIMENT_SPEEDS, experimentPlayer, idlePlayer, previewVisual, lastObject, challengeView, visualForce, caseTry, soundProblem, feedback, runStageIds, classicRun, runStageFailed, challengeDone, missNote, finalStep, notebook, openModal, modalRoot, navigate, closeModal, voiceChains, liveTimer, updateView, currentExperimentStep, autoSession, performExperimentStep, experimentPlan, stopExperiment, handOffExperiment, trail, configureSound, save, studentState, persistence, loaded, mapFailed, mapModuleFailed, enterMapStage, lockedNote, syncMapTravel, saveRecord, disposeNpc, voiceOn, showFeedback, syncAudioNotice, inputLockedUntil, heldByLock, finishInteraction, strikeAndCapture, runTrial, misses, missed, playVisualFor, caseTries, noiseLevel };
