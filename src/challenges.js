import { missionScene } from './action-missions.js';
import { art, conceptArtwork } from './illustrations.js';
import { transferSound } from './samples.js';
import { lengths, media, mediumMiss } from './data.js';
import { liveWave, rulerKey, vibeChip, vibeWord } from './manipulations.js';

import {sensorScenes,parts,rhythms,signals,cheerRounds,puppets,signalLine,cheerSteps,gaugeForce,melodies,mixes,situations,cases,solutionTools,roundOf,expectedProof,challengeRoundCount,checkChallenge,festivalMarks} from './challenge-rules.js';
export {challengeRoundCount,cleanChallenge,checkChallenge,adjustmentCue,alignProof} from './challenge-rules.js';
import {alignProof,mixStart,mixCompareCue,wayOpen} from './challenge-rules.js';

// 2026-12-11: while it rings, only the part that was plucked or struck trembles over the art (720x480 user units),
// narrow and fast like the tuning fork, and settles within the ring (app.js playVisualFor(1100), the sound's length). Moving layers are
// .part-motion (hidden for reduced motion); the lens and traces stay as a still mark of which part vibrated.
const RING=1.1,STEPS=24,swing=f=>Array.from({length:STEPS+1},(_,i)=>f((i%2?-1:1)*(1-i/STEPS)**1.2)).join(';');
const smil=(attr,values,dur=RING)=>`<animate attributeName="${attr}" dur="${dur}s" values="${values}" fill="freeze"/>`;
const partShakes={
  ukulele:{strings:[[180,94,592,275],[174,106,585,293],[167,119,577,311],[161,133,568,330]],hit:[470,252],hole:[452,245,56]},
  // The clips leave out the beater and the rope knot (triangle) and the frame, mallets and next bars (xylophone).
  triangle:{clip:'M120 470H490L512 425L515 400L352 145H332V184H286V145H275L115 405Z',shift:[4.5,0],hit:[432,300],traces:'M176 262q-16 38 0 76M455 262q16 38 0 76M235 468q75 12 150 0'},
  xylophone:{clip:'M215 110L222 101L258 94L266 99L347 244L349 256L340 264L308 271L299 266Z',shift:[0,4.5],hit:[300,215],traces:'M226 84q22-12 44 0M238 70q12-6 24 0'}
};
function partVibration(p){
  const v=partShakes[p.tool];if(!v)return '';
  const [hx,hy]=v.hit,impact=`<circle class="part-impact part-motion" cx="${hx}" cy="${hy}" r="4">${smil('r','4;22',.32)}${smil('opacity','.95;0',.32)}</circle>`;
  let body='';
  if(v.strings)body=v.strings.map(([x0,y0,x1,y1])=>{
    const L=Math.hypot(x1-x0,y1-y0),nx=-(y1-y0)/L,ny=(x1-x0)/L,mx=(x0+x1)/2,my=(y0+y1)/2;
    const c=s=>`${(mx+nx*12*s).toFixed(1)} ${(my+ny*12*s).toFixed(1)}`,at=s=>`M${x0} ${y0}Q${c(s)} ${x1} ${y1}`;
    return `<path class="part-lens" d="M${x0} ${y0}Q${c(1)} ${x1} ${y1}Q${c(-1)} ${x0} ${y0}Z"/><path class="part-string part-motion" d="${at(0)}">${smil('d',swing(at))}</path>`;
  }).join('')+`<circle class="part-ring part-motion" cx="${v.hole[0]}" cy="${v.hole[1]}" r="${v.hole[2]}"/>`.repeat(2);
  else{
    const [dx,dy]=v.shift,pic=`<g clip-path="url(#part-clip)"><image href="/${conceptArtwork[p.art]}" width="720" height="480"/></g>`;
    const ghost=k=>`<g class="part-motion" transform="translate(${dx*k} ${dy*k})" opacity="0">${smil('opacity','.45;.3;0')}${pic}</g>`;
    body=`<defs><clipPath id="part-clip"><path d="${v.clip}"/></clipPath></defs>${ghost(1)}${ghost(-1)}
     <g class="part-motion"><animateTransform attributeName="transform" type="translate" dur="${RING}s" values="${swing(s=>`${(dx*s).toFixed(2)} ${(dy*s).toFixed(2)}`)}" fill="freeze"/>${pic}</g>
     <path class="part-trace" d="${v.traces}"/>`;
  }
  return `<svg class="part-vibration" viewBox="0 0 720 480" aria-hidden="true">${body}${impact}</svg>`;
}

// 받침이 있으면 '이', 없으면 '가'.
const subject = word => (word.charCodeAt(word.length-1)-0xac00)%28 ? '이' : '가';
// '물속'은 한 낱말이라 붙여 쓴다.
const inside = m => m.id==='water' ? '물속' : `${m.label} 속`;
const forceName = n => ['','작게','보통 크기로','크게'][n];
const pitchName = n => lengths.find(x=>x.value===n)?.pitch || '낮음';
const strength = ['','약하게','보통','세게'];
const ripples = length => length===6?9:length===12?6:3;
// The same ruler heard twice with one thing changed: 'pitch' keeps the force and swaps the length, 'force' keeps the length.
/** The two mix sliders as they stand now: a slider not moved this round keeps the solved round's place. */
export const mixNow = c => ({length:c?.length||mixStart(c).length,force:c?.force||mixStart(c).force});
const comparePair = (kind,c) => kind==='pitch'?[[18,mixNow(c).force],[6,mixNow(c).force]]:kind==='force'?[[mixNow(c).length,1],[mixNow(c).length,3]]:null;
// Round feedback that is never saved (2026-12-01): misses, options already tried, the friend's reaction, the round
// just solved. It lives beside the saved object, so the stored fields stay exactly as before.
const transient=new WeakMap();
const fleeting=c=>{let t=transient.get(c);if(!t)transient.set(c,t={});return t;};
/** Misses so far in the open round (0 after a reload or a new round). */
export const challengeMisses=c=>transient.get(c)?.miss||0;
/** The last miss in two halves: `why` is said while the options wait for another look (choice-lock.js), `how` once a melody was heard again. */
export const missNote=c=>({why:transient.get(c)?.why,how:transient.get(c)?.how});
function resetRound(c){transient.delete(c);const proof=c.proof||[];for(const k of Object.keys(c))delete c[k];c.proof=proof;}
function award(id,c,proof,message){c.proof=[...(c.proof||[]),proof];resetRound(c);c.message=message;c.kind='success';return true;}

const wayPicture=name=>name==='string-telephone'?conceptArtwork[name]:`image/generated/activity/${name}.webp`;
// The string of the paper-cup telephone trembles between the talking cup and the ear, or only up to the hand that holds it.
function stringTremble([x0,y0,x1,y1,cut],on){
  const end=on?1:(cut-x0)/(x1-x0),X=x0+(x1-x0)*end,Y=y0+(y1-y0)*end,waves=on?4:2,step=(X-x0)/waves/2,at=s=>`M${x0} ${y0}`+Array.from({length:waves*2},(_,n)=>{const a=x0+step*n,side=(n%2?-1:1)*s;return `Q${(a+step/2).toFixed(2)} ${(y0+(Y-y0)*(n+.5)/waves/2+side*3.4).toFixed(2)} ${(a+step).toFixed(2)} ${(y0+(Y-y0)*(n+1)/waves/2).toFixed(2)}`;}).join('');
  return `<svg class="way-string" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="way-lens" d="${at(1)}"/><path class="way-lens" d="${at(-1)}"/><path class="part-motion" d="${at(0)}"><animate attributeName="d" dur=".36s" values="${[0,1,0,-1,0].map(at).join(';')}" repeatCount="indefinite"/></path></svg>`;
}
const strengthArt=n=>`<img class="strength-art" src="/image/generated/activity/strength-${n}.webp" alt="" draggable="false">`;
const puppetArt=n=>`<img class="puppet-art" src="/image/generated/activity/${puppets[n].art}.webp" alt="" draggable="false">`;
// What the learner did in each round, shown again when the request is finished (pictures already in the app).
function recap(id,{beat,prop}){
  const medium=m=>media.find(x=>x.id===m).label,pic=name=>art(name,'','recap-art');
  return ({
    parts:()=>parts.map(p=>[pic(p.art),`${p.name} · ${p.answers[p.answer]}`]),
    rhythm:()=>rhythms.map(r=>[`<span class="recap-signal">${r.map((label,n)=>beat(label,n,true,label)).join('')}</span>`,'']),
    signal:()=>signals.map(t=>[strengthArt(t.target),`${t.name} · ${['','살살','보통','세게'][t.target]}`]),
    sort:()=>[1,2,3].map(n=>[puppetArt(n),`${puppets[n].name} · ${['','살살','보통','세게'][n]}`]),
    melody:()=>melodies.map(m=>[pitchScore(m,true),m.map(length=>`${length} cm`).join(' → ')]),
    mix:()=>mixes.map(t=>[rulerKey(t.length),`${t.length} cm · ${strength[t.force]}`]),
    sensor:()=>sensorScenes.map(m=>[pic(m.art),`${m.title} · ${medium(m.id)}`]),
    classify:()=>situations.map(st=>[`<img class="concept-art recap-art" src="/${wayPicture(st.on)}" alt="" draggable="false">`,st.label]), // what carried the sound is the learner's sentence to make
    solutions:()=>cases.map(t=>[pic(t.solved),solutionTools.find(tool=>tool.id===t.answer).name]),
    festival:()=>[[pic('care-volume'),'음악은 조금 작게'],[prop?.('transmitter','')||'','안내 방송은 잘 들리게'],[pic('care-pad'),'의자에는 패드']]
  }[id]||(()=>[]))();
}

/** The gauge marker's place when the hit button was pressed (cheer-drum game); null while it is stopped or hidden. */
export function readGauge(button){
  const gauge=button?.closest?.('.cheer-game')?.querySelector('.cheer-gauge'),dot=gauge?.querySelector('.gauge-dot');
  if(!gauge||!dot||dot.classList.contains('is-stopped'))return null;
  const g=gauge.getBoundingClientRect(),d=dot.getBoundingClientRect();
  if(!(g.width>0)||!(d.width>0))return null;
  const pos=Math.min(1,Math.max(0,(d.left+d.width/2-g.left)/g.width));
  return {pos,force:gaugeForce(pos)};
}

// 2026-12-24 (user request): dots joined over three dashed lines read as a wrongly drawn music staff. Each note is now 삐오
// on a post: the higher it sits, the higher the sound. Until the target is heard every post is a short one with a "?".
export function pitchScore(sequence, heard) {
  const notes=sequence.map((length,index)=>`${index+1}번째 ${pitchName(length)}`).join(', ');
  const post=(length,index)=>{
    const blocks=heard?(length===6?3:length===12?2:1):1,x=52+index*46,top=84-blocks*16;
    return Array.from({length:blocks},(_,n)=>`<rect class="pitch-block" x="${x}" y="${69-n*16}" width="36" height="14" rx="4"/>`).join('')
      +(heard?`<image href="/image/generated/concepts/pio-fly.webp" x="${x+1}" y="${top-31}" width="34" height="32"/>`:`<text class="pitch-ask" x="${x+18}" y="${top-7}">?</text>`)
      +`<text class="pitch-no" x="${x+18}" y="99">${index+1}</text>`;
  };
  return `<svg class="pitch-posts" viewBox="0 -2 ${54+sequence.length*46} 106"
    role="img" aria-label="${heard?`목표 소리의 상대 높이: ${notes}`:'목표를 들으면 소리의 높이를 그림으로 볼 수 있어'}">
    <text class="pitch-end" x="24" y="16">높은</text><path class="pitch-arrow" d="M24 66V26m-6 7 6-7 6 7"/><text class="pitch-end" x="24" y="85">낮은</text>
    ${sequence.map(post).join('')}
  </svg>`;
}

/** UI-only content uses the same trial definitions as validation and audio. */
export function challengeView(id,w,h) {
  const c=alignProof(id,w.challenge||{}),k=roundOf(id,c),done=checkChallenge(id,c);
  const {button:b,icon,toolGraphic,prop,wave}=h;
  const round=c.proof?.length||0,x=transient.get(w.challenge)||{};
  const control=(text,action,attrs='',cls='btn secondary')=>b(text,`challenge-${action}`,`data-round="${round}" ${attrs}`,cls);
  // 2026-12-11 (Q4 ㉡): after the third miss the options already tried only carry a small mark. They are not dimmed or
  // disabled any more, so going through the options in turn is no shortcut; the mark is the learner's own record.
  const ruled=value=>x.miss>=3&&(x.tried||[]).includes(String(value));
  const out=()=>'',dim=value=>ruled(value)?'tried-before':'';
  // 2026-12-21: the part just picked wrongly is outlined in orange, not in the teal of a right answer.
  const choose=(text,value,selected)=>control(text,'select',`data-value="${value}" aria-pressed="${selected===value}" ${out(value)}`,`choice ${selected===value?'selected':''} ${selected===value&&c.kind==='hint'?'is-rethink':''} ${dim(value)}`);
  const check=alt=>`<img class="right-mark" src="/image/generated/map-nodes/badge-check.webp" alt="${alt}" draggable="false">`;
  const scene=missionScene(id,c,challengeRoundCount(id));
  const object=tool=>`<span class="challenge-object-art">${toolGraphic(tool)}</span>`;
  // 2026-12-24 (user request): each beat is a picture first (the struck fork trembles · a hand holds it still); the line stays
  // under it because 삐오 calls the beats 물결 · 평평한 선.
  const beat=(label,n,played,word='')=>`<span class="signal-tile ${played?'filled':''} ${label==='쉼'?'is-rest':''}" role="img" aria-label="${n+1}번째 ${label}${played?', 연주했어':''}"><img class="signal-art" src="/image/generated/activity/signal-${label==='쉼'?'rest':'ring'}.webp" alt="" draggable="false"><svg class="signal-trace" viewBox="0 0 72 30" aria-hidden="true"><path d="${signalLine(label)}"/></svg>${word?`<b>${word}</b>`:''}</span>`;
  if(done)return `<div class="challenge-shell challenge-complete round-success" data-challenge="${id}" data-round="${round}">${scene}
   <section class="challenge-recap" aria-label="해결한 의뢰 돌아보기">
    <header class="recap-head"><img class="recap-pio" src="/image/generated/concepts/pio-cheer.webp" alt="" draggable="false"><div><h2>주민의 의뢰를 모두 해결했어!</h2>${h.summary?`<p class="challenge-summary">${h.summary}</p>`:''}</div></header>
    <ul class="recap-list recap-${id}">${recap(id,{beat,prop}).map(([picture,label])=>`<li><span class="recap-pic">${picture}</span>${label?`<span class="recap-label">${label}</span>`:''}</li>`).join('')}</ul>
   </section>
   <div class="challenge-complete-actions">${h.record||''}${control('다시 도전','replay','','btn quiet')}</div></div>`;
  let body='';
  if(id==='parts'){
    const p=parts[k],live=h.playingUntil>Date.now();
    body=`<figure class="vibration-art part-illustration ${live?'is-ringing':''}" data-tap="[data-action='challenge-listen']">
     <div class="part-stage">${art(p.art,p.name,'part-art')}${live?partVibration(p):''}${p.pins.map(([x,y],n)=>`<span class="part-marker" aria-hidden="true" style="left:${x}%;top:${y}%" data-tap="${c.heard?`[data-action='challenge-select'][data-value='${n}']`:`[data-action='challenge-listen']`}">${n+1}</span>`).join('')}</div>
     <figcaption>${p.name}</figcaption>
    </figure><div class="vibration-controls">
     ${control(`${icon('play')} ${c.heard?'다시 울리기':'울려 보기'}`,'listen',`aria-label="${p.name} ${c.heard?'다시 울리기':'울려 보기'}"`,'btn primary')}
     ${c.heard?`<div class="labelled-choices" role="group" aria-label="직접 튕기거나 두드려 먼저 떨리기 시작한 부분 고르기">
      ${p.answers.map((x,n)=>choose(`<span class="answer-marker">${n+1}</span>${x}`,n,c.selected)).join('')}
     </div>`:''}
    </div>`;
  }else if(id==='rhythm'){
    const live=c.sounding&&h.playingUntil>Date.now(),duration=h.previewVisual?1300:4000;
    body=`<figure class="vibration-art rhythm-art ${live?'pulse':''}" style="--fork-ring-time:${duration}ms" data-tap="[data-action='challenge-ring']">
     ${object('fork')}<figcaption>소리굽쇠</figcaption>
    </figure><div class="sequence-console vibration-controls">
     <div class="rhythm-scope">${wave(live?.7:0,5,!live,live?duration:0)}<span>${live?'울림 · 떨리는 중':'쉼 · 멈춘 상태'}</span></div>
     <div class="pattern-slots signal-score" role="group" aria-label="목표 신호">${rhythms[k].map((label,n)=>beat(label,n,n<(c.sequence?.length||0))).join('')}</div>
     <div class="challenge-tools rhythm-actions">${control(`${icon('play')} 울리기`,'ring')}${control(`${icon('hand')} 쉼`,'rest')}${control('처음부터','clear','','btn quiet')}</div>
    </div>`;
  }else if(id==='signal'){
    // Swiping down the drum sets how hard it is hit; the meter shows the same three strengths for a tap or keyboard.
    const t=signals[k],live=h.playingUntil>Date.now(),force=(live&&h.visualForce)||c.force||1;
    const spot=n=>{const [sx,sy,sr,bx,by]=signals[n].spot;return `--sx:${sx}%;--sy:${sy}%;--sr:${sr}cqw;--bx:${bx}%;--by:${by}%`;};
    const happy=c.kind==='success'&&Number.isInteger(x.last)&&signals[x.last];
    body=`<div class="request-card"><h2>${t.ask}</h2></div><div class="signal-lab swipe-lab" data-swipe="${c.force||0}">
     <figure class="signal-friends" style="${spot(k)}">
      <img class="friends-art" src="/image/generated/activity/signal-friends.webp" alt="경기장에 가까이, 가운데, 멀리 서 있는 세 친구" draggable="false">
      <span class="friend-spot" aria-hidden="true"></span>
      ${x.reaction?`<img class="friend-react ${live?'is-new':''}" src="/image/generated/activity/react-${x.reaction}.webp" alt="${x.reaction==='quiet'?'잘 못 들은 친구':'깜짝 놀란 친구'}" draggable="false">`:''}
      ${happy?`<img class="friend-react is-happy ${live?'is-new':''}" style="${spot(x.last)}" src="/image/generated/activity/react-ok.webp" alt="알맞게 들은 친구" draggable="false">`:''}
     </figure>
     <button class="challenge-object strike-pad swipe-pad ${live?'pulse':''}" data-force="${force}" data-action="challenge-strike" data-drag-kind="strike" data-strike-action="challenge-strike" aria-label="북을 아래로 쓸어 치기. 길게 쓸수록 세게 쳐져.">${object('drum')}<span class="swipe-hint" aria-hidden="true"><i></i>아래로 쓸어 치기</span></button>
     <div class="swipe-meter" role="group" aria-label="치는 세기 고르기">${[1,2,3].map(n=>control(`${strengthArt(n)}<b>${['','살살','보통','세게'][n]}</b><small>${['','짧게','중간','길게'][n]} 쓸기</small>`,'strike',`data-value="${n}" aria-pressed="${c.force===n}" ${out(n)}`,`swipe-step ${c.force===n?'selected':''} ${dim(n)}`)).join('')}</div>
     <div class="live-scope challenge-live-wave">${live?wave(force/3,5,false,900):liveWave((c.force||1)/3,5)}${vibeChip('size',live?force:c.force||1)}</div></div>`;
  }else if(id==='sort'){
    // Footstep-drum timing game (2026-12-15, the puppet show since 2026-12-24). The marker sweeps the gauge by the clock (--phase), so a re-render never
    // restarts it; after a hit it rests where it was stopped for as long as the drum sounds.
    const r=cheerRounds[k],seq=c.sequence||[],target=r.order[seq.length],live=h.playingUntil>Date.now();
    const force=(live&&h.visualForce)||c.force||1,period=Math.round(r.sweep*2000),names=['','살살','보통','세게'];
    // The puppet under the light waits for its footstep; the one just played walks while the drum sounds. The bubble by a
    // puppet is the audience: it says what they heard, never which strength to use.
    const puppet=n=>{
      const now=n===target,react=now&&x.reaction;
      return `<div class="puppet puppet-${n} ${now?'is-target':''} ${live&&seq.at(-1)===n&&!react?'is-walking':''}">${react?`<img class="puppet-react" src="/image/generated/activity/react-${react}.webp" alt="${react==='quiet'?'발소리가 작아서 관객이 잘 못 들었어':'발소리가 너무 커서 관객이 놀랐어'}" draggable="false">`:''}${puppetArt(n)}<b>${puppets[n].name}</b></div>`;
    };
    body=`<div class="request-card"><h2>${puppets[target].name}가 ${puppets[target].walk}!</h2></div>
    <div class="cheer-game ${live?'is-struck':''}" style="--sweep:${period}ms;--phase:-${Date.now()%period}ms">
     <div class="puppet-stage" role="group" aria-label="인형극 무대">${[1,2,3].map(puppet).join('')}</div>
     <div class="cheer-side">
      <ol class="cheer-relay" aria-label="나오는 차례">${r.order.map((n,j)=>`<li class="${j<seq.length?'done':j===seq.length?'now':''}">${puppetArt(n)}${puppets[n].name}</li>`).join('')}</ol>
      <div class="cheer-drum ${live?'pulse':''}" data-force="${force}">${object('drum')}</div>
      <div class="live-scope challenge-live-wave">${live?wave(force/3,5,false,700):liveWave((c.force||1)/3,5)}${vibeChip('size',live?force:c.force||1)}</div>
      ${(x.combo||0)>=2?`<b class="cheer-combo" role="status">${x.combo}번 연속 성공!</b>`:''}
     </div>
     <div class="cheer-gauge" aria-hidden="true">${[1,2,3].map(n=>`<span class="gauge-zone zone-${n} ${live&&c.force===n?'is-hit':''}">${strengthArt(n)}<b>${names[n]}</b></span>`).join('')}<i class="gauge-dot ${live?'is-stopped':''}" ${live?`style="left:${((x.stop??.5)*100).toFixed(1)}%"`:''}></i></div>
     ${control('둥! 지금 치기','beat','data-gauge="1" aria-label="북 치기. 움직이는 표시가 알맞은 세기 칸에 왔을 때 눌러."','btn primary cheer-hit')}
     <div class="cheer-steps" role="group" aria-label="치는 세기 고르기">${[1,2,3].map(n=>control(`${strengthArt(n)}<b>${names[n]}</b>`,'beat',`data-value="${n}" aria-label="${names[n]} 치기"`,'swipe-step')).join('')}</div>
    </div>`;
  }else if(id==='melody'){
    // Compose by moving rulers into the melody slots; tapping a ruler fills the next empty slot.
    const sequence=c.sequence||[], target=melodies[k];
    body=`<div class="sequence-console melody-console compose-console">
      <div class="melody-target">
        ${control(`${icon('play')} ${c.heard?'목표 다시 듣기':'목표 듣기'}`,'listen')}
        ${pitchScore(target,c.heard)}
      </div>
      <div class="melody-slots" role="group" aria-label="내 멜로디 칸">
        ${target.map((_,index)=>{
          const length=sequence[index]||0;
          return control(length?`<span class="slot-ruler" style="--len:${length/18}" aria-hidden="true"></span><b>${length} cm</b>`:`<b>${index+1}</b>`,
            'note-slot',`data-value="${index}" data-drop-kind="note" aria-label="${index+1}번째 칸${length?`, ${length} 센티미터. 누르면 비워`:', 비어 있음'}" ${c.heard?'':'disabled'}`,
            `melody-slot ${length?'filled':''}`);
        }).join('')}
      </div>
    </div><div class="length-options challenge-tools" role="group" aria-label="멜로디에 넣을 자">
      ${lengths.map(length=>control(`${rulerKey(length.value)}<b>${length.value} cm</b>`,'note',
        `data-value="${length.value}" data-drag-kind="note" aria-label="${length.value} 센티미터 자" ${c.heard?'':'disabled'}`,'length-card key')).join('')}
    </div>`;
  }else if(id==='mix'){
    const t=mixes[k],now=mixNow(c),pair=comparePair(c.compare,c);body=`<div class="request-card sound-order"><h2><span>높낮이 <b>${pitchName(t.length)}</b></span> <span>크기 <b>${forceName(t.force)}</b></span></h2></div><div class="mix-preview"><div class="mix-device">${rulerKey(now.length)}</div>${pair
      // A still picture of what was just heard, for a room where the sound cannot be heard. It never moves or blinks.
      ?`<div class="mix-compare" role="img" aria-label="${pair.map(([length,force])=>`${length} 센티미터를 ${strength[force]}`).join(', 그다음 ')} 튕긴 떨림 그림">${pair.map(([length,force])=>`<figure>${wave(force/3,ripples(length))}<figcaption>${length} cm · ${strength[force]}<b>${c.compare==='pitch'?vibeWord('speed',(24-length)/6):vibeWord('size',force)}</b></figcaption></figure>`).join('')}</div>`
      :`<div class="live-scope challenge-live-wave">${liveWave(now.force/3,ripples(now.length))}</div>`}</div><div class="mixer-controls slider-mixer"><section class="mixer-channel pitch-channel" role="group" aria-label="높낮이 조절"><h3 class="mixer-title">길이 <output data-param-output="length">${now.length} cm</output></h3><input id="mix-length" type="range" min="6" max="18" step="6" value="${now.length}" data-challenge-param="length" aria-label="떨리는 길이"><div class="range-ticks"><span>짧게</span><span>길게</span></div>${vibeChip('speed',(24-now.length)/6)}</section><section class="mixer-channel volume-channel" role="group" aria-label="소리 크기 조절"><h3 class="mixer-title">세기 <output data-param-output="force">${['','약하게','보통','세게'][now.force]}</output></h3><input id="mix-force" type="range" min="1" max="3" value="${now.force}" data-challenge-param="force" aria-label="튕기는 세기"><div class="range-ticks"><span>약하게</span><span>세게</span></div>${vibeChip('size',now.force)}</section></div><div class="mix-compare-actions" role="group" aria-label="같은 자로 한 가지만 바꿔 다시 듣기">${control(`${icon('play')} 길이만 바꿔 듣기`,'compare',`data-value="pitch" aria-pressed="${c.compare==='pitch'}" aria-label="세기는 그대로, 길이만 바꿔 듣기"`,'btn quiet')}${control(`${icon('play')} 세기만 바꿔 듣기`,'compare',`data-value="force" aria-pressed="${c.compare==='force'}" aria-label="길이는 그대로, 세기만 바꿔 듣기"`,'btn quiet')}</div>${control(`${icon('play')} 연주하기`,'check','','btn primary')}`;
  }else if(id==='sensor'){
    const m=sensorScenes[k];body=`<div class="scene-question"><figure class="scene-figure">${art(m.art,m.text,'scene-art')}</figure><div class="scene-copy"><h2>${m.title}</h2><p>${m.text}</p><button class="sensor-grip" data-drag-kind="sensor" aria-label="감지기 잡아 옮기기">${prop('receiver','옮길 감지기')}</button></div></div><div class="sensor-zones medium-drop">${m.order.map(n=>media[n]).map(x=>control(`${icon(x.id)}<b>${x.label}</b><span class="sensor-indicator">${c.zone===x.id?prop('receiver','놓은 감지기'):'<span class="sr-only">놓을 곳</span>'}</span>`,'zone',`data-value="${x.id}" data-drop-kind="sensor" aria-pressed="${c.zone===x.id}" ${out(x.id)}`,`sensor-zone ${x.id} ${c.zone===x.id?'selected':''} ${dim(x.id)}`)).join('')}</div>`;
  }else if(id==='classify'){
    const st=situations[k],on=Boolean(c.sounding),open=wayOpen(c),place=([x,y,w,h])=>`style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"`;
    // Both pictures are drawn, so the change shows at once. The string trembles as far as the sound gets: up to the pinch.
    body=`<figure class="way-figure"><div class="way-stage" style="--ratio:${st.ratio}">
      ${['on','off'].map(key=>`<img class="way-pic" src="/${wayPicture(st[key])}" alt="${(key==='on')===on?`${st.scene} ${on?'소리가 들려.':'소리가 안 들려.'}`:''}" ${(key==='on')===on?'':'hidden'} draggable="false">`).join('')}
      ${st.string?stringTremble(st.string,on):''}<span class="way-ear ${on?'is-on':''}" style="left:${st.ear[0]}%;top:max(24px,${st.ear[1]}%)">${on?'들려!':'안 들려.'}</span>
      ${open?`<div class="way-spots" role="group" aria-label="소리가 지나간 곳">${st.spots.map(([value,name,...box])=>control(`<b>${name}</b>`,'way',`data-value="${value}" ${place(box)}`,`way-spot ${dim(value)}`)).join('')}</div>`
        :control('','join',`aria-label="${st.toggle[on?1:0]}" ${place(st.touch[on?'on':'off'])}`,'way-touch')}
    </div></figure><div class="way-row">${open?'<h2 class="way-ask">소리가 지나가던 길이 어디였을까?</h2>':''}${control(st.toggle[on?1:0],'join','',`btn ${open?'secondary':'primary'}`)}</div>`;
  }else if(id==='solutions'){
    const t=cases[k];body=`<div class="scene-question solution-target" data-drop-kind="solution"><figure class="scene-figure">${art(t.art,t.scene,'scene-art')}</figure><div class="scene-copy"><h2>${t.title}</h2><p>${t.scene}</p></div></div><div class="context-cards">${t.order.map(n=>solutionTools[n]).map(tool=>{
     // The green check and frame mean "right" (2026-12-26): a tool that did not fit only says it was tried.
     const picked=c.solution===tool.id,off=picked&&tool.id!==t.answer,mark=off?' <small>골라 봤어</small>':picked?' <img class="mini-check" src="/image/generated/map-nodes/badge-check.webp" alt="고름" draggable="false">':'';
     return control(`${art(`care-${tool.id}`,'','concept-thumb')}<b>${tool.name}${mark}</b>`,'solution',`data-value="${tool.id}" data-drag-kind="solution" aria-pressed="${picked}" ${out(tool.id)}`,`solution ${off?'is-rethink':picked?'selected':''} ${dim(tool.id)}`);
    }).join('')}</div>`;
  }else if(id==='festival'){
    const music=c.music??3,announcement=c.announcement??1,marks=festivalMarks(c),ticks='<div class="range-ticks"><span>끔</span><span>크게</span></div>';
    body=`<div class="mixer-controls festival-controls slider-mixer">
      <section class="mixer-channel" role="group" aria-labelledby="music-request">
        <h3 class="mixer-title" id="music-request">음악이 조금 작으면 좋겠어${marks.music?check('해결했어'):''}</h3>
        ${art('care-volume','음악 스피커','concept-thumb')}
        <input id="festival-music" type="range" min="0" max="3" value="${music}" data-challenge-param="music" aria-label="음악 크기">${ticks}
        <output data-param-output="music">${['끔','작게','보통','크게'][music]}</output>
      </section>
      <section class="mixer-channel" role="group" aria-labelledby="announcement-request">
        <h3 class="mixer-title" id="announcement-request">안내 방송이 잘 들려야 해${marks.announcement?check('해결했어'):''}</h3>
        ${prop('transmitter','안내 방송 장치')}
        <input id="festival-announcement" type="range" min="0" max="3" value="${announcement}" data-challenge-param="announcement" aria-label="안내 방송 크기">${ticks}
        <output data-param-output="announcement">${['끔','작게','보통','크게'][announcement]}</output>
      </section>
      <section class="mixer-channel" role="group" aria-labelledby="chair-request">
        <h3 class="mixer-title" id="chair-request">의자 끄는 소리가 불편해${marks.pads?check('해결했어'):''}</h3>
        ${art(c.pads?'care-pad':'care-scene-chair',c.pads?'패드를 붙인 의자 다리':'의자를 끄는 이웃 교실','concept-thumb')}
        ${control(c.pads?'패드 떼기':'패드 붙이기','pads',`aria-pressed="${!!c.pads}"`,`choice ${c.pads?'selected':''}`)}
        ${control(`${icon('play')} 전체 듣기`,'preview','','btn secondary')}
      </section>
    </div>`;
  }
  // Raw drag sources and sliders carry the same round token as action buttons.
  body=body.replace(/<(button|input|div)\b[^>]*>/g,tag=>/data-(?:action|drag-kind|drop-kind|challenge-param)=/.test(tag)&&!tag.includes('data-round=')?tag.replace(/^<(\w+)/,`<$1 data-round="${round}"`):tag);
  return `<div class="challenge-shell ${c.kind==='success'?'round-success':''}" data-challenge="${id}" data-round="${round}">${scene}<div class="challenge-workspace">${body}</div></div>`;
}

export function runChallenge(id,w,action,data={},sound) {
  if(!expectedProof[id])return;
  const c=alignProof(id,w.challenge??={}),k=roundOf(id,c),v=data.value,n=Number(v);
  // Events from a replaced question cannot change its successor.
  if(data.round!==undefined&&Number(data.round)!==(c.proof?.length||0))return;
  if(action==='replay'){w.challenge={};sound.stop();return;}
  if(checkChallenge(id,c)||action==='check'&&id!=='mix')return;
  const x=fleeting(c);
  c.message='';c.kind='';delete x.last;delete x.reaction;
  // Hearing the target again is the look back itself, so the note of the last miss outlives it.
  if(id!=='melody'||action!=='listen'){delete x.why;delete x.how;}
  // 2026-12-01: a miss gets three steps (where to look again → what to compare → half worked out together), counted
  // per round and never saved. note() is a how-to line and does not count. Neither names the answer.
  const note=message=>{c.message=message;c.kind='hint';return false;};
  const wrong=(...steps)=>{x.miss=(x.miss||0)+1;return note(steps[Math.min(steps.length,x.miss)-1]);};
  const tried=value=>{x.tried=[...new Set([...(x.tried||[]),String(value)])];};
  const finish=message=>{const ok=award(id,c,expectedProof[id][k],message);fleeting(c).last=k;return ok;};
  const tone=(length=12,force=1)=>sound.play({frequency:lengths.find(l=>l.value===length)?.frequency||390,level:force/3,duration:.8});
  if(action==='clear'&&['rhythm','melody'].includes(id)){c.sequence=[];c.sounding=false;sound.stop();return;}

  if(id==='parts'){
    const p=parts[k];
    if(action==='listen'){c.heard=true;sound.play({frequency:p.sound==='fork'?520:230,kind:p.sound,level:.5,duration:p.ring??1.1});return;}
    if(action!=='select'||!Number.isInteger(n)||!p.answers[n])return;
    if(!c.heard)return note('먼저 ‘울려 보기’를 눌러 어디가 먼저 떨리기 시작하는지 관찰해 봐.');
    c.selected=n;
    if(n===p.answer)return finish(`맞아! ${p.answers[p.answer]}${subject(p.answers[p.answer])} 먼저 떨리기 시작했어.${p.alsoNote||''}`);
    tried(n);
    return wrong(n===p.also?p.alsoHint:'‘다시 울리기’를 눌러. 직접 튕기거나 두드린 곳이 어디인지, 어디가 먼저 움직이는지 비교해 봐.',
     '소리가 나는 동안 번호가 붙은 세 곳을 비교해 봐. 가만히 있는 곳과 흔들리는 곳이 달라.',
     '골라 본 곳에는 표시를 해 뒀어. ‘다시 울리기’를 누르고 번호가 붙은 곳을 하나씩 봐.');
  }
  if(id==='rhythm'){
    if(!['ring','rest'].includes(action))return;
    if((c.sequence||[]).length>=rhythms[k].length){c.sequence=[];c.sounding=false;}
    if(action==='rest'&&!c.sounding)return note('먼저 울려야 떨림을 멈출 수 있어.');
    const attempted=action==='ring'?'울림':'쉼',position=(c.sequence||[]).length;
    if(attempted!==rhythms[k][position]){
     const flat=rhythms[k][position]==='쉼'?`${position+1}번째 칸은 평평한 선이야. 평평한 선은 떨림이 멈췄다는 뜻이야.`:'';
     if(x.miss>=2)x.why=flat;
     return wrong('목표 신호와 내 신호의 같은 자리를 비교해 봐. 앞서 만든 신호는 그대로야.',
     `목표 신호를 왼쪽부터 세어 봐. 지금은 ${position+1}번째 칸 차례야.`,
     // Only the rest has a recorded third line; a ring keeps counting along the signal.
     ...(flat?[`${flat} 어느 단추를 눌러야 할까?`]:[]));}
    c.sounding=action==='ring';c.sequence=[...(c.sequence||[]),attempted];
    if(c.sounding)sound.play({frequency:520,kind:'fork',duration:c.sequence.length===rhythms[k].length?.65:4});else sound.stop();
    if(c.sequence.length<rhythms[k].length)return;
    return c.sequence.join(',')===rhythms[k].join(',')?finish('신호가 도착했어! 울림새가 똑같이 노래했어.'):note('목표와 다른 칸이 있어. 울리기를 누르면 처음부터 다시 연주해.');
  }
  if(id==='signal'){
    if(action==='force'){if([1,2,3].includes(n))c.force=n;return;}
    if(action!=='strike')return;
    if(v!==undefined&&![1,2,3].includes(n))return;
    c.force=v===undefined?c.force||1:n;
    sound.play({kind:'drum',frequency:150,level:c.force/3,duration:.7});
    const t=signals[k];
    if(c.force===t.target)return finish(`${t.name}에게 딱 알맞게 들렸어! 친구가 활짝 웃었어.`);
    // The friend's reaction tells what happened; it does not tell which strength to use.
    x.reaction=c.force<t.target?'quiet':'loud';tried(c.force);
    const seen=x.reaction==='quiet'?`${t.name}${subject(t.name)} 잘 못 들었대. 소리가 너무 작았나 봐.`:`${t.name}${subject(t.name)} 깜짝 놀랐어. 소리가 너무 컸나 봐.`;x.why=seen;
    return wrong(seen,`${seen} 북을 쓸어내리는 길이를 바꿔서 다시 쳐 봐.`,`${seen} 쳐 본 세기에는 표시를 해 뒀어. 아직 안 쳐 본 세기가 있어?`);
  }
  if(id==='sort'){
    // One footstep of the show: the strength comes from where the marker was stopped (data.pos), or straight from
    // a strength button when motion is reduced.
    if(action!=='beat'||![1,2,3].includes(n))return;
    const r=cheerRounds[k],seq=c.sequence||[],target=r.order[seq.length],pos=Number(data.pos);
    c.force=n;x.stop=data.pos!==undefined&&Number.isFinite(pos)?Math.min(1,Math.max(0,pos)):[0,.19,.54,.85][n];
    sound.play({kind:'drum',frequency:150,level:n/3,duration:.7});
    if(n===target){
      x.combo=(x.combo||0)+1;c.sequence=[...seq,n];
      if(c.sequence.length<r.order.length){c.message=`좋아! ${puppets[n].name}가 ${puppets[n].walk} 지나갔어. 다음은 누구 발소리일까?`;return;}
      return finish('발소리 연주 성공! 동물 친구들이 무대를 모두 지나갔어.');
    }
    // The audience's reaction tells what happened; it does not name the strength to use.
    x.combo=0;x.reaction=n<target?'quiet':'loud';tried(n);
    const seen=x.reaction==='quiet'?`${puppets[target].name} 발소리가 너무 작아. 북이 너무 작게 떨렸나 봐.`:`${puppets[target].name} 발소리가 너무 커. 북이 너무 크게 떨렸나 봐.`;x.why=seen;
    const [other,far]=cheerSteps()?['다른 세기로 쳐 봐.','그 세기를 골라 다시 쳐 봐.']:['표시가 다른 세기 칸에 들어왔을 때 쳐 봐.','표시가 그 칸에 들어오는 순간을 기다려 봐.'];
    return wrong(seen,`${seen} ${other}`,`${seen} 몸집이 작으면 살살, 몸집이 크면 세게 쳐야 어울려. ${far}`);
  }
  if(id==='melody'){
    if(action==='listen'){c.heard=true;sound.sequence(melodies[k].map(length=>({frequency:lengths.find(l=>l.value===length).frequency,level:.5})));return;}
    const size=melodies[k].length,full=q=>q.length===size&&q.every(x=>x>0);
    if(action==='note-slot'){
      if(!Number.isInteger(n)||n<0||n>=size||!(c.sequence?.[n]>0))return;
      c.sequence=[...c.sequence];c.sequence[n]=0;while(c.sequence.length&&!(c.sequence.at(-1)>0))c.sequence.pop();return;
    }
    if(action!=='note'||![6,12,18].includes(n))return;
    if(!c.heard)return note('목표 멜로디를 먼저 듣고 만들어 줘.');
    const slot=Number(data.slot),seq=[...(c.sequence||[])];
    if(Number.isInteger(slot)&&slot>=0&&slot<size){while(seq.length<slot)seq.push(0);seq[slot]=n;c.sequence=seq;}
    else if(full(seq))c.sequence=[n];
    else{const gap=seq.findIndex(x=>!(x>0));if(gap>=0)seq[gap]=n;else seq.push(n);c.sequence=seq;}
    tone(n,1.5);
    if(!full(c.sequence))return;
    if(c.sequence.join(',')===melodies[k].join(','))return finish('멜로디 편지가 도착했어! 친구가 똑같은 멜로디를 들었어.');
    // The third step already points at the target; the first two say what to do with the slots and the rulers.
    if(!(x.miss>=2))x.why='목표와 다른 칸이 있어.';
    wrong('목표와 다른 칸이 있어. 칸을 눌러 비우거나 다른 자를 끌어다 바꿔 봐.',
     '목표 그림에서 삐오가 높이 앉을수록 높은 소리야. 자를 하나씩 눌러 긴 자와 짧은 자의 소리를 비교해 봐.',
     '목표와 같은 칸만 남겨 뒀어. 목표를 다시 듣고 빈칸에 들어갈 자를 골라 봐.');
    x.how=c.message;
    // Third miss: the slots that already match stay, the rest are emptied.
    if(x.miss>=3)c.sequence=c.sequence.map((length,index)=>length===melodies[k][index]?length:0);
    return false;
  }

  if(id==='mix'){
    // Listening again never answers the request: no proof, no change to the two sliders.
    if(action==='compare'){
      const pair=comparePair(v,c);if(!pair)return;
      c.compare=v;sound.sequence(pair.map(([length,force])=>({frequency:lengths.find(l=>l.value===length).frequency,level:force/3})));
      c.message=v==='pitch'?'세기는 그대로 두고 긴 자, 짧은 자를 차례로 들었어. 무엇이 달라졌어?':'길이는 그대로 두고 약하게, 세게 차례로 들었어. 무엇이 달라졌어?';return;
    }
    delete c.compare;
    // 2026-12-11: a slider move is heard at once, so the two sliders can be told apart by ear before the judged play.
    if(action==='length'){if([6,12,18].includes(n)){c.length=n;tone(n,mixNow(c).force);}return;}
    if(action==='force'){if([1,2,3].includes(n)){c.force=n;tone(mixNow(c).length,n);}return;}
    if(action!=='check')return;
    const now=mixNow(c);tone(now.length,now.force);
    const pitchOff=now.length!==mixes[k].length,forceOff=now.force!==mixes[k].force;
    if(!pitchOff&&!forceOff)return finish('주문대로 났어! 주민이 고개를 끄덕였어.');
    return wrong(mixCompareCue,
     '‘길이만 바꿔 듣기’와 ‘세기만 바꿔 듣기’를 눌러 봐. 어느 쪽이 높낮이를 바꾸는지 들어 봐.',
     `${pitchOff&&forceOff?'높낮이와 크기가 모두 주문과 달라.':pitchOff?'크기는 맞았어. 높낮이가 주문과 달라.':'높낮이는 맞았어. 크기가 주문과 달라.'} 그 소리를 바꾸는 손잡이를 찾아 움직여 봐.`);
  }
  if(id==='classify'){
    const st=situations[k];
    if(action==='join'){
      c.sounding=!c.sounding;
      if(!c.sounding){c.after=true;sound.stop();return;}
      c.heard=true;const note={kind:st.sound,level:.4};sound.sequence([0,1,2,3].flatMap(()=>[note,{...note,level:0}]));return;
    }
    if(action!=='way'||!wayOpen(c)||!st.spots.some(([value])=>value===v))return;
    // Another place closes the question: join and cut once more, then answer.
    if(v!==st.way){tried(v);c.heard=c.after=false;return wrong('이었을 때와 끊었을 때 그림에서 무엇이 달라지는지 봐.',
     '소리를 내는 친구와 듣는 친구 사이를 손가락으로 따라가 봐.',
     '골라 본 곳에는 표시를 해 뒀어. 한 번 더 이었다 끊어 보며 살펴봐.');}
    sound.play({kind:st.sound,level:.4,duration:1.5});
    return finish(st.done);
  }
  if(id==='sensor'){
    if(action!=='zone'||!media.some(m=>m.id===v))return;
    c.zone=v;const scene=sensorScenes[k],expected=scene.id;
    if(v!==expected){tried(v);return wrong(mediumMiss[v],
     '그림에서 소리가 난 곳과 들은 곳을 손가락으로 이어 봐. 그 사이를 채우고 있는 것은 무엇일까?',
     '골라 본 것에는 표시를 해 뒀어. 소리가 지나간 길을 그림에서 따라가 봐.');}
    sound.play(scene.sound?{kind:scene.sound,level:.4,duration:1.5}:transferSound(expected));
    return finish(`${media.find(m=>m.id===expected).label}로 도착했어! ${scene.done}`);
  }
  if(id==='solutions'){
    const loud={kind:cases[k].sound||'drum',frequency:160,level:.7};
    if(action==='before'){c.before=true;sound.sequence([loud,loud]);return;}
    if(action!=='solution'||!solutionTools.some(tool=>tool.id===v))return;
    // One choice plays the before → after pair, so the comparison stays without three separate presses.
    c.solution=v;c.before=true;
    // A tool that does not fit is not applied: only the 'before' sound plays and the reason is told.
    if(v!==cases[k].answer){
     c.after=false;tried(v);sound.sequence([loud,loud]);const why=cases[k].no[v];
     if(!x.miss)x.why=why; // the later steps already ask about the picture
     return wrong(`${why} 다른 도구를 골라 봐.`,`${why} 그림에서 소리를 내는 것이 무엇인지, 무엇을 바꿀 수 있는지 살펴봐.`,`${why} 골라 본 도구에는 표시를 해 뒀어. 그림에서 바꿀 수 있는 것을 찾아봐.`);
    }
    c.after=true;c.afterKey=v;const after={...loud,level:v==='time'?0:.2};
    sound.sequence([loud,loud,after,after]);
    return finish(`해결! ${cases[k].done}`);
  }
  if(id==='festival'){
    if(action==='preview'){sound.sequence([{kind:'music',frequency:220,level:(c.music??3)/5},{kind:'fork',frequency:660,level:(c.announcement??1)/5},{kind:'chair',frequency:140,level:c.pads?.07:.4}]);return;}
    if(['music','announcement'].includes(action)){
      if(![0,1,2,3].includes(n))return;
      c[action]=n;sound.play({kind:action==='music'?'music':'fork',frequency:action==='music'?220:660,level:n/5,duration:.6});
    }else if(action==='pads'){c.pads=!c.pads;sound.play({kind:'chair',frequency:140,level:c.pads?.07:.4});}
    else return;
    const marks=festivalMarks(c);
    if(marks.music&&marks.announcement&&marks.pads)return finish('음악은 조금 줄이고, 안내 방송은 잘 들리고, 의자 끄는 소리도 줄었어!');
    c.message=(c.music??3)===0?'음악이 꺼지면 축제가 심심해. 조금만 줄여 봐.':'체크 안 된 요청을 읽고 다시 들어 봐.';
  }
}
