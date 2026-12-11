// Ruler vibration (2026-12-11): after a pluck the free end swings and dies away. The picture keeps the heard ratio
// (18 cm : 12 cm : 6 cm = 1 : 1.5 : 2.5 swings in the same time), slowed down so the eye can follow it: a long ruler
// swings slowly and widely, a short one quickly and narrowly. Driven per frame from the pluck time, so a re-render
// (new DOM nodes) carries on in step. Nothing is saved.
const SLOWEST_HZ = 4.5, SWING_MS = 1500;
/** Swings per second the picture shows for a free length in cm (real pitch 260/390/650 Hz, same ratio). */
export const swingHz = length => SLOWEST_HZ * ({ 18: 1, 12: 1.5, 6: 2.5 }[length] || 18 / length);
/** Position of the free end from -1 to 1 at `ms` after the pluck: a dying swing; a shorter ruler also dies sooner. */
export function swingAt(length, ms) {
  if (ms < 0 || ms >= SWING_MS) return 0;
  const fade = Math.exp(-ms / (220 + length * 22)) * Math.min(1, (SWING_MS - ms) / 200);
  return fade * Math.cos(2 * Math.PI * swingHz(length) * ms / 1000);
}
const plucks = new Map();
let frame = 0;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function paint(now) {
  frame = 0;
  for (const [selector, { started, reach }] of plucks) {
    const ms = now - started, over = ms >= SWING_MS;
    for (const ruler of document.querySelectorAll(selector)) {
      const blade = ruler.querySelector('.ruler-blade-window.vibrating-part'), model = ruler.querySelector('.ruler-model');
      if (!blade || !model) continue;
      if (over) { blade.style.transform = ''; ruler.classList.remove('is-swinging'); ruler.style.removeProperty('--swing-fade'); continue; }
      const length = Math.round(18 * (parseFloat(ruler.style.getPropertyValue('--free')) || 1)), at = swingAt(length, ms);
      // The widest swing is the dashed fan of the picture (illustrations.css .ruler-swing): same angle for every length,
      // so the tip of a longer ruler travels farther.
      const widest = Math.atan2(.48 * model.clientHeight, .52 * model.clientWidth) * 180 / Math.PI * .9;
      blade.style.transform = `rotate(${(at * widest * reach).toFixed(2)}deg)`;
      ruler.classList.add('is-swinging');
      ruler.style.setProperty('--swing-fade', Math.min(1, Math.exp(-ms / (220 + length * 22)) * 1.6).toFixed(2));
    }
    if (over) plucks.delete(selector);
  }
  if (plucks.size) frame = requestAnimationFrame(paint);
}
/** Start the swing on every ruler picture matching `selector` (each at its own drawn length). `reach` 0~1 is how hard
 * it was plucked: a harder pluck swings wider (louder), never faster. */
export function swingRuler(selector, reach = 1) {
  if (typeof document === 'undefined' || still()) return;
  plucks.set(selector, { started: performance.now(), reach });
  frame ||= requestAnimationFrame(paint);
}
