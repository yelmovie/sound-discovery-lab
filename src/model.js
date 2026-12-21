import {normalizeMapHits} from './map-encounters.js';
import { lessons, legacyLessons, legacyIndex, LESSON_COUNT, stageLessons, finalTasks, transferCases, diagnosisFields, legacyPitchTarget, noiseReasons } from './data.js';
import { cleanChallenge, checkChallenge } from './challenge-rules.js';
import { cleanAchievement } from './achievement.js';
export const STORAGE_KEY = 'ullim-city-v1';
export const freshState = () => ({version:2,work:{},restoration:{},evidence:{},achievement:{},mapHits:{},settings:{muted:false,admin:false,allowAutoplay:false,bgm:true,sfx:true,experiments:true,voice:true,bgmVolume:55,mix:'20261205',sfxVolume:100},lastRoute:'home',resumeLesson:null,finalAnswers:{},restored:false,completedAt:null,previousCompletion:null});
const object = value => value && typeof value === 'object' && !Array.isArray(value);
function cleanWork(raw) {
  if (!object(raw)) return {};
  const result={};
  for(const key of ['started','stopped','heardA','heardB','targetHeard','heard','before','after']) result[key]=raw[key]===true;
  for(const key of ['choice','force','a','b','length','currentCase','predict','basis']) if(Number.isInteger(raw[key]))result[key]=raw[key];
  for(const [key,allowed] of Object.entries({seen:['rubber','ruler','drum','fork'],lengths:[6,12,18],pattern:[6,12,18],media:['air','water','solid'],solutions:['pad','volume','time']})) result[key]=Array.isArray(raw[key])?raw[key].filter(x=>allowed.includes(x)).slice(0,key==='pattern'?3:10):[];
  for(const key of ['caseChoice','place','situation','person','afterKey','pairKey','reason']) if(typeof raw[key]==='string')result[key]=raw[key].slice(0,80);
  result.verified={};for(let k=0;k<3;k++)if(['air','water','solid'].includes(raw.verified?.[k]))result.verified[k]=raw.verified[k];
  result.challenge=cleanChallenge(raw.challenge);
  return result;
}
export function normalize(raw) {
  const base = freshState();
  if (!object(raw) || ![1,2].includes(raw.version)) return base;
  if(raw.version===1){
    const remap=source=>Object.fromEntries(Object.entries(object(source)?source:{}).filter(([i])=>/^\d+$/.test(i)&&Number(i)<10).map(([i,v])=>[legacyIndex(Number(i)),v]));
    const match=/^lesson\/(\d+)$/.exec(raw.lastRoute||'');
    raw={...raw,work:remap(raw.work),evidence:remap(raw.evidence),lastRoute:match?`lesson/${legacyIndex(Number(match[1]))}`:raw.lastRoute,previousCompletion:raw.restored?raw.completedAt:null,restored:false};
  }
  const percent=(value,fallback)=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(100,value))/5)*5:fallback;
  // Voice and effects volume came later (2026-11-20). Voices used to follow the effects switch, so a save without
  // the voice switch carries on with that switch's value; the effects volume starts at 100 % (the earlier levels).
  // The separate experiment switch also inherits the old effects preference until explicitly changed.
  // mix '20261205': saves from before the 9~16 mix standard that still hold the old default 25% move to the new 55%.
  base.settings = {muted:raw.settings?.muted===true,admin:raw.settings?.admin===true,allowAutoplay:raw.settings?.allowAutoplay===true,bgm:raw.settings?.bgm!==false,sfx:raw.settings?.sfx!==false,experiments:typeof raw.settings?.experiments==='boolean'?raw.settings.experiments:raw.settings?.sfx!==false,voice:typeof raw.settings?.voice==='boolean'?raw.settings.voice:raw.settings?.sfx!==false,bgmVolume:raw.settings?.mix!=='20261205'&&percent(raw.settings?.bgmVolume,25)===25?55:percent(raw.settings?.bgmVolume,55),mix:'20261205',sfxVolume:percent(raw.settings?.sfxVolume,100)};
  base.previousCompletion=typeof raw.previousCompletion==='string'&&Number.isFinite(Date.parse(raw.previousCompletion))?raw.previousCompletion:null;
  for (let i=0;i<LESSON_COUNT;i++) {
    if (object(raw.work?.[i])) base.work[i]=cleanWork(raw.work[i]);
    const e=raw.evidence?.[i];
    if (object(e) && object(e.observation)) {
      const observation=cleanWork(e.observation);
      const trial={...base,work:{...base.work,[i]:observation}};
      // A saved comparison retains the precise original pair even after a later re-experiment.
      if(lessons[i].base===3 && object(e.observation.pair))trial.evidence={...base.evidence,[legacyIndex(2)]:{observation:cleanWork(e.observation.pair)}};
      // stored=true: evidence earned before a later-added step (the noise reason, 2026-11-30) stays earned.
      if(checkLesson(trial,i,true).ok){
        if(lessons[i].base===3)observation.pair=structuredClone(trial.evidence[legacyIndex(2)].observation);
        if(lessons[i].base===9)observation.diagnosis=structuredClone(base.evidence[legacyIndex(8)].observation);
        base.evidence[i]={summary:lessons[i].summary,observation,at:typeof e.at==='string'?e.at:''};
      }
    }
  }
  // New key 2026-12-01: misses and help steps per activity. A save without it opens as before.
  base.achievement = cleanAchievement(raw.achievement);
  base.finalAnswers = Object.fromEntries(finalTasks.flatMap((t,i)=>Number.isInteger(raw.finalAnswers?.[i])&&raw.finalAnswers[i]>=0&&raw.finalAnswers[i]<t.options.length?[[i,raw.finalAnswers[i]]]:[]));
  base.restored = raw.restored===true && evidenceCount(base)===LESSON_COUNT && checkFinal(base).ok;
  base.completedAt = base.restored && typeof raw.completedAt==='string' && Number.isFinite(Date.parse(raw.completedAt)) ? raw.completedAt : null;
  if(!base.completedAt)base.restored=false;
  base.mapHits=normalizeMapHits(raw.mapHits,Array.from({length:5},(_,i)=>i).filter(i=>stageDone(base,i)).map(String));
  base.restoration=Object.fromEntries(Array.from({length:5},(_,n)=>[n,stageDone(base,n)&&Array.isArray(raw.restoration?.[n])?[...new Set(raw.restoration[n].filter(i=>[0,1,2].includes(i)))]:[]]));
  base.lastRoute = typeof raw.lastRoute==='string' && canRoute(base,raw.lastRoute) ? raw.lastRoute : 'home';
  const lastLesson=lessonFromRoute(base,base.lastRoute,false);
  // Older saves on Home preserved work but lost the activity route.
  const hasWork=value=>Array.isArray(value)?value.some(hasWork):object(value)?Object.values(value).some(hasWork):typeof value==='number'||Boolean(value);
  const legacy=Object.keys(base.work).map(Number).reverse().find(i=>!base.evidence[i]&&canLesson(base,i,false)&&hasWork(base.work[i]))??null;
  const resume=Object.hasOwn(raw,'resumeLesson')?raw.resumeLesson:lastLesson??legacy;
  base.resumeLesson=Number.isInteger(resume)&&canLesson(base,resume,false)?resume:null;
  return base;
}
export function readState(storage) {
  let saved=null;
  try {
    saved=storage.getItem(STORAGE_KEY)??null;
    const raw=saved ? JSON.parse(saved) : null;
    if(saved && (!object(raw)||![1,2].includes(raw.version)))return {state:freshState(),snapshot:saved,blocked:true,warning:'다른 버전의 기록을 보호 중이야. 이 창의 활동은 저장하지 않아.'};
    if(raw?.version===1){try{if(!storage.getItem(`${STORAGE_KEY}-backup-v1`))storage.setItem(`${STORAGE_KEY}-backup-v1`,saved);}catch{}}
    return {state:normalize(raw),snapshot:saved,blocked:false,warning:''};
  } catch {return {state:freshState(),snapshot:saved,blocked:true,warning:'저장 기록을 읽지 못해 원본을 보호 중이야. 이 창의 활동은 저장하지 않아.'};}
}
export function writeState(storage,state) {
  try { storage.setItem(STORAGE_KEY,JSON.stringify(state)); return true; } catch { return false; }
}
// Compare before writing so an older classroom tab never erases newer progress.
export function createSaveSession(storage,loaded=readState(storage)) {
  let snapshot=loaded.snapshot,blocked=loaded.blocked;
  return {
    save(state){
      if(blocked)return {ok:false,warning:loaded.warning||'다른 창의 기록을 보호 중이야. 새로고침 후 이어 해 줘.'};
      try {
        if((storage.getItem(STORAGE_KEY)??null)!==snapshot){blocked=true;return {ok:false,warning:'다른 창에서 기록이 바뀌어 덮어쓰지 않았어. 이 창을 새로고침해서 이어 해 줘.'};}
        const next=JSON.stringify(state);storage.setItem(STORAGE_KEY,next);snapshot=next;return {ok:true};
      }catch{return {ok:false,warning:'자동 저장이 막혀 있어. 이 창을 닫으면 기록을 잃을 수 있어.'};}
    },
    backup(){try{if(blocked||(storage.getItem(STORAGE_KEY)??null)!==snapshot)return false;if(snapshot)storage.setItem(`${STORAGE_KEY}-before-reset`,snapshot);return true;}catch{return false;}}
  };
}
export const evidenceCount = s => Object.keys(s.evidence).filter(i=>/^\d+$/.test(i)&&Number(i)>=0 && Number(i)<LESSON_COUNT).length;
export const stageDone = (s,n) => stageLessons(n).every(i=>Boolean(s.evidence[i]));
export const canLesson = (s,i,admin=s.settings.admin) => Number.isInteger(i) && i>=0 && i<LESSON_COUNT && (admin || i===0 || Boolean(s.evidence[i] || s.evidence[i-1]));
export function canRoute(s,route) {
  if (['home','map'].includes(route)) return true;
  if (route==='final') return s.settings.admin || evidenceCount(s)===LESSON_COUNT;
  if (route==='result') return s.settings.admin || s.restored;
  return lessonFromRoute(s,route)!==null;
}
export function lessonFromRoute(s,route,admin=s.settings.admin){
  const match=/^lesson\/(\d+)$/.exec(route);
  const index=match?Number(match[1]):-1;
  return canLesson(s,index,admin)?index:null;
}
const fail = message => ({ok:false,message});
const list = x => Array.isArray(x) ? x : [];
// Finish the first pass, then guide the learner back to the field that needs another look.
export function nextDiagnosisField(work={}) {
  return diagnosisFields.find(field=>!work[field.key]) || diagnosisFields.find(field=>work[field.key]!==field.answer);
}
// 2026-12-01: the first activity of facilities 2~5 waits for a prediction. Work begun (or finished) before this step
// existed goes straight on; the first facility keeps its own gate in lesson-activity.js.
const begun={2:w=>w.a||w.b,4:w=>list(w.lengths).length,6:w=>list(w.media).length,8:w=>w.heard||w.place||w.situation||w.person};
export const needsGuess = (i,w={},done=false) => {const l=lessons[i];return Boolean(l?.predict&&begun[l.base]&&!done&&!l.predict.choices[w.predict]&&!begun[l.base](w));};
export const reasonFits = w => noiseReasons.some(r=>r.id===w?.reason&&r.tools.some(t=>list(w.solutions).includes(t)));
export function checkLesson(s,i,stored=false) {
  const w=s.work[i]||{},earned=s.evidence?.[i]?.observation;
  if(!lessons[i])return fail('올바른 실험을 선택해 줘.');
  if(lessons[i].challenge)return checkChallenge(lessons[i].challenge,w.challenge)?{ok:true,message:lessons[i].summary}:fail('의뢰가 아직 남았어. 손잡이를 조절하고 한 번 더 들어 보자.');
  const current=lessons[i];i=current.base;
  if (i===0 && new Set(list(w.seen).filter(x=>['rubber','ruler','drum','fork'].includes(x))).size<2) return fail('다른 물체도 울려 봐. 두 가지를 비교하면 공통점이 보여.');
  if (i===1 && !(w.started && w.stopped)) return fail('먼저 울리기를 누른 다음, 소리가 나는 동안 눌러 멈춰 봐.');
  if (i===2) {
    if (![1,2,3].includes(w.a) || ![1,2,3].includes(w.b)) return fail('실험 A와 B를 각각 기록해 줘.');
    if (w.a===w.b) return fail('두 실험의 세기가 같아. 한쪽만 세기를 바꿔서 다시 쳐 볼까?');
  }
  if (i===3) {
    const pair=s.evidence[legacyIndex(2)]?.observation;
    if (!pair || pair.a===pair.b) return fail('먼저 볼륨 경기장의 관찰 활동에서 서로 다른 A/B 실험을 만들어 줘.');
    if (!(w.heardA && w.heardB) || w.pairKey!==`${pair.a},${pair.b}`) return fail('두 북을 모두 들어 봐.');
    if (w.choice!==(pair.a>pair.b ? 0 : 1)) return fail('두 북을 다시 듣고 콩알이 튄 높이를 비교해 봐.');
  }
  if (i===4 && new Set(list(w.lengths).filter(x=>[6,12,18].includes(x))).size<2) return fail('길이를 바꿔 두 가지 이상 튕겨 봐. 다른 조건은 그대로야.');
  if (i===5) {
    if (!w.targetHeard) return fail('먼저 목표 신호를 들어 봐.');
    if (JSON.stringify(w.pattern)!==JSON.stringify(legacyPitchTarget)) return fail('목표 신호 듣기를 다시 눌러. 헷갈린 자리의 소리를 비교하고 연주해 봐.');
  }
  if (i===6 && !['air','water','solid'].every(x=>list(w.media).includes(x))) return fail('공기·물·고체 실험을 각각 한 번씩 확인해 줘.');
  if (i===7 && !transferCases.every((c,k)=>w.verified?.[k]===c.answer)) return fail('아직 검증하지 않은 상황이 있어. 세 상황 모두 선택한 뒤 실험해 봐.');
  if (i===8) {
    if (!w.heard) return fail('현장 소리를 먼저 들어 봐.');
    if (nextDiagnosisField(w)) return fail('현장 소리를 다시 듣고, 그림과 제보에서 장소·시간·사람을 하나씩 찾아봐.');
  }
  if (i===9) {
    if (!s.evidence[legacyIndex(8)]) return fail('먼저 소음 관리센터에서 현장을 진단해 줘.');
    if (!list(w.solutions).some(x=>['pad','volume','time'].includes(x))) return fail('진단에 맞는 해결책을 하나 이상 적용해 줘.');
    if (!(w.before && w.after) || w.afterKey!==list(w.solutions).slice().sort().join(',')) return fail('현재 해결책의 적용 전과 적용 후 소리를 모두 들어 봐.');
    if (!stored && !reasonFits(w)) return fail(w.reason?'그 까닭은 네가 쓴 도구와 맞지 않아. 적용한 도구를 보고 적용 후 소리를 다시 들어 봐.':'소리가 줄어든 까닭을 네가 한 일에서 하나 골라 줘.');
  }
  if (legacyLessons[i]?.answer!==undefined && w.choice!==legacyLessons[i].answer) return fail(wrongChoice[i] || '관찰한 떨림과 소리를 다시 떠올려 봐. 선택을 바꾸고 다시 확인할 수 있어.');
  // 2026-12-11 (Q4 ㉠): the right conclusion is followed by how the learner knows. `basis` marks that only this card is missing.
  // Evidence earned before this step existed (no card in it) stays earned and is not asked again.
  if (!stored && current.basis && w.basis!==current.basis.answer && !(earned && earned.basis===undefined && w.basis===undefined))
    return {...fail(w.basis===undefined?'어떻게 알았는지 관찰한 것에서 하나 골라 줘.':'그건 네가 관찰한 것과 달라. 다시 살펴보고 골라 봐.'),basis:true};
  return {ok:true,message:current.summary};
}
/** True while the second question (how do you know?) is the one on screen. */
export const basisStep = (s,i) => {const r=checkLesson(s,i);return Boolean(r.basis||r.ok&&lessons[i]?.basis&&s.work[i]?.basis!==undefined);};
// Wrong-answer prompts point back to the evidence each activity actually produced.
const wrongChoice={
  1:'누르기 전과 누른 뒤를 다시 비교해 봐. 떨림이 멈췄을 때 소리는 어땠어?',
  4:'길이를 바꾸며 다시 들어 봐. 떨리는 부분이 짧을 때와 길 때 소리의 높낮이를 비교해.',
  6:'세 실험의 듣기를 번갈아 눌러. 감지기에서 들은 내용과 고른 설명을 비교해 봐.',
  9:'적용 전과 적용 후를 다시 들어 봐. 독서 시간에 들리는 소리가 어떻게 달라졌을까?'
};
// 2026-12-01: a wrong choice gets three steps — where to look again, what to compare, half worked out together.
// None names the answer. The count lives in the open screen only (app.js) and is never saved.
const wrongSteps={
  0:['울리는 동안 어디가 움직이는지 다시 봐.','아직 안 울려 본 물체도 울려 봐. 큰 물체와 작은 물체의 떨림 그림을 비교해.','‘큰 물체만’이 맞다면 작은 물체의 떨림 그림은 가만히 있어야 해. 작은 물체를 울려서 확인해 봐.'],
  1:['소리굽쇠를 울리고 잡는 순간의 소리를 들어 봐.','두 그림의 선을 비교해 봐. 물결치는 선과 평평한 선은 무엇이 다를까?','다시 울리고 잡아 봐. 소리가 사라진 순간, 선도 계속 물결쳤는지 확인해.'],
  3:['두 북을 다시 들으며 크기를 비교해 봐.','콩알이 튄 높이를 비교해 봐. 더 높이 튄 북은 어느 쪽이야?','지금 고른 북이 정말 더 컸다면 콩알도 더 높이 튀었어야 해. 두 높이 표시를 견주어 봐.'],
  4:['6 cm와 18 cm로 바꾸며 다시 들어 봐.','짧을 때와 길 때 소리를 번갈아 들어 봐. 어느 쪽이 더 가늘고 높게 들려?','떨림 그림을 봐. 짧은 자는 물결이 촘촘해. 촘촘하게 빨리 떨릴 때 소리는 어땠어?'],
  6:['감지기까지 소리가 갔는지 다시 들어 봐.','물속 종과 탁자 실험을 다시 들어 봐. 거기에서도 소리가 전해졌어?','‘공기만’이 맞다면 물속 종과 탁자 실험의 감지기는 조용해야 해. 정말 조용했는지 들어 봐.'],
  9:['적용 전과 후의 소리를 다시 비교해 들어 봐.','적용 후에도 북은 그대로 있어. 달라진 것은 북일까, 독서 시간에 들리는 소리일까?','‘영영 사라져’가 맞다면 적용 후에는 북을 쳐도 소리가 없어야 해. 적용 후를 다시 들어 봐.']
};
export function wrongStep(index,miss){
  const steps=wrongSteps[lessons[index]?.base];
  return steps?steps[Math.min(steps.length,Math.max(1,miss))-1]:null;
}
export function recordEvidence(s,i) {
  if(!Number.isInteger(i)||i<0||i>=LESSON_COUNT)return fail('올바른 실험을 선택해 줘.');
  const result=checkLesson(s,i);
  if (!result.ok) return result;
  if(lessons[i].base===2 && `${s.evidence[i]?.observation.a},${s.evidence[i]?.observation.b}`!==`${s.work[i].a},${s.work[i].b}`)s.work[legacyIndex(3)]={heardA:false,heardB:false};
  s.evidence[i]={summary:lessons[i].summary,observation:structuredClone(s.work[i]||{}),at:new Date().toISOString()};
  if (lessons[i].base===3) s.evidence[i].observation.pair=structuredClone(s.evidence[legacyIndex(2)].observation);
  if (lessons[i].base===9) s.evidence[i].observation.diagnosis=structuredClone(s.evidence[legacyIndex(8)].observation);
  return result;
}
export function checkFinal(s) {
  const wrong=finalTasks.map((t,i)=>s.finalAnswers[i]===t.answer ? -1 : i).filter(i=>i>=0);
  return {ok:wrong.length===0,wrong,eligible:evidenceCount(s)===LESSON_COUNT};
}

// 2026-12-17: the compare activity shows the learner's two records shuffled and unnamed (북 1 · 북 2), so the answer
// comes from what is heard and seen, not from remembering which one was hit harder. Fixed per pair (no new save
// field): each strength pair has one order, and across the six pairs the louder drum is left three times, right three.
// The saved choice keeps its meaning (0 = record A, 1 = record B); only the order on screen changes.
export const blindOrder = pair => (pair.a * 3 + pair.b) % 2 ? ['b', 'a'] : ['a', 'b'];
// 2026-12-21: the finished activity sets the learner's prediction next to the result (predict → observe → explain).
// Never graded: a different guess is shown as a changed idea, not as a mistake. '' when there was no prediction.
export function predictionEcho(lesson, choice) {
  const p = lesson?.predict, guess = p?.choices?.[choice];
  if (!guess || !Number.isInteger(p.fits)) return '';
  if (choice === p.choices.length - 1) return '처음엔 잘 몰랐지만, 직접 해 보고 알아냈어!';
  return choice === p.fits ? `내 예측 「${guess.replace(/\.$/, '')}」 → 실험 결과와 같았어!` : `내 예측 「${guess.replace(/\.$/, '')}」 → 해 보니 달랐어. 결과를 보고 생각을 고쳤어!`;
}
