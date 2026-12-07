import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read=f=>readFile(new URL('../src/'+f,import.meta.url),'utf8');

// 2026-12-07 tablet play-through: the pictures children tap pass the tap to the control they already have.
test('tappable pictures point at an existing control',async()=>{
  const views=(await Promise.all(['lesson-activity.js','challenges.js'].map(read))).join('\n');
  const targets=[...views.matchAll(/data-tap="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(targets.length>=8,'instrument, fork, drums, ruler, media, noise scene, part pins, rhythm');
  for(const t of targets)for(const [,action] of t.matchAll(/data-action='([a-z-]+)'/g)){
    const plain=action.replace(/^challenge-/,'');
    assert.ok(views.includes(`'${action}'`)||views.includes(`'${plain}'`),`${action} is a real control`);
  }
  const actions=await read('app-actions.js');
  assert.match(actions,/if\(!b\)\{const p=e\.target\.closest\('\.lesson-page \[data-tap\]'\)/,'only lesson pictures pass a tap');
  assert.match(actions,/if\(t&&!t\.disabled\)t\.click\(\)/,'a waiting (disabled) control stays waiting');
});

test('a held press keeps the miss hint and nudges the look-again control',async()=>{
  const [app,actions,css]=await Promise.all([read('app.js'),read('app-actions.js'),read('activity-polish.css')]);
  assert.ok(actions.indexOf('if(heldByLock(i,a,e.auto))')<actions.indexOf('set.feedback(null);\n'),'checked before the hint is cleared');
  assert.match(app,/if\(feedback\?\.kind!=='error'\)feedback=\{kind:'hint',text:lockRules\[i\]\.say\}/);
  assert.match(css,/prefers-reduced-motion:no-preference/,'motion only when the device allows it');
  assert.match(css,/\.next-target\.lock-nudge/);
});
