// Screen markup: header, home, map, lesson, final and result pages (moved from app.js, unchanged).
import { certificateResult } from './certificate.js';
import { art, badgeArt, rulerIllustration } from './illustrations.js';
import { stages, achievements, titleLogo, LESSON_COUNT, lessons, stageLessons, props, backgrounds, finalTasks } from './data.js';
import { stageDone, canLesson, canRoute, nextDiagnosisField, evidenceCount, checkLesson, checkFinal, predictionEcho } from './model.js';
import { rewardSlotsHtml } from './map-reward-cards.js';
import { settingsContent as copy } from './settings-content.js';
import { concepts, emphasize, conceptTerms } from './concepts.js';
import { coachFor } from './companion.js';
import { evidenceMatches } from './progress.js';
import { lockRules, lookCard, lookTarget, lockRedo, lockLeft, redoTarget } from './choice-lock.js';
import { recordChip } from './achievement-view.js';
import { mySentence, sentenceBoard, sentenceAsk, boardOpen, boardMissed } from './my-sentence.js';
import { state, route, sound, app, work, mapView, activity, hintLevels, choiceLocks, lockSeen, lookHolds, playingUntil, EXPERIMENT_SPEEDS, experimentPlayer, idlePlayer, previewVisual, lastObject, challengeView, visualForce, caseTry, soundProblem, feedback, runStageIds, classicRun, runStageFailed, challengeDone, missNote, finalStep } from './app.js';
import { button, icon, esc, arr, voiceButton } from './app-markup.js';

function portrait(who='bird'){return who==='bird'?'<img class="portrait pio" src="/image/generated/concepts/pio-fly.webp" alt="안경 쓴 파란 울림새 삐오" draggable="false">':`<div class="portrait ${who}" role="img" aria-label="${who==='girl'?'기록 파트너':'장비 파트너'}"></div>`;}
function rings(){return `<div class="rings badge-rings" aria-label="복구 배지 ${stages.filter((_,i)=>stageDone(state,i)).length}개">${stages.map((s,i)=>`<span class="ring badge-ring ${stageDone(state,i)?'lit':''}" style="--ring:${s.color}" title="${s.name}: ${stageDone(state,i)?'복구 완료':'복구 전'}">${art(badgeArt[i],`${achievements[i].name} 배지${stageDone(state,i)?'':', 아직 잠김'}`,'badge-art')}</span>`).join('')}</div>`;}
function header(){const soundOff=state.settings.muted||!state.settings.bgm&&!state.settings.sfx&&!state.settings.experiments&&!state.settings.voice;return `<header class="topbar game-hud${route==='home'?' title-hud':''}">${route==='home'?'':`<nav class="nav-left" aria-label="화면 이동">${button(icon('home'),'home','aria-label="홈"','icon-btn')}${button(icon('back'),'back','aria-label="이전"','icon-btn')}${route==='map'?'':button(icon('map'),'goto','data-route="map" aria-label="지도"','icon-btn')}</nav>`}<nav class="nav-right" aria-label="소리 및 설정">${route==='map'?rewardSlotsHtml(state.mapHits):''}${button(icon(soundOff?'mute':'volume'),'mute',`aria-label="${soundOff?'소리 켜기':'소리 끄기'}" aria-pressed="${soundOff}"`,'icon-btn')}${button(icon('settings'),'settings','aria-label="설정"','icon-btn')}</nav></header>${state.settings.admin&&(route==='home'||route==='map')?'<div class="admin-banner">교사용 시연 · 학생 기록과 따로 진행 중</div>':''}`;}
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
  <path class="wave-reference" d="M0 40H240" fill="none"/>
  <g class="wave-envelope"><g class="wave-scroll"><polygon class="wave-area" points="0,40 ${points} ${end},40"/><polyline class="wave-trace" points="${points}"/></g></g>
 </svg>`;
}
function prop(name,alt=''){return `<img class="prop-img" src="/${props[name]}" alt="${esc(alt)}" draggable="false">`;}
// 2026-12-17: the textbook's bean drum. Five beans rest on the skin and hop as high as the hit is hard; the dashed
// bar is the height they reached (shown by .has-peak). Sizes are in the drum's own 820×650 drawing units.
const beanSpots=[[296,170,'a'],[344,206,'b'],[396,160,'a'],[440,200,'b'],[484,172,'a']];
const drumBeans=()=>`<g class="bean-peak" aria-hidden="true"><line x1="250" y1="140" x2="520" y2="140"/><path d="M520 140l24-12v24z"/></g><g class="drum-beans" aria-hidden="true">${beanSpots.map(([x,y,kind],n)=>`<image class="drum-bean" style="--n:${n}" href="/image/generated/activity/bean-${kind}.webp" x="${x-23}" y="${y-22}" width="${kind==='a'?46:54}" height="44"/>`).join('')}</g>`;
function toolGraphic(id,beans=false){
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
  <ellipse class="vibration-detail drum-skin" cx="361" cy="199" rx="237" ry="105"/>${beans?drumBeans():''}
  <g class="drum-mallet"><image href="/${props.mallet}" x="563" y="52" width="246" height="164" transform="rotate(-14 578 200)"/></g>
 </svg></span>`;
 if(id==='fork'){
  const metal=`<image href="/${props['tuning-fork']}" width="480" height="720"/>`;
  // Faint copies at the edge of the tremor read as motion blur; the sharp prong hums between them.
  const prongs=['left','right'].flatMap(side=>[' fork-ghost fork-ghost-in',' fork-ghost',''].map(ghost=>`<g class="fork-prong fork-prong-${side}${ghost}">${metal}</g>`)).join('');
  return `<span class="prop-assembly fork-assembly">${prop('fork-stand','')}<svg class="fork-metal" viewBox="0 0 480 720" role="img" aria-label="받침대에 세운 소리굽쇠">
   <g class="fork-static">${metal}<path class="vibration-detail" d="M180 48v124m123-124v124"/></g>
   <g class="fork-motion">
    <g class="fork-base">${metal}</g>
    ${prongs}
    <path class="fork-motion-traces" d="M131 41q-8 27 0 58m-18-42q-4 15 0 29m239-45q8 27 0 58m18-42q4 15 0 29"/>
   </g>
  </svg></span>`;
 }
 return '';
}
function stagePicture(stage){return art(badgeArt[stage],`${achievements[stage].name} 배지`,'concept-thumb badge-thumb');}
function lessonCue(i,w,saved){
 const coach=coachFor(state,i,hintLevels[i]||0,saved),l=lessons[i];
 if(saved&&i%4===3&&!mySentence(state,l.stage))return boardOpen(l.stage)?{text:sentenceAsk(l.stage),target:boardMissed(l.stage)?'[data-action="word-again"]':'.sentence-cards .choice'}
  // First what happened in the last request, in the words it ended with; the board opens when the learner asks for it.
  :{text:w.challenge?.message||'주민의 의뢰를 모두 해결했어!',target:'[data-action="sentence-open"]'};
 if(saved)return {text:i%4===3?'활동을 모두 마쳤어! 시설 복구를 눌러 봐.':'활동을 마쳤어! 다음 활동으로 가자.',target:'[data-action="continue"]'};
 // Locked after a wrong pick: the glow moves to the observation, the options wait (A8).
 // 2026-12-11 (Q4 ㉡): the glow stays on the observations still to redo, and the line counts them (1/2).
 if(choiceLocks.has(i)){const total=lockRedo[i]?.all?.length||lockRedo[i]?.distinct||1,left=lockLeft(i,lockSeen[i]);
  // 2026-12-26: a how-to about the options would point away from the glow, so it waits until they open: what went wrong, then where to look.
  const why=l.challenge&&w.challenge&&missNote(w.challenge).why;
  return {text:why?`${why} ${lockRules[i].say}`:(l.challenge&&w.challenge?.message)||lockRules[i].say+(total>1&&left<total?` (${total-left}/${total})`:''),target:redoTarget(i,lockSeen[i])||lookTarget(lockRules[i])};}
 if(coach.target==='[data-action="predict"]')return coach;
 // 2026-12-11 (Q4 ㉠): the conclusion was right; now how the learner knows. A hint step goes back to the recorded lines.
 if(l.challenge){
  const c=w.challenge||{};if(coach.target==='[data-action="challenge-clear"]')return coach;let target=coach.target;
  if(!hintLevels[i]&&c.kind==='hint'&&l.challenge==='solutions'&&c.before&&c.after)target='[data-action="challenge-solution"]';
  if(!hintLevels[i]&&c.kind==='hint'&&l.challenge==='mix')target='.slider-mixer';
  // A solved round keeps its reason on screen until the learner acts again, so the concept is not skipped.
  return {text:!hintLevels[i]&&(c.message||missNote?.(c).how)||coach.text,target};
 }
 if(l.base===1){
  if(playingUntil>Date.now())return {text:'‘잡아서 멈추기’를 눌러 소리와 떨림이 어떻게 바뀌는지 봐.',target:'[data-action="fork-stop"]'};
  return {text:hintLevels[i]?coach.text:'‘소리굽쇠 울리기’를 눌러 소리와 그림을 살펴봐.',target:'[data-action="fork-start"]'};
 }
 if(l.base===8&&w.heard){const field=nextDiagnosisField(w);if(field)return {text:hintLevels[i]?coach.text:w[field.key]?'그림과 제보를 다시 살펴보고 골라 봐.':'그림과 제보에서 단서를 찾아 골라 봐.',target:hintLevels[i]===2?'[data-action="noise-scene"]':`[data-action="diagnostic"][data-field="${field.key}"]`};}
 if(hintLevels[i])return coach;
 if(l.base===0)return coach.target.includes('predict')?coach:{text:arr(w.seen).length<2?'악기 버튼을 눌러 떨림을 관찰해 봐.':'떨림 그림을 떠올리며 골라 봐.',target:coach.target};
 if(l.base===2)return coach;
 if(l.base===3&&!coach.target.includes('data-route'))return {text:!w.heardA||!w.heardB?'유리방이라 소리는 안 들려. 북이 떨리는 모습을 하나씩 봐.':'떨림만 보고, 소리가 더 클 북을 골라 봐.',target:coach.target};
 if(l.base===4)return {text:'길이 손잡이를 움직여 두 소리를 비교해 봐.',target:coach.target};
 return coach;
}
function playerLabel(ps){const compact=innerWidth<=600;return ps.playing?(compact?'멈춤':'일시정지'):ps.state==='paused'?(compact?'계속':'계속 재생'):'자동재생';}
function playerControls(ps){
 return `<div class="autoplay-controls" data-player-state="${ps.state}">${button(`${icon(ps.playing?'pause':'play')} <span class="autoplay-state">${playerLabel(ps)}</span>`,'auto-play',`aria-pressed="${ps.playing}"`,'btn secondary auto-play')}${button(icon('stop'),'auto-stop',`aria-label="자동실험 정지" title="정지" ${ps.state==='idle'?'hidden':''}`,'icon-btn auto-stop')}<label class="sr-only" for="experiment-speed">자동실험 속도</label><select id="experiment-speed" aria-label="자동실험 속도">${EXPERIMENT_SPEEDS.map(n=>`<option value="${n}" ${ps.speed===n?'selected':''}>${n}배</option>`).join('')}</select></div>`;
}
function lessonPage(i){
 const l=lessons[i],s=stages[l.stage],w=work(i),saved=evidenceMatches(state,i);
 // The last activity of a facility says nothing by itself: what was found out is the sentence the learner puts together.
 const mine=i%4===3?mySentence(state,l.stage):'',untold=saved&&i%4===3&&!mine,making=untold&&boardOpen(l.stage),found=i%4===3?mine:l.discovery;
 const cue=lessonCue(i,w,saved),ps=experimentPlayer?.status()||idlePlayer;
 const display=previewVisual?{...w,...previewVisual,challenge:{...w.challenge,...previewVisual.challenge}}:w;
 return `<main data-stage="${l.stage}" data-lesson="${i}" class="lesson-page single-screen ${saved&&!untold?'lesson-saved':''}" style="--scene:url('/${backgrounds[l.base??l.stage*2+1]}')">
  <header class="lesson-heading">
   <div class="lesson-title">
    <span class="stage-badge">${icon(s.icon)} ${s.name}</span>
    <h1>${l.title}</h1>
    ${saved&&found?`<p class="learning-focus saved-focus">${emphasize(found,conceptTerms[l.stage])}</p>`:''}
   </div>
   <nav class="chapter-switch" aria-label="장소 안의 활동">${stageLessons(l.stage).map(n=>button(
    `<span class="chapter-step" aria-hidden="true">${evidenceMatches(state,n)?icon('check'):n%4+1}</span><span>${lessons[n].phase}</span>`,
    'goto',`data-route="lesson/${n}" aria-label="${n%4+1}단계 ${lessons[n].phase}${evidenceMatches(state,n)?', 완료':''}" ${!canLesson(state,n)?'disabled':''} ${i===n?'aria-current="step"':''}`,`chapter ${i===n?'current':''}`)).join('')}</nav>
  </header>
  <section class="lesson-scene">
   <div class="experiment-board" role="region" aria-label="${esc(s.name)} · ${esc(l.phase)} 실험대">
    <div class="experiment-content activity-base-${l.base??'challenge'}">
     ${saved&&found?`<p class="saved-discovery">${icon('check')} <span>${mine?'<small class="my-finding">내가 알아낸 것</small>':''}${emphasize(found,conceptTerms[l.stage])}${predictionEcho(l,w.predict)?`<small class="prediction-echo">${esc(predictionEcho(l,w.predict))}</small>`:''}</span></p>`:''}
     ${making?sentenceBoard(l.stage,button,wave):activity(i,display,{state,playingUntil,lastObject,button,icon,prop,toolGraphic,wave,voiceButton,challengeView,previewVisual,visualForce,saved,record:saved?recordChip(state,i):'',caseTry:k=>caseTry(i,k)})}
    </div>
   </div>
  </section>
  <footer class="activity-footer">
   <div class="experiment-audio-notice" role="status" ${soundProblem?'':'hidden'}>
    <p>${esc(soundProblem)}</p>${button('다시 듣기','audio-retry',`${sound.lastExperiment?'':'disabled'}${/꺼짐/.test(soundProblem)?' hidden':''}`,'btn secondary')}${button('그림·글로 계속','audio-dismiss','','btn quiet')}
   </div>
   <div class="activity-tools">
    ${button(icon('hint'),'guide','aria-label="힌트 더 보기" title="힌트" aria-describedby="coach-hint"','icon-btn')}
    ${button(icon('book'),'activity-tools','aria-label="노트와 개념 영상" title="노트·영상"','icon-btn')}
   </div>
   <div class="next-instruction coach-bubble${feedback?.kind==='error'?' is-retry':''}">
    <img class="coach-pio" src="/image/generated/concepts/pio-fly.webp" alt="" draggable="false">
    <p id="coach-hint" role="status">${esc(ps.state!=='idle'&&ps.message?ps.message:feedback?.text||cue.text)}</p>${voiceButton('lesson-done')}
   </div>
   <div class="activity-controls">
    ${state.settings.allowAutoplay?playerControls(ps):''}
    ${runStageIds.includes(l.challenge)&&classicRun&&!runStageFailed&&!challengeDone?.(l.challenge,w.challenge)?button('3D 달리기','run-stage-open','aria-label="3D 달리기로 하기"','btn secondary run-stage-open'):''}
    ${untold?making?'':button(`알아낸 것 만들기 ${icon('arrow')}`,'sentence-open','','btn primary lesson-next ready-action'):saved?button(`${i%4===3?'시설 복구':'다음 활동'} ${icon('arrow')}`,'continue','','btn primary lesson-next ready-action'):''}
   </div>
  </footer>
 </main>`;
}
function finalPage(){
 const i=finalStep,t=finalTasks[i],chosen=state.finalAnswers[i],wrong=checkFinal(state).wrong,right=chosen===t.answer,missed=chosen!==undefined&&!right;
 const next=wrong.find(n=>n>i)??wrong[0],lit=stages.length-wrong.length;
 const steps=stages.map((s,n)=>{
  const done=!wrong.includes(n),again=!done&&state.finalAnswers[n]!==undefined;
  return button(`${icon(done?'check':s.icon)}<span>${s.short}</span>`,'final-step',
   `data-step="${n}" aria-label="${s.short}${done?', 맞음':again?', 다시 생각할 문제':''}" ${n===i?'aria-current="step"':''}`,`chapter ${n===i?'current':''} ${done?'is-lit':''} ${again?'needs-review':''}`);
 }).join('');
 const choices=(t.order||t.options.map((_,k)=>k)).map((k,n)=>button(`<span class="final-choice-mark" aria-hidden="true">${chosen!==k?n+1:right?icon('check'):'?'}</span><span>${esc(t.options[k])}</span>`,'final-choice',
  `data-question="${i}" data-choice="${k}" aria-pressed="${chosen===k}" ${chosen===undefined?'':'disabled'}`,`choice ${chosen!==k?'':right?'is-right':'is-missed'}`)).join('');
 return `<main class="final-page final-focus">
  <header class="page-title"><h1>소리 코어 복구</h1>${voiceButton('final')}</header>
  <section class="final-task" aria-labelledby="final-question">
   <nav class="final-steps" aria-label="다섯 가지 소리 원리">${steps}</nav>
   ${evidenceCount(state)<LESSON_COUNT?'<p class="preview-notice">교사용 미리보기</p>':''}
   <h2 id="final-question" tabindex="-1">${esc(t.q)}</h2>
   <div class="final-options" role="group" aria-labelledby="final-question">${choices}</div>
   ${missed?`<div class="final-evidence-hint" role="status"><p><b>다시 생각해 보자</b> ${esc(t.hint)}</p>${button('증거 노트 보고 다시 고르기','final-retry','','btn primary')}</div>`:''}
   ${right?`<p class="final-right" role="status"><b>맞았어!</b> ${esc(t.why)}</p>`:''}
   ${feedback?.text?`<p class="final-feedback" role="status">${esc(feedback.text)}</p>`:''}
   <footer class="final-navigation">
    ${button(`${icon('book')} 증거 노트`,missed?'final-retry':'notebook',`data-stage="${i}"`,'btn quiet final-notebook')}
    ${!wrong.length?button('소리 코어 복구하기','restore','','btn primary'):right?button(`다음 문제 ${icon('arrow')}`,'final-step',`data-step="${next}" data-next`,'btn primary'):''}
    ${state.settings.admin?button('결과 미리보기','goto','data-route="result"','btn quiet final-preview'):''}
   </footer>
  </section>
  <figure class="final-scene ${right?'is-lit':''}">
   <img src="/image/generated/activity/core-${i+1}.webp" alt="${t.alt}" width="960" height="720">
   <figcaption class="final-core"><b>소리 코어 <span class="final-progress">${lit} / 5</span></b><span class="core-cells" aria-hidden="true">${stages.map((s,n)=>`<i class="${wrong.includes(n)?'':'is-lit'} ${n===i?'current':''}" style="--cell:${s.color}">${icon(s.icon)}</i>`).join('')}</span></figcaption>
  </figure>
 </main>`;
}
function resultPage(){
 const genuine=state.restored&&evidenceCount(state)===LESSON_COUNT;
 const findings=concepts.map((concept,i)=>button(`${art(badgeArt[i],'','concept-thumb badge-thumb')}<b>${esc(concept.title)}</b>${icon('play')}`,'concept',`data-stage="${i}"`,'finding-replay')).join('');
 const date=genuine?new Date(state.completedAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}):'연습용 예시';
 return certificateResult({genuine,evidence:evidenceCount(state),restored:stages.filter((_,i)=>stageDone(state,i)).length,date,findings,endingVoice:genuine?voiceButton('ending'):''});
}
// Locked options stay pressable (the press explains why) but look waiting; a picture card becomes the 'look again' control.
function markChoiceLock(i){
 app.querySelectorAll('.is-locked').forEach(e=>{e.classList.remove('is-locked');if(!e.disabled)e.removeAttribute('aria-disabled');});
 app.querySelectorAll('[data-action="look"]').forEach(e=>{for(const k of ['data-action','role','tabindex','aria-label'])e.removeAttribute(k);e.classList.remove('is-looking');});
 const rule=lockRules[i];if(!rule||!choiceLocks.has(i))return;
 for(const a of rule.pick)app.querySelectorAll(`.experiment-board [data-action="${a}"]`).forEach(e=>{e.classList.add('is-locked');e.setAttribute('aria-disabled','true');});
 if(rule.look.includes('look'))app.querySelectorAll(`.experiment-board :is(${lookCard(rule)})`).forEach(e=>{e.dataset.action='look';e.setAttribute('role','button');e.tabIndex=0;e.setAttribute('aria-label','그림 다시 보기');e.classList.toggle('is-looking',Boolean(lookHolds[i]));});
}
let fitFrame=0;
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
export { home, adminDock, hasSave, syncMuteButton, topic, mapViewLabel, playerLabel, lessonCue, header, mapPage, finalPage, resultPage, lessonPage, adminTargets, markChoiceLock, fitExperiment };
