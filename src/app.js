import {mountCertificateWax} from './certificate-wax.js';
import { certificateResult } from './certificate.js';
import { saveCertificatePng } from './certificate-png.js';
import { portraitMarkup, openNpcScene } from './npc-scene.js';
let disposeNpc;
import { art, rulerIllustration, badgeArt } from './illustrations.js';
import { transferSound } from './samples.js';
import { introFilm, finaleFilm, backgrounds, titleLogo, stages, lessons, instruments, lengths, legacyPitchTarget, media, mediumMiss, transferCases, diagnosisFields, solutions, finalTasks, props, achievements, legacyIndex, LESSON_COUNT, stageLessons } from './data.js';
import { STORAGE_KEY, freshState, readState, createSaveSession, evidenceCount, stageDone, canLesson, canRoute, lessonFromRoute, recordEvidence, checkLesson, checkFinal, nextDiagnosisField, reasonFits, wrongStep } from './model.js';
import { SoundEngine } from './audio.js';
import { connectRewardCards, rewardSlotsHtml, awardRewardCards, rewardCardHold } from './map-reward-cards.js';
import { createVoice, voiceFor, voiceCue, voiceLines } from './voice.js';
import { settingsContent as copy } from './settings-content.js';
import { APP_VERSION } from './version.js';
import { concepts, conceptView, conceptTerms, emphasize } from './concepts.js';
import { coachFor } from './companion.js';
import { collectReadyEvidence, evidenceMatches, captureStrike } from './progress.js';
import { noteHelp, closeRun, openRun } from './achievement.js';
import { lockRules, lookTarget, lockGate } from './choice-lock.js';
import { recordView, recordPrintDocument, recordChip } from './achievement-view.js';

const app=document.querySelector('#app'),modalRoot=document.querySelector('#modal-root');
let storage;try{storage=window.localStorage;}catch{storage={getItem(){throw Error();},setItem(){throw Error();}};}
let dialogueStage=null;
const loaded=readState(storage);let state=loaded.state,route=state.lastRoute,warning=loaded.warning;
const persistence=createSaveSession(storage,loaded);
let studentState=null;
// Older builds persisted teacher unlock. Always return to student mode on load.
state.settings.admin=false;if(!canRoute(state,route))route='map';
let map=null,feedback=null,liveTimer=null,playingUntil=0,visualForce=0,returnFocus=null,trail=[],soundText='',soundProblem='',lastObject='';
let finalStep=0,finalReview=null,notebookStage=0,mapView='follow',mapNoteTimer=null;
let advanceTimer=null,inputLockedUntil=0;
const hintLevels={};
// Wrong choices in a row on this screen (2026-12-01): picks the step of the wrong-answer guidance. Never saved.
const misses={},caseTries={};
const caseTry=(i,k)=>caseTries[`${i}:${k}`]??={miss:0,tried:[]};
// Activities whose options wait for one more observation after a wrong pick (choice-lock.js). Never saved.
const choiceLocks=new Set();
function missed(i,level,action){noteHelp(state,i,level);if(lockGate(choiceLocks.has(i),i,action,true)==='lock')choiceLocks.add(i);}
// True when the press is held back by the lock. An observation opens it; the autoplay demo never waits on it.
function heldByLock(i,action,auto=false){const gate=lockGate(choiceLocks.has(i),i,action);if(gate==='open'||auto&&gate==='block')choiceLocks.delete(i);if(gate!=='block'||auto)return false;feedback={kind:'hint',text:lockRules[i].say};return true;}
const sound=new SoundEngine();configureSound();
// Voices (characters, narration, villain lines, concept captions) have their own switch since 2026-11-20.
function voiceOn(){return !state.settings.muted&&state.settings.voice;}
// While a caption line is read over a concept film, the film's own sound (experiment recordings, no narration)
// drops to 0.3 of its level and comes back when the line ends, over 0.2 s.
let filmDuck=0;
function duckFilm(on){
 const video=modalRoot.querySelector('#concept-video'),base=Number(video?.dataset.volume);if(!video||!Number.isFinite(base))return;
 const target=base*(on?.3:1),from=video.volume,start=performance.now(),run=++filmDuck;
 const step=now=>{if(run!==filmDuck||!video.isConnected)return;const t=Math.min(1,(now-start)/200);video.volume=Math.max(0,Math.min(1,from+(target-from)*t));if(t<1)requestAnimationFrame(step);};
 requestAnimationFrame(step);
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
const pioPortrait=(hue=0)=>'<div class="npc-stage-art">'+portraitMarkup('/image/generated/dialogue/pio.webp',{hue})+'</div>';
function residentDialogue(stage){
 const data=stages[stage];if(!data||!stageDone(state,stage))return;
 const id='restored-'+(stage+1), name=data.name+' 주민';
 openModal(pioPortrait([-20,200,60,-55,150][stage])+'<div class="story-card"><p>'+esc(data.restored)+'</p></div>',name,voiceButton(id,name+' 목소리 다시 듣기',true)+button('닫기','close','','btn primary'),'npc');
 modalRoot.querySelector('dialog').dataset.voiceLines=id;voice.say(id);
}
const voiceChains={story:['story-1','story-2','story-3'],guide:['guide-1','guide-2','guide-3','guide-4'],final:['final-title','final-core'],ending:['ending-1','ending-2']};
let voiceSeen={route:'',text:''};const heardMissions=new Set();
function voiceButton(id,label='삐오 목소리 다시 듣기',text=false){return text?button(`${icon('volume')} 다시 듣기`,'voice-replay',`data-voice="${id}" aria-label="${label}"`,'btn quiet voice-replay'):button(icon('volume'),'voice-replay',`data-voice="${id}" aria-label="${label}" title="다시 듣기"`,'icon-btn voice-replay');}
let autoSession=0,previewVisual=null,autoplayDispatch=false,fitFrame=0,fitObserver=null,currentExperimentStep=null;
let experimentPointer=null,pointerReleaseTimer=null;
let experimentPlayer,experimentPlan,EXPERIMENT_SPEEDS,activity,noiseLevel,liveWave,rulerKey,challengeView,runChallenge,challengeDone,challengeMisses;
let experimentLoad,challengeLoad,mapLoad,mapRevision=0,renderRevision=0,mapFailed=false,mapModuleFailed=false,pendingMapTravel=null;
const idlePlayer={state:'idle',playing:false,speed:1,message:''};
// 3D run stage for two requests. The 2D request stays underneath as the fallback (no WebGL, reduced motion,
// teacher's choice) and is the only screen the automatic experiment uses. The choice is not saved.
const runStageIds=['rhythm','melody'];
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
  const fail=()=>{if(entry.closed)return;runStageFailed=true;leaveRunStage('3D 달리기를 열지 못해 기존 방식으로 진행해. 지금까지 만든 신호는 그대로야.');};
  host.addEventListener('webglcontextlost',event=>{event.preventDefault();fail();},true);
  host.innerHTML='<p class="run-loading" role="status">달리기 무대를 준비하고 있어…</p>';
  within(runStageLoad??=import('./run-stage.js')).then(module=>{
   if(entry.closed)return;
   entry.stage=module.openRunStage(host,{id,sound,unlock:()=>void sound.unlock(),challenge:()=>work(i).challenge??={},
    // Same path as a button of the 2D request: runTrial judges, finishInteraction records the evidence.
    act:(action,value)=>{if(route!==`lesson/${i}`)return;hintLevels[i]=0;feedback=null;runTrial(i,action,{value,round:work(i).challenge?.proof?.length||0});finishInteraction(i);},
    onClassic:()=>{classicRun=true;leaveRunStage();app.querySelector('[data-action="run-stage-open"]')?.focus({preventScroll:true});},
    onDone:()=>{closeRunStage();app.querySelector('.activity-footer [data-action="continue"]')?.focus({preventScroll:true});},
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
  ({activity,noiseLevel}=lesson);({experimentPlan,EXPERIMENT_SPEEDS}=player);({liveWave,rulerKey}=tools);
  experimentPlayer=player.createExperimentPlayer({getContext:()=>`${route}|${autoSession}`,perform:performExperimentStep,onUpdate:syncExperimentPlayer});
  tools.bindManipulations(app,manipulationOptions);
 });
}
function prepareChallenge(){
 return challengeLoad??=import('./challenges.js').then(module=>{({challengeView,runChallenge,challengeMisses}=module);challengeDone=(id,c)=>module.checkChallenge(id,module.alignProof(id,structuredClone(c||{})));});
}
function configureSound(){sound.configure({...state.settings,bgmVolume:state.settings.bgmVolume/100,sfxVolume:state.settings.sfxVolume/100});}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=x=>Array.isArray(x)?x:[];
const icons={air:'M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 17h5',water:'M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12ZM8 16a4 4 0 0 0 4 3',solid:'M4 7 12 3l8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10',ear:'M8 17c0 3 2 4 4 4s3-2 3-4c0-2 5-4 5-8a7 7 0 0 0-14 0M10 9a3 3 0 0 1 6 0c0 2-3 2-3 4',map:'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',home:'M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',back:'m14 5-7 7 7 7M7 12h14',volume:'M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14',mute:'M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',arrow:'M4 12h16m-6-6 6 6-6 6',check:'m5 12 4 4L20 5',lock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',unlock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 7.5-2',book:'M4 3h13l3 3v15H4zM8 8h7m-7 4h8m-8 4h5',wave:'M2 12h3l3-8 5 16 4-12 2 4h3',music:'M9 17V5l11-2v12M9 7l11-2M9 17c0 4-7 4-7 0s7-4 7 0m11-2c0 4-7 4-7 0s7-4 7 0',network:'M5 5h4v4H5zM15 15h4v4h-4zM15 3h4v4h-4zM7 9v8h8M9 7l6-2',leaf:'M20 3C8 2 2 8 6 16c6 7 15-1 14-13ZM4 21 16 8',play:'m8 4 12 8-12 8z',pause:'M8 5v14M16 5v14',stop:'M6 6h12v12H6z',close:'m5 5 14 14M19 5 5 19',hint:'M8.4 8a3.6 3.6 0 1 1 6.4 2.3c-1.1 1.3-2.8 1.6-2.8 3.7M12 17.5h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',hand:'M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15',skip:'M5 5l9 7-9 7zM19 5v14'};
function icon(name){return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]||icons.wave}"/></svg>`;}
function button(label,action,attrs='',cls='btn'){return `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;}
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
 if(id==='parts'&&action==='listen'&&w.challenge?.heard)playVisualFor(950);
 if(id==='signal'&&action==='strike')playVisualFor(900,strikeForce);
 if(id==='sort'&&['parcel','select'].includes(action))playVisualFor(900);
 if(id==='rhythm'){
  if(action==='ring'&&!wasSounding&&w.challenge?.sounding)playVisualFor(4000);
  if(!w.challenge?.sounding){clearTimeout(liveTimer);playingUntil=0;}
 }
 if(id==='solutions'&&action==='solution')void sound.effect('drop');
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
 liveTimer=setTimeout(()=>{playingUntil=0;if(route===here)updateView();},duration);
}
function strikeAndCapture(w,force){
 feedback={kind:'hint',text:captureStrike(w,force)};
 playVisualFor(1000,force);
 sound.play({kind:'drum',frequency:150,level:force/3,duration:1});
}
function cancelAdvance(){clearTimeout(advanceTimer);advanceTimer=null;}
function portrait(who='bird'){return who==='bird'?'<img class="portrait pio" src="/image/generated/concepts/pio-fly.webp" alt="안경 쓴 파란 울림새 삐오" draggable="false">':`<div class="portrait ${who}" role="img" aria-label="${who==='girl'?'기록 파트너':'장비 파트너'}"></div>`;}
function rings(){return `<div class="rings badge-rings" aria-label="복구 배지 ${stages.filter((_,i)=>stageDone(state,i)).length}개">${stages.map((s,i)=>`<span class="ring badge-ring ${stageDone(state,i)?'lit':''}" style="--ring:${s.color}" title="${s.name}: ${stageDone(state,i)?'복구 완료':'복구 전'}">${art(badgeArt[i],`${achievements[i].name} 배지${stageDone(state,i)?'':', 아직 잠김'}`,'badge-art')}</span>`).join('')}</div>`;}
function header(){const soundOff=state.settings.muted||!state.settings.bgm&&!state.settings.sfx&&!state.settings.experiments&&!state.settings.voice;return `<header class="topbar game-hud${route==='home'?' title-hud':''}">${route==='home'?'':`<nav class="nav-left" aria-label="화면 이동">${button(icon('home'),'home','aria-label="홈"','icon-btn')}${button(icon('back'),'back','aria-label="이전"','icon-btn')}</nav>`}<nav class="nav-right" aria-label="소리 및 설정">${route==='map'?rewardSlotsHtml(state.mapHits):''}${button(icon(soundOff?'mute':'volume'),'mute',`aria-label="${soundOff?'소리 켜기':'소리 끄기'}" aria-pressed="${soundOff}"`,'icon-btn')}${button(icon('settings'),'settings','aria-label="설정"','icon-btn')}</nav></header>${state.settings.admin&&(route==='home'||route==='map')?'<div class="admin-banner">교사용 시연 · 학생 기록과 따로 진행 중</div>':''}`;}
// The header sound button follows the switches without a full re-render (settings stay open over the screen).
function syncMuteButton(){const b=app.querySelector('[data-action="mute"]');if(!b)return;const off=state.settings.muted||!state.settings.bgm&&!state.settings.sfx&&!state.settings.experiments&&!state.settings.voice;b.innerHTML=icon(off?'mute':'volume');b.setAttribute('aria-label',off?'소리 켜기':'소리 끄기');b.setAttribute('aria-pressed',String(off));}
function hasSave(){return state.resumeLesson!==null||state.restored||[state.work,state.evidence,state.restoration,state.mapHits,state.finalAnswers].some(o=>Object.keys(o||{}).length>0);}
function home(){
 const saved=hasSave();
 const action=saved?'resume':'start';
 return `<main class="title-screen">
  <div class="title-copy">
   <h1 class="title-logo"><img src="/${titleLogo}" fetchpriority="high" alt="울림도시 대작전" draggable="false"></h1>
   <div class="title-actions">${button(`${saved?'이어 하기':'시작하기'} ${icon('arrow')}`,action,'','btn primary title-cta')}
    ${saved?button('새로 시작','start','','btn title-story'):''}</div>
  </div>
  <div class="title-guide" aria-hidden="true">${portrait()}</div>
  <p class="title-credit">${esc(copy.signature)}</p>
 </main>`;
}
function topic(name){return (name.charCodeAt(name.length-1)-0xac00)%28?'은':'는';}
function towardName(name){const code=name.charCodeAt(name.length-1)-0xac00,batchim=code%28;return `${name}${batchim&&batchim!==8?'으로':'로'}`;}
function mapPlace(s,i,target){const finished=stageDone(state,i),open=canLesson(state,i*4);return `<button class="map-location ${finished?'restored':''} ${open?'':'locked'} ${target===i?'is-next':''}" style="--place:${s.color}" data-action="travel" data-stage="${i}" tabindex="-1" aria-hidden="true" ${open?'':'aria-disabled="true"'}><span class="place-text"><b>${s.name}</b></span></button>`;}
// 2026-11-30: the medallion node at each entrance. map-nodes.js paints it on the map and names its state and stars;
// this button is its tap and keyboard target. The name tag above the building stays a pointer shortcut only.
function mapNode(name,i){const open=i===5?canRoute(state,'final'):canLesson(state,i*4);return `<button class="map-node map-node-place" data-node="stage" data-name="${name}" data-action="travel" data-stage="${i}" aria-label="${name}" ${open?'':'aria-disabled="true"'}></button>`;}
function mapNextLabel(stage){const name=stage===5?'소리 코어':stages[stage].name;return `<b>${towardName(name)} 가기</b>${icon('arrow')}`;}
function mapViewLabel(view,mode){return mode==='hand'?(view==='hand'?'둘러보기 끝':'손으로 둘러보기'):(view==='overview'?'이전 지도 보기로 돌아가기':'지도 한눈에 보기');}
function mapPage(){const next=stages.findIndex((_,i)=>!stageDone(state,i)),target=next<0?5:next;return `<main class="map-page"><div class="map-viewport"><div class="map-world"><canvas id="world"></canvas>${stages.map((s,i)=>mapPlace(s,i,target)).join('')}${stages.map((s,i)=>mapNode(s.name,i)).join('')}${mapNode('소리 코어',5)}<button class="core-marker ${target===5?'is-next':''}" data-action="travel" data-stage="5" tabindex="-1" aria-hidden="true" ${canRoute(state,'final')?'':'aria-disabled="true"'}>소리 코어</button>${button('<span class="map-companion-cue" aria-hidden="true">…</span>','guide','hidden aria-label="삐오에게 안내 듣기"','map-companion')}</div></div><div class="map-help"><span id="map-status" role="status"></span></div><div class="map-next-stack"><div class="map-tools">${['hand','overview'].map(mode=>button(`${icon(mode==='hand'?'hand':'map')}`,'map-view',`data-view="${mode}" aria-label="${mapViewLabel(mapView,mode)}" title="${mapViewLabel(mapView,mode)}" aria-pressed="${mapView===mode}"`,'map-tool')).join('')}</div>${button(mapNextLabel(target),'travel',`data-stage="${target}"`,'btn primary map-next map-next-cue')}</div></main>`;}
// Only show lock guidance after the learner requests a closed destination.
function lockedNote(n){const text=document.querySelector('#map-status');if(!text)return;void sound.effect('hint');text.textContent=n===5?'증거 20개를 모으면 소리 코어가 열려.':`${stages[n].name}${topic(stages[n].name)} 앞 시설을 복구하면 열려.`;clearTimeout(mapNoteTimer);mapNoteTimer=setTimeout(()=>{text.textContent='';},3500);}
function syncMapView(view){mapView=view;for(const tool of document.querySelectorAll('.map-tool')){const mode=tool.dataset.view;tool.setAttribute('aria-pressed',String(view===mode));tool.setAttribute('aria-label',mapViewLabel(view,mode));tool.title=mapViewLabel(view,mode);}}
function syncMapTravel(stage){const b=document.querySelector('.map-next');if(!b)return;b.disabled=stage!==null;b.setAttribute('aria-busy',String(stage!==null));}
// Teacher preview: walk the whole sequence without operating each activity.
const adminOrder=[...Array.from({length:LESSON_COUNT},(_,i)=>`lesson/${i}`),'final','result'];
function adminTargets(){
 const at=adminOrder.indexOf(route);if(at<0)return null;
 const lesson=route.startsWith('lesson/')?lessons[Number(route.split('/')[1])]:null;
 const stage=lesson?(lesson.stage<4?`lesson/${stageLessons(lesson.stage+1)[0]}`:'final'):route==='final'?'result':null;
 return {prev:at>0?adminOrder[at-1]:'map',next:adminOrder[at+1]||null,stage};
}
function adminDock(inMenu=false){
 if(route.startsWith('lesson/')&&!inMenu)return '';
 const t=state.settings.admin&&adminTargets();if(!t)return '';
 return `<nav class="admin-dock ${inMenu?'admin-menu':''}" aria-label="교사용 빠른 이동"><div class="admin-arrows"><span class="admin-chip">교사용 · ← → 키로 이동</span>${button('←','goto',`data-route="${t.prev}" aria-label="이전 단계" aria-keyshortcuts="ArrowLeft"`,'admin-arrow')}${button('→','goto',`data-route="${t.next||''}" aria-label="다음 단계" aria-keyshortcuts="ArrowRight" ${t.next?'':'disabled'}`,'admin-arrow')}</div>${t.stage?button(`다음 스테이지 ${icon('skip')}`,'goto',`data-route="${t.stage}"`,'btn primary admin-skip'):''}</nav>`;
}
function wave(level=1,frequency=4,flat=false,duration=0){
 const period=frequency>0?240/frequency:0;
 const live=!flat&&period>0&&duration>0;
 const end=live?240+Math.ceil(period/2)*2:240;
 const points=Array.from({length:end/2+1},(_,i)=>`${i*2},${40+(flat?0:Math.sin(i/120*Math.PI*2*frequency)*level*25)}`).join(' ');
 return `<svg viewBox="0 0 240 80" preserveAspectRatio="none" class="waveform${live?' waveform-live':''}" ${live?`style="--wave-travel:${-100/frequency}%;--wave-duration:${duration}ms"`:''} aria-hidden="true">
  <path class="wave-reference" d="M0 20H240M0 40H240M0 60H240M60 0V80M120 0V80M180 0V80" fill="none"/>
  <g class="wave-envelope"><g class="wave-scroll"><polygon class="wave-area" points="0,40 ${points} ${end},40"/><polyline class="wave-trace" points="${points}"/></g></g>
 </svg>`;
}
function prop(name,alt=''){return `<img class="prop-img" src="/${props[name]}" alt="${esc(alt)}" draggable="false">`;}
function toolGraphic(id){
 if(id==='rubber')return `<span class="prop-assembly rubber-assembly">${art('rubber-instrument','팽팽한 고무줄을 울리는 나무 상자 악기','rubber-body')}<svg class="vibration-detail vibrating-part" viewBox="0 0 790 527" aria-hidden="true"><path d="M105 237 653 88M140 278 695 129M174 321 736 173"/></svg></span>`;
 if(id==='ruler')return rulerIllustration(18);
 if(id==='drum')return `<span class="prop-assembly drum-assembly"><svg class="drum-scene" viewBox="0 0 820 650" role="img" aria-label="작은 북과 북채">
  <defs><radialGradient id="drum-impact-gradient"><stop offset="0" stop-color="#92613a"/><stop offset="1" stop-color="#92613a" stop-opacity="0"/></radialGradient></defs>
  <image href="/${props.drum}" y="44" width="720" height="600"/>
  <g class="drum-membrane">
   <image class="drum-membrane-texture" href="/${props.drum}" y="44" width="720" height="600"/>
   <ellipse class="drum-impact-shade" cx="382" cy="197" rx="162" ry="82" fill="url(#drum-impact-gradient)"/>
   <g class="drum-ripples"><ellipse cx="382" cy="197" rx="192" ry="90"/><ellipse cx="382" cy="197" rx="132" ry="61"/></g>
  </g>
  <ellipse class="vibration-detail drum-skin" cx="361" cy="199" rx="237" ry="105"/>
  <g class="drum-mallet"><image href="/${props.mallet}" x="563" y="52" width="246" height="164" transform="rotate(-14 578 200)"/></g>
 </svg></span>`;
 if(id==='fork'){
  const metal=`<image href="/${props['tuning-fork']}" width="480" height="720"/>`;
  return `<span class="prop-assembly fork-assembly">${prop('fork-stand','')}<svg class="fork-metal" viewBox="0 0 480 720" role="img" aria-label="받침대에 세운 소리굽쇠">
   <g class="fork-static">${metal}<path class="vibration-detail" d="M180 48v124m123-124v124"/></g>
   <g class="fork-motion">
    <g class="fork-base">${metal}</g>
    <g class="fork-prong fork-prong-left">${metal}</g>
    <g class="fork-prong fork-prong-right">${metal}</g>
    <path class="fork-motion-traces" d="M131 41q-8 27 0 58m-18-42q-4 15 0 29m239-45q8 27 0 58m18-42q4 15 0 29"/>
   </g>
  </svg></span>`;
 }
 return '';
}
function stagePicture(stage){return art(badgeArt[stage],`${achievements[stage].name} 배지`,'concept-thumb badge-thumb');}
function lessonCue(i,w,saved){
 const coach=coachFor(state,i,hintLevels[i]||0,saved),l=lessons[i];
 if(saved)return {text:i%4===3?'네 활동을 모두 마쳤어! 시설 복구를 눌러 봐.':'활동을 마쳤어! 다음 활동으로 가자.',target:'[data-action="continue"]'};
 // Locked after a wrong pick: the glow moves to the observation, the options wait (A8).
 if(choiceLocks.has(i))return {text:(l.challenge&&w.challenge?.message)||lockRules[i].say,target:lookTarget(lockRules[i])};
 if(coach.target==='[data-action="predict"]')return coach;
 if(l.challenge){
  const c=w.challenge||{};if(coach.target==='[data-action="challenge-clear"]')return coach;let target=coach.target;
  if(!hintLevels[i]&&c.kind==='hint'&&l.challenge==='solutions'&&c.before&&c.after)target='[data-action="challenge-solution"]';
  if(!hintLevels[i]&&c.kind==='hint'&&l.challenge==='mix')target='.slider-mixer';
  // A solved round keeps its reason on screen until the learner acts again, so the concept is not skipped.
  return {text:!hintLevels[i]&&c.message?c.message:coach.text,target};
 }
 if(l.base===1){
  if(playingUntil>Date.now())return {text:'‘잡아서 멈추기’를 눌러 소리와 떨림이 어떻게 바뀌는지 봐.',target:'[data-action="fork-stop"]'};
  if(!w.stopped)return {text:hintLevels[i]?coach.text:'‘소리굽쇠 울리기’를 눌러 소리와 그림을 살펴봐.',target:'[data-action="fork-start"]'};
  return {text:hintLevels[i]?coach.text:'누르기 전과 뒤를 비교해 골라 봐.',target:hintLevels[i]===2?'[data-action="fork-start"]':coach.target};
 }
 if(l.base===8&&w.heard){const field=nextDiagnosisField(w);if(field)return {text:hintLevels[i]?coach.text:`${field.label}${field.key==='place'?'를':'을'} ${w[field.key]?'다시 살펴보고 ':''}골라 봐.`,target:hintLevels[i]===2?'[data-action="noise-scene"]':`[data-action="diagnostic"][data-field="${field.key}"]`};}
 if(hintLevels[i])return coach;
 if(l.base===0)return coach.target.includes('predict')?coach:{text:arr(w.seen).length<2?'악기 버튼을 눌러 떨림을 관찰해 봐.':'관찰한 물체의 공통점을 골라 봐.',target:coach.target};
 if(l.base===2)return coach;
 if(l.base===3&&!coach.target.includes('data-route'))return {text:!w.heardA||!w.heardB?'A와 B를 번갈아 들어 봐.':'더 큰 소리가 난 실험을 골라 봐.',target:coach.target};
 if(l.base===4)return {text:arr(w.lengths).length<2?'길이 손잡이를 움직여 두 소리를 비교해 봐.':'길이가 짧아졌을 때의 소리를 골라 봐.',target:coach.target};
 if(l.base===6&&media.every(m=>arr(w.media).includes(m.id)))return {text:'세 실험에서 알게 된 것을 아래에서 골라 봐.',target:coach.target};
 return coach;
}
function playerLabel(ps){const compact=innerWidth<=600;return ps.playing?(compact?'멈춤':'일시정지'):ps.state==='paused'?(compact?'계속':'계속 재생'):'자동재생';}
function playerControls(ps){
 return `<div class="autoplay-controls" data-player-state="${ps.state}">${button(`${icon(ps.playing?'pause':'play')} <span class="autoplay-state">${playerLabel(ps)}</span>`,'auto-play',`aria-pressed="${ps.playing}"`,'btn secondary auto-play')}${button(icon('stop'),'auto-stop',`aria-label="자동실험 정지" title="정지" ${ps.state==='idle'?'hidden':''}`,'icon-btn auto-stop')}<label class="sr-only" for="experiment-speed">자동실험 속도</label><select id="experiment-speed" aria-label="자동실험 속도">${EXPERIMENT_SPEEDS.map(n=>`<option value="${n}" ${ps.speed===n?'selected':''}>${n}배</option>`).join('')}</select></div>`;
}
function lessonPage(i){
 const l=lessons[i],s=stages[l.stage],w=work(i),saved=evidenceMatches(state,i);
 const cue=lessonCue(i,w,saved),ps=experimentPlayer?.status()||idlePlayer;
 const display=previewVisual?{...w,...previewVisual,challenge:{...w.challenge,...previewVisual.challenge}}:w;
 return `<main data-stage="${l.stage}" data-lesson="${i}" class="lesson-page single-screen ${saved?'lesson-saved':''}" style="--scene:url('/${backgrounds[l.base??l.stage*2+1]}')">
  <header class="lesson-heading">
   <div class="lesson-title">
    <span class="stage-badge">${icon(s.icon)} ${s.name}</span>
    <h1>${l.title}</h1>
    ${saved?`<p class="learning-focus saved-focus">${emphasize(l.discovery,conceptTerms[l.stage])}</p>`:''}
   </div>
   <nav class="chapter-switch" aria-label="장소 안의 활동">${stageLessons(l.stage).map(n=>button(
    `<span class="chapter-step" aria-hidden="true">${evidenceMatches(state,n)?icon('check'):n%4+1}</span><span>${lessons[n].phase}</span>`,
    'goto',`data-route="lesson/${n}" aria-label="${n%4+1}단계 ${lessons[n].phase}${evidenceMatches(state,n)?', 완료':''}" ${!canLesson(state,n)?'disabled':''} ${i===n?'aria-current="step"':''}`,`chapter ${i===n?'current':''}`)).join('')}</nav>
  </header>
  <section class="lesson-scene">
   <div class="experiment-board" role="region" aria-label="${esc(s.name)} · ${esc(l.phase)} 실험대">
    <div class="experiment-content activity-base-${l.base??'challenge'}">
     ${saved?`<p class="saved-discovery">${icon('check')} <span>${emphasize(l.discovery,conceptTerms[l.stage])}</span></p>`:''}
     ${activity(i,display,{state,playingUntil,lastObject,button,icon,prop,toolGraphic,wave,voiceButton,challengeView,previewVisual,visualForce,record:saved?recordChip(state,i):'',caseTry:k=>caseTry(i,k)})}
    </div>
   </div>
  </section>
  <footer class="activity-footer">
   <div class="experiment-audio-notice" role="status" ${soundProblem?'':'hidden'}>
    <p>${esc(soundProblem)}</p>${button('다시 듣기','audio-retry',sound.lastExperiment?'':'disabled','btn secondary')}${button('그림·글로 계속','audio-dismiss','','btn quiet')}
   </div>
   <div class="activity-tools">
    ${button(icon('hint'),'guide','aria-label="힌트 더 보기" title="힌트" aria-describedby="coach-hint"','icon-btn')}
    ${button(icon('book'),'activity-tools','aria-label="노트와 개념 영상" title="노트·영상"','icon-btn')}
   </div>
   <div class="next-instruction">
    <p id="coach-hint" role="status">${esc(ps.state!=='idle'&&ps.message?ps.message:feedback?.text||cue.text)}</p>${voiceButton('lesson-done')}
   </div>
   <div class="activity-controls">
    ${state.settings.allowAutoplay?playerControls(ps):''}
    ${runStageIds.includes(l.challenge)&&classicRun&&!runStageFailed&&!challengeDone?.(l.challenge,w.challenge)?button('3D 달리기','run-stage-open','aria-label="3D 달리기로 하기"','btn secondary run-stage-open'):''}
    ${saved?button(`${i%4===3?'시설 복구':'다음 활동'} ${icon('arrow')}`,'continue','','btn primary lesson-next ready-action'):''}
   </div>
  </footer>
 </main>`;
}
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
function syncLessonCue(){
 if(!route.startsWith('lesson/'))return;
 const i=Number(route.split('/')[1]),ps=(experimentPlayer?.status()||idlePlayer),cue=lessonCue(i,work(i),evidenceMatches(state,i));
 const text=app.querySelector('#coach-hint');if(text)text.textContent=ps.state!=='idle'&&ps.message?ps.message:feedback?.text||cue.text;
 const said=voiceFor(text?.textContent),replay=app.querySelector('.next-instruction .voice-replay');if(replay){replay.hidden=!said;if(said)replay.dataset.voice=said;}
 if(voiceSeen.route!==route)voiceSeen={route,text:text?.textContent||''};else if(text&&text.textContent!==voiceSeen.text){voiceSeen.text=text.textContent;if(said)voice.say(voiceCue(said,Boolean(app.querySelector('.challenge-complete'))),said==='retry'?150:1300);}
 app.querySelectorAll('.next-target,.next-choice-group').forEach(e=>e.classList.remove('next-target','next-choice-group'));
 markChoiceLock(i);
 const selector=ps.state!=='idle'&&ps.nextSelector?ps.nextSelector:cue.target;
 if(!selector)return;
 const targets=[...app.querySelectorAll(selector)].filter(e=>!e.disabled);
 if(targets.length>1){
  let group=targets[0].closest('fieldset,.instruments,.medium-grid,.sample-pair,.challenge-tools,.medium-choices,.sort-slots,.sort-cards,.sensor-zones,.context-cards,.length-options,.solution-grid');
  if(group&&!targets.every(e=>group.contains(e)))group=null;
  if(!group){group=targets[0].parentElement;while(group&&!targets.every(e=>group.contains(e)))group=group.parentElement;}
  group?.classList.add('next-choice-group');
 }
 else targets[0]?.classList.add('next-target');
}
// Locked options stay pressable (the press explains why) but look waiting; a picture card becomes the 'look again' control.
function markChoiceLock(i){
 app.querySelectorAll('.is-locked').forEach(e=>{e.classList.remove('is-locked');if(!e.disabled)e.removeAttribute('aria-disabled');});
 app.querySelectorAll('[data-action="look"]').forEach(e=>{for(const k of ['data-action','role','tabindex','aria-label'])e.removeAttribute(k);});
 const rule=lockRules[i];if(!rule||!choiceLocks.has(i))return;
 for(const a of rule.pick)app.querySelectorAll(`.experiment-board [data-action="${a}"]`).forEach(e=>{e.classList.add('is-locked');e.setAttribute('aria-disabled','true');});
 if(rule.look.includes('look'))app.querySelectorAll('.experiment-board .scene-question').forEach(e=>{e.dataset.action='look';e.setAttribute('role','button');e.tabIndex=0;e.setAttribute('aria-label','그림 다시 보기');});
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
function fitExperiment(){
 cancelAnimationFrame(fitFrame);fitFrame=requestAnimationFrame(()=>{
  const board=app.querySelector('.experiment-board'),content=board?.querySelector('.experiment-content');if(!board||!content)return;
  content.style.setProperty('--content-fit','1');board.dataset.fitScale='1';
  const width=board.clientWidth-parseFloat(getComputedStyle(board).paddingLeft)-parseFloat(getComputedStyle(board).paddingRight);
  const height=board.clientHeight-parseFloat(getComputedStyle(board).paddingTop)-parseFloat(getComputedStyle(board).paddingBottom);
  if(width<=0||height<=0)return;
  let scale=1;
  for(let n=0;n<10;n++){
   const box=content.getBoundingClientRect();let left=box.left,right=box.right,top=box.top,bottom=box.bottom;
   const clipBoxes=new Map();
   for(const child of content.querySelectorAll('*')){
    const r=child.getBoundingClientRect();if(r.width<1||r.height<1)continue;
    let x1=r.left,x2=r.right,y1=r.top,y2=r.bottom;
    // Cropped artwork can extend far beyond its visible window. Measure that
    // window, while retaining overflow outside the actual experiment content.
    for(let parent=child.parentElement;parent&&parent!==content;parent=parent.parentElement){
     let clip=clipBoxes.get(parent);
     if(!clip){const style=getComputedStyle(parent);clip={x:/hidden|clip|auto|scroll/.test(style.overflowX),y:/hidden|clip|auto|scroll/.test(style.overflowY)};if(clip.x||clip.y)clip.box=parent.getBoundingClientRect();clipBoxes.set(parent,clip);}
     if(clip.x){x1=Math.max(x1,clip.box.left);x2=Math.min(x2,clip.box.right);}
     if(clip.y){y1=Math.max(y1,clip.box.top);y2=Math.min(y2,clip.box.bottom);}
     if(x2<=x1||y2<=y1)break;
    }
    if(x2<=x1||y2<=y1)continue;
    left=Math.min(left,x1);right=Math.max(right,x2);top=Math.min(top,y1);bottom=Math.max(bottom,y2);
   }
   const needW=Math.max(Math.max(content.scrollWidth,content.offsetWidth)*scale,right-left),needH=Math.max(Math.max(content.scrollHeight,content.offsetHeight)*scale,bottom-top);
   const factor=Math.min(1,width/needW,height/needH);if(factor>.995)break;
   scale=Math.max(.4,scale*factor*.995);content.style.setProperty('--content-fit',String(scale));
  }
  board.dataset.fitScale=scale.toFixed(3);
 });
}

function finalPage(){
 const i=finalStep,t=finalTasks[i],answered=Object.keys(state.finalAnswers).length,review=finalReview;
 const needsReview=review?.wrong.includes(i);
 const steps=stages.map((s,n)=>{
  const wrong=review?.wrong.includes(n),chosen=state.finalAnswers[n]!==undefined;
  const status=wrong?', 직전 확인에서 다시 볼 원리':chosen?', 선택 완료':'';
  return button(`${s.short}${wrong?'<span class="final-step-flag" aria-hidden="true"></span>':chosen?icon('check'):''}`,'final-step',
   `data-step="${n}" aria-label="${s.short}${status}" ${n===i?'aria-current="step"':''}`,`chapter ${n===i?'current':''} ${wrong?'needs-review':''}`);
 }).join('');
 const choices=t.options.map((option,k)=>button(`<span class="final-choice-mark" aria-hidden="true"></span><span>${esc(option)}</span>`,'final-choice',
  `data-question="${i}" data-choice="${k}" aria-pressed="${state.finalAnswers[i]===k}"`,'choice')).join('');
 return `<main class="final-page final-focus">
  <header class="page-title"><h1>소리 코어 복구</h1>${voiceButton('final')}</header>
  <section class="final-task" aria-labelledby="final-question">
   <nav class="final-steps" aria-label="다섯 가지 소리 원리">${steps}</nav>
   ${evidenceCount(state)<LESSON_COUNT?'<p class="preview-notice">교사용 미리보기</p>':''}
   <h2 id="final-question">${esc(t.q)}</h2>
   <div class="final-options" role="group" aria-labelledby="final-question">${choices}</div>
   ${needsReview?`<p class="final-evidence-hint"><b>근거 힌트</b> ${esc(t.hint)}</p>`:''}
   ${feedback?.text?`<p class="final-feedback" role="status">${esc(feedback.text)}</p>`:''}
   <footer class="final-navigation">
    ${button(`${icon('book')} 증거 노트`,'notebook',`data-stage="${i}"`,'btn quiet final-notebook')}
    <p class="final-progress" aria-live="polite"><span${review?' class="sr-only"':''}>선택 ${answered} / 5</span>${review?`<span>맞음 ${5-review.wrong.length} / 5</span>`:''}</p>
    ${button(review?'다시 확인하기':'소리 코어 복구하기','restore',answered<5?'disabled hidden':'','btn primary')}
    ${state.settings.admin?button('결과 미리보기','goto','data-route="result"','btn quiet final-preview'):''}
   </footer>
  </section>
 </main>`;
}
function resultPage(){
 const genuine=state.restored&&evidenceCount(state)===LESSON_COUNT;
 const findings=concepts.map((concept,i)=>button(`${art(badgeArt[i],'','concept-thumb badge-thumb')}<b>${esc(concept.title)}</b>${icon('play')}`,'concept',`data-stage="${i}"`,'finding-replay')).join('');
 const date=genuine?new Date(state.completedAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}):'연습용 예시';
 return certificateResult({genuine,evidence:evidenceCount(state),restored:stages.filter((_,i)=>stageDone(state,i)).length,date,findings,endingVoice:genuine?voiceButton('ending'):''});
}
function render(){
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
 const entering=voiceSeen.route!==route;sound.setScene(route.startsWith('lesson/')?'lesson':route);app.innerHTML=header()+(route==='home'?home():route==='map'?mapPage():route==='final'?finalPage():route==='result'?resultPage():lessonPage(Number(route.split('/')[1])))+adminDock()+(route==='home'?'':`<footer class="statusbar"><span id="audio-status" role="status">${esc(soundText||'소리 준비됨')}</span><span id="save-status" role="status">${esc(studentState?'교사용 시연 · 학생 기록에 저장하지 않음':warning||'이 브라우저에 자동 저장 중')}</span></footer>`)+`${warning?`<div class="save-warning" role="alert">${esc(warning)}</div>`:''}`;if(route.startsWith('lesson/')){syncLessonCue();const n=Number(route.split('/')[1]);if(entering&&lessons[n].base===8&&!state.evidence[n])whenActive(wait=>voice.say('reader-complaint',wait||700));fitExperiment();fitObserver??=new ResizeObserver(fitExperiment);fitObserver.disconnect();fitObserver.observe(app.querySelector('.experiment-board'));}if(route==='map')openMap();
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
function openMap(){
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
   map=world.mountMap(canvas,state,enterMapStage,{clearStage,onMapHit:patch=>{const before=state.mapHits;state.mapHits={...before,...patch};save();awardRewardCards(before,state.mapHits);},encounterHold:rewardCardHold,encounterTone:(kind,hits)=>void(kind==='perfect'?sound.layer('perfect'):sound.effect(kind==='hit'?`hit${hits}`:kind==='contact'?'bump':kind==='victory'?'exit':kind)),mapEffect:name=>void sound.layer(name),onView:syncMapView,onTravel:syncMapTravel,onLoad:()=>{if(current()){mapFailed=false;status.hidden=true;}},onError:()=>fail(),onStep:()=>void sound.step(),residentLine:n=>stages[n].restored,onResidentNear:n=>voice.say(`restored-${n+1}`,300),villainVoice:text=>{const id=voiceFor(text);if(id)voice.say(id);},residentLabel:n=>stages[n].name+' 주민과 대화하기',onTalk:residentDialogue});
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
function navigate(next){soundProblem='';sound.lastExperiment=null;voice.stop();stopExperiment();cancelAdvance();inputLockedUntil=Date.now()+300;if(!canRoute(state,next))next='map';if(next!==route)trail.push(route);const lesson=lessonFromRoute(state,next);if(lesson!==null)state.resumeLesson=lesson;else if(next==='map'&&state.evidence[state.resumeLesson])state.resumeLesson=null;route=next;feedback=null;lastObject='';clearTimeout(liveTimer);playingUntil=0;sound.stop();closeModal(false);save();render();void sound.effect('tap');window.scrollTo(0,0);document.querySelector('main h1')?.setAttribute('tabindex','-1');document.querySelector('main h1')?.focus({preventScroll:true});syncHistory();}
function syncAudioNotice(){const notice=app.querySelector('.experiment-audio-notice');if(!notice)return;notice.hidden=!soundProblem;notice.querySelector('p').textContent=soundProblem;notice.querySelector('[data-action="audio-retry"]').disabled=!sound.lastExperiment;fitExperiment();}
sound.onStatus=text=>{soundText=text;const el=document.querySelector('#audio-status');if(el)el.textContent=text;if(/못했어|녹음 대신/.test(text))soundProblem=text+' · 다시 듣거나 그림과 글로 계속해도 돼.';else if(/^(소리|신호) 재생 중/.test(text))soundProblem='';syncAudioNotice();};
function updateView(){const focus=document.activeElement,id=focus?.id;const action=focus?.dataset?.action,key=['tool','length','medium','slot','choice','case','solution','field','value','question','step'].map(k=>focus?.dataset?.[k]?`[data-${k}="${focus.dataset[k]}"]`:'').join('');render();if(id||action)app.querySelector(id?`#${CSS.escape(id)}`:`[data-action="${action}"]${key}`)?.focus({preventScroll:true});}
function showFeedback(text,kind='hint'){feedback={text,kind};if(kind==='error')void sound.effect('retry',{polite:true});updateView();}
function openModal(content,label,footer=button('닫기','close','','btn primary'),kind='standard'){const hadPreview=Boolean(previewVisual);stopExperiment();if(hadPreview)render();cancelAdvance();if(!modalRoot.querySelector('dialog'))returnFocus=document.activeElement;modalRoot.innerHTML=`<dialog class="modal-${kind}" aria-label="${label}"><div class="modal-heading"><h2>${label}</h2>${kind==='settings'?'':button(icon('close'),'close','aria-label="닫기"','icon-btn')}</div><div class="modal-body">${content}</div><div class="modal-footer${kind==='settings'?' science-settings-footer':''}">${footer}</div></dialog>`;const dialog=modalRoot.querySelector('dialog');dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal();});dialog.addEventListener('click',e=>{if(e.target===dialog&&kind!=='settings'){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});map?.pause(true);if(kind!=='concept'&&kind!=='film')void sound.effect(kind==='discovery'?'success':'open');dialog.showModal();(dialog.querySelector('.modal-heading button')||dialog.querySelector('.modal-footer [data-action="close"]'))?.focus({preventScroll:true});}
// Story films (2026-11-21): full-screen like 1~8. The opening plays once on the first start (and from "도시 이야기 보기");
// the finale plays when the core is restored (and from "엔딩 다시 보기"). Captions, Pio's recorded lines and the theme music
// are inside the films, so the separate voice chains do not play. Voice or all sound off mutes the film (captions stay)
// and the background music keeps playing; with sound on the theme waits until the film stops. The same lines stay in
// the dialog for screen readers, and show on screen if the film cannot load.
const INTRO_SEEN='ullim-intro-seen';
function introSeen(){try{return localStorage.getItem(INTRO_SEEN)==='1';}catch{return false;}}
function openFilm(film,id,label,lines,footer,onEnd){
 const quiet=state.settings.muted||!state.settings.voice;
 openModal(`<div class="film-stage"><video id="${id}" playsinline preload="auto" poster="/${film.poster}" ${quiet?'muted':''} aria-label="${label} · ${film.seconds}초 영상, 자막 포함"><source src="/${film.src}" type="video/mp4"></video><div class="film-transcript sr-only"><p class="intro-fallback" role="status" hidden>영상을 불러오지 못했어. 이야기 글을 읽어 줘.</p><span class="npc-scene-name">울림새 삐오</span>${lines.map(l=>`<p>${esc(voiceLines[l].text)}</p>`).join('')}</div></div>`,label,footer,'film');
 voice.stop();
 const video=modalRoot.querySelector(`#${id}`);if(!video)return;
 video.addEventListener('playing',()=>{if(!video.muted)sound.holdBgm(film.seconds+2);});
 video.addEventListener('pause',()=>sound.releaseBgm());
 video.addEventListener('ended',()=>{sound.releaseBgm();if(video.isConnected)onEnd();});
 video.querySelector('source').addEventListener('error',()=>{const t=modalRoot.querySelector('.film-transcript');t?.classList.remove('sr-only');t?.querySelector('.intro-fallback')?.removeAttribute('hidden');video.hidden=true;sound.releaseBgm();});
 if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)void video.play().catch(()=>{});else video.controls=true;
}
function openIntro(next){try{localStorage.setItem(INTRO_SEEN,'1');}catch{}openFilm(introFilm,'intro-video','울림도시 이야기',['guide-1','story-1','story-2','title-bubble'],button(`건너뛰기 ${icon('arrow')}`,'goto',`data-route="${next}"`,'btn primary film-skip'),()=>navigate(next));}
function openFinale(){openFilm(finaleFilm,'finale-video','울림도시가 다시 깨어났어',['final-title','final-core','ending-1','ending-2','finale-thanks'],button(`인증서 보기 ${icon('arrow')}`,'close','','btn primary film-skip'),()=>closeModal());}
function closeModal(focus=true){voice.stop();modalRoot.querySelector('video')?.pause();sound.setScene(route.startsWith('lesson/')?'lesson':route);modalRoot.querySelector('dialog')?.close();modalRoot.innerHTML='';map?.pause(false);if(focus&&returnFocus?.isConnected)returnFocus.focus();}
function showSettings(){const paragraphs=items=>items.map(x=>`<p>${esc(x)}</p>`).join('');const toggle=(label,key,action='sound-setting')=>`<div class="setting-row"><b>${label}</b><button class="switch ${state.settings[key]?'on':''}" role="switch" aria-checked="${state.settings[key]}" aria-label="${label}" data-action="${action}" data-key="${key}"><span></span></button></div>`;openModal(`<div data-science-settings class="science-settings-body"><div class="science-settings-audio">${toggle('배경 음악','bgm')}<div class="setting-row"><label for="bgm-volume">배경 음악 크기 <output id="bgm-value">${state.settings.bgmVolume}</output></label><input id="bgm-volume" type="range" min="0" max="100" step="5" value="${state.settings.bgmVolume}" ${state.settings.bgm?'':'disabled'}></div>${toggle('효과음','sfx')}<div class="setting-row"><label for="sfx-volume">효과음 크기 <output id="sfx-value">${state.settings.sfxVolume}</output></label><input id="sfx-volume" type="range" min="0" max="100" step="5" value="${state.settings.sfxVolume}" ${state.settings.sfx?'':'disabled'}></div>${toggle('실험 소리','experiments')}${toggle('목소리','voice')}</div><div class="settings-shortcuts science-settings-actions">${button('이 탐험을 하는 이유 다시 보기','story','','btn secondary settings-story')}<div class="settings-voice science-settings-full">${button('안내 목소리 듣기','guide-voice','aria-haspopup="dialog"','btn secondary')}<small>AI 생성 음성</small></div><p class="settings-progress">지금 기록 · 증거 ${evidenceCount(state)} / ${LESSON_COUNT} · 복구 배지 ${stages.filter((_,i)=>stageDone(state,i)).length} / 5</p>${state.restored?button('엔딩 다시 보기','ending','','btn quiet')+button('인증서 받기','certificate','','btn quiet'):''}</div><details><summary>앱 정보 · 배움과 보상</summary><p><b>탐험 목적</b> ${copy.purpose}</p><p><b>미션 보상</b> ${copy.reward}</p><p><b>남는 배움</b> ${copy.learning}</p><p>울림도시 대작전 v${APP_VERSION} · ${copy.signature}</p></details><details><summary>학생용 가이드</summary>${paragraphs([...copy.student,'방해 스피커 악당이 가까이 있을 때 원형 버튼이나 스페이스바로 공격해요.'])}</details><details><summary>교사용 가이드</summary>${paragraphs(copy.teacher)}<details><summary>성취기준</summary><p>${copy.curriculumIntro}</p>${paragraphs(copy.standards)}</details><details><summary>교사용 도구</summary>${toggle('실험 자동재생 허용','allowAutoplay','allow-autoplay')}<p>허용하면 이 브라우저의 활동 화면에 자동재생 버튼이 보여요.</p><p>버튼 하나로 모든 활동과 마무리를 열어요. 시연 중 조작·정답·완료 기록은 학생 기록에 저장하지 않아요.</p><p>열린 동안 화면 왼쪽 아래 ← → 버튼(키보드 방향키)으로 활동을 하나씩 넘기고, 오른쪽 아래 ‘다음 스테이지’로 다음 시설까지 바로 건너뛸 수 있어요.</p>${button(state.settings.admin?'모두 열림 · 다시 누르면 닫기':'모든 단계 한 번에 열기','admin',`aria-pressed="${state.settings.admin}"`,'btn secondary wide')}<p>수업 시연용이에요. 다시 누르거나 새로고침하면 학생의 원래 진행으로 돌아가요.</p></details></details><details><summary>이미지·소리·저작권 고지</summary>${paragraphs(copy.credits)}<details><summary>자료 출처 모아 보기</summary>${paragraphs(copy.sources)}</details>${paragraphs(copy.copyright)}</details></div>`,'설정',`${button('탐험 기록 초기화','reset-confirm','','btn danger')}${button('닫기','close','','btn primary')}`,'settings');}
function notebook(stage=route.startsWith('lesson/')?lessons[Number(route.split('/')[1])].stage:notebookStage){
 notebookStage=stage;
 openModal(`<nav class="notebook-tabs" aria-label="시설별 증거">${stages.map((s,n)=>button(s.short,'notebook-stage',`data-stage="${n}" aria-pressed="${stage===n}"`,`chapter ${stage===n?'current':''}`)).join('')}</nav><div class="notebook-summary"><span>전체 증거 ${evidenceCount(state)} / ${LESSON_COUNT}</span>${button('나의 성취 기록','record','','btn quiet record-open')}${button(`${icon('play')} 16초 개념 영상`,'concept',`data-stage="${stage}"`,'btn quiet')}</div><div class="evidence-list">${stageLessons(stage).map(i=>{const l=lessons[i];return `<article class="${state.evidence[i]?'collected':''}"><span class="evidence-number">${state.evidence[i]?icon('check'):i%4+1}</span><div><h3>${l.phase} · ${l.title}</h3>${state.evidence[i]?`<p>${emphasize(state.evidence[i].summary,conceptTerms[l.stage])}</p>`:''}</div>${button(state.evidence[i]?'다시 실험':'실험하기','goto',`data-route="lesson/${i}" ${canLesson(state,i)?'':'disabled'}`,'btn quiet')}</article>`;}).join('')}</div>`,'내 증거 노트',button('닫기','close','','btn primary'),'notebook');
}

function completion(i){
 if(!evidenceMatches(state,i))return;
 if(i%4===3&&stageDone(state,lessons[i].stage)){
  showConcept(lessons[i].stage,i===LESSON_COUNT-1?'final':`lesson/${i+1}`,true);
 }else navigate(`lesson/${i+1}`);
}
function showConcept(stage,next=null,reward=false){
 const c=concepts[stage];if(!c)return;
 sound.stop();sound.setScene('concept');
 const footer=next?button(`${next==='final'?'마지막 코어 복구로':next.startsWith('lesson/')?'다음 시설로':'복구한 마을로'} ${icon('arrow')}`,'goto',`data-route="${next}"`,'btn primary'):button(route==='result'?'인증서로 돌아가기':'활동으로 돌아가기','close','','btn primary');
 openModal(`${reward?`<div class="concept-reward">${art(badgeArt[stage],'','badge-art reward-badge')}<span>${achievements[stage].name} 배지 획득!</span><b>${stages[stage].restored}</b></div>`:''}${conceptView(stage,{compact:reward})}${reward?`<p class="learning-bridge">${emphasize(stages[stage].nextInquiry,conceptTerms[stage])}</p>`:''}`,`${reward?'시설 복구! · ':''}${c.title}`,`${button('처음부터 보기','replay-concept','','btn quiet')}${footer}`,'concept');
 const video=modalRoot.querySelector('video');video.muted=state.settings.muted||!state.settings.sfx;video.volume=c.volume??1;video.dataset.volume=String(c.volume??1);
 // Full-screen film (2026-11-18): the sentences are burned into the picture, so while it really plays the side panel
 // and native controls step aside (panel text stays for screen readers); a tap pauses and brings them back.
 const dialog=modalRoot.querySelector('dialog'),panel=modalRoot.querySelector('.concept-panel');
 panel.prepend(...modalRoot.querySelectorAll('.concept-reward'));panel.append(...modalRoot.querySelectorAll('.learning-bridge'));
 const playing=on=>{dialog.classList.toggle('concept-playing',on);video.controls=!on;};
 video.addEventListener('playing',()=>playing(true));['pause','ended','error'].forEach(t=>video.addEventListener(t,()=>playing(false)));
 video.addEventListener('click',()=>{if(!video.controls&&!video.paused)video.pause();});
 video.addEventListener('keydown',e=>{if(!video.controls&&!video.paused&&(e.key===' '||e.key==='Enter')){e.preventDefault();video.pause();}});
 // Pio reads each caption cue as it appears; the film itself keeps its own sound track.
 let spokenCue=-1;const bridge=()=>{if(reward)voice.say(`bridge-${stage+1}`,300);};
 video.addEventListener('timeupdate',()=>{const active=Math.min(3,Math.floor(video.currentTime/4));modalRoot.querySelectorAll('[data-cue]').forEach(el=>el.classList.toggle('active',Number(el.dataset.cue)===active));if(!video.paused&&active!==spokenCue){spokenCue=active;voice.say(`concept-${c.id}-${active+1}`);}});
 video.addEventListener('pause',()=>{spokenCue=-1;if(!video.ended)voice.stop();});
 video.addEventListener('ended',()=>{void sound.effect('badge');modalRoot.querySelector('.modal-footer .primary')?.classList.add('ready-action');bridge();});
 const failed=()=>{modalRoot.querySelector('.concept-fallback').hidden=false;modalRoot.querySelector('.concept-transcript').open=true;};
 video.addEventListener('error',failed);video.querySelector('source').addEventListener('error',failed);
 if(reward&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)void video.play().catch(bridge);else bridge();
}

modalRoot.addEventListener('input',e=>{if(e.target.id==='bgm-volume'){state.settings.bgmVolume=Number(e.target.value);configureSound();save();modalRoot.querySelector('#bgm-value').textContent=e.target.value;}if(e.target.id==='sfx-volume'){state.settings.sfxVolume=Number(e.target.value);configureSound();save();modalRoot.querySelector('#sfx-value').textContent=e.target.value;}});

app.addEventListener('input',e=>{
 const param=e.target.dataset.challengeParam;if(!param)return;
 const value=Number(e.target.value),out=app.querySelector(`[data-param-output="${param}"]`);
 if(out)out.textContent=param==='length'?`${value} cm`:['music','announcement'].includes(param)?['끔','작게','보통','크게'][value]:['','약하게','보통','세게'][value];
 const length=Number(app.querySelector('[data-challenge-param="length"]')?.value)||12,force=Number(app.querySelector('[data-challenge-param="force"]')?.value)||1;
 const scope=app.querySelector('.challenge-live-wave');if(scope)scope.innerHTML=liveWave(force/3,param==='length'||app.querySelector('#mix-length')?(length===6?9:length===12?6:3):5);const device=app.querySelector('.mix-device');if(device&&param==='length')device.innerHTML=rulerKey(length);
});
app.addEventListener('change',e=>{
 const param=e.target.dataset.challengeParam;if(!param||!route.startsWith('lesson/'))return;
 const i=Number(route.split('/')[1]);if(Date.now()<inputLockedUntil){updateView();return;}runTrial(i,param,{value:e.target.value,round:e.target.dataset.round});finishInteraction(i);app.querySelector(`[data-challenge-param="${param}"]`)?.focus({preventScroll:true});
});
app.addEventListener('input',e=>{if(e.target.id==='ruler-length'){const n=Number(route.split('/')[1]),value=Number(e.target.value);setWork(n,{length:value});document.querySelector('#ruler-value').textContent=`${value} cm`;e.target.setAttribute('aria-valuetext',`${value} 센티미터`);const ruler=document.querySelector('.illustrated-bench .illustrated-ruler');ruler.style.setProperty('--free',value/18);ruler.setAttribute('aria-label',`같은 자에서 떨리는 길이 ${value} 센티미터`);document.querySelector('#ruler-scope').innerHTML=liveWave(.65,value===6?9:value===12?6:3);return;}if(e.target.id==='force'){const n=Number(route.split('/')[1]);setWork(n,{force:Number(e.target.value)});const text=['','약하게','보통','세게'][Number(e.target.value)];document.querySelector('#force-value').textContent=text;e.target.setAttribute('aria-valuetext',text);const scope=document.querySelector('#force-scope');if(scope)scope.innerHTML=liveWave(Number(e.target.value)/3,5);feedback=null;syncLessonCue();}});
app.addEventListener('change',e=>{
 if(e.target.id!=='ruler-length'||!route.startsWith('lesson/'))return;
 const i=Number(route.split('/')[1]),w=work(i),length=Number(e.target.value);
 heldByLock(i,'ruler-length');
 w.length=length;w.lengths=[...new Set([...arr(w.lengths),length])];
 sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5});finishInteraction(i);
 app.querySelector('#ruler-length')?.focus({preventScroll:true});
});
async function handleClick(e){void sound.unlock();const b=e.target.closest('button[data-action],[role="button"][data-action]');if(!b||b.disabled)return;const a=b.dataset.action,i=route.startsWith('lesson/')?Number(route.split('/')[1]):-1,w=i>=0?work(i):{};
  if(a==='voice-replay'){const id=b.dataset.voice;voice.say(voiceChains[id]||voiceCue(id,Boolean(app.querySelector('.challenge-complete'))));return;}
  voice.stop();
  if(e.detail>1&&['continue','goto','restore'].includes(a))return;
  if(a==='auto-play'){
   if(!state.settings.allowAutoplay||i<0||!experimentPlayer)return;
   const ps=(experimentPlayer?.status()||idlePlayer);
   if(ps.playing){experimentPlayer.pause();sound.stop();clearTimeout(liveTimer);playingUntil=0;updateView();return;}
   if(ps.state==='paused'){const step=currentExperimentStep,context=`${route}|${autoSession}`;experimentPlayer.start();if(step)void performExperimentStep(step,{isCurrent:()=>(experimentPlayer?.status()||idlePlayer).playing&&context===`${route}|${autoSession}`});return;}
   if(lessons[i].challenge==='rhythm'&&w.challenge)w.challenge.sounding=false;previewVisual=null;if(!evidenceMatches(state,i))noteHelp(state,i,3,false);experimentPlayer.start(experimentPlan(i,w,state.evidence));return;
  }
  if(a==='auto-stop'&&state.settings.allowAutoplay){stopExperiment();clearTimeout(liveTimer);playingUntil=0;updateView();return;}
  if(!e.auto){if(b.closest('.experiment-board')&&handOffExperiment(b))return;const hadPreview=Boolean(previewVisual);stopExperiment();if(hadPreview){render();app.querySelector(`[data-action="${a}"]`)?.focus({preventScroll:true});}}
  if(a==='run-stage-open'){classicRun=false;render();return;}
  if(a==='activity-tools')return openModal(`<div class="activity-menu"><p class="activity-inquiry">${esc(lessons[i].inquiry)}</p>${button(`${icon('book')} 내 증거 노트`,'notebook','','btn secondary')}${button(`${icon('play')} 개념 영상`,'concept',`data-stage="${lessons[i].stage}"`,'btn secondary')}${button(`${icon('map')} 지도 보기`,'goto','data-route="map"','btn quiet')}${adminDock(true)}</div>`,'노트와 개념 영상','','activity');
  if(a==='home')return navigate('home');
  if(a==='start'&&hasSave()){openModal(`<p>${copy.reset}</p>`,'기존 탐구 기록을 지우고 새로 시작할까요?',`${button('취소','close','','btn secondary')}${button('기록 지우고 시작','new-start','','btn danger')}`);modalRoot.querySelector('.modal-footer [data-action="close"]')?.focus();return;}
  if(a==='start'&&state.resumeLesson===null&&!Object.keys(state.work).length&&!introSeen())return openIntro('map');
  if(a==='start')return navigate(canLesson(state,state.resumeLesson)?`lesson/${state.resumeLesson}`:'map');
  if(a==='resume')return hasSave()?navigate(canLesson(state,state.resumeLesson)?`lesson/${state.resumeLesson}`:'map'):undefined;
  if(a==='goto')return navigate(b.dataset.route);
  if(a==='back'){const target=trail.pop()||(i>0&&i%4>0?`lesson/${i-1}`:route==='home'?'home':'map');const previous=trail;trail=[];navigate(target);trail=previous;return;}
  if(a==='close')return closeModal();
  if(a==='settings')return showSettings();
  if(a==='notebook')return notebook(b.dataset.stage===undefined?undefined:Number(b.dataset.stage));
  if(a==='notebook-stage')return notebook(Number(b.dataset.stage));
  if(a==='record')return openModal(recordView(state),'나의 성취 기록',button('선생님용 인쇄','record-print','','btn secondary')+button('닫기','close','','btn primary'),'record');
  if(a==='record-print'){
   // Printed from its own document, so the certificate's print rules (A4 landscape, hidden body) never apply to it.
   document.querySelectorAll('.record-print-frame').forEach(frame=>frame.remove());
   const frame=document.createElement('iframe');frame.className='record-print-frame';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
   frame.srcdoc=recordPrintDocument(state,location.origin,new Date().toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}));
   frame.addEventListener('load',()=>{frame.contentWindow.addEventListener('afterprint',()=>frame.remove());frame.contentWindow.print();});
   document.body.append(frame);return;
  }
  if(a==='concept')return showConcept(Number(b.dataset.stage));
  if(a==='replay-concept'){const video=modalRoot.querySelector('video');if(video){video.currentTime=0;void video.play().catch(()=>{});}return;}
  if(a==='final-step'){cancelAdvance();finalStep=Math.min(4,Math.max(0,Number(b.dataset.step)));feedback=null;updateView();return;}
  if(a==='mute'){const allOff=!state.settings.bgm&&!state.settings.sfx&&!state.settings.experiments&&!state.settings.voice;if(allOff){state.settings.bgm=true;state.settings.sfx=true;state.settings.experiments=true;state.settings.voice=true;state.settings.muted=false;}else state.settings.muted=!state.settings.muted;configureSound();playingUntil=0;clearTimeout(liveTimer);save();updateView();return;}
  if(a==='admin'){
   if(!studentState){save();studentState=state;state=structuredClone(state);state.settings.admin=true;}
   else{state=studentState;studentState=null;route=state.lastRoute;}
   trail=[];feedback=null;finalReview=null;if(!canRoute(state,route))route='map';
   sound.stop();playingUntil=0;clearTimeout(liveTimer);configureSound();render();showSettings();return;
  }
  if(a==='reset-confirm'){openModal(`<p>${studentState?'시연 기록만 새로 시작할까? 학생 기록은 그대로야.':'현재 기록을 브라우저에 백업한 뒤 처음부터 시작할까?'}</p><p>${copy.reset}</p>`,'탐험 기록을 초기화할까요?',`${button('취소','close','','btn secondary')}${button('기록 지우기','reset','','btn danger')}`);modalRoot.querySelector('.modal-footer [data-action="close"]')?.focus();return;}
  if(a==='reset'||a==='new-start'){
   if(!studentState&&!persistence.backup()){closeModal();warning='원본 기록을 안전하게 보관하지 못해 초기화하지 않았어.';render();return;}
   const settings={...state.settings};state=freshState();for(const key of ['allowAutoplay','muted','bgm','sfx','experiments','voice','bgmVolume','sfxVolume'])state.settings[key]=settings[key];state.settings.admin=Boolean(studentState);
   warning=loaded.blocked?loaded.warning:'';trail=[];finalReview=null;configureSound();navigate('home');trail=[];render();if(a==='new-start')openIntro('map');return;
  }
  if(a==='reload-screen')return location.reload();
  if(a==='retry-map'&&route==='map'&&mapFailed){if(mapModuleFailed)return location.reload();return render();}
  if(a==='map-direct'&&route==='map'&&mapFailed)return enterMapStage(Number(b.dataset.stage));
  if(a==='map-view'){map?.browse(mapView===b.dataset.view?'follow':b.dataset.view);return;}
  if(a==='travel'){const n=Number(b.dataset.stage);if(b.getAttribute('aria-disabled')==='true')return lockedNote(n);if(mapFailed)return enterMapStage(n);if(map)map.walk(n);else{pendingMapTravel=n;syncMapTravel(n);}return;}
  if(a==='allow-autoplay'){
   const record=studentState??state;
   const allowed=!record.settings.allowAutoplay;
   record.settings.allowAutoplay=state.settings.allowAutoplay=allowed;
   saveRecord(record);render();returnFocus=app.querySelector('[data-action="settings"]');
   b.classList.toggle('on',allowed);b.setAttribute('aria-checked',String(allowed));return;
  }
  if(a==='sound-setting'){const key=b.dataset.key;if(['bgm','sfx','experiments','voice'].includes(key)){state.settings[key]=!state.settings[key];configureSound();save();syncMuteButton();showSettings();}return;}
  if(a==='story')return openIntro('map');
  if(a==='guide-voice'){closeModal(false);disposeNpc?.();disposeNpc=openNpcScene({name:'울림새 삐오',portrait:'/image/generated/dialogue/pio.webp',src:'./media/audio/voices/el-welcome.mp3',text:'소리 탐험을 시작해 볼까? 소리가 날 때 물체가 어떻게 떨리는지 관찰하고, 소리의 크기와 높낮이를 직접 비교해 보자.',trigger:app.querySelector('[data-action="settings"]'),enabled:voiceOn,quiet:value=>{if(value)voice.stop();sound.setQuiet(value)}});return;}
  if(a==='ending'){if(!state.restored)return;navigate('result');return openFinale();}
  if(a==='certificate')return state.restored?navigate('result'):undefined;
  if(a==='guide'){
   void sound.effect('hint');
   if(i>=0){hintLevels[i]=Math.min(2,(hintLevels[i]||0)+1);if(!evidenceMatches(state,i)){noteHelp(state,i,hintLevels[i],false);save();}feedback=null;updateView();return;}
   openModal(`${pioPortrait()}<div class="story-card"><p>${voiceLines[voiceChains.guide[0]].text}</p>${voiceChains.guide.slice(1).map(id=>`<p>${voiceLines[id].text}</p>`).join('')}</div>`,'울림새 삐오',voiceButton('guide','삐오 목소리 다시 듣기',true)+button('닫기','close','','btn primary'),'npc');modalRoot.querySelector('dialog').dataset.voiceLines=voiceChains.guide.join(',');voice.say(voiceChains.guide,200);return;
  }
  if(a==='print')return window.print();
  if(a==='cert-png'){
    if(!state.restored||evidenceCount(state)!==LESSON_COUNT||studentState)return;
    const paper=app.querySelector('.cert-paper'),message=app.querySelector('.cert-error');
    if(!paper||b.disabled)return;
    b.disabled=true;if(message)message.textContent='';
    saveCertificatePng(paper,'소리-탐험가-인증서.png').catch(()=>{if(message)message.textContent='PNG를 저장하지 못했어. 다시 눌러 줘.';}).finally(()=>{b.disabled=false;});
    return;
  }
  if(a==='final-choice')void sound.effect('tap');
  if(a==='final-choice'){
   cancelAdvance();const question=Number(b.dataset.question);
   state.finalAnswers[question]=Number(b.dataset.choice);feedback=finalReview?{kind:'hint',text:'다시 확인하기를 눌러 줘.'}:null;save();updateView();
   if(finalReview)return;
   if(question<4)advanceTimer=setTimeout(()=>{if(route==='final'&&finalStep===question){finalStep=question+1;updateView();app.querySelector('.final-task h2')?.setAttribute('tabindex','-1');app.querySelector('.final-task h2')?.focus({preventScroll:true});}},600);
   else app.querySelector('[data-action="restore"]')?.focus({preventScroll:true});
   return;
  }
  if(a==='restore'){const result=checkFinal(state);finalReview=result;if(!result.ok){cancelAdvance();finalStep=result.wrong[0];return showFeedback('표시된 원리를 다시 살펴봐.','error');}if(!result.eligible)return showFeedback('미리보기의 선택은 모두 맞았어! 정식 복구와 인증서를 받으려면 학습 증거 20개를 모아 줘.','hint');state.restored=true;state.completedAt=new Date().toISOString();save();navigate('result');openFinale();void sound.effect('badge');return;}
  if(i<0)return;
  if(a==='audio-retry'){void sound.replay();return;}
  if(a==='audio-dismiss'){soundProblem='';syncAudioNotice();return;}
  if(a==='continue')return completion(i);
  if(Date.now()<inputLockedUntil&&!e.auto)return;
  hintLevels[i]=0;
  feedback=null;
  if(heldByLock(i,a,e.auto)){updateView();return;}
  if(a==='look'){finishInteraction(i);return;}
  if(a==='strike')strikeAndCapture(w,Number(b.dataset.value)||1);
  if(a==='pluck'){const length=w.length||18;w.lengths=[...new Set([...arr(w.lengths),length])];sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5});}
  if(a.startsWith('challenge-')){
   const solved=w.challenge?.proof?.length||0;runTrial(i,a.slice(10),b.dataset);
   // A tap that solves a round lets go of the button: its focus ring would sit on the same choice in the next round.
   // A keyboard press (detail 0) keeps its place.
   if(e.detail>0&&(w.challenge?.proof?.length||0)>solved)document.activeElement?.blur();
   finishInteraction(i);return;
  }
  if(a==='choice'){w.choice=Number(b.dataset.choice);const result=checkLesson(state,i);if(!result.ok){misses[i]=(misses[i]||0)+1;missed(i,misses[i],a);feedback={kind:'hint',text:wrongStep(i,misses[i])||result.message};}}
  if(a==='predict'&&!arr(w.seen).length&&lessons[i].predict?.choices[Number(b.dataset.choice)]){w.predict=Number(b.dataset.choice);if(lessons[i].base)feedback={kind:'hint',text:`내 예측: ${lessons[i].predict.choices[w.predict]} 이제 직접 해 보고 확인하자.`};}
  if(a==='reason'){w.reason=b.dataset.reason;if(!reasonFits(w))missed(i,1,a);if(!reasonFits(w))feedback={kind:'hint',text:checkLesson(state,i).message};}
  if(a==='instrument'){const t=instruments.find(t=>t.id===b.dataset.tool);w.seen=[...new Set([...arr(w.seen),t.id])];lastObject=t.id;playVisualFor(1700);sound.play({frequency:t.frequency,kind:t.id,duration:1.7});}
  if(a==='fork-start'){w.started=true;playVisualFor(4000);sound.play({frequency:520,duration:4,kind:'fork'});}
  if(a==='fork-stop'){if(playingUntil<=Date.now())return;w.stopped=true;playingUntil=0;clearTimeout(liveTimer);sound.stop();}
  if(a==='hit')strikeAndCapture(w,w.force||1);
  if(a==='capture'){const force=w.force||1;w[b.dataset.slot]=force;playVisualFor(1000,force);sound.play({kind:'drum',frequency:150,level:force/3,duration:1});}
  if(a==='sample-play'){const pair=state.evidence[legacyIndex(2)]?.observation;if(!pair)return;const pairKey=`${pair.a},${pair.b}`;if(w.pairKey!==pairKey){w.heardA=false;w.heardB=false;}w.pairKey=pairKey;w[b.dataset.slot==='a'?'heardA':'heardB']=true;sound.play({kind:'drum',frequency:150,level:pair[b.dataset.slot]/3,duration:1});}
  if(a==='length'){const length=Number(b.dataset.length);w.length=length;w.lengths=[...new Set([...arr(w.lengths),length])];sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5});}
  if(a==='target'){w.targetHeard=true;sound.sequence(legacyPitchTarget.map(value=>({frequency:lengths.find(l=>l.value===value).frequency,level:.5})));}
  if(a==='note'){const length=Number(b.dataset.length);sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5,duration:.45});if(!w.targetHeard)feedback={kind:'hint',text:'먼저 목표 신호를 들어 봐.'};else{w.pattern=arr(w.pattern).length>=3?[length]:[...arr(w.pattern),length];const result=checkLesson(state,i);if(w.pattern.length===3&&!result.ok){noteHelp(state,i,1);feedback={kind:'hint',text:result.message};}}}
  if(a==='pattern-reset'){w.pattern=[];sound.stop();}
  if(a==='medium'){const m=media.find(m=>m.id===b.dataset.medium);w.media=[...new Set([...arr(w.media),m.id])];sound.play({...transferSound(m.id,.5),duration:1.2});}
  if(a==='case'){w.currentCase=Number(b.dataset.case);w.caseChoice=null;sound.stop();}
  if(a==='case-choice')w.caseChoice=b.dataset.medium;
  if(a==='case-choice'){const k=w.currentCase||0;if(w.caseChoice===transferCases[k].answer){w.verified={...w.verified,[k]:w.caseChoice};sound.play(transferCases[k].sound?{kind:transferCases[k].sound,level:.4,duration:1.5}:transferSound(w.caseChoice));feedback={kind:'success',text:`맞아! ${media.find(m=>m.id===w.caseChoice).label}${w.caseChoice==='water'?'을':'를'} 통해 전달됐어. ${transferCases[k].why}`};delete caseTries[`${i}:${k}`];const next=transferCases.findIndex((_,n)=>!w.verified[n]);if(next>=0){w.currentCase=next;w.caseChoice=null;inputLockedUntil=Date.now()+500;}}else{if(w.caseChoice)void sound.effect('retry',{polite:true});const tries=caseTry(i,k);tries.miss++;missed(i,tries.miss,a);tries.tried=[...new Set([...tries.tried,w.caseChoice])];feedback={kind:'error',text:[mediumMiss[w.caseChoice]||'소리를 내는 물체와 듣는 곳 사이를 다시 살펴봐. 다른 물질을 눌러 다시 확인해 봐.','그림에서 소리가 난 곳과 들은 곳을 손가락으로 이어 봐. 그 사이를 채우고 있는 것은 무엇일까?','지금까지 고른 것은 흐리게 해 뒀어. 남은 것 가운데에서 골라 봐.'][Math.min(3,tries.miss)-1]};}}
  if(a==='noise-scene'){w.heard=true;sound.sequence([0,1,2].map(()=>({kind:'drum',frequency:150,level:.85})));}
  if(a==='diagnostic'){w[b.dataset.field]=b.dataset.value;if(diagnosisFields.find(f=>f.key===b.dataset.field)?.answer!==b.dataset.value)missed(i,1,a);}
  if(a==='solution'){const id=b.dataset.solution;w.solutions=arr(w.solutions).includes(id)?w.solutions.filter(x=>x!==id):[...arr(w.solutions),id];feedback={kind:'hint',text:w.solutions.includes(id)?`「${solutions.find(s=>s.id===id).label}」 도구를 썼어. ‘적용 후 듣기’를 눌러 달라진 점을 들어 봐.`:w.solutions.length?'도구 하나를 뺐어. ‘적용 후 듣기’를 눌러 다시 들어 봐.':'도구를 모두 뺐어. 쓸 도구를 골라 봐.'};w.after=false;sound.stop();void sound.effect('drop');}
  if(a==='noise-before'){w.before=true;sound.sequence([0,1,2].map(()=>({kind:'drum',frequency:150,level:.85})));}
  if(a==='noise-after'){if(!arr(w.solutions).length)return showFeedback('해결책을 하나 이상 적용한 다음 들어 봐.','error');w.after=true;w.afterKey=w.solutions.slice().sort().join(',');if(w.solutions.includes('time')){sound.stop();feedback={kind:'success',text:'지금은 독서 시간이어서 조용해. 북 연습은 독서가 끝난 뒤에 해.'};}else sound.sequence([0,1,2].map(()=>({kind:'drum',frequency:150,level:noiseLevel(w)})));}
  if(a==='submit'){const wasDone=stageDone(state,i),result=recordEvidence(state,i);save();if(result.ok){if(!wasDone&&stageDone(state,i)&&!state.settings.admin)dialogueStage=i;feedback=null;updateView();}else showFeedback(result.message,'hint');return;}
  finishInteraction(i);
}

const manipulationOptions={
 session:()=>route.startsWith('lesson/')?{i:Number(route.split('/')[1]),round:work(Number(route.split('/')[1])).challenge?.proof?.length||0}:null,
 unlock:()=>void sound.unlock(),
 pickup:()=>void sound.effect('swipe'),
 dropped:()=>void sound.effect('slot'),
 commit:(steps,session)=>{
  if(!route.startsWith('lesson/')||Date.now()<inputLockedUntil)return;
  const i=Number(route.split('/')[1]),w=work(i);
  if(session?.i!==i)return;
  for(const step of steps){
   if(heldByLock(i,step.action))continue;
   if(step.action.startsWith('challenge-'))runTrial(i,step.action.slice(10),{value:step.value,slot:step.slot,round:session.round});
   if(step.action==='strike')strikeAndCapture(w,Number(step.value));
  }
  finishInteraction(i);
 }
};
app.addEventListener('click',handleClick);modalRoot.addEventListener('click',handleClick);
// Keyboard-only use starts the music too, and restarts it after a hidden tab. A key the browser does not count as
// a user action (Escape, Shift alone) is skipped, so audio is never opened early; the next key or click tries again.
document.addEventListener('keydown',e=>{if(!e.repeat&&navigator.userActivation?.isActive!==false)void sound.unlock();},{capture:true});
// The 'look again' picture card is not a native button, so Enter and Space press it.
app.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target instanceof Element&&e.target.matches('[role="button"][data-action]')){e.preventDefault();e.target.click();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){const hadPreview=Boolean(previewVisual);stopExperiment();cancelAdvance();modalRoot.querySelector('video')?.pause();for(const w of Object.values(state.work))if(w.challenge)w.challenge.sounding=false;sound.stop();playingUntil=0;clearTimeout(liveTimer);if(hadPreview||route.startsWith('lesson/'))render();}});
document.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||modalRoot.querySelector('dialog')||runStage)return;
 if(e.target instanceof Element&&e.target.closest('input,select,textarea,[contenteditable="true"]'))return;
 const t=state.settings.admin&&adminTargets(),next=t&&(e.key==='ArrowLeft'?t.prev:t.next);
 if(next){e.preventDefault();navigate(next);}
});
window.addEventListener('pagehide',()=>{const hadPreview=Boolean(previewVisual);stopExperiment();cancelAdvance();clearTimeout(liveTimer);playingUntil=0;for(const w of Object.values(state.work))if(w.challenge)w.challenge.sounding=false;sound.stop();map?.destroy();if(hadPreview||route.startsWith('lesson/'))render();});
render();
// Browser back stays inside the app (2026-11-21): one app history entry sits above the page's own entry.
// Back closes an open window first, otherwise goes lesson → map → home; from home the next back leaves as usual.
// The address never changes and nothing here touches the saved progress.
var skipPop=false;
const parentRoute=r=>r.startsWith('lesson/')?'map':r==='home'?null:'home';
function syncHistory(){try{const inside=route!=='home';if(inside&&!history.state?.ullim)history.pushState({ullim:1,route},'');else if(inside)history.replaceState({ullim:1,route},'');else if(history.state?.ullim){skipPop=true;history.back();}}catch{}}
addEventListener('popstate',e=>{
 if(skipPop){skipPop=false;return;}
 if(e.state?.ullim){if(e.state.route&&e.state.route!==route&&canRoute(state,e.state.route))navigate(e.state.route);return;}
 if(modalRoot.querySelector('dialog')||document.querySelector('.rc-layer')){if(modalRoot.querySelector('dialog'))closeModal();try{history.pushState({ullim:1,route},'');}catch{}return;}
 const parent=parentRoute(route);if(parent)navigate(parent);
});
syncHistory();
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
