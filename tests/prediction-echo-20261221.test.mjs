import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons, finalTasks } from '../src/data.js';
import { predictionEcho } from '../src/model.js';

test('every prediction names the choice its experiment bears out, and the finished activity echoes it back', () => {
  const predicted = lessons.map((l, i) => l.predict ? i : -1).filter(i => i >= 0);
  assert.deepEqual(predicted, [0, 4, 8, 12, 16]);
  for (const i of predicted) {
    const p = lessons[i].predict;
    assert.ok(Number.isInteger(p.fits) && p.fits < p.choices.length - 1, `lesson ${i} fits a real guess`);
    assert.match(predictionEcho(lessons[i], p.fits), /같았어/);
    assert.match(predictionEcho(lessons[i], p.choices.length - 1), /잘 몰랐지만/);
    const other = p.choices.findIndex((_, k) => k !== p.fits && k !== p.choices.length - 1);
    assert.match(predictionEcho(lessons[i], other), /생각을 고쳤어/);
  }
  assert.equal(predictionEcho(lessons[0], undefined), '', 'an old save without a prediction shows nothing');
  assert.equal(predictionEcho(lessons[1], 0), '', 'an activity without a prediction shows nothing');
});

test('final mission wrong options are misconceptions, not throwaways', () => {
  for (const t of finalTasks) assert.ok(!t.options.some(o => /밝게 비추|^빛$/.test(o)));
});

// 2026-12-22: the prediction is said once on a screen. Before the activity is saved it is the small tag beside the
// question; once it is saved the discovery line echoes it, so the tag is gone.
test('a saved activity does not repeat the prediction beside the question', async () => {
  const { activity } = await import('../src/lesson-activity.js'), { freshState } = await import('../src/model.js');
  const button = (label, action, attrs = '') => `<button data-action="${action}" ${attrs}>${label}</button>`;
  const helpers = { state: freshState(), playingUntil: 0, lastObject: null, button, icon: () => '', prop: () => '', toolGraphic: () => '', wave: () => '', voiceButton: () => '' };
  const work = { seen: ['rubber', 'fork'], predict: 0, choice: 0 };
  assert.match(activity(0, work, helpers), /class="my-guess"/, 'still answering: the tag reminds the learner of the guess');
  assert.doesNotMatch(activity(0, work, { ...helpers, saved: true }), /class="my-guess"/, 'saved: the echo line carries it');
  assert.match(activity(0, { ...work, predict: undefined }, { ...helpers, saved: true }), /answer-question/);
});
