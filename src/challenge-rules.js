import {media} from './data.js';

// 2026-11-30: the question is where the vibration starts (the part plucked or struck), because a ukulele's body
// resonates too. `also` names such a part: picking it gets its own hint, and the success line explains it.
// `ring`: seconds the instrument's recording (and its vibration picture) plays; 1.1 when absent.
const parts = [
  {tool:'ukulele',art:'part-guitar',sound:'ukulele',ring:2.2,name:'우쿨렐레',answers:['나무 몸통 바닥','팽팽한 줄','줄감개 손잡이'],pins:[[73,82],[63,51],[13,16]],answer:1,also:0,
   alsoHint:'몸통도 뒤따라 함께 울려. 그런데 손가락으로 직접 튕긴 곳은 어디였을까? ‘다시 울리기’를 눌러 먼저 움직이는 곳을 봐.',alsoNote:' 나무 몸통은 줄의 떨림을 받아 뒤따라 함께 울려.'},
  {tool:'triangle',art:'part-triangle',sound:'fork',name:'트라이앵글',answers:['매단 끈','삼각형 쇠막대','두드리는 채'],pins:[[42,10],[25,64],[76,60]],answer:1},
  {tool:'xylophone',art:'part-xylophone',sound:'xylophone',ring:1.4,name:'실로폰',answers:['두드린 음판','받침 나무틀','채 손잡이'],pins:[[37,40],[14,60],[74,62]],answer:0}
];
// 2026-12-26: the second signal no longer alternates, so pressing the two buttons in turn does not play it.
const rhythms = [['울림','쉼','울림'],['울림','쉼','울림','울림']];
// The line of one beat (72×30): a round wave for 울림, a flat line for 쉼. The old zigzag read as a resistor sign (2026-12-24).
export const signalLine = label => label === '쉼' ? 'M4 15H68' : 'M4 15q8-22 16 0t16 0 16 0 16 0';
// spot: that friend in image/generated/activity/signal-friends.webp, in % of the picture — spotlight centre x, y and
// radius (of the width), then where the reaction bubble sits (x, y).
// ask (2026-12-17): the request names the situation, not the size, so the learner works out how loud it has to be.
const signals = [{name:'가까운 친구',ask:'바로 옆 친구가 놀라지 않게 보내 줘',target:1,spot:[23,52,27,43,22]},{name:'멀리 있는 친구',ask:'멀리 있는 친구도 듣게 보내 줘',target:3,spot:[81.5,46,11,81.5,21]},{name:'가운데 친구',ask:'가운데 친구에게 딱 맞게 보내 줘',target:2,spot:[58,54,17,58,13]}];
// 2026-12-24 (user request): the 'sort' request is the puppet show's footsteps, played on a drum. A cheer is always loud, so
// "softly for the near stand" made no sense; a mouse, a puppy and an elephant do need three sizes of sound. The id, its
// saved proof ('1,2,3') and the cheer* names are kept, so a finished save stays finished. order: the puppet on each beat
// (1 mouse, 2 puppy, 3 elephant), which is also the strength it needs; sweep: seconds the marker takes to cross once.
const cheerRounds = [{order:[1,3,2],sweep:1.5},{order:[3,1,2,3,1],sweep:1.05}];
const puppets = [null,{name:'생쥐',art:'puppet-mouse',walk:'살금살금'},{name:'강아지',art:'puppet-puppy',walk:'타박타박'},{name:'코끼리',art:'puppet-elephant',walk:'쿵쿵'}];
// The gauge's three strengths by the marker's place on it (0 left … 1 right): 살살 | 보통 | 세게.
export const gaugeForce = pos => pos < .38 ? 1 : pos < .7 ? 2 : 3;
const melodies = [[6,12,18],[12,6,18,12]];
// 2026-12-22: one thing changes per request: the length (pitch), then the strength (loudness), then the length again.
// The sliders start a round where the solved one left them, so no round asks for a new pitch and a new loudness at once.
// The older order (6·약하게 → 18·세게 → 6·세게) changed both in its second request.
const mixes = [{length:6,force:1},{length:6,force:3},{length:18,force:3}];
/** Where the two mix sliders stand when a round opens: the sound just solved (18 cm · 약하게 before the first). */
export const mixStart = c => mixes[Math.min(c?.proof?.length||0,mixes.length)-1] || {length:18,force:1};
export const mixCompareCue = '주문 카드와 방금 낸 소리를 비교해 봐. 높낮이와 크기 가운데 무엇이 달랐어?';
// `sound` is the recording of what the picture shows (samples.js); scenes without one keep the drum, fork or wood.
// 2026-12-01: `no` says why a tool does not fit that scene. A wrong tool is never played as a fake 'after' sound.
// Sensor scenes are new places, not a replay of the observation activity's three set-ups.
// order: option numbers from left to right, fixed per question like finalTasks, so the answer does not stand in the same or the next place each time (2026-12-25).
const sensorScenes = [
  {id:'air',order:[2,0,1],art:'sensor-whistle',sound:'whistle',title:'운동장 호루라기',text:'선생님의 호루라기 소리가 멀리 있는 친구들에게 들려.',done:'친구들이 호루라기 소리를 들었어.'},
  {id:'water',order:[0,2,1],art:'sensor-dolphin',sound:'dolphin',title:'수족관 돌고래',text:'돌고래 소리를 수조 안 물속 마이크로 들었어.',done:'마이크에 돌고래 소리가 들어왔어.'},
  {id:'solid',order:[2,1,0],art:'sensor-wall',sound:'hammer',title:'벽 너머 망치질',text:'옆방에서 벽에 못을 박자, 벽에 귀를 댄 친구에게 소리가 들려.',done:'친구가 못 박는 소리를 들었어.'}
];
// 2026-12-22: the air and water stories are gone. Air and water were already found three times each (activities 13~15);
// what is left are the two surprises: an iron bar and a string carry sound too. Saves that finished all four stay finished.
// 2026-12-25: the learner joins and cuts the way by hand (join), then presses the place the sound went through (way).
// The steps never say what the way is made of: that is the question. The recording is only switched on and off. Places are centres and sizes in % of the picture; `way` is the right one.
const situations = [
  {answer:'solid',sound:'metal',on:'way-bar-on',off:'way-bar-off',ratio:'3/2',way:'bar',label:'철봉',
   scene:'한 친구가 철봉 한쪽을 살살 두드리고, 다른 친구가 반대쪽에 서 있어.',
   ear:[87,17],touch:{on:[90,54,18,56],off:[92,52,13,60]},toggle:['귀 붙이기','귀 떼기'],
   steps:['한 친구가 한쪽을 살살 두드려. 반대쪽 친구를 눌러 귀를 붙여 봐.','친구에게 소리가 들려! 이번에는 친구를 눌러 귀를 떼어 봐.'],
   spots:[['tree','나무',31,13,26,20],['bar','철봉',50,37.5,44,13],['ground','땅',50,67,34,22]],
   done:'소리가 철봉을 지나 친구 귀까지 갔어!'},
  {answer:'solid',sound:'phone',on:'string-telephone',off:'way-phone-cut',ratio:'16/9',way:'string',label:'팽팽한 실',
   scene:'한 친구가 종이컵 전화기에 말하고, 다른 친구가 반대쪽 컵에 귀를 대고 있어.',
   ear:[85,9],touch:{on:[50.5,41.5,30,16],off:[50.5,63,14,46]},toggle:['놓기','잡기'],string:[31.2,40.8,69.9,42.3,50],
   steps:['누가 가운데를 꽉 잡고 있어. 손을 눌러 놓아 봐.','친구에게 소리가 들려! 이번에는 가운데를 눌러 다시 잡아 봐.'],
   spots:[['bench','의자',70,77,20,16],['tree','나무',66,15,24,20],['string','실',50.5,41.5,34,14]],
   done:'소리가 실을 지나 친구 귀까지 갔어!'}
];
/** The question opens once the way was joined and then cut by the learner's own hand. */
export const wayOpen = (c={}) => c.heard===true&&c.after===true&&!c.sounding;
const cases = [
  {title:'의자를 끌 때마다 드르륵!',scene:'책 읽는 친구 옆에서 의자를 옮기고 있어.',art:'care-scene-chair',solved:'care-done-chair',sound:'chair',answer:'pad',order:[1,3,0,2],done:'옆 친구가 편하게 책을 읽어.',no:{volume:'의자에는 소리를 줄이는 손잡이가 없어.',time:'의자는 지금 옮겨야 해서 나중으로 미룰 수 없어.',place:'의자는 이 자리에서 써야 해서 다른 곳으로 가져갈 수 없어.'}},
  {title:'복도 음악이 너무 커!',scene:'옆 교실에서 발표하는 말이 잘 안 들려.',art:'care-scene-music',solved:'care-done-music',sound:'music',answer:'volume',order:[1,2,3,0],done:'옆 교실에서 발표가 잘 들려.',no:{pad:'패드는 바닥에 긁히는 소리를 줄여. 스피커에서 나오는 음악에는 맞지 않아.',time:'발표는 지금 하고 있어서 기다릴 수 없어.',place:'큰 스피커는 무거워서 다른 곳으로 옮기기 어려워.'}},
  {title:'독서 시간과 북 연습이 겹쳐!',scene:'연습도 하고 싶고, 조용히 책도 읽고 싶어.',art:'care-scene-drum',solved:'care-done-drum',answer:'time',order:[3,0,1,2],done:'북 연습도, 독서도 모두 즐겁게 했어.',no:{pad:'패드를 깔면 소리가 조금 줄지만, 조용히 책을 읽기에는 아직 커.',volume:'북을 살살 치기만 하면 연습을 제대로 할 수 없어.',place:'북 연습실과 독서실은 자리가 정해져 있어 옮길 수 없어.'}},
  {title:'교실 문 바로 앞에서 응원해!',scene:'응원 장소를 옮길 수 있는 넓은 운동장이 있어.',art:'care-scene-cheer',solved:'care-done-cheer',sound:'cheer',answer:'place',order:[2,3,0,1],done:'교실도 운동장도 모두 신이 났어.',no:{pad:'응원 소리는 바닥이 아니라 목소리에서 나.',volume:'응원은 힘차게 해야 해서 작게 하기 어려워.',time:'수업은 지금 하고 있어서 응원 시간을 바꿀 수 없어.'}}
];
const solutionTools = [{id:'pad',name:'패드 붙이기'},{id:'volume',name:'음량 줄이기'},{id:'time',name:'시간 바꾸기'},{id:'place',name:'장소 옮기기'}];
const expectedProof = {
  parts:parts.map(p=>String(p.answer)),rhythm:rhythms.map(p=>p.join(',')),
  signal:signals.map(s=>String(s.target)),sort:cheerRounds.map(()=> '1,2,3'),
  melody:melodies.map(p=>p.join(',')),mix:mixes.map(p=>`${p.length},${p.force}`),
  sensor:sensorScenes.map(m=>m.id),classify:situations.map(s=>s.answer),
  solutions:cases.map(c=>c.answer),festival:['balanced']
};
// 2026-12-01: which resident requests are met. Music must stay on (a little quieter), not off.
export const festivalMarks=(c={})=>({music:[1,2].includes(c.music??3),announcement:(c.announcement??1)>=2,pads:c.pads===true});
export const challengeRoundCount = id => expectedProof[id]?.length || 0;
export function cleanChallenge(raw) {
  if(!raw || typeof raw!=='object' || Array.isArray(raw))return {};
  const c={};
  c.proof=Array.isArray(raw.proof)?raw.proof.filter(x=>typeof x==='string').map(x=>x.slice(0,50)).slice(0,6):[];
  for(const key of ['heard','tuneHeard','before','after','sounding','pads'])c[key]=raw[key]===true;
  for(const key of ['selected','force','length','music','announcement'])if(Number.isInteger(raw[key])&&raw[key]>=0&&raw[key]<=18)c[key]=raw[key];
  for(const key of ['zone','solution','afterKey'])if(typeof raw[key]==='string')c[key]=raw[key].slice(0,50);
  c.slots=Array.isArray(raw.slots)?raw.slots.slice(0,3).map(x=>Number.isInteger(x)&&x>=0&&x<=2?x:null):[];
  for(const key of ['sequence','listened'])c[key]=Array.isArray(raw[key])?raw[key].filter(x=>typeof x==='string'||Number.isInteger(x)).slice(0,6):[];
  // Feedback and a live oscillator are transient, never restored as running.
  c.sounding=false;
  return c;
}
// Saved rounds from an older request list keep only the prefix that still matches today's requests.
export function alignProof(id,c){
  const proof=expectedProof[id];
  if(!proof||!c||!Array.isArray(c.proof)||legacyProof[id]?.every((v,i)=>c.proof[i]===v))return c;
  let n=0;while(n<c.proof.length&&n<proof.length&&c.proof[n]===proof[n])n++;
  if(n!==c.proof.length)c.proof=c.proof.slice(0,n);
  // A half-played older signal (a wrong beat is never kept, so only an old save differs).
  if(id==='rhythm'&&c.sequence?.some((beat,i)=>beat!==rhythms[roundOf(id,c)][i]))c.sequence=[];
  return c;
}
// Round lists that were shortened or reordered (2026-12-22, rhythm 2026-12-26). A save that solved every round of the old list stays solved.
const legacyProof = {rhythm:['울림,쉼,울림','울림,쉼,울림,쉼,울림'],classify:['air','water','solid','solid'],mix:['6,1','18,3','6,3']};
export function checkChallenge(id,c={}) {
  const solved=proof=>Boolean(proof && proof.every((value,i)=>c.proof?.[i]===value));
  return solved(expectedProof[id])||solved(legacyProof[id]);
}
function roundOf(id,c){return Math.min(c.proof?.length||0,challengeRoundCount(id)-1);}
/** With reduced motion the cheer drum shows three strength buttons instead of the moving gauge (challenge-design.css),
 *  so its sentences and its glow must not mention or point at the gauge button. */
export const cheerSteps = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
// Guidance reads the same request as validation, without changing an answer.
export function adjustmentCue(id, c = {}) {
  if (id === 'signal') {
    return { text: '요청에 맞는 크기로 북을 쓸어 쳐 봐.', target: '.swipe-pad' };
  }
  if (id === 'mix') {
    // From the second request on one thing differs from the sound just made: both sliders glow until one is moved.
    if (c.proof?.length && c.proof.length < mixes.length) {
      return c.length === undefined && c.force === undefined ? { text: mixCompareCue, target: '#mix-length, #mix-force' }
        : { text: '연주하기를 눌러 주문한 소리와 비교해 봐.', target: '[data-action="challenge-check"]' };
    }
    if (c.length === undefined) {
      return { text: '길이 손잡이를 움직여 높낮이를 비교해 봐.', target: '#mix-length' };
    }
    if (c.force === undefined) {
      return { text: '세기 손잡이를 움직여 소리 크기를 비교해 봐.', target: '#mix-force' };
    }
    return { text: '연주하기를 눌러 주문한 소리와 비교해 봐.', target: '[data-action="challenge-check"]' };
  }
  if (id === 'classify') {
    return wayOpen(c) ? { text: '소리가 뚝 끊겼어! 소리가 지나간 곳을 그림에서 눌러 봐.', target: '[data-action="challenge-way"]' }
      : { text: situations[roundOf(id, c)].steps[c.sounding ? 1 : 0], target: '.way-touch' };
  }
  if (id === 'sort') {
    return cheerSteps() ? { text: '무대에 나온 동물에게 어울리는 세기를 골라 북을 쳐 줘.', target: '.cheer-steps .swipe-step' }
      : { text: '세기 표시가 알맞은 칸에 들어온 순간 ‘둥! 지금 치기’를 눌러 줘.', target: '.cheer-hit' };
  }
  return null;
}

export {sensorScenes,parts,rhythms,signals,cheerRounds,puppets,melodies,mixes,situations,cases,solutionTools,roundOf,expectedProof};
