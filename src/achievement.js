// Achievement record (2026-12-01): how many misses and which help step each activity needed, kept beside the evidence
// under one new save key. The level shown to the learner and the teacher is worked out here and never saved.
import { lessons, LESSON_COUNT } from './data.js';

// Curriculum sentences (docs/TEACHER-GUIDE.md section 2) in a child's words. Activities follow lessons[].standards.
export const standardGoals = [
  {code:'4과07-01',goal:'여러 물체로 소리를 내 보고, 소리가 나는 물체는 떨린다고 설명해요.'},
  {code:'4과07-02',goal:'큰 소리와 작은 소리, 높은 소리와 낮은 소리를 구분하고 직접 만들어요.'},
  {code:'4과07-03',goal:'소리가 여러 물질을 통해 전달되는 것을 살펴보고, 소음을 줄이는 방법을 찾아요.'}
].map(g=>({...g,lessons:lessons.flatMap((l,i)=>l.standards.includes(g.code)?[i]:[])}));

// `done`: finished before this record existed, so nothing is claimed about help.
export const levelNames = {solo:'혼자 해냈어요',helped:'도움받아 해냈어요',done:'해냈어요',trying:'아직 도전 중'};
export const helpNames = ['도움 없이','다시 볼 곳 안내','비교할 단서','함께 절반 풀기'];

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const int = (value,max) => Number.isInteger(value) && value>0 ? Math.min(value,max) : 0;
const pair = raw => ({tries:int(raw.tries,999),help:int(raw.help,3)});

export function cleanAchievement(raw) {
  const result={};
  if(!object(raw))return result;
  for(let i=0;i<LESSON_COUNT;i++){
    const r=raw[i];if(!object(r))continue;
    const entry=Number.isInteger(r.tries)?pair(r):{};
    if(object(r.run))entry.run=pair(r.run);
    if(Object.keys(entry).length)result[i]=entry;
  }
  return result;
}
/** Something in the open run: a miss (counted) or a hint asked for. step 1 where to look, 2 a clue, 3 half solved together. */
export function noteHelp(state,i,step,miss=true) {
  const entry=(state.achievement??={})[i]??={},run=entry.run??={tries:0,help:0};
  if(miss)run.tries=Math.min(999,run.tries+1);
  run.help=Math.max(run.help,int(step,3));
}
/** "다시 도전" on a finished request starts a clean run, so a replay without a single miss is still kept. */
export function openRun(state,i) {
  ((state.achievement??={})[i]??={}).run={tries:0,help:0};
}
/** The open run reached its evidence. The run that needed the least help is the one kept. True when it is the kept one. */
export function closeRun(state,i) {
  const entry=(state.achievement??={})[i]??={},run=entry.run||{tries:0,help:0};
  delete entry.run;
  const better=!Number.isInteger(entry.tries)||run.help<entry.help||run.help===entry.help&&run.tries<entry.tries;
  if(better){entry.tries=run.tries;entry.help=run.help;}
  return better;
}
export function activityLevel(state,i) {
  if(!state.evidence?.[i])return 'trying';
  const entry=state.achievement?.[i];
  return !Number.isInteger(entry?.tries)?'done':entry.help>2?'helped':'solo';
}
/** One curriculum standard: every activity done and none needed more than the second help step -> solo. */
export function standardLevel(state,group) {
  const levels=group.lessons.map(i=>activityLevel(state,i));
  return ['trying','helped','done'].find(level=>levels.includes(level))||'solo';
}
