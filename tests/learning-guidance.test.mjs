import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, checkLesson } from '../src/model.js';
import { lessons, stages, legacyIndex } from '../src/data.js';
import { coachFor } from '../src/companion.js';

test('all twenty activities connect an inquiry and a discovery to a standard', () => {
  assert.equal(lessons.length, 20);
  for (const [i, lesson] of lessons.entries()) {
    assert.ok(lesson.inquiry?.length > 8, lesson.title);
    // The last activity of a facility has none: the learner makes that sentence (my-sentence.js).
    if (i % 4 === 3) assert.equal(lesson.discovery, undefined); else assert.ok(lesson.discovery?.length > 8, lesson.title);
    assert.deepEqual(lesson.standards, stages[lesson.stage].standards);
  }
  assert.ok(stages.every(stage => stage.nextInquiry?.length > 8));
});

test('a changed strike force points back to the drum without inventing evidence', () => {
  const state = freshState();
  state.work[4] = { a: 1, force: 1 };
  assert.equal(coachFor(state, 4).target, '#force');
  state.work[4].force = 3;
  assert.equal(coachFor(state, 4).target, '[data-action="hit"]');
  assert.match(coachFor(state, 4).text, /북/);
  assert.equal(state.work[4].b, undefined);
});

test('signal and two-variable mixing guide adjustment before playing', () => {
  const state = freshState();
  state.work[6] = { challenge: { proof: ['1'] } };
  assert.equal(coachFor(state, 6).target, '.swipe-pad');
  assert.doesNotMatch(coachFor(state, 6).text, /길게|짧게|세게|살살/, 'the swipe hint never names the matching strength');
  state.work[11] = { challenge: {} };
  assert.equal(coachFor(state, 11).target, '#mix-length');
  state.work[11].challenge.length = 18;
  assert.equal(coachFor(state, 11).target, '#mix-force');
  state.work[11].challenge.force = 3;
  const beforeCheck = coachFor(state, 11);
  assert.equal(beforeCheck.target, '[data-action="challenge-check"]');
  state.work[11].challenge.length = 6;
  state.work[11].challenge.force = 1;
  assert.deepEqual(coachFor(state, 11), beforeCheck);
  assert.deepEqual(state.evidence, {});
});

test('cheer-drum guidance points at the timing button', () => {
  const state = freshState();
  state.work[7] = { challenge: { sequence: [1] } };
  assert.equal(coachFor(state, 7).target, '.cheer-hit');
  assert.match(coachFor(state, 7).text, /알맞은 칸/);
});

test('with reduced motion the cheer drum talks about, and points at, the strength buttons that are on screen', async () => {
  const { experimentPlan } = await import('../src/experiment-player.js');
  const { runChallenge } = await import('../src/challenges.js');
  const state = freshState(), sound = { play() {}, sequence() {}, stop() {}, effect() {} };
  globalThis.matchMedia = () => ({ matches: true });
  try {
    const cue = coachFor(state, 7);
    assert.equal(cue.target, '.cheer-steps .swipe-step');
    const last = experimentPlan(7).at(-1);
    assert.equal(last.nextSelector, cue.target);
    const w = { challenge: {} }, said = [cue.text, last.message];
    for (let n = 0; n < 3; n++) { runChallenge('sort', w, 'beat', { value: '3' }, sound); said.push(w.challenge.message); }
    for (const text of said) assert.doesNotMatch(text, /표시|칸|지금 치기/, text);
  } finally { delete globalThis.matchMedia; }
  assert.equal(coachFor(state, 7).target, '.cheer-hit');
});

test('deep sound and melody hints return to listening without preselecting an answer or playing a sequence', () => {
  const state = freshState();
  const melody = lessons.findIndex(lesson => lesson.challenge === 'melody');
  const pattern = legacyIndex(5);
  state.work[0] = { seen: ['rubber', 'drum'], choice: 1 };
  state.work[melody] = { challenge: { heard: true, sequence: [6, 6, 6] } };
  state.work[pattern] = { targetHeard: true, pattern: [6, 6, 6] };
  const before = structuredClone(state);
  assert.match(coachFor(state, 0, 2).target, /instrument/);
  assert.doesNotMatch(coachFor(state, 0, 2).text, /공통점은 떨림/);
  assert.match(coachFor(state, melody, 2).target, /challenge-listen/);
  assert.match(coachFor(state, melody, 2).text, /다시 듣기.*헷갈린 칸/);
  assert.doesNotMatch(coachFor(state, melody, 2).text, /짧은 자|긴 자|높은 소리|낮은 소리/);
  const response = checkLesson(state, pattern);
  assert.equal(response.ok, false);
  assert.match(response.message, /목표 신호 듣기.*비교/);
  assert.doesNotMatch(response.message, /→|긴 자|낮음|높음|중간/);
  assert.deepEqual(state, before);
});

test('삐오 faces the next step: left or right, nose up for things above', async () => {
  const { pioAim } = await import('../src/tap-cue.js');
  assert.deepEqual(pioAim({ x: 160, y: 760 }, { x: 1100, y: 760 }), { flip: 1, tilt: 0 });
  assert.equal(pioAim({ x: 160, y: 760 }, { x: 40, y: 760 }).flip, -1);
  const up = pioAim({ x: 160, y: 760 }, { x: 300, y: 400 });
  assert.equal(up.flip, 1); assert.equal(up.tilt, -32);
  assert.ok(pioAim({ x: 160, y: 760 }, { x: 900, y: 550 }).tilt < 0);
});

test('a tilted 삐오 is lifted so its lowest corner never drops below the untilted picture', async () => {
  const { pioLift } = await import('../src/tap-cue.js');
  assert.equal(pioLift(54, 0), 0);
  for (const tilt of [-32, -21, -9, 14]) {
    const r = Math.abs(tilt) * Math.PI / 180, dip = 27 * (Math.sin(r) + Math.cos(r)) - 27;
    assert.ok(pioLift(54, tilt) >= dip && pioLift(54, tilt) < dip + 1, `tilt ${tilt}`);
  }
});
