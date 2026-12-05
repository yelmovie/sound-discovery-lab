// 2026-12-05 (A8·F4): a wrong pick locks that activity's options until the learner observes again with a control the
// activity already has (ring again, listen again, look at the picture again). Pressing the options in turn no longer
// passes. Nothing here is saved or counted as a miss, nothing blocks for good, and no line names the answer.
// Keys are lesson indexes. Activities that build the answer (rhythm, sort, melody, mix, festival, signal swipe) are not here.
export const lockRules = {
  0: { pick: ['choice'], look: ['instrument'], say: '물체를 다시 울려 보고 골라 봐.' },
  1: { pick: ['choice'], look: ['fork-start'], say: '소리굽쇠를 다시 울려 보고 골라 봐.' },
  2: { pick: ['challenge-select'], look: ['challenge-listen'], say: '다시 울려 보고 골라 봐.' },
  5: { pick: ['choice'], look: ['sample-play'], say: 'A와 B를 다시 듣고 골라 봐.' },
  8: { pick: ['choice'], look: ['pluck', 'ruler-length'], say: '자를 다시 튕겨 듣고 골라 봐.' },
  12: { pick: ['choice'], look: ['medium'], say: '실험을 다시 듣고 골라 봐.' },
  13: { pick: ['case-choice'], look: ['look'], say: '그림을 다시 보고 골라 봐.' },
  14: { pick: ['challenge-zone'], look: ['look'], say: '그림을 다시 보고 골라 봐.' },
  15: { pick: ['challenge-zone'], look: ['look'], say: '이야기를 다시 보고 골라 봐.' },
  16: { pick: ['diagnostic'], look: ['noise-scene'], say: '현장 소리를 다시 듣고 골라 봐.' },
  17: { pick: ['reason', 'choice'], look: ['noise-before', 'noise-after'], say: '적용 전과 후를 다시 듣고 골라 봐.' },
  18: { pick: ['challenge-solution'], look: ['look'], say: '그림을 다시 보고 골라 봐.' }
};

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
