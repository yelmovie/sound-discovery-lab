// 2026-12-11: after a few idle seconds a pointing hand shows where to press next (sooner when a press was just held back).
// It points at the next control or at a whole group of options, never at one answer among them. One element, kept
// outside the re-rendered page so the idle wait restarts on every update.
let cue;
export function placeTapCue(target, soon = false) {
  if (typeof document === 'undefined') return;
  cue?.remove();
  const box = target?.isConnected ? target.getBoundingClientRect() : null;
  if (!box?.width || !box.height) return;
  cue ??= Object.assign(document.createElement('i'), { className: 'tap-cue', innerHTML: '<img src="/image/generated/ui/tap-hand.webp" alt="" draggable="false">' });
  cue.setAttribute('aria-hidden', 'true');
  // On a big target (a drum to swipe, a picture) the hand sits inside it: below it there may be buttons it would seem to point at.
  const size = Math.round(Math.max(52, Math.min(72, innerWidth * .05))), inside = box.height >= size * 2, below = inside || box.bottom + size * .8 <= innerHeight;
  cue.style.cssText = `--size:${size}px;left:${Math.round(Math.min(innerWidth - size, Math.max(0, box.left + box.width / 2 - size / 2)))}px;top:${Math.round(inside ? box.top + box.height / 2 : below ? box.bottom - size * .2 : box.top - size * .8)}px`;
  cue.classList.toggle('from-above', !below);
  cue.classList.toggle('soon', soon);
  document.body.append(cue);
}
// 2026-12-17: 삐오 turns toward the next step (the same control or group the hand uses), so each screen has its own look.
// flip -1 faces left; tilt is degrees, up is negative, softened and capped so the bird never stands on its tail.
export function pioAim(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  return { flip: dx < -24 ? -1 : 1, tilt: Math.round(Math.max(-32, Math.min(14, Math.atan2(dy, Math.abs(dx)) * 108 / Math.PI))) };
}
// A tilted bird's corner dips below its own box (10 px at the steepest tilt). The footer it sits in must not grow,
// so the bird is lifted by exactly that dip: its lowest point stays where the untilted picture's bottom was.
export const pioLift = (size, tilt) => { const r = Math.abs(tilt) * Math.PI / 180; return Math.ceil(size / 2 * (Math.sin(r) + Math.cos(r) - 1)); };
export function aimPio(pio, target) {
  if (!pio) return;
  const size = Math.max(pio.offsetWidth, pio.offsetHeight);
  const a = pio.getBoundingClientRect(), b = target?.isConnected ? target.getBoundingClientRect() : null;
  const { flip, tilt } = b?.width ? pioAim({ x: a.left + a.width / 2, y: a.top + a.height / 2 }, { x: b.left + b.width / 2, y: b.top + b.height / 2 }) : { flip: 1, tilt: 0 };
  pio.style.setProperty('--pio-flip', flip); pio.style.setProperty('--pio-tilt', `${tilt}deg`);
  pio.style.setProperty('--pio-lift', `${pioLift(size, tilt)}px`);
}
