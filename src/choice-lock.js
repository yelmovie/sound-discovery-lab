// 2026-12-05 (A8·F4): a wrong pick locks that activity's options until the learner observes again with a control the
// activity already has (ring again, listen again, look at the picture again). Pressing the options in turn no longer
// passes. Nothing here is saved or counted as a miss, nothing blocks for good, and no line names the answer.
// Keys are lesson indexes. mix and festival build their answer and are not here.
// 2026-12-26: the two rhythms, the drum strengths, the three notes and the melody build an answer too, but pressing the same few
// buttons over and over finished them, so a miss waits there as well, on the 2D screens and in the 3D runs. `card`: the picture to press again when it is not .scene-question.
// `flow`: played to a beat, so quick presses are never held back (rushed below); only a miss waits.
export const lockRules = {
  0: { pick: ['choice'], look: ['instrument'], say: '물체 두 개를 다시 울려 보고 골라 봐.' },
  2: { pick: ['challenge-select'], look: ['challenge-listen'], say: '다시 울려 보고 골라 봐.' },
  3: { pick: ['challenge-ring', 'challenge-rest'], look: ['look'], card: '.signal-score', flow: true, say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  5: { pick: ['choice'], look: ['sample-play'], say: '두 북이 떨리는 모습을 모두 다시 보고 골라 봐.' },
  6: { pick: ['challenge-strike'], look: ['look'], card: '.signal-friends', say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  7: { pick: ['challenge-beat'], look: ['look'], card: '.puppet.is-target', flow: true, say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  9: { pick: ['note'], look: ['target'], flow: true, say: '목표 신호 듣기를 다시 눌러. 헷갈린 자리의 소리를 비교하고 연주해 봐.' },
  10: { pick: ['challenge-note'], look: ['challenge-listen'], flow: true, say: '목표 멜로디를 먼저 듣고 만들어 줘.' },
  13: { pick: ['case-choice'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  14: { pick: ['challenge-zone'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  16: { pick: ['diagnostic'], look: ['noise-scene'], say: '현장 소리를 다시 듣고 골라 봐.' },
  17: { pick: ['reason'], look: ['noise-before', 'noise-after'], say: '적용 전과 후를 둘 다 다시 듣고 골라 봐.' },
  18: { pick: ['challenge-solution'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' }
};

/** Things to observe. The pointing hand may rest on a group of these, never on a group of options to choose among. */
export const lookActions = new Set([...Object.values(lockRules).flatMap(rule => rule.look), 'fork-start', 'fork-stop', 'pluck', 'ruler-length', 'medium', 'challenge-join']);

/** The picture card a 'look' presses again. */
export const lookCard = rule => rule.card || '.scene-question';
/** Where the glow goes while locked: on the picture itself, not around the words beside it. */
export const lookTarget = rule => rule.look.map(a => a === 'look' ? rule.card || '.scene-question .scene-figure' : `[data-action="${a}"]`).join(', ');

/** 'lock' after a wrong pick, 'block' a pick while locked, 'open' on an observation, otherwise 'pass'. */
export function lockGate(locked, index, action, missed = false) {
  const rule = lockRules[index];
  if (!rule) return 'pass';
  if (rule.look.includes(action)) return 'open';
  if (!rule.pick.includes(action)) return 'pass';
  if (locked) return 'block';
  return missed ? 'lock' : 'pass';
}

// 2026-12-11 (Q4 ㉡): one press of any observation no longer opens the options. The lock opens when the observation the
// hint points at is done again: every key in `all`, or `distinct` different ones. Activities not listed open on one look.
// Nothing is saved or counted, and the picture cards ('look') stay open-able forever, so nobody is stuck.
/** How long the redone observation is listened to or looked at before the options open. */
export const LOOK_AGAIN_MS = 1300;
export const lockRedo = {
  0: { distinct: 2 },
  5: { all: ['sample-play:a', 'sample-play:b'] },
  17: { all: ['noise-before', 'noise-after'] }
};
/** What one observation press counts as: the object or the recording it was made with. */
export const lookKey = (action, data = {}) => action === 'instrument' ? `instrument:${data.tool}`
  : action === 'sample-play' ? `sample-play:${data.slot}` : action;
/** Observations still to redo before the options open (0 = open). */
export function lockLeft(index, seen = new Set()) {
  const redo = lockRedo[index];
  if (!redo) return seen.size ? 0 : 1;
  return redo.all ? redo.all.filter(key => !seen.has(key)).length : Math.max(0, redo.distinct - seen.size);
}
const keySelector = key => { const [action, value] = key.split(':'); return value === undefined ? `[data-action="${action}"]` : `[data-action="${action}"][data-slot="${value}"]`; };
/** Where the glow goes next while locked: the observations not redone yet. */
export function redoTarget(index, seen = new Set()) {
  const rule = lockRules[index], redo = lockRedo[index];
  if (!rule) return '';
  if (redo?.all) return redo.all.filter(key => !seen.has(key)).map(keySelector).join(', ') || lookTarget(rule);
  if (index === 0) return ['rubber', 'ruler', 'drum', 'fork'].filter(tool => !seen.has(`instrument:${tool}`)).map(tool => `[data-action="instrument"][data-tool="${tool}"]`).join(', ');
  return lookTarget(rule);
}

// 2026-12-11 (Q4 ㉠): a pick made in a flurry of presses is not taken. Pressing everything fast used to reach the right
// option by chance; now 삐오 asks to slow down and the pick waits for an unhurried press. Nothing is counted or locked.
// Observing (ringing, listening, looking) and playing a rhythm or a melody are never held back.
export const RUSH_TAPS = 4, RUSH_MS = 1600;
export const RUSH_SAY = '천천히! 하나씩 살펴보고 골라 봐.';
export const isPick = (index, action) => action === 'word-card' || Boolean(!lockRules[index]?.flow && lockRules[index]?.pick.includes(action));
/** `times`: when the presses before this one were made. True when this is at least the fourth within RUSH_MS. */
export const rushed = (times, now) => times.filter(t => now - t < RUSH_MS).length >= RUSH_TAPS - 1;
