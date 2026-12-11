import test from 'node:test';
import assert from 'node:assert/strict';
import { challengeView } from '../src/challenges.js';
import { expectedProof } from '../src/challenge-rules.js';

const button=(label,action,attrs='',cls='btn')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const h={button,icon:()=>'',prop:()=>'',toolGraphic:()=>'',wave:()=>'',playingUntil:0};

test('only the plucked or struck part trembles, and only while it rings (2026-12-11)', () => {
  const view=(round,live)=>challengeView('parts',{challenge:{heard:true,proof:expectedProof.parts.slice(0,round)}},{...h,playingUntil:live?Date.now()+1000:0});
  for (const round of [0,1,2]) assert.doesNotMatch(view(round,false),/part-vibration/,'nothing hints before it rings');
  const [ukulele,triangle,xylophone]=[0,1,2].map(round=>view(round,true));
  assert.equal(ukulele.match(/class="part-string part-motion"/g).length,4,'four strings swing');
  assert.match(ukulele,/<animate attributeName="d"/);
  assert.match(ukulele,/class="part-ring part-motion"/,'the body follows');
  for (const html of [triangle,xylophone]) {
    assert.match(html,/clip-path="url\(#part-clip\)"[^]*part-triangle|clip-path="url\(#part-clip\)"[^]*part-xylophone/);
    assert.match(html,/<animateTransform attributeName="transform" type="translate"/);
    assert.match(html,/values="[^"]*;0\.00 0\.00"/,'the tremor settles to rest');
  }
});
