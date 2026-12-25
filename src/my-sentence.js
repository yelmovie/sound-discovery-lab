// The learner's own sentence (2026-12-25): the last activity of a facility ends with two word cards that make one sentence,
// and the achievement record shows it as 「내가 알아낸 것」. Older questions that asked the same thing gave way to it, so the learner is not asked more often.
// Kept in the integer field `basis` of that activity's work (100 + first card × 10 + second card): the save format is unchanged.
import { art, rulerIllustration } from './illustrations.js';

const activityArt=name=>`<img src="/image/generated/activity/${name}.webp" alt="" draggable="false">`;
const beans=n=>`<span class="bean-gauge" data-level="${n}"><img src="/image/generated/activity/bean-a.webp" alt="" draggable="false"></span>`;
// `fits`: which second card tells what happened after each first card. `look` says what to think back to, never the answer.
// `seen`: the experiment shown again after a pair that does not fit (picture, caption). `laid`: a first card that already lies there.
export const sentences=[
 {first:[['물체가 떨리면',activityArt('signal-ring')],['떨림을 멈추면',activityArt('signal-rest')]],
  second:['소리가 멈춰.','소리가 나.'],fits:[1,0],look:'울리던 소리굽쇠를 손으로 잡았을 때를 떠올려 봐.',
  seen:()=>[[activityArt('signal-ring'),'울렸을 때'],[activityArt('signal-rest'),'손으로 잡았을 때']]},
 {first:[['북을 살살 치면',activityArt('strength-1')],['북을 세게 치면',activityArt('strength-3')]],
  second:['크게 떨려 큰 소리가 나.','더 높은 소리가 나.','작게 떨려 작은 소리가 나.'],fits:[2,0],laid:0,
  ask:'둘째 카드를 골라 네가 알아낸 것을 한 문장으로 만들어 봐.',look:'살살 칠 때와 세게 칠 때 콩알과 소리가 어떻게 달랐는지 떠올려 봐.',
  seen:(_,wave)=>[1,3].map(n=>[beans(n)+wave(n/3,5),n===1?'살살 칠 때':'세게 칠 때'])},
 {first:[['자의 떨리는 부분이 길면',rulerIllustration(18)],['자의 떨리는 부분이 짧으면',rulerIllustration(6)]],
  second:['높은 소리가 나.','더 큰 소리가 나.','낮은 소리가 나.'],fits:[2,0],look:'긴 자와 짧은 자를 튕겼을 때의 소리를 떠올려 봐.',
  seen:(_,wave)=>[[wave(2/3,3),'긴 자 · 느리게 떨림'],[wave(2/3,9),'짧은 자 · 빠르게 떨림']]},
 {first:[['운동장에서는',art('sensor-whistle')],['수족관 물속에서는',art('sensor-dolphin')],['철봉에 귀를 대면',art('classify-ironbar')]],
  second:['고체가 소리를 전해 줘.','공기가 소리를 전해 줘.','물이 소리를 전해 줘.'],fits:[1,2,0],look:'소리가 난 곳과 들은 곳 사이에 무엇이 있었는지 떠올려 봐.',
  seen:first=>[[art(['sensor-whistle','sensor-dolphin','classify-ironbar'][first]),['운동장','수족관 물속','철봉에 귀를 댔을 때'][first]]]},
 {first:[['복도 음악을 줄이면',art('care-volume')],['의자에 패드를 붙이면',art('care-pad')]],
  second:['긁히는 소리가 줄어.','소리가 영영 사라져.','발표하는 말이 잘 들려.'],fits:[2,0],look:'도구를 쓰기 전과 쓴 뒤에 무엇이 달라졌는지 떠올려 봐.',
  seen:first=>[[art(`care-scene-${first?'chair':'music'}`),'쓰기 전'],[art(`care-done-${first?'chair':'music'}`),'쓴 뒤']]}
];
export const sentenceAsk=stage=>sentences[stage].ask||'낱말 카드 두 장을 골라 네가 알아낸 것을 한 문장으로 만들어 봐.';
const lastOf=stage=>stage*4+3;
/** The sentence this learner made at the end of a facility, or ''. */
export function mySentence(state,stage){
 const kept=state.work?.[lastOf(stage)]?.basis,s=sentences[stage],first=Math.floor((kept-100)/10),second=(kept-100)%10;
 return s?.first[first]&&s.fits[first]===second?`${s.first[first][0]} ${s.second[second]}`:'';
}
// The board opens when the learner asks for it, so the result of the last request is seen first (2026-12-25). Not saved.
let picks={};
const fresh=stage=>({stage,first:sentences[stage]?.laid});
export const openBoard=stage=>{picks={...fresh(stage),open:true};};
export const boardOpen=stage=>picks.stage===stage&&picks.open===true;
/** After a pair that does not fit the cards step aside for the experiment, until the learner asks to choose again. */
export const boardMissed=stage=>picks.stage===stage&&picks.missed===true;
export const chooseAgain=()=>{picks.missed=false;};
/** Lays one card down. 'made' when the pair tells what happened, 'again' when not (the second card comes back and the experiment is shown), '' while one is missing. */
export function layCard(state,stage,slot,n){
 if(picks.stage!==stage)picks=fresh(stage);
 if(!sentences[stage]?.[slot]?.[n])return '';
 picks[slot]=n;
 if(picks.first===undefined||picks.second===undefined)return '';
 if(sentences[stage].fits[picks.first]!==picks.second){delete picks.second;picks.missed=true;return 'again';}
 (state.work[lastOf(stage)]??={}).basis=100+picks.first*10+picks.second;picks={};return 'made';
}
export function sentenceBoard(stage,button,wave){
 const s=sentences[stage],now=picks.stage===stage?picks:fresh(stage),text=(slot,n)=>slot==='first'?s.first[n][0]:s.second[n];
 const strip=slot=>`<span class="sentence-gap ${now[slot]===undefined?'':'is-laid'}">${now[slot]===undefined?`${slot==='first'?'첫째':'둘째'} 카드`:text(slot,now[slot])}</span>`;
 const row=(slot,label)=>`<div class="answer-group sentence-cards" role="group" aria-label="${label}">${s[slot].map((_,n)=>button(`${slot==='first'?`<span class="sentence-art">${s.first[n][1]}</span>`:''}<b>${text(slot,n)}</b>`,'word-card',`data-slot="${slot}" data-value="${n}" aria-pressed="${now[slot]===n}"`,`choice ${now[slot]===n?'selected':''}`)).join('')}</div>`;
 return `<section class="sentence-board" aria-labelledby="sentence-title"><h2 id="sentence-title">내가 알아낸 것</h2><p class="sentence-strip">${strip('first')} ${strip('second')}</p>${now.missed
  ?`<div class="sentence-seen">${s.seen(now.first,wave).map(([picture,caption])=>`<figure><span class="sentence-art">${picture}</span><figcaption>${caption}</figcaption></figure>`).join('')}</div>${button('다시 고르기','word-again','','btn primary')}`
  :`${s.laid===undefined?row('first','첫째 카드 고르기'):`<span class="sentence-art">${s.first[s.laid][1]}</span>`}${row('second','둘째 카드 고르기')}`}</section>`;
}
