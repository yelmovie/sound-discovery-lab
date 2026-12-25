// "나의 성취 기록" (2026-12-01): the learner's three goals with a level in plain words, the same record per activity
// for the teacher, and a one-page print document. Nothing here is saved and nothing leaves the device.
import { lessons } from './data.js';
import { mySentence } from './my-sentence.js';
import { standardGoals, levelNames, helpNames, activityLevel, standardLevel } from './achievement.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const medalFile = {solo:'record/level-solo',helped:'record/level-helped',trying:'record/level-trying',done:'map-nodes/badge-check'};
const medal = (level,base='') => `<img class="record-medal" src="${base}/image/generated/${medalFile[level]}.webp" alt="" draggable="false">`;

const goalRows = (state,base) => standardGoals.map(group=>{
  const found=[...new Set(group.lessons.map(i=>lessons[i].stage))].map(stage=>mySentence(state,stage)).filter(Boolean);
  const level=standardLevel(state,group),done=group.lessons.filter(i=>state.evidence?.[i]).length;
  return `<li class="record-goal" data-level="${level}">${medal(level,base)}<div class="record-text"><b class="record-level">${levelNames[level]}</b><p class="record-goal-text">${esc(group.goal)}</p><span class="record-count">활동 ${group.lessons.length}개 가운데 ${done}개 완료</span>${found.length?`<p class="record-found"><b>내가 알아낸 것</b>${found.map(text=>`<span>${esc(text)}</span>`).join('')}</p>`:''}</div></li>`;
}).join('');

const detailRows = state => lessons.map((lesson,i)=>{
  const level=activityLevel(state,i),entry=state.achievement?.[i],known=Number.isInteger(entry?.tries);
  return `<tr data-level="${level}"><th scope="row">${i+1}. ${esc(lesson.title)}</th><td>${lesson.standards.join(', ')}</td><td>${known?`${entry.tries}번`:'-'}</td><td>${known?helpNames[entry.help]:'-'}</td><td>${levelNames[level]}</td></tr>`;
}).join('');
const detailTable = state => `<table class="record-table"><thead><tr><th scope="col">활동</th><th scope="col">성취기준</th><th scope="col">틀린 횟수</th><th scope="col">받은 도움</th><th scope="col">결과</th></tr></thead><tbody>${detailRows(state)}</tbody></table>`;
const notes = '<p class="record-note">‘해냈어요’는 이 기록이 생기기 전에 끝낸 활동이야. 기록은 이 기기에만 남고 이름은 담지 않아.</p>';

/** Modal body: three goals for the learner, the per-activity table folded for the teacher. */
export function recordView(state) {
  const canImprove=standardGoals.some(group=>['helped','done'].includes(standardLevel(state,group)));
  return `<section class="record-sheet"><ul class="record-goals">${goalRows(state,'')}</ul>
    ${canImprove?'<p class="record-tip">끝낸 활동을 다시 해서 도움 없이 해내면 ‘혼자 해냈어요’로 바뀌어요.</p>':''}
    <details class="record-detail"><summary>선생님용 자세히 보기</summary>${detailTable(state)}${notes}</details></section>`;
}

/** A stand-alone A4 page (own styles, absolute picture addresses) so the certificate's print rules never touch it. */
export function recordPrintDocument(state,origin,date) {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>나의 성취 기록 · 울림도시 대작전</title><style>
@page{size:A4 portrait;margin:12mm}
*{box-sizing:border-box}body{margin:0;font-family:"NanumSquareNeo","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#17394b;font-size:11pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-size:18pt;margin:0}header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #17394b;padding-bottom:3mm;margin-bottom:4mm}header p{margin:0;font-size:10pt}
ul{list-style:none;margin:0 0 4mm;padding:0;display:grid;gap:2mm}
.record-goal{display:flex;gap:4mm;align-items:center;border:1px solid #9bb3ac;border-radius:3mm;padding:2mm 4mm;break-inside:avoid}
.record-medal{width:13mm;height:auto}.record-level{font-size:13pt}.record-goal-text{margin:0}.record-found{margin:1mm 0 0}.record-found b{margin-right:2mm}.record-found span{display:block}.record-count{font-size:10pt}
table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{border:1px solid #9bb3ac;padding:1.1mm 2mm;text-align:left}thead th{background:#e6f1ee}tbody th{font-weight:400}
.record-note{font-size:9pt;margin:3mm 0 0}
</style></head><body><header><h1>나의 성취 기록</h1><p>울림도시 대작전 · 소리의 성질 · ${esc(date)}</p></header>
<ul>${goalRows(state,origin)}</ul>${detailTable(state)}
<p class="record-note">혼자 해냈어요: 모든 활동을 끝냈고 ‘함께 절반 풀기’ 도움을 받은 활동이 없음 · 도움받아 해냈어요: 모든 활동을 끝냈고 그 도움을 받은 활동이 있음 · 해냈어요: 기록이 생기기 전에 끝낸 활동 · 아직 도전 중: 남은 활동이 있음.<br>이 기록은 이 기기의 브라우저에만 저장되며 이름·개인정보를 담지 않고 밖으로 보내지 않습니다.</p></body></html>`;
}

/** Beside "다시 도전" on a finished request: the kept record and what another try can change. */
export function recordChip(state,i) {
  const level=activityLevel(state,i),entry=state.achievement?.[i];
  if(level==='trying')return '';
  const line=level==='done'?'다시 도전하면 기록이 남아.':level==='helped'?'다시 도전해서 도움 없이 해내 볼까?':entry.tries?`${entry.tries}번 다시 생각했어. 다시 도전해서 줄여 볼까?`:'한 번도 틀리지 않았어!';
  return `<p class="my-record" data-level="${level}">${medal(level)}<span><b>${levelNames[level]}</b><span>${line}</span></span></p>`;
}
