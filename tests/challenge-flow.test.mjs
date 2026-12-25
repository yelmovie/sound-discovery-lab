import test from 'node:test';
import assert from 'node:assert/strict';
import { runChallenge, challengeView, checkChallenge, cleanChallenge, challengeMisses, alignProof, adjustmentCue, mixNow } from '../src/challenges.js';
import {wayOpen} from '../src/challenge-rules.js';

function trial(id,initial={}){
  const w=initial,events=[];
  const sound={play:options=>events.push(['play',options]),sequence:notes=>events.push(['sequence',notes]),stop:()=>events.push(['stop'])};
  return {w,events,act:(action,value,round)=>runChallenge(id,w,action,{value,round},sound)};
}
const count=t=>t.w.challenge?.proof?.length||0;

test('finding a vibrating part requires observation and awards on the answer itself',()=>{
  const t=trial('parts');
  t.act('select',0);assert.equal(count(t),0);assert.match(t.w.challenge.message,/먼저/);
  t.act('listen');t.act('select',2);assert.equal(count(t),0);
  t.act('select',1);assert.equal(count(t),1);assert.equal(t.w.challenge.kind,'success');
  t.act('check');assert.equal(count(t),1);assert.equal(t.w.challenge.kind,'success');
  t.act('select',1);assert.equal(count(t),1,'the next object must be observed too');
});

test('rhythm ends on its last beat without cutting off the final experimental note',()=>{
  const t=trial('rhythm');
  t.act('ring');t.act('ring');assert.match(t.w.challenge.message,/그대로/);
  // 2026-12-01: the second miss in a row goes one step further without naming the button.
  t.act('ring');assert.equal(count(t),0);assert.match(t.w.challenge.message,/2번째 칸/);assert.doesNotMatch(t.w.challenge.message,/쉼을 눌러/);
  t.act('ring');assert.deepEqual(t.w.challenge.sequence,['울림']);
  t.act('rest');t.events.length=0;t.act('ring');
  assert.equal(count(t),1);
  assert.deepEqual(t.events,[['play',{frequency:520,kind:'fork',duration:.65}]]);
});

test('melody hearing remains required and a new note restarts a failed full melody',()=>{
  const t=trial('melody');
  t.act('note',18);assert.equal(count(t),0);assert.equal(t.w.challenge.sequence,undefined);
  t.act('listen');for(const n of [18,18,18])t.act('note',n);
  assert.equal(count(t),0);assert.match(t.w.challenge.message,/다른 칸/);
  t.w.challenge=cleanChallenge(t.w.challenge);
  t.act('note',6);assert.deepEqual(t.w.challenge.sequence,[6]);
  t.act('note',12);t.events.length=0;t.act('note',18);
  assert.equal(count(t),1);
  assert.deepEqual(t.events,[['play',{frequency:260,level:.5,duration:.8}]]);
});

test('melody slots accept a dragged ruler, clear on tap and check when every slot is filled',()=>{
  const t=trial('melody'),drop=(value,slot)=>runChallenge('melody',t.w,'note',{value,slot},{play(){},sequence(){},stop(){}});
  t.act('listen');
  drop(18,2);assert.deepEqual(t.w.challenge.sequence,[0,0,18]);
  t.act('note',12);assert.deepEqual(t.w.challenge.sequence,[12,0,18],'a tap fills the first empty slot');
  t.act('note-slot',0);assert.deepEqual(t.w.challenge.sequence,[0,0,18],'tapping a filled slot empties it');
  drop(6,0);assert.equal(count(t),0,'an empty slot is not a melody yet');
  drop(12,1);assert.equal(count(t),1,'the filled slots match the target melody');
});

test('the signal control prepares silently, mixer sliders are heard but not judged, and the performance submits once',()=>{
  const signal=trial('signal');signal.act('force',1);
  assert.deepEqual(signal.events,[]);assert.equal(count(signal),0);
  signal.act('strike');assert.equal(count(signal),1);assert.equal(signal.events.length,1);
  signal.act('strike',2);assert.equal(count(signal),1,'wrong strength is not awarded');
  signal.act('strike',3);assert.equal(count(signal),2,'drag strength also submits');
  // 2026-12-11: a slider move is heard at once (free listening); only the performance is judged.
  const mix=trial('mix');mix.act('length',6);mix.act('force',1);
  assert.deepEqual(mix.events.map(e=>e[0]),['play','play']);assert.equal(count(mix),0);assert.equal(challengeMisses(mix.w.challenge),0);
  mix.act('check');assert.equal(count(mix),1);assert.equal(mix.events.length,3);
});

test('the puppet show plays each footstep with its own strength and finishes on the last beat',()=>{
  const t=trial('sort');
  t.act('beat');t.act('beat',0);t.act('parcel',1);assert.equal(t.w.challenge.sequence,undefined,'a beat needs a strength 1–3');
  for(const n of [1,3])t.act('beat',n);
  assert.equal(count(t),0);assert.deepEqual(t.w.challenge.sequence,[1,3]);
  t.act('beat',2);assert.equal(count(t),1);assert.equal(t.w.challenge.kind,'success');
  for(const n of [3,1,2,3,1])t.act('beat',n);
  assert.equal(checkChallenge('sort',t.w.challenge),true);
});

test('a placed sensor is checked immediately and stale events do nothing',()=>{
  for(const [id,first,wrong,second] of [['sensor','air','water','water']]){
    const t=trial(id);t.act('zone',wrong,0);assert.equal(count(t),0);
    t.act('zone',first,0);assert.equal(count(t),1);
    const snapshot=structuredClone(t.w.challenge),audioCount=t.events.length;
    t.act('zone',wrong,0);t.act('check',undefined,0);
    assert.deepEqual(t.w.challenge,snapshot);assert.equal(t.events.length,audioCount);
    t.act('zone',second,1);assert.equal(count(t),2);
  }
});

test('activity 16: the way is joined and cut by hand before the question, and another place asks to try it again',()=>{
  const t=trial('classify'),button=(label,action,attrs='',cls='')=>`<button data-action="${action}" class="${cls} " ${attrs}>${label}</button>`,view=()=>challengeView('classify',t.w,{icon:()=>'',button,wave:()=>'',prop:()=>'',toolGraphic:()=>''}),round=way=>{t.act('join');t.act('join');t.act('way',way);};
  t.act('way','bar');assert.equal(count(t),0,'no answer before the hands-on part');assert.equal(t.events.length,0);
  assert.match(view(),/way-touch/);assert.doesNotMatch(view(),/way-spot|way-ask/);
  t.act('join');assert.equal(t.events.at(-1)[0],'sequence');assert.ok(t.events.at(-1)[1].every(note=>note.kind==='metal'),'the real recording');
  assert.match(view(),/way-ear is-on/);t.act('way','bar');assert.equal(count(t),0,'joined only');
  t.act('join');assert.equal(t.events.at(-1)[0],'stop');assert.equal((view().match(/way-spot /g)||[]).length,3);assert.match(view(),/소리가 지나가던 길이 어디였을까\?/);
  t.act('way','tree');assert.equal(count(t),0);assert.equal(t.w.challenge.kind,'hint');assert.doesNotMatch(t.w.challenge.message,/철봉/);assert.doesNotMatch(view(),/way-spot/,'the question waits until it was joined and cut again');
  round('bar');assert.equal(count(t),1);round('string');assert.deepEqual(t.w.challenge.proof,['solid','solid'],'the saved proof keeps its old form');
  assert.equal(checkChallenge('classify',t.w.challenge),true);
  // a save that solved the four stories of the old list stays solved
  assert.equal(checkChallenge('classify',{proof:['air','water','solid','solid']}),true);
  // leaving the screen while it sounds is not a cut by hand
  assert.equal(wayOpen({heard:true,sounding:false}),false);
});

test('one tool choice plays the before and after pair, and only the fitting tool is awarded',()=>{
  // 2026-12-01: the first scene is a chair being dragged, so its own recording is what gets louder and quieter.
  const t=trial('solutions'),loud={kind:'chair',frequency:160,level:.7};
  t.act('before');assert.equal(count(t),0,'listening alone never awards');
  assert.deepEqual(t.events.at(-1),['sequence',[loud,loud]]);
  t.events.length=0;t.act('solution','volume');assert.equal(count(t),0);assert.equal(t.w.challenge.kind,'hint');
  // 2026-12-01: a tool that does not fit the scene is not applied: only the 'before' pair plays and the reason is told.
  assert.deepEqual(t.events,[['sequence',[loud,loud]]],'a tool that does not fit plays no fake after sound');
  assert.match(t.w.challenge.message,/손잡이가 없어/);assert.doesNotMatch(t.w.challenge.message,/패드/);
  t.events.length=0;t.act('solution','pad');assert.equal(count(t),1);
  assert.deepEqual(t.events,[['sequence',[loud,loud,{...loud,level:.2},{...loud,level:.2}]]],'the fitting tool makes the after sound quieter');
  t.act('solution','time');assert.equal(count(t),1,'the next request needs its own tool');
  t.act('solution','volume');assert.equal(count(t),2);
  t.events.length=0;t.act('solution','time');assert.equal(count(t),3);
  assert.equal(t.events[0][1][2].level,0,'moving the time leaves the reading time silent');
});

test('festival completes on the final satisfied request and never on preview alone',()=>{
  const t=trial('festival');t.act('preview');assert.equal(count(t),0);
  t.act('music',1);t.act('pads');assert.equal(count(t),0);
  t.act('announcement',2);assert.equal(checkChallenge('festival',t.w.challenge),true);
  t.act('pads');assert.equal(count(t),1,'completed festival ignores repeated input');
});

test('stale perform and replay events cannot alter a new round or completed challenge',()=>{
  const t=trial('signal');t.act('strike',1,0);assert.equal(count(t),1);
  t.act('strike',3,0);assert.equal(count(t),1);
  t.act('replay',undefined,0);assert.equal(count(t),1);
  t.act('strike',3,1);t.act('strike',2,2);
  assert.equal(checkChallenge('signal',t.w.challenge),true);
  t.act('replay',undefined,2);assert.equal(count(t),3);
  t.act('replay',undefined,3);assert.equal(count(t),0);
});

test('views carry round tokens on interaction targets and reserve submit for actual mixer playing',()=>{
  const h={button:(label,action,attrs='',cls='')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`,icon:()=>'',toolGraphic:()=>'',prop:()=>'',wave:()=>''};
  const ids=['parts','rhythm','signal','sort','melody','mix','sensor','classify','solutions','festival'];
  for(const id of ids){
    const html=challengeView(id,{challenge:{}},h);
    const targets=html.match(/<(?:button|input|div)\b[^>]*>/g).filter(tag=>/data-(?:action|drag-kind|drop-kind|challenge-param)=/.test(tag));
    for(const tag of targets)assert.match(tag,/data-round="0"/,id+': '+tag);
    assert.equal(html.includes('data-action="challenge-check"'),id==='mix',id);
  }
  const partHtml=challengeView('parts',{},h);
  assert.equal((partHtml.match(/data-action="challenge-listen"/g)||[]).length,1,'one direct object button');
  const cheerHtml=challengeView('sort',{},h);
  assert.equal((cheerHtml.match(/data-action="challenge-beat"/g)||[]).length,4,'the timing button and three strength buttons for reduced motion');
  assert.equal((cheerHtml.match(/data-gauge="1"/g)||[]).length,1);
});

test('rounds saved under an older request list keep only the still-matching prefix',()=>{
  const t=trial('parts',{challenge:{proof:['0','1','2','1']}});
  t.act('listen');assert.equal(count(t),0,'old proofs that no longer match are dropped');
  const kept=trial('signal',{challenge:{proof:['1','3','2','1']}});
  kept.act('listen');assert.equal(count(kept),3);assert.equal(checkChallenge('signal',kept.w.challenge),true);
});


test('tuning changes exactly one condition while the other stays fixed',()=>{
 const work={},sounds=[],sound={play:note=>sounds.push(note),sequence(){},stop(){}};
 runChallenge('mix',work,'force',{value:2},sound);runChallenge('mix',work,'length',{value:12},sound);
 runChallenge('mix',work,'check',{},sound);const first=sounds.at(-1);
 runChallenge('mix',work,'length',{value:18},sound);assert.equal(work.challenge.force,2);
 runChallenge('mix',work,'check',{},sound);const second=sounds.at(-1);
 assert.equal(first.level,second.level);assert.notEqual(first.frequency,second.frequency);
 runChallenge('mix',work,'force',{value:3},sound);assert.equal(work.challenge.length,18);
 runChallenge('mix',work,'check',{},sound);const third=sounds.at(-1);
 assert.equal(second.frequency,third.frequency);assert.notEqual(second.level,third.level);
});

// 2026-12-22: one request changes one thing. The sliders open where the solved round left them, so each round is solved by
// moving a single slider, and two judged sounds in a row never differ in both pitch and loudness.
test('each mix request is one slider move away from the sound just solved',()=>{
  const mix=trial('mix'),judged=[];
  for(const [param,value] of [['length',6],['force',3],['length',18]]){
    assert.equal(adjustmentCue('mix',mix.w.challenge||{}).target,count(mix)?'#mix-length, #mix-force':'#mix-length','no slider is singled out once a round is solved');
    mix.act(param,value);mix.act('check');judged.push(mix.events.at(-1)[1]);
  }
  assert.equal(count(mix),3);assert.equal(challengeMisses(mix.w.challenge),0);assert.ok(checkChallenge('mix',mix.w.challenge));
  for(let n=1;n<judged.length;n++)assert.equal(Number(judged[n].frequency!==judged[n-1].frequency)+Number(judged[n].level!==judged[n-1].level),1,`round ${n+1}`);
  assert.deepEqual(mixNow({proof:['6,1']}),{length:6,force:1});assert.deepEqual(mixNow({proof:['6,1','6,3']}),{length:6,force:3});assert.deepEqual(mixNow({}),{length:18,force:1});
  assert.match(challengeView('mix',{challenge:{proof:['6,1']}},{icon:()=>'',button:()=>'',wave:()=>'',prop:()=>'',toolGraphic:()=>''}),/id="mix-length"[^>]*value="6"/);
});
test('a mix save from the older request order keeps what it solved',()=>{
  assert.ok(checkChallenge('mix',alignProof('mix',{proof:['6,1','18,3','6,3']})),'all three old rounds stay solved');
  assert.deepEqual(alignProof('mix',{proof:['6,1','18,3']}).proof,['6,1'],'a half-done old save keeps the rounds that still match');
  assert.deepEqual(alignProof('mix',{proof:['6,1','6,3']}).proof,['6,1','6,3']);
  assert.ok(!checkChallenge('mix',{proof:['6,1','6,3']}),'two rounds of the new order are not the whole request');
});
test('vibration chips name size and speed apart, in words and in the picture',async()=>{
  const {vibeChip,vibeIcon,vibeWord}=await import('../src/manipulations.js');
  assert.match(vibeChip('size',3),/data-vibe="size".*떨림 크기 <b>크게<\/b>/s);assert.match(vibeChip('speed',3),/data-vibe="speed".*떨림 빠르기 <b>빠르게<\/b>/s);
  assert.match(vibeChip('speed',1),/<b>느리게<\/b>/);assert.match(vibeChip('size',9),/<b>크게<\/b>/,'out-of-range steps clamp');
  const peak=icon=>Math.min(...icon.match(/points="([^"]+)"/)[1].split(' ').map(p=>Number(p.split(',')[1])));
  assert.ok(peak(vibeIcon('size',3))<peak(vibeIcon('size',1)),'a bigger vibration draws a taller wave');
  assert.equal(peak(vibeIcon('speed',3)),peak(vibeIcon('speed',1)),'speed keeps the height');
  const crossings=icon=>{const ys=icon.match(/points="([^"]+)"/)[1].split(' ').map(p=>Number(p.split(',')[1])-9);return ys.filter((y,i)=>i&&ys[i-1]<0&&y>=0).length;};
  assert.ok(crossings(vibeIcon('speed',3))>crossings(vibeIcon('speed',1)),'a faster vibration fits more waves');
  assert.equal(vibeWord('speed',3),'빠르게 떨려');assert.equal(vibeWord('size',1),'작게 떨려');
  const view=challengeView('mix',{challenge:{proof:[]}},{icon:()=>'',button:()=>'',wave:()=>'',prop:()=>'',toolGraphic:()=>''});
  assert.match(view,/pitch-channel[\s\S]*data-vibe="speed"[\s\S]*volume-channel[\s\S]*data-vibe="size"/,'each mix slider carries the chip of the one thing it changes');
});
