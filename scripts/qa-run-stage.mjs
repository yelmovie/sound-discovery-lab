// Plays the two 3D run stages from start to finish in a real Chrome, then checks the fallbacks.
// Earlier activities are seeded through the game's own model so the run starts at the request under test.
// Usage: QA_BASE=http://127.0.0.1:4311 node scripts/qa-run-stage.mjs <run-name>
import { chromium } from '/Volumes/T7 Shield/DevCaches/playwright-runner/node_modules/playwright/index.mjs';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import { courseFor, laneAnswer } from '../src/run-stage-rules.js';
import { rhythms, melodies, signals, sensorScenes, cases } from '../src/challenge-rules.js';
import { sentences } from '../src/my-sentence.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = process.argv[2] || 'local';
if (!/^[a-z0-9-]+$/.test(run)) throw Error('Use a simple run name.');
const base = process.env.QA_BASE || 'http://127.0.0.1:4311';
const out = path.join(root, '.tmp/run-stage-20261117', run), temp = path.join(out, 'tmp');
await rm(out, { recursive: true, force: true }); await mkdir(temp, { recursive: true });
for (const name of ['TMPDIR', 'TMP', 'TEMP']) process.env[name] = temp;
const KEY = 'ullim-city-v1', checks = [], runtime = [];
const LANE = { 18: -1.5, 12: 0, 6: 1.5 };
const stones = (id, section) => courseFor(id).platforms.filter(p => p.section === section && p.kind === 'stone').map(p => p.s);
const rows = (id, section) => courseFor(id).platforms.filter(p => p.section === section && p.lane === 0).map(p => p.rowStart);
const padAt = (id, name) => courseFor(id).pads.find(p => p.name === name).s;

async function open(name, { width, height, reducedMotion = 'no-preference', noWebgl = false }) {
  const context = await chromium.launchPersistentContext(path.join(out, `profile-${name}`), {
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: process.env.QA_HEADFUL !== '1',
    viewport: { width, height }, deviceScaleFactor: 1, reducedMotion,
    args: ['--disable-crash-reporter', '--disable-breakpad', '--noerrdialogs', '--use-mock-keychain', '--mute-audio', '--enable-unsafe-swiftshader', `--disk-cache-dir=${path.join(out, `cache-${name}`)}`, `--crash-dumps-dir=${path.join(out, 'crashes')}`]
  });
  const page = context.pages()[0] || await context.newPage(); page.setDefaultTimeout(15000);
  // The one-time volume note before the first loud sound is checked by qa-android-tablet; here it is already answered.
  await page.addInitScript(() => { try { sessionStorage.setItem('ullim-volume-ok', '1'); } catch {} });
  page.on('pageerror', e => runtime.push({ run: name, type: 'pageerror', text: String(e) }));
  page.on('console', m => { if (m.type() === 'error') runtime.push({ run: name, type: 'console', text: m.text() }); });
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) runtime.push({ run: name, type: 'http', status: r.status(), url: r.url() }); });
  if (noWebgl) await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : get.call(this, type, ...rest); }; });
  return { context, page };
}
/** Completes the activities before `upTo` with the game's own rules, as a learner's save would hold them. */
async function seed(page, upTo) {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async ({ upTo, KEY }) => {
    const m = await import('/src/model.js'), { lessons, legacyLessons, transferCases } = await import('/src/data.js'), { expectedProof } = await import('/src/challenge-rules.js');
    const observations = [
      { seen: ['rubber', 'fork'], choice: 0 }, { started: true, stopped: true, choice: 1 },
      { a: 1, b: 3, force: 1 }, { heardA: true, heardB: true, pairKey: '1,3', choice: 1 },
      { lengths: [18, 6], length: 18, choice: 0 }, { targetHeard: true, pattern: [18, 6, 12] },
      { media: ['air', 'water', 'solid'], choice: legacyLessons[6].answer }, { verified: transferCases.map(c => c.answer) },
      { heard: true, place: 'library', situation: 'reading', person: 'reader' },
      { solutions: ['pad'], before: true, after: true, afterKey: 'pad', reason: 'path', choice: legacyLessons[9].answer }
    ];
    const s = m.freshState();
    s.settings.allowAutoplay = true;
    for (let i = 0; i < upTo; i++) {
      const lesson = lessons[i];
      const priorWork = lesson.challenge ? { challenge: { proof: expectedProof[lesson.challenge] } } : observations[lesson.base];
      s.work[i] = structuredClone(priorWork);
      if (!m.recordEvidence(s, i).ok) throw Error(`seed ${i}`);
    }
    s.lastRoute = `lesson/${upTo}`; s.resumeLesson = upTo; localStorage.setItem(KEY, JSON.stringify(s));
  }, { upTo, KEY });
  await page.reload({ waitUntil: 'domcontentloaded' });
}
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const probe = page => page.evaluate(() => document.querySelector('.run-stage')?.runProbe?.() || null);
const line = page => page.locator('.run-message span').textContent();
function when(page, kind, value = 0, timeout = 12000) {
  return page.waitForFunction(([kind, value]) => {
    const p = document.querySelector('.run-stage')?.runProbe?.(); if (!p) return false;
    return kind === 'ready' ? true : kind === 'settled' ? p.grounded && !p.moving : kind === 'air' ? !p.grounded : kind === 'down' ? p.grounded || p.moving : kind === 's' ? p.s >= value || p.moving : kind === 'back' ? p.s <= value : kind === 'right' ? p.x >= value || p.moving : p.x <= value || p.moving;
  }, [kind, value], { polling: 16, timeout });
}
// Two ways to steer: real keys, or pointer events on the on-screen pad and buttons.
const steer = (page, touch, keys = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }) => touch ? {
  async hold(d) { await page.dispatchEvent(`[data-run-direction="${d}"]`, 'pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, bubbles: true, cancelable: true }); return () => page.evaluate(() => { document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true })); }); },
  jump: () => page.dispatchEvent('[data-run-jump]', 'pointerdown', { pointerId: 8, pointerType: 'touch', isPrimary: true, button: 0, bubbles: true, cancelable: true })
} : {
  async hold(d) { await page.keyboard.down(keys[d]); return () => page.keyboard.up(keys[d]); },
  jump: () => page.keyboard.press('Space')
};
const mover = (page, input) => ({
  async walkTo(s) { const release = await input.hold('up'); await when(page, 's', s); await release(); await when(page, 'settled'); },
  async backTo(s) { const release = await input.hold('down'); await when(page, 'back', s); await release(); await when(page, 'settled'); },
  async sideTo(x) { const from = (await probe(page)).x; if (Math.abs(from - x) < .2) return; const d = x < from ? 'left' : 'right'; const release = await input.hold(d); await when(page, d, x); await release(); await when(page, 'settled'); },
  async jumpTo(s) { const release = await input.hold('up'); await when(page, 's', s - 1.75); await input.jump(); await when(page, 'air', 0, 1500); await when(page, 'down'); await release(); await when(page, 'settled'); }
});
const note = text => { checks.push(text); console.log('ok ·', text); };

// After a miss one big button asks to look at the evidence once more; a moment after it the next try counts (choice-lock.js).
const look = page => page.locator('.run-stage .run-unit');
async function lookAgain(page, touch, shot) {
  await page.locator('.run-stage .run-unit.is-next').waitFor({ timeout: 5000 }); await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(out, shot) });
  const box = await look(page).boundingBox(), view = page.viewportSize(); assert.ok(box.x >= 0 && box.x + box.width <= view.width && box.y >= 0 && box.y + box.height <= view.height, 'the button is in view');
  if (touch) await look(page).click(); else { await look(page).focus(); await page.keyboard.press('Enter'); }
  await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, shot.replace('.png', 'ing.png')) });
  await page.waitForTimeout(1000); assert.equal(await look(page).isVisible(), false, 'one look opens the next try');
}
async function playRhythm(name, size, touch) {
  const { context, page } = await open(name, size), i = 3, go = mover(page, steer(page, touch));
  await seed(page, i); await when(page, 'ready');
  assert.equal(await page.locator('main.lesson-page').getAttribute('inert'), '', '2D request is inert under the stage');
  await page.locator('.run-up.is-next').waitFor();
  assert.deepEqual(await page.locator('.run-stage .run-key.is-next').evaluateAll(keys => keys.map(key => key.dataset.runDirection)), ['up'], 'practice opens on one movement cue');
  // The Meshy drum bodies and gate arch replace the plain shapes once they load (2026-11-21).
  await page.waitForFunction(n => { const m = document.querySelector('.run-stage')?.runProbe?.()?.models; return m?.arch && m.drums === n; }, ['practice', 0, 1].reduce((n, k) => n + stones('rhythm', k).length, 0), { timeout: 20000 });
  note(`${name}: Meshy gate arch and 10 drum bodies loaded`);
  assert.deepEqual(await page.locator('.run-goal .run-chip').evaluateAll(chips => chips.map(c => [c.textContent.trim(), c.querySelector('img')?.naturalWidth > 0 && c.querySelector('img').src.match(/signal-(\w+)/)[1]])), rhythms[0].map(b => [b, b === '쉼' ? 'rest' : 'ring']), 'the goal shows a shaking or a held fork');
  await page.screenshot({ path: path.join(out, `${name}-start.png`) });
  const practice = stones('rhythm', 'practice');
  await go.jumpTo(practice[0]); await page.waitForTimeout(120); assert.match(await line(page), /떨리면서 소리/);
  await go.walkTo(practice[1]); await page.waitForTimeout(120); assert.match(await line(page), /떨리지 않아/);
  assert.deepEqual((await saved(page)).work[i]?.challenge?.proof || [], [], 'practice is not recorded');
  // A wrong move first: walking onto a 울림 stone keeps the learner on the pad with the request's own hint.
  await go.walkTo(padAt('rhythm', 'round-0'));
  const first = stones('rhythm', 0)[0];
  const release = await steer(page, touch).hold('up'); await page.waitForFunction(() => document.querySelector('.run-stage').runProbe().fails > 0, null, { polling: 16 }); await release(); await when(page, 'settled');
  assert.match((await saved(page)).work[i].challenge.message, /먼저 울려야/); assert.ok((await probe(page)).s < first - 1, 'returned to the pad');
  note(`${name}: wrong landing returns to the last safe spot with the existing hint`);
  for (const [round, beats] of rhythms.entries()) {
    await go.walkTo(padAt('rhythm', `round-${round}`));
    if (round) {
      // 2026-12-25: from the second signal on, no button is pointed out until the drum has been missed once.
      const lit = () => page.locator('.run-stage .run-key.is-next').count();
      await page.waitForTimeout(150); assert.equal(await lit(), 2, 'both moves stay open');
      const fails = (await probe(page)).fails, off = await steer(page, touch).hold('up'); await page.waitForFunction(n => document.querySelector('.run-stage').runProbe().fails > n, fails, { polling: 16 }); await off(); await when(page, 'settled');
      await page.waitForTimeout(150); assert.equal(await lit(), 1, 'a miss brings the help of that drum back');
      note(`${name}: the second signal is read from the pictures alone; a miss shows the move again`);
    }
    for (const [n, beat] of beats.entries()) {
      if (round && n === 3) {
        // 2026-12-26: a miss waits until the target signal is looked at once more; the next move alone does not play the drum.
        const before = (await saved(page)).work[i].challenge.sequence, target = stones('rhythm', round)[n];
        assert.equal(await look(page).isVisible(), false, 'nothing to press before a miss');
        const fails = (await probe(page)).fails, off = await steer(page, touch).hold('up'); await page.waitForFunction(n => document.querySelector('.run-stage').runProbe().fails > n, fails, { polling: 16 }); await off(); await when(page, 'settled');
        await go.jumpTo(target).catch(() => {}); await when(page, 'settled');
        assert.deepEqual((await saved(page)).work[i].challenge.sequence, before, 'the next move alone is not taken');
        await lookAgain(page, touch, `${name}-look-again.png`);
        note(`${name}: after a miss the drums wait for one more look at the target signal`);
      }
      await (beat === '울림' ? go.jumpTo(stones('rhythm', round)[n]) : go.walkTo(stones('rhythm', round)[n]));
      const c = (await saved(page)).work[i].challenge;
      if (n < beats.length - 1) assert.deepEqual(c.sequence, beats.slice(0, n + 1), `round ${round} step ${n}`);
      if (round === 0 && n === 0) {
        // Falling off the side returns to the stone just played and changes nothing in the request.
        const left = await steer(page, touch).hold('left'); await page.waitForFunction(() => /괜찮아/.test(document.querySelector('.run-message span').textContent), null, { polling: 16 }); await left(); await when(page, 'settled');
        assert.deepEqual((await saved(page)).work[i].challenge.sequence, ['울림']); assert.ok(Math.abs((await probe(page)).s - stones('rhythm', 0)[0]) < .3);
        note(`${name}: a fall returns to the last stone and keeps the sequence`);
      }
    }
    assert.equal((await saved(page)).work[i].challenge.proof.length, round + 1);
    if (round === 0) await page.screenshot({ path: path.join(out, `${name}-round-1-done.png`) });
  }
  await page.screenshot({ path: path.join(out, `${name}-finale.png`) });
  await page.waitForSelector('.run-stage', { state: 'detached', timeout: 6000 });
  const state = await saved(page);
  assert.deepEqual(state.work[i].challenge.proof, rhythms.map(r => r.join(',')));
  assert.deepEqual(state.evidence[i].observation.challenge.proof, state.work[i].challenge.proof, 'evidence recorded in the existing field');
  // 2026-12-25: the last activity of a facility ends with the learner's sentence of two word cards.
  await page.locator('[data-action="sentence-open"]').click(); await page.locator('.sentence-board').waitFor(); assert.equal(await page.locator('.activity-footer [data-action="continue"]').count(), 0); await page.waitForTimeout(700);
  for (const slot of ['first', 'second']) { await page.locator(`[data-action="word-card"][data-slot="${slot}"][data-value="${slot === 'first' ? 0 : sentences[0].fits[0]}"]`).click(); await page.waitForTimeout(250); }
  assert.equal(await page.locator('.activity-footer [data-action="continue"]').count(), 1);
  assert.equal(await page.locator('main[inert]').count(), 0);
  await page.screenshot({ path: path.join(out, `${name}-complete-card.png`) });
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.challenge-complete');
  assert.equal(await page.locator('.run-stage').count(), 0, 'a finished request reopens as the 2D card');
  assert.ok((await saved(page)).evidence[i], 'evidence survives reload');
  note(`${name}: 울림 징검다리 played to the end by ${touch ? 'on-screen buttons' : 'keyboard'} at ${size.width}×${size.height}; proof and evidence saved`);
  await context.close();
}

async function playMelody(name, size, touch) {
  const { context, page } = await open(name, size), i = 10, go = mover(page, steer(page, touch, { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }));
  await seed(page, i); await when(page, 'ready');
  assert.equal(await page.locator('[data-run-jump]').count(), 0, 'no jump button where jumping means nothing');
  const practice = rows('melody', 'practice')[0];
  await page.waitForFunction(() => document.querySelector('.run-stage')?.runProbe?.()?.models?.arch, null, { timeout: 20000 });
  note(`${name}: Meshy gate arch loaded`);
  for (const length of [18, 12, 6]) { await go.sideTo(LANE[length]); await go.walkTo(practice + .35); await go.backTo(practice - .5); }
  await page.screenshot({ path: path.join(out, `${name}-practice.png`) });
  assert.deepEqual((await saved(page)).work[i]?.challenge?.sequence || [], [], 'practice is not recorded');
  // Without the target the request refuses the first key, as the 2D screen does.
  await go.walkTo(rows('melody', 0)[0] + .35); await when(page, 'settled');
  assert.match((await saved(page)).work[i].challenge.message, /목표 멜로디를 먼저/);
  assert.ok(await page.locator('.run-unit.is-next').count(), 'target button is pointed out');
  assert.equal(await page.locator('.run-goal [data-pitch]').count(), 0, 'the target does not identify a ruler length');
  assert.equal(await page.locator('.run-goal svg path').evaluateAll(paths => new Set(paths.map(p => p.getAttribute('d'))).size), 1, 'unheard notes have no contour');
  // 2026-12-26: after a wrong melody the keys wait until the target is heard once more.
  const relisten = async () => { if (await page.locator('.run-unit.is-next').count()) { await page.locator('.run-unit').click(); await page.waitForTimeout(1600); } };
  const choose = async (round, notes) => { for (const [n, length] of notes.entries()) { await go.sideTo(LANE[length]); await go.walkTo(rows('melody', round)[n] + .35); await page.waitForTimeout(150); } await when(page, 'settled'); };
  await page.locator('.run-unit').click(); assert.equal((await saved(page)).work[i].challenge.heard, true);
  await page.waitForFunction(() => new Set([...document.querySelectorAll('.run-goal svg path')].map(p => p.getAttribute('d'))).size > 1);
  assert.equal(await page.locator('.run-goal svg path').evaluateAll(paths => new Set(paths.map(p => getComputedStyle(p).stroke)).size), 1, 'the target contour uses one ink colour');
  await choose(0, [...melodies[0]].reverse());
  assert.match(await line(page), /다른 발판이 있어/); assert.equal((await saved(page)).work[i].challenge.proof?.length || 0, 0);
  note(`${name}: a wrong melody returns to the section start without proof`);
  await page.waitForTimeout(150); assert.ok(await page.locator('.run-unit.is-next').count(), 'the target button calls again');
  await go.walkTo(rows('melody', 0)[0] + .35).catch(() => {}); await when(page, 'settled');
  assert.ok((await probe(page)).s < rows('melody', 0)[0], 'no key sounds before the target is heard again');
  note(`${name}: after a wrong melody the keys wait for the target`);
  if (!touch) {
    // 2026-12-01: a third wrong melody keeps only the rows that already match; the run then goes on from the first open
    // row and can still finish the round (the loop below plays it).
    const wrongMelody = [...melodies[0]].reverse();
    for (let n = 0; n < 2; n++) { await go.walkTo(padAt('melody', 'round-0')); await relisten(); await choose(0, wrongMelody); }
    const kept = (await saved(page)).work[i].challenge;
    assert.deepEqual(kept.sequence, melodies[0].map((length, n) => length === wrongMelody[n] ? length : 0), 'only matching rows stay after the third miss');
    assert.equal(kept.proof?.length || 0, 0);
    await page.screenshot({ path: path.join(out, `${name}-third-miss.png`) });
    note(`${name}: three wrong melodies keep the matching row only; the round is still finished from there`);
  }
  for (const [round, notes] of melodies.entries()) {
    await go.walkTo(padAt('melody', `round-${round}`));
    await relisten();
    await choose(round, notes);
    assert.equal((await saved(page)).work[i].challenge.proof.length, round + 1);
    if (round === 0) {
      // Reload in the middle: the stage comes back at the open section.
      await page.reload({ waitUntil: 'domcontentloaded' }); await when(page, 'ready'); await when(page, 'settled');
      assert.ok(Math.abs((await probe(page)).s - padAt('melody', 'round-1')) < .2, 'resumes at the second section');
      note(`${name}: reload resumes at the open section`);
    }
  }
  await page.screenshot({ path: path.join(out, `${name}-finale.png`) });
  await page.waitForSelector('.run-stage', { state: 'detached', timeout: 6000 });
  const state = await saved(page);
  assert.deepEqual(state.work[i].challenge.proof, melodies.map(r => r.join(',')));
  assert.deepEqual(state.evidence[i].observation.challenge.proof, state.work[i].challenge.proof);
  note(`${name}: 높낮이 잠금문 played to the end by ${touch ? 'on-screen buttons' : 'keyboard (WASD)'} at ${size.width}×${size.height}; proof and evidence saved`);
  await context.close();
}

// 2026-12-22: the arcade lane runs. Each row: one wrong tile first (bounced back to the row's pad, no proof), then
// the right tile, then a jump on to the next pad. Every jump is made from the platform's front edge.
const tile = (id, round, lane) => courseFor(id).platforms.find(p => p.kind === 'lane' && p.section === round && p.lane === lane);
async function playLane(id, name, size, touch) {
  const i = { signal: 6, sensor: 14, solutions: 18 }[id], rounds = { signal: signals, sensor: sensorScenes, solutions: cases }[id].length;
  const { context, page } = await open(name, size), input = steer(page, touch), go = mover(page, input);
  const leap = async edge => { const release = await input.hold('up'); await when(page, 's', edge - .45); await input.jump(); await when(page, 'air', 0, 1500); await when(page, 'down'); await release(); await when(page, 'settled'); };
  await seed(page, i); await when(page, 'ready');
  assert.equal(await page.locator('main.lesson-page').getAttribute('inert'), '', '2D request is inert under the stage');
  await page.waitForSelector('.run-loading', { state: 'detached', timeout: 20000 }); await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, `${name}-start.png`) });
  for (let round = 0; round < rounds; round++) {
    const pad = courseFor(id).pads.find(p => p.name === `round-${round}`), right = laneAnswer(id, round);
    if (round === 0) {
      const wrong = (right + 1) % courseFor(id).platforms.filter(p => p.kind === 'lane' && p.section === 0).length;
      await go.sideTo(tile(id, 0, wrong).x); await leap(pad.s + pad.halfDepth);
      await page.waitForFunction(() => document.querySelector('.run-stage').runProbe().fails > 0, null, { polling: 16 }); await when(page, 'settled');
      assert.equal((await saved(page)).work[i].challenge.proof?.length || 0, 0, 'a wrong tile earns nothing');
      assert.ok(Math.abs((await probe(page)).s - pad.s) < pad.halfDepth + .1, 'bounced back to the row pad');
      await page.screenshot({ path: path.join(out, `${name}-wrong.png`) });
      // 2026-12-26: the next tile is not taken until the wave or the picture is looked at once more.
      const next = (wrong + 1) % 3 === right ? right : (wrong + 1) % 3;
      await go.sideTo(tile(id, 0, next).x); await leap(pad.s + pad.halfDepth); await when(page, 'settled');
      assert.equal((await saved(page)).work[i].challenge.proof?.length || 0, 0, 'the tile beside it is not taken either'); assert.ok(Math.abs((await probe(page)).s - pad.s) < pad.halfDepth + .1);
      await lookAgain(page, touch, `${name}-look-again.png`);
      note(`${name}: a wrong tile is judged by the 2D rule and bounces back to the row pad (${await line(page)})`);
    }
    await go.sideTo(tile(id, round, right).x); await leap(pad.s + pad.halfDepth);
    await page.waitForFunction(([i, n]) => (JSON.parse(localStorage.getItem('ullim-city-v1')).work[i]?.challenge?.proof?.length || 0) > n, [i, round], { timeout: 4000 }).catch(() => {});
    assert.equal((await saved(page)).work[i].challenge.proof.length, round + 1, `row ${round}`);
    if (round === 0) await page.screenshot({ path: path.join(out, `${name}-row-1.png`) });
    if (round < rounds - 1) { const t = tile(id, round, right); await leap(t.s + t.halfDepth); }
  }
  await page.screenshot({ path: path.join(out, `${name}-finale.png`) });
  await page.waitForSelector('.run-stage', { state: 'detached', timeout: 8000 });
  const state = await saved(page);
  assert.ok(state.evidence[i], 'evidence recorded'); assert.deepEqual(state.evidence[i].observation.challenge.proof, state.work[i].challenge.proof);
  assert.equal(await page.locator('.activity-footer [data-action="continue"]').count(), 1);
  note(`${name}: ${{ signal: '세기 북', sensor: '소리 길', solutions: '소음 해결' }[id]} 징검다리 played to the end by ${touch ? 'on-screen buttons' : 'keyboard'} at ${size.width}×${size.height}`);
  await context.close();
}

async function fallbacks() {
  // Reduced motion: the 2D request opens first and offers the stage.
  let { context, page } = await open('reduced', { width: 1280, height: 800, reducedMotion: 'reduce' });
  await seed(page, 3); await page.waitForSelector('[data-action="challenge-ring"]');
  assert.equal(await page.locator('.run-stage').count(), 0); assert.equal(await page.locator('main[inert]').count(), 0);
  await page.locator('[data-action="challenge-ring"]').click(); assert.deepEqual((await saved(page)).work[3].challenge.sequence, ['울림']);
  await page.locator('[data-action="run-stage-open"]').click(); await when(page, 'ready');
  note('reduced motion: 2D request first, 3D on request');
  // Back to the 2D request, where the automatic experiment still runs.
  await page.locator('.run-classic').focus(); await page.keyboard.press('Space'); await page.waitForSelector('.run-stage', { state: 'detached' });
  await page.locator('[data-action="auto-play"]').click();
  await page.waitForFunction(() => ['playing', 'waiting'].includes(document.querySelector('.autoplay-controls')?.dataset.playerState));
  assert.equal(await page.locator('.run-stage').count(), 0);
  note('2D로 하기: 2D request returns and 자동재생 runs on it');
  await context.close();
  // Teacher demo: the stage opens with the same choice, arrow keys steer instead of changing activity, nothing is saved.
  ({ context, page } = await open('teacher', { width: 1280, height: 800 }));
  await seed(page, 3); await when(page, 'ready');
  await page.locator('.nav-right [data-action="settings"]').click();
  await page.evaluate(() => { for (const d of document.querySelectorAll('dialog details')) d.open = true; });
  await page.locator('dialog [data-action="admin"]').click(); await page.locator('dialog .modal-footer [data-action="close"]').click();
  await when(page, 'ready'); assert.equal(await page.locator('.run-classic').count(), 1);
  // The app saves the learner record once on entering the demo; nothing after that may change it.
  const student = JSON.stringify(await saved(page));
  await page.keyboard.down('ArrowRight'); await when(page, 'right', .4); await page.keyboard.up('ArrowRight');
  assert.equal(await page.locator('.lesson-page').getAttribute('data-lesson'), '3', 'arrow keys do not leave the activity');
  await page.keyboard.press('Space'); await page.waitForTimeout(200); assert.equal(await page.locator('dialog[open]').count(), 0, 'Space jumps, it does not press the focused button');
  const go = mover(page, steer(page, false)); await go.sideTo(0); await go.walkTo(padAt('rhythm', 'round-0')); await go.jumpTo(stones('rhythm', 0)[0]);
  assert.equal(JSON.stringify(await saved(page)), student, 'teacher demo does not write the learner record');
  note('teacher demo: stage opens, arrows steer, learner record untouched');
  await context.close();
  // No WebGL: the 2D request with a plain notice, and no offer that cannot work.
  ({ context, page } = await open('no-webgl', { width: 1280, height: 800, noWebgl: true }));
  await seed(page, 10); await page.waitForSelector('[data-action="challenge-listen"]');
  await page.waitForFunction(() => /기존 방식으로 진행/.test(document.querySelector('#coach-hint')?.textContent || ''));
  assert.equal(await page.locator('.run-stage').count(), 0); assert.equal(await page.locator('[data-action="run-stage-open"]').count(), 0);
  await page.locator('[data-action="challenge-listen"]').click(); assert.equal((await saved(page)).work[10].challenge.heard, true);
  note('no WebGL: falls back to the 2D request and it still plays');
  await context.close();
  // A real software-WebGL context loss must release the inert 2D request and retain the learner's prefix.
  ({ context, page } = await open('context-loss', { width: 1024, height: 768 }));
  await seed(page, 3); await when(page, 'ready');
  const recoveryMove = mover(page, steer(page, true));
  await recoveryMove.walkTo(padAt('rhythm', 'round-0')); await recoveryMove.jumpTo(stones('rhythm', 0)[0]);
  const prefix = (await saved(page)).work[3].challenge.sequence;
  assert.deepEqual(prefix, ['울림']);
  await page.evaluate(() => { const gl = document.querySelector('.run-stage canvas').getContext('webgl2'); const ext = gl.getExtension('WEBGL_lose_context'); if (!ext) throw Error('No context-loss test extension'); ext.loseContext(); });
  await page.waitForSelector('.run-stage', { state: 'detached' });
  assert.equal(await page.locator('main[inert]').count(), 0); assert.deepEqual((await saved(page)).work[3].challenge.sequence, prefix);
  assert.match(await page.locator('#coach-hint').textContent(), /기존 방식.*신호는 그대로/);
  await page.locator('[data-action="challenge-rest"]').click();
  assert.deepEqual((await saved(page)).work[3].challenge.sequence, ['울림', '쉼']);
  await page.locator('[data-action="challenge-ring"]').click();
  assert.equal((await saved(page)).work[3].challenge.proof.length, 1);
  await page.waitForTimeout(560); // the same between-round input guard as the regular 2D student flow
  for (const action of ['ring', 'rest', 'ring', 'rest', 'ring']) await page.locator(`[data-action="challenge-${action}"]`).click();
  assert.equal((await saved(page)).work[3].challenge.proof.length, 2); assert.ok((await saved(page)).evidence[3]);
  await page.screenshot({ path: path.join(out, 'context-loss-2d-complete.png') });
  note('context loss: prefix retained, 2D controls active, request completed with no duplicate proof');
  await context.close();
  // Fatal initializer and render failures must also be caught, without an unhandled promise or an inert page.
  for (const fault of ['initializer', 'render']) {
    ({ context, page } = await open(`failed-${fault}`, { width: 1024, height: 768 }));
    await page.route('**/src/run-stage.js', async route => {
      const response = await route.fetch(), source = await response.text();
      const body = fault === 'initializer' ? "export function openRunStage(){throw Error('QA initialization failure');}"
        : source.replace('renderer.render(scene, camera)', "(()=>{throw Error('QA render failure');})()");
      await route.fulfill({ response, body, contentType: 'text/javascript' });
    });
    await seed(page, 3); await page.waitForSelector('[data-action="challenge-ring"]');
    await page.waitForFunction(() => !document.querySelector('.run-stage') && /기존 방식/.test(document.querySelector('#coach-hint')?.textContent || ''));
    assert.equal(await page.locator('main[inert]').count(), 0);
    await page.locator('[data-action="challenge-ring"]').click(); assert.deepEqual((await saved(page)).work[3].challenge.sequence, ['울림']);
    note(`${fault} failure: 2D request active with explanation and unchanged proof`);
    await context.close();
  }
  // A missing runner picture already has a plain-figure fallback; it need not abandon a working stage.
  ({ context, page } = await open('runner-image', { width: 1024, height: 768 }));
  await page.route('**/image/generated/explorer-walk-lite.webp', route => route.abort());
  await seed(page, 3); await when(page, 'ready'); await page.waitForSelector('.run-loading', { state: 'detached' });
  await mover(page, steer(page, true)).jumpTo(stones('rhythm', 'practice')[0]); await page.waitForTimeout(120);
  assert.match(await line(page), /떨리면서 소리/); assert.deepEqual((await saved(page)).work[3]?.challenge?.proof || [], []);
  await page.locator('.run-classic').click(); await page.waitForSelector('.run-stage', { state: 'detached' });
  assert.equal(await page.locator('main[inert]').count(), 0);
  note('runner picture blocked: existing plain figure still plays; manual 2D path remains available');
  await context.close();
  // Models that cannot be fetched leave the plain drum shapes and the painted arch; the stage still plays.
  ({ context, page } = await open('no-models', { width: 1280, height: 800 }));
  await page.route('**/*.glb', route => route.abort());
  await seed(page, 3); await when(page, 'ready'); await page.waitForTimeout(1500);
  assert.deepEqual((await probe(page)).models, { arch: false, drums: 0 });
  await mover(page, steer(page, false)).jumpTo(stones('rhythm', 'practice')[0]); await page.waitForTimeout(120); assert.match(await line(page), /떨리면서 소리/);
  await page.screenshot({ path: path.join(out, 'no-models.png') });
  note('models blocked: plain drums and painted arch, the stage still plays');
  await context.close();
}

let failure = null;
try {
  if (process.argv.includes('--lanes-only')) { await playLane('signal', 'signal-touch-1024', { width: 1024, height: 768 }, true); await playLane('sensor', 'sensor-touch-1180', { width: 1180, height: 820 }, true); await playLane('solutions', 'solutions-touch-1024', { width: 1024, height: 768 }, true); throw 'lanes-done'; }
  if (!process.argv.includes('--fallback-only')) {
  await playRhythm('rhythm-keyboard-1280', { width: 1280, height: 800 }, false);
  await playMelody('melody-touch-1024', { width: 1024, height: 768 }, true);
  await playRhythm('rhythm-touch-1024', { width: 1024, height: 768 }, true);
  await playMelody('melody-keyboard-1280', { width: 1280, height: 800 }, false);
  }
  if (process.argv.includes('--notes-only')) throw 'lanes-done';
  if (!process.argv.includes('--fallback-only')) {
  await playLane('signal', 'signal-touch-1024', { width: 1024, height: 768 }, true);
  await playLane('sensor', 'sensor-touch-1180', { width: 1180, height: 820 }, true);
  await playLane('signal', 'signal-keyboard-1280', { width: 1280, height: 800 }, false);
  await playLane('solutions', 'solutions-touch-1024', { width: 1024, height: 768 }, true);
  }
  await fallbacks();
} catch (error) { if (error !== 'lanes-done') failure = error; }
// A cancelled request while a page closes is not a fault of the game.
const faults = runtime.filter(e => !/ERR_ABORTED|net::ERR_FAILED/.test(e.text || ''));
await writeFile(path.join(out, 'results.json'), JSON.stringify({ run, base, checks, runtime, failure: failure ? String(failure.stack || failure) : null }, null, 2));
if (failure) { console.error(failure); process.exit(1); }
if (faults.length) { console.error('Runtime errors:', faults); process.exit(1); }
console.log(`PASS · ${checks.length} checks · ${base}`);
process.exit(0);
