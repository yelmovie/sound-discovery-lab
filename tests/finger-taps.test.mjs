import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { bindFingerTaps } from '../src/finger-taps.js';
import { bindManipulations } from '../src/manipulations.js';

const stage = extra => { const on = {}; return { addEventListener: (type, fn) => (on[type] ??= []).push(fn), fire(type, event) { const e = { button: 0, detail: 1, timeStamp: 0, stopped: false, preventDefault() {}, stopImmediatePropagation() { this.stopped = true; }, ...event }; for (const fn of on[type] ?? []) if (!e.stopped) fn(e); return e; }, ...extra }; };

test('a palm-down tap and a slipped tap each count once, and a resting palm is not a tap', () => {
  const win = stage({ MouseEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } } });
  let clicks = 0;
  const button = { isConnected: true, closest: css => css === ':disabled' ? null : button, dispatchEvent: e => { assert.equal(e.detail, 1); clicks++; } };
  bindFingerTaps(win);
  const press = ({ first = true, slip = 0, ms = 80 }) => {
    clicks = 0; const finger = { pointerId: 2, pointerType: 'touch', isPrimary: first, target: button, clientY: 10 };
    win.fire('pointerdown', { ...finger, clientX: 10, timeStamp: 1000 }); win.fire('pointerup', { ...finger, clientX: 10 + slip, timeStamp: 1000 + ms });
    return clicks;
  };
  assert.equal(press({}), 0, 'the browser sends this click itself');
  assert.equal(press({ first: false }), 1);
  assert.equal(press({ slip: 14 }), 1);
  assert.equal(win.fire('click', { isTrusted: true, timeStamp: 1090 }).stopped, true, 'the browser click after the same release is dropped');
  assert.equal(win.fire('click', { isTrusted: true, timeStamp: 1100 }).stopped, false);
  press({ first: false });
  assert.equal(win.fire('click', { isTrusted: true, detail: 0, timeStamp: 1090 }).stopped, false, 'Enter still works');
  assert.equal(press({ slip: 40 }), 0);
  assert.equal(press({ first: false, ms: 2000 }), 0);
});

test('a card dragged with a palm down lands, and another finger neither ends the drag nor answers', () => {
  const list = { add() {}, remove() {}, toggle() {} }, made = [], ghost = { classList: list, style: {}, removeAttribute() {}, setAttribute() {}, remove() { this.gone = true; } };
  const card = (value, extra) => ({ isConnected: true, classList: list, dataset: { dragKind: 'solution', value }, closest() { return this; }, setPointerCapture() {}, getBoundingClientRect: () => ({ width: 90 }), cloneNode: () => ghost, ...extra });
  const zone = { dataset: { dropKind: 'solution' }, classList: list, getBoundingClientRect: () => ({ left: 200, right: 300, top: 0, bottom: 100 }) };
  const root = stage({ querySelectorAll: css => css === '[data-drop-kind]' ? [zone] : [] }), before = globalThis.document;
  globalThis.document = { hidden: false, addEventListener() {}, body: { append() {} } };
  try {
    const session = {}, volume = card('volume'), pad = card('pad');
    bindManipulations(root, { session: () => session, commit: steps => made.push(...steps), unlock() {} });
    root.fire('pointerdown', { pointerId: 1, isPrimary: true, target: pad, clientX: 10, clientY: 90 });
    root.fire('pointerdown', { pointerId: 2, isPrimary: false, target: volume, clientX: 10, clientY: 10 });
    root.fire('pointermove', { pointerId: 2, clientX: 120, clientY: 20 });
    root.fire('pointerdown', { pointerId: 3, target: pad, clientX: 10, clientY: 90 }); root.fire('pointerup', { pointerId: 3, clientX: 10, clientY: 90 }); root.fire('lostpointercapture', { pointerId: 3 });
    assert.equal(root.fire('click', { target: pad }).stopped, true);
    root.fire('pointermove', { pointerId: 2, clientX: 250, clientY: 50 }); root.fire('pointerup', { pointerId: 2, clientX: 250, clientY: 50 });
    assert.deepEqual(made, [{ action: 'challenge-solution', value: 'volume' }]);
    assert.equal(ghost.gone, true);
    root.fire('pointerdown', { pointerId: 4, target: volume, clientX: 10, clientY: 10 }); root.fire('pointermove', { pointerId: 4, clientX: 20, clientY: 20 }); root.fire('pointerup', { pointerId: 4, clientX: 20, clientY: 20 });
    assert.equal(made.length, 1, 'a 14px slip stays a tap');
    root.fire('pointerdown', { pointerId: 5, target: pad, clientX: 10, clientY: 90 }); root.fire('pointermove', { pointerId: 5, clientX: 38, clientY: 62 });
    root.fire('pointerdown', { pointerId: 6, target: volume, clientX: 10, clientY: 10 }); root.fire('pointermove', { pointerId: 6, clientX: 250, clientY: 50 }); root.fire('pointerup', { pointerId: 6, clientX: 250, clientY: 50 });
    assert.equal(made.length, 2, 'a palm sliding on one card does not stop another card');
    root.fire('pointermove', { pointerId: 5, clientX: 250, clientY: 50 }); root.fire('pointerup', { pointerId: 5, clientX: 250, clientY: 50 });
    assert.equal(made.length, 2, 'the palm that was down when the answer landed gives none of its own');
  } finally { globalThis.document = before; }
});

test('a resting palm that slides does not take the other hand away', async () => {
  const read = file => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
  assert.match(await read('workbench.css'), /body:has\(\.single-screen\)\{[^}]*touch-action:pinch-zoom\}/, 'activity screens: no page pan, two fingers still zoom');
  const paused = (await read('map.js')).match(/blocked:\(\)=>([^\n]*),/)[1];
  assert.match(paused, /view==='overview'/);
  assert.doesNotMatch(paused, /'follow'|dragged/, 'a fight goes on while the map is panned by hand');
  assert.match(await read('map.js'), /button&&\(pointers\.size\|\|!frameElement\.contains\(button\)\)\)return;\n    if\(!pointers\.size\)dragged=false;/, 'a pan may start on a sign or medal of the map, not on the buttons around it');
  assert.match(await read('map.js'), /const letGo=event=>\{if\(event\.type==='lostpointercapture'&&event\.target!==viewport\)return;/, 'the canvas losing the touch to the map does not end the pan');
});
