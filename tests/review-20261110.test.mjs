import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { freshState, checkLesson } from '../src/model.js';
import { lessons, legacyIndex } from '../src/data.js';
import { runChallenge, challengeView } from '../src/challenges.js';
import { instrumentSamples } from '../src/samples.js';
import { concepts } from '../src/concepts.js';

const sound={play(){},sequence(){},stop(){}};
const h={button:(label)=>`<button>${label}</button>`,icon:()=>'',prop:()=>'',toolGraphic:()=>'',wave:()=>''};

test('parts success messages use the right subject particle', () => {
  const w={},messages=[];
  for(const answer of [1,1,0]){runChallenge('parts',w,'listen',{},sound);runChallenge('parts',w,'select',{value:answer},sound);messages.push(w.challenge.message);}
  assert.deepEqual(messages,['맞아! 팽팽한 줄이 먼저 떨리기 시작했어. 나무 몸통은 줄의 떨림을 받아 뒤따라 함께 울려.','맞아! 삼각형 쇠막대가 먼저 떨리기 시작했어.','맞아! 두드린 음판이 먼저 떨리기 시작했어.']);
});

test('sensor labels write 물속 as one word', () => {
  const w={challenge:{proof:['air']}};
  const html=challengeView('sensor',w,h);
  assert.match(html,/물속 마이크/);
  assert.match(html,/<b>물<\/b>/);
  assert.doesNotMatch(html,/물 속/);
});

test('stopping the fork answer says the sound stops with the vibration', () => {
  // 2026-11-30: the answer is the picture recorded after the grab; the sentence stays in the summary.
  assert.equal(lessons[legacyIndex(1)].choices[lessons[legacyIndex(1)].answer],'잡은 뒤 그림');
  assert.match(lessons[legacyIndex(1)].summary,/떨림이 멈추면 소리도 멈춰/);
});

test('wrong answers on pitch and transfer point back to their own evidence', () => {
  const s=freshState();
  s.work[legacyIndex(4)]={lengths:[18,6],choice:1};
  assert.match(checkLesson(s,legacyIndex(4)).message,/높낮이/);
  s.work[legacyIndex(6)]={media:['air','water','solid'],choice:0};
  assert.match(checkLesson(s,legacyIndex(6)).message,/세 실험의 듣기.*고른 설명을 비교/);
  s.work[legacyIndex(0)]={seen:['rubber','fork'],choice:1};
  assert.match(checkLesson(s,legacyIndex(0)).message,/떨림과 소리/);
});

test('completed resident requests show the activity summary', () => {
  const html=challengeView('parts',{challenge:{proof:['1','1','0']}},{...h,summary:lessons[2].summary});
  assert.match(html,/class="challenge-summary"/);
  assert.ok(html.includes(lessons[2].summary));
});

test('recordings are evened out so no medium sounds louder because of its file', () => {
  // 0.5 s RMS of each recording (dBFS), measured with ffmpeg volumedetect.
  const rms={drum:-15.1,fork:-8.4,solid:-23.1};
  const level=k=>rms[k]+20*Math.log10(instrumentSamples[k].gain);
  const levels=['drum','fork','solid'].map(level);
  assert.ok(Math.max(...levels)-Math.min(...levels)<=2.5,`transfer media within 2.5 dB: ${levels.map(x=>x.toFixed(1))}`);
  // Full force must not clip: peak 0.785 (ruler -2.1 dBFS) × 0.6 × gain stays under 1.
  assert.ok(0.785*0.6*instrumentSamples.ruler.gain<1);
});

test('concept films carry a playback volume and the pitch film stays at full volume', () => {
  for(const c of concepts)assert.ok(c.volume>0&&c.volume<=1,c.id);
  assert.equal(concepts.find(c=>c.id==='pitch').volume,1);
});

test('signal restoration keys get shorter as the note gets higher', async () => {
  const css=await readFile(new URL('../src/signal-restoration.css',import.meta.url),'utf8');
  const height=selector=>Number(new RegExp(`${selector.replace(/[.()]/g,'\\$&')}\\{[^}]*min-height:(\\d+)px`).exec(css)?.[1]);
  const low=height('.signal-keys button'),mid=height('.signal-keys button:nth-child(2)'),high=height('.signal-keys button:nth-child(3)');
  assert.ok(low>mid&&mid>high,`도 ${low} > 미 ${mid} > 솔 ${high}`);
  const compact = css.slice(css.indexOf('@media(max-height:650px)'), css.indexOf('@media(prefers-reduced-motion'));
  const compactHeight = (selector, fallback) => Number(new RegExp(`${selector.replace(/[.()]/g,'\\$&')}\\{[^}]*min-height:(\\d+)px`).exec(compact)?.[1] || fallback);
  const compactKeys = [compactHeight('.signal-keys button', low), compactHeight('.signal-keys button:nth-child(2)', mid), compactHeight('.signal-keys button:nth-child(3)', high)];
  assert.ok(compactKeys[0] > compactKeys[1] && compactKeys[1] > compactKeys[2], `compact pitch order ${compactKeys}`);
});
