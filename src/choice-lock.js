// 2026-12-05 (A8·F4): a wrong pick locks that activity's options until the learner observes again with a control the
// activity already has (ring again, listen again, look at the picture again). Pressing the options in turn no longer
// passes. Nothing here is saved or counted as a miss, nothing blocks for good, and no line names the answer.
// Keys are lesson indexes. Activities that build the answer (rhythm, sort, melody, mix, festival, signal swipe) are not here.
export const lockRules = {
  0: { pick: ['choice', 'basis'], look: ['instrument'], say: '물체 두 개를 다시 울려 보고 골라 봐.' },
  1: { pick: ['choice', 'basis'], look: ['fork-start', 'fork-stop'], say: '소리굽쇠를 다시 울리고 잡아 본 뒤 골라 봐.' },
  2: { pick: ['challenge-select'], look: ['challenge-listen'], say: '다시 울려 보고 골라 봐.' },
  5: { pick: ['choice', 'basis'], look: ['sample-play'], say: 'A와 B를 둘 다 다시 듣고 골라 봐.' },
  8: { pick: ['choice', 'basis'], look: ['pluck', 'ruler-length'], say: '길이를 바꿔 두 소리를 다시 듣고 골라 봐.' },
  12: { pick: ['choice', 'basis'], look: ['medium'], say: '물과 고체 실험을 다시 듣고 골라 봐.' },
  13: { pick: ['case-choice'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  14: { pick: ['challenge-zone'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  15: { pick: ['challenge-zone'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' },
  16: { pick: ['diagnostic'], look: ['noise-scene'], say: '현장 소리를 다시 듣고 골라 봐.' },
  17: { pick: ['reason', 'choice'], look: ['noise-before', 'noise-after'], say: '적용 전과 후를 둘 다 다시 듣고 골라 봐.' },
  18: { pick: ['challenge-solution'], look: ['look'], say: '그림을 눌러 다시 살펴보고 골라 봐.' }
};

/** Things to observe. The pointing hand may rest on a group of these, never on a group of options to choose among. */
export const lookActions = new Set(Object.values(lockRules).flatMap(rule => rule.look));

/** Where the glow goes while locked. 'look' is the picture card (.scene-question) of a picture-only question. */
export const lookTarget = rule => rule.look.map(a => a === 'look' ? '.scene-question' : a === 'ruler-length' ? '#ruler-length' : `[data-action="${a}"]`).join(', ');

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
  1: { all: ['fork-start', 'fork-stop'] },
  5: { all: ['sample-play:a', 'sample-play:b'] },
  8: { distinct: 2 },
  12: { all: ['medium:water', 'medium:solid'] },
  17: { all: ['noise-before', 'noise-after'] }
};
/** What one observation press counts as: the object, the recording, the material or the ruler length it was made with. */
export const lookKey = (action, data = {}, w = {}) => action === 'instrument' ? `instrument:${data.tool}`
  : action === 'sample-play' ? `sample-play:${data.slot}` : action === 'medium' ? `medium:${data.medium}`
  : action === 'pluck' ? `length:${w.length || 18}` : action === 'ruler-length' ? `length:${data.length}` : action;
/** Observations still to redo before the options open (0 = open). */
export function lockLeft(index, seen = new Set()) {
  const redo = lockRedo[index];
  if (!redo) return seen.size ? 0 : 1;
  return redo.all ? redo.all.filter(key => !seen.has(key)).length : Math.max(0, redo.distinct - seen.size);
}
const keySelector = key => { const [action, value] = key.split(':'); return value === undefined ? `[data-action="${action}"]` : `[data-action="${action}"][data-${action === 'sample-play' ? 'slot' : action}="${value}"]`; };
/** Where the glow goes next while locked: the observations not redone yet. */
export function redoTarget(index, seen = new Set()) {
  const rule = lockRules[index], redo = lockRedo[index];
  if (!rule) return '';
  if (index === 1) return '#fork-control'; // one button: ring, then hold
  if (redo?.all) return redo.all.filter(key => !seen.has(key)).map(keySelector).join(', ') || lookTarget(rule);
  if (index === 0) return ['rubber', 'ruler', 'drum', 'fork'].filter(tool => !seen.has(`instrument:${tool}`)).map(tool => `[data-action="instrument"][data-tool="${tool}"]`).join(', ');
  if (index === 8) return '#ruler-length';
  return lookTarget(rule);
}

// 2026-12-11 (Q4 ㉠): a pick made in a flurry of presses is not taken. Pressing everything fast used to reach the right
// option by chance; now 삐오 asks to slow down and the pick waits for an unhurried press. Nothing is counted or locked.
// Observing (ringing, listening, looking) and playing a rhythm or a melody are never held back.
export const RUSH_TAPS = 4, RUSH_MS = 1600;
export const RUSH_SAY = '천천히! 하나씩 살펴보고 골라 봐.';
/** The signal drum has no lock rule (it builds the answer), but each strike is an answer. */
const rushPicks = { 6: ['challenge-strike'] };
export const isPick = (index, action) => Boolean(lockRules[index]?.pick.includes(action) || rushPicks[index]?.includes(action));
/** `times`: when the presses before this one were made. True when this is at least the fourth within RUSH_MS. */
export const rushed = (times, now) => times.filter(t => now - t < RUSH_MS).length >= RUSH_TAPS - 1;
