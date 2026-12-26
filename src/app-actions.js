// Button and drag actions (moved from app.js). Writes to app.js variables go through its set object.
import { saveCertificatePng } from './certificate-png.js';
import { openNpcScene } from './npc-scene.js';
import { transferSound } from './samples.js';
import { lookKey } from './choice-lock.js';
import { readGauge } from './challenges.js';
import { swingRuler } from './ruler-swing.js';
import { lessons, media, LESSON_COUNT, lengths, instruments, legacyIndex, legacyPitchTarget, transferCases, mediumMiss, diagnosisFields, solutions, finalTasks } from './data.js';
import { canLesson, canRoute, freshState, evidenceCount, checkFinal, checkLesson, wrongStep, reasonFits, stageDone, recordEvidence, blindOrder } from './model.js';
import { voiceCue, voiceLines } from './voice.js';
import { settingsContent as copy } from './settings-content.js';
import { evidenceMatches } from './progress.js';
import { noteHelp } from './achievement.js';
import { layCard, openBoard, chooseAgain, sentences } from './my-sentence.js';
import { recordView, recordPrintDocument } from './achievement-view.js';
import { set, forgetTries, syncHistory, sound, route, work, voice, voiceChains, app, state, experimentPlayer, idlePlayer, liveTimer, playingUntil, updateView, currentExperimentStep, autoSession, performExperimentStep, previewVisual, experimentPlan, stopExperiment, handOffExperiment, render, openModal, notebook, map, navigate, modalRoot, trail, closeModal, finalStep, configureSound, save, studentState, persistence, loaded, mapFailed, mapModuleFailed, enterMapStage, mapView, lockedNote, syncMapTravel, saveRecord, disposeNpc, voiceOn, hintLevels, showFeedback, syncAudioNotice, soundProblem, inputLockedUntil, heldByLock, rushedPick, finishInteraction, strikeAndCapture, runTrial, misses, missed, playVisualFor, caseTries, caseTry, noiseLevel } from './app.js';
const focusFinal=selector=>app.querySelector('.final-task')?.querySelector(selector)?.focus({preventScroll:true});
import { button, esc, icon, voiceButton, arr } from './app-markup.js';
import { adminDock, hasSave, syncMuteButton } from './app-views.js';
import { introSeen, openIntro, showSettings, showConcept, openFinale, pioPortrait, completion } from './app-dialogs.js';

async function handleClick(e){void sound.unlock();const b=e.target.closest('button[data-action],[role="button"][data-action]');
  // A picture with data-tap passes the tap to its own control (tablet: children tap the object, not the label).
  if(!b){const p=e.target.closest('.lesson-page [data-tap]'),t=p&&(p.querySelector(p.dataset.tap)||app.querySelector(p.dataset.tap));if(t&&!t.disabled)t.click();return;}
  if(b.disabled)return;const a=b.dataset.action,i=route.startsWith('lesson/')?Number(route.split('/')[1]):-1,w=i>=0?work(i):{};
  if(a==='voice-replay'){const id=b.dataset.voice;voice.say(voiceChains[id]||id.split(' ').flatMap(line=>voiceCue(line,Boolean(app.querySelector('.challenge-complete')))));return;}
  voice.stop();
  // A double tap, or a tap landing within the 300 ms after a screen change, never moves on a second screen.
  if(!e.auto&&(e.detail>1||Date.now()<inputLockedUntil)&&['continue','goto','restore','back','home','start','resume'].includes(a))return;
  if(a==='auto-play'){
   if(!state.settings.allowAutoplay||i<0||!experimentPlayer)return;
   const ps=(experimentPlayer?.status()||idlePlayer);
   if(ps.playing){experimentPlayer.pause();sound.stop();clearTimeout(liveTimer);set.playingUntil(0);updateView();return;}
   if(ps.state==='paused'){const step=currentExperimentStep,context=`${route}|${autoSession}`;experimentPlayer.start();if(step)void performExperimentStep(step,{isCurrent:()=>(experimentPlayer?.status()||idlePlayer).playing&&context===`${route}|${autoSession}`});return;}
   if(lessons[i].challenge==='rhythm'&&w.challenge)w.challenge.sounding=false;set.previewVisual(null);if(!evidenceMatches(state,i))noteHelp(state,i,3,false);experimentPlayer.start(experimentPlan(i,w,state.evidence));return;
  }
  if(a==='auto-stop'&&state.settings.allowAutoplay){stopExperiment();clearTimeout(liveTimer);set.playingUntil(0);updateView();return;}
  if(!e.auto){if(b.closest('.experiment-board')&&handOffExperiment(b))return;const hadPreview=Boolean(previewVisual);stopExperiment();if(hadPreview){render();app.querySelector(`[data-action="${a}"]`)?.focus({preventScroll:true});}}
  if(a==='run-stage-open'){set.classicRun(false);render();return;}
  if(a==='activity-tools')return openModal(`<div class="activity-menu"><p class="activity-inquiry">${esc(lessons[i].inquiry)}</p>${button(`${icon('book')} 내 증거 노트`,'notebook','','btn secondary')}${button(`${icon('play')} 개념 영상`,'concept',`data-stage="${lessons[i].stage}"`,'btn secondary')}${button(`${icon('map')} 지도 보기`,'goto','data-route="map"','btn quiet')}${adminDock(true)}</div>`,'노트와 개념 영상','','activity');
  if(a==='home')return navigate('home');
  if(a==='start'&&hasSave()){openModal(`<p>${copy.reset}</p>`,'기존 탐구 기록을 지우고 새로 시작할까요?',`${button('취소','close','','btn secondary')}${button('기록 지우고 시작','new-start','','btn danger')}`);modalRoot.querySelector('.modal-footer [data-action="close"]')?.focus();return;}
  if(a==='start'&&state.resumeLesson===null&&!Object.keys(state.work).length&&!introSeen())return openIntro('map');
  if(a==='start')return navigate(canLesson(state,state.resumeLesson)?`lesson/${state.resumeLesson}`:'map');
  if(a==='resume')return hasSave()?navigate(canLesson(state,state.resumeLesson)?`lesson/${state.resumeLesson}`:'map'):undefined;
  if(a==='goto')return navigate(b.dataset.route);
  if(a==='back'){const target=trail.pop()||(i>0&&i%4>0?`lesson/${i-1}`:route==='home'?'home':'map');const previous=trail;set.trail([]);navigate(target);set.trail(previous);return;}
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
  if(a==='final-step'){set.finalStep(Math.min(4,Math.max(0,Number(b.dataset.step))));set.feedback(null);updateView();focusFinal('h2');return;}
  if(a==='mute'){const allOff=!state.settings.bgm&&!state.settings.sfx&&!state.settings.experiments&&!state.settings.voice;if(allOff){state.settings.bgm=true;state.settings.sfx=true;state.settings.experiments=true;state.settings.voice=true;state.settings.muted=false;}else state.settings.muted=!state.settings.muted;configureSound();set.playingUntil(0);clearTimeout(liveTimer);save();updateView();return;}
  if(a==='admin'){
   if(!studentState){save();set.studentState(state);set.state(structuredClone(state));state.settings.admin=true;}
   else{set.state(studentState);set.studentState(null);set.route(state.lastRoute);}
   forgetTries();set.trail([]);set.feedback(null);if(!canRoute(state,route))set.route('map');
   sound.stop();set.playingUntil(0);clearTimeout(liveTimer);configureSound();render();showSettings();return;
  }
  if(a==='reset-confirm'){openModal(`<p>${studentState?'시연 기록만 새로 시작할까? 학생 기록은 그대로야.':'현재 기록을 브라우저에 백업한 뒤 처음부터 시작할까?'}</p><p>${copy.reset}</p>`,'탐험 기록을 초기화할까요?',`${button('취소','close','','btn secondary')}${button('기록 지우기','reset','','btn danger')}`);modalRoot.querySelector('.modal-footer [data-action="close"]')?.focus();return;}
  if(a==='reset'||a==='new-start'){
   if(!studentState&&!persistence.backup()){closeModal();set.warning('원본 기록을 안전하게 보관하지 못해 초기화하지 않았어.');render();return;}
   const settings={...state.settings};forgetTries();set.state(freshState());for(const key of ['allowAutoplay','muted','bgm','sfx','experiments','voice','bgmVolume','sfxVolume'])state.settings[key]=settings[key];state.settings.admin=Boolean(studentState);
   set.warning(loaded.blocked?loaded.warning:'');set.trail([]);configureSound();navigate('home');set.trail([]);render();if(a==='new-start')openIntro('map');return;
  }
  if(a==='reload-screen')return location.reload();
  if(a==='retry-map'&&route==='map'&&mapFailed){if(mapModuleFailed)return location.reload();return render();}
  if(a==='map-direct'&&route==='map'&&mapFailed)return enterMapStage(Number(b.dataset.stage));
  if(a==='map-view'){map?.browse(mapView===b.dataset.view?'follow':b.dataset.view);return;}
  if(a==='travel'){const n=Number(b.dataset.stage);if(b.getAttribute('aria-disabled')==='true')return lockedNote(n);if(mapFailed)return enterMapStage(n);if(map)map.walk(n);else{set.pendingMapTravel(n);syncMapTravel(n);}return;}
  if(a==='allow-autoplay'){
   const record=studentState??state;
   const allowed=!record.settings.allowAutoplay;
   record.settings.allowAutoplay=state.settings.allowAutoplay=allowed;
   saveRecord(record);render();set.returnFocus(app.querySelector('[data-action="settings"]'));
   b.classList.toggle('on',allowed);b.setAttribute('aria-checked',String(allowed));return;
  }
  if(a==='sound-setting'){const key=b.dataset.key;if(['bgm','sfx','experiments','voice'].includes(key)){state.settings[key]=!state.settings[key];configureSound();save();syncMuteButton();showSettings();}return;}
  if(a==='story')return openIntro('map');
  if(a==='guide-voice'){closeModal(false);disposeNpc?.();set.disposeNpc(openNpcScene({name:'울림새 삐오',portrait:'/image/generated/dialogue/pio.webp',src:voiceLines.welcome.src,text:'소리 탐험을 시작해 볼까? 소리가 날 때 물체가 어떻게 떨리는지 관찰하고, 소리의 크기와 높낮이를 직접 비교해 보자.',trigger:app.querySelector('[data-action="settings"]'),enabled:voiceOn,quiet:value=>{if(value)voice.stop();sound.setQuiet(value)}}));syncHistory();return;}
  if(a==='ending'){if(!state.restored)return;navigate('result');return openFinale();}
  if(a==='certificate')return state.restored?navigate('result'):undefined;
  if(a==='guide'){
   void sound.effect('hint');
   if(i>=0){hintLevels[i]=Math.min(2,(hintLevels[i]||0)+1);if(!evidenceMatches(state,i)){noteHelp(state,i,hintLevels[i],false);save();}set.feedback(null);updateView();return;}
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
  // 2026-12-24: every question is checked the moment it is answered. A wrong pick shows the hint and closes the options
  // until the learner asks to choose again; nothing says which option is right.
  if(a==='final-choice'){
   const question=Number(b.dataset.question),task=finalTasks[question],before=state.finalAnswers[question];
   if(before!==undefined)return;
   const pick=Number(b.dataset.choice),right=pick===task.answer;
   state.finalAnswers[question]=pick;set.feedback(null);save();void sound.effect(right?'success':'retry');updateView();
   focusFinal(right?'[data-action="restore"],[data-next]':'[data-action="final-retry"]');return;
  }
  // 2026-12-26: the options open again when the evidence note of that facility is closed (app.js closeModal).
  if(a==='final-retry'){set.finalRetry(finalStep);return notebook(finalStep);}
  if(a==='restore'){const result=checkFinal(state);if(!result.ok){set.finalStep(result.wrong[0]);set.feedback(null);updateView();return;}if(!result.eligible)return showFeedback('미리보기의 선택은 모두 맞았어! 정식 복구와 인증서를 받으려면 학습 증거 20개를 모아 줘.','hint');state.restored=true;state.completedAt=new Date().toISOString();save();navigate('result');openFinale();void sound.effect('badge');return;}
  if(i<0)return;
  if(a==='audio-retry'){void sound.replay();return;}
  if(a==='audio-dismiss'){set[/꺼짐/.test(soundProblem)?'muteNoted':'failNoted'](true);set.soundProblem('');syncAudioNotice();return;}
  if(a==='continue')return completion(i);
  if(Date.now()<inputLockedUntil&&!e.auto)return;
  // A held press comes before the reset so the miss hint and its hint step stay on screen.
  // 2026-12-11 (Q4 ㉠): a pick in a flurry of presses is not taken (choice-lock.js rushed).
  if(rushedPick(i,a,e.auto)||heldByLock(i,a,e.auto,lookKey(a,b.dataset))){updateView();return;}
  hintLevels[i]=0;
  set.feedback(null);
  // The learner's own sentence (my-sentence.js): the button opens the board, a pair that does not fit shows the experiment again.
  if(a==='sentence-open'||a==='word-card'||a==='word-again'){
   const stage=lessons[i].stage,miss={kind:'hint',text:sentences[stage].look};let laid='';
   if(a==='sentence-open')openBoard(stage);
   else if(a==='word-again'){chooseAgain();set.feedback(miss);}
   else{laid=layCard(state,stage,b.dataset.slot,Number(b.dataset.value));set.feedback(laid==='again'?miss:null);void sound.effect(laid==='made'?'success':laid?'retry':'pin');save();}
   updateView();
   if(laid||a!=='word-card')app.querySelector(laid==='made'?'.lesson-next':laid?'[data-action="word-again"]':'.sentence-cards .choice')?.focus({preventScroll:true});
   return;
  }
  if(a==='look'){finishInteraction(i);return;}
  if(a==='strike')strikeAndCapture(w,Number(b.dataset.value)||1);
  if(a==='pluck'){const length=w.length||18;w.lengths=[...new Set([...arr(w.lengths),length])];sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5});swingRuler('.ruler-bench .illustrated-ruler');}
  if(a.startsWith('challenge-')){
   // Cheer-drum game: the hit button takes its strength from where the moving marker is at this moment.
   let data=b.dataset;
   if(a==='challenge-beat'&&b.dataset.value===undefined){const hit=readGauge(b);if(!hit)return;data={...b.dataset,value:String(hit.force),pos:String(hit.pos)};}
   const solved=w.challenge?.proof?.length||0;runTrial(i,a.slice(10),data);
   // A tap that solves a round lets go of the button: its focus ring would sit on the same choice in the next round.
   // A keyboard press (detail 0) keeps its place.
   if(e.detail>0&&(w.challenge?.proof?.length||0)>solved)document.activeElement?.blur();
   finishInteraction(i);return;
  }
  if(a==='choice'){w.choice=Number(b.dataset.choice);const result=checkLesson(state,i);if(!result.ok){misses[i]=(misses[i]||0)+1;missed(i,misses[i],a);set.feedback({kind:'hint',text:wrongStep(i,misses[i])||result.message});}
   // 2026-12-24: the drums are judged by their trembling alone; a right answer opens the glass rooms and both are heard in turn.
   else if(lessons[i].base===3){const pair=state.evidence[legacyIndex(2)].observation;set.lastObject('sample-both');playVisualFor(1800);sound.sequence(blindOrder(pair).map(key=>({kind:'drum',frequency:150,level:pair[key]/3})));}}
  if(a==='predict'&&!arr(w.seen).length&&lessons[i].predict?.choices[Number(b.dataset.choice)]){w.predict=Number(b.dataset.choice);if(lessons[i].base)set.feedback({kind:'hint',text:`내 예측: ${lessons[i].predict.choices[w.predict]} 이제 직접 해 보고 확인하자.`});}
  if(a==='reason'){w.reason=b.dataset.reason;if(!reasonFits(w))missed(i,1,a);if(!reasonFits(w))set.feedback({kind:'hint',text:checkLesson(state,i).message});}
  if(a==='instrument'){const t=instruments.find(t=>t.id===b.dataset.tool);w.seen=[...new Set([...arr(w.seen),t.id])];set.lastObject(t.id);const ring=t.id==='rubber'?2.5:1.7;playVisualFor(ring*1000);sound.play({frequency:t.frequency,kind:t.id,duration:ring});}
  if(a==='fork-start'){w.started=true;playVisualFor(4000);sound.play({frequency:520,duration:4,kind:'fork'});}
  if(a==='fork-stop'){if(playingUntil<=Date.now())return;w.stopped=true;set.playingUntil(0);clearTimeout(liveTimer);sound.stop();}
  if(a==='hit')strikeAndCapture(w,w.force||1);
  if(a==='capture'){const force=w.force||1;w[b.dataset.slot]=force;playVisualFor(1000,force);sound.play({kind:'drum',frequency:150,level:force/3,duration:1});}
  if(a==='sample-play'){const pair=state.evidence[legacyIndex(2)]?.observation;if(!pair)return;const pairKey=`${pair.a},${pair.b}`;if(w.pairKey!==pairKey){w.heardA=false;w.heardB=false;}w.pairKey=pairKey;w[b.dataset.slot==='a'?'heardA':'heardB']=true;set.lastObject(`sample-${b.dataset.slot}`);playVisualFor(1000,pair[b.dataset.slot]);if(state.evidence[i])sound.play({kind:'drum',frequency:150,level:pair[b.dataset.slot]/3,duration:1});else sound.stop();}
  if(a==='length'){const length=Number(b.dataset.length);w.length=length;w.lengths=[...new Set([...arr(w.lengths),length])];sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5});}
  if(a==='target'){w.targetHeard=true;sound.sequence(legacyPitchTarget.map(value=>({frequency:lengths.find(l=>l.value===value).frequency,level:.5})));}
  if(a==='note'){const length=Number(b.dataset.length);sound.play({frequency:lengths.find(l=>l.value===length).frequency,level:.5,duration:.45});swingRuler(`.length-card[data-length="${length}"] .illustrated-ruler`,.8);if(!w.targetHeard)set.feedback({kind:'hint',text:'먼저 목표 신호를 들어 봐.'});else{w.pattern=arr(w.pattern).length>=3?[length]:[...arr(w.pattern),length];const result=checkLesson(state,i);if(w.pattern.length===3&&!result.ok){missed(i,1,a);set.feedback({kind:'hint',text:result.message});}}}
  if(a==='pattern-reset'){w.pattern=[];sound.stop();}
  if(a==='medium'){const m=media.find(m=>m.id===b.dataset.medium);w.media=[...new Set([...arr(w.media),m.id])];sound.play({...transferSound(m.id,.5),duration:1.2});}
  if(a==='case'){w.currentCase=Number(b.dataset.case);w.caseChoice=null;sound.stop();}
  if(a==='case-choice')w.caseChoice=b.dataset.medium;
  if(a==='case-choice'){const k=w.currentCase||0;if(w.caseChoice===transferCases[k].answer){w.verified={...w.verified,[k]:w.caseChoice};sound.play(transferCases[k].sound?{kind:transferCases[k].sound,level:.4,duration:1.5}:transferSound(w.caseChoice));set.feedback({kind:'success',text:`맞아! ${media.find(m=>m.id===w.caseChoice).label}${w.caseChoice==='water'?'을':'를'} 통해 전달됐어. ${transferCases[k].why}`});delete caseTries[`${i}:${k}`];const next=transferCases.findIndex((_,n)=>!w.verified[n]);if(next>=0){w.currentCase=next;w.caseChoice=null;set.inputLockedUntil(Date.now()+500);}}else{if(w.caseChoice)void sound.effect('retry',{polite:true});const tries=caseTry(i,k);tries.miss++;missed(i,tries.miss,a);tries.tried=[...new Set([...tries.tried,w.caseChoice])];set.feedback({kind:'error',text:[mediumMiss[w.caseChoice]||'소리를 내는 물체와 듣는 곳 사이를 다시 살펴봐. 다른 물질을 눌러 다시 확인해 봐.','그림에서 소리가 난 곳과 들은 곳을 손가락으로 이어 봐. 그 사이를 채우고 있는 것은 무엇일까?','골라 본 것에는 표시를 해 뒀어. 소리가 지나간 길을 그림에서 따라가 봐.'][Math.min(3,tries.miss)-1]});}}
  if(a==='noise-scene'){w.heard=true;sound.sequence([0,1,2].map(()=>({kind:'drum',frequency:150,level:.85})));}
  if(a==='diagnostic'){w[b.dataset.field]=b.dataset.value;if(diagnosisFields.find(f=>f.key===b.dataset.field)?.answer!==b.dataset.value)missed(i,1,a);}
  if(a==='solution'){const id=b.dataset.solution;w.solutions=arr(w.solutions).includes(id)?w.solutions.filter(x=>x!==id):[...arr(w.solutions),id];set.feedback({kind:'hint',text:w.solutions.includes(id)?`「${solutions.find(s=>s.id===id).label}」 도구를 썼어. ‘적용 후 듣기’를 눌러 달라진 점을 들어 봐.`:w.solutions.length?'도구 하나를 뺐어. ‘적용 후 듣기’를 눌러 다시 들어 봐.':'도구를 모두 뺐어. 쓸 도구를 골라 봐.'});w.after=false;sound.stop();void sound.effect('drop');}
  if(a==='noise-before'){w.before=true;sound.sequence([0,1,2].map(()=>({kind:'drum',frequency:150,level:.85})));}
  if(a==='noise-after'){if(!arr(w.solutions).length)return showFeedback('해결책을 하나 이상 적용한 다음 들어 봐.','error');w.after=true;w.afterKey=w.solutions.slice().sort().join(',');if(w.solutions.includes('time')){sound.stop();set.feedback({kind:'success',text:'지금은 독서 시간이어서 조용해. 북 연습은 독서가 끝난 뒤에 해.'});}else sound.sequence([0,1,2].map(()=>({kind:'drum',frequency:150,level:noiseLevel(w)})));}
  if(a==='submit'){const wasDone=stageDone(state,i),result=recordEvidence(state,i);save();if(result.ok){if(!wasDone&&stageDone(state,i)&&!state.settings.admin)set.dialogueStage(i);set.feedback(null);updateView();}else showFeedback(result.message,'hint');return;}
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
export { manipulationOptions, handleClick };
