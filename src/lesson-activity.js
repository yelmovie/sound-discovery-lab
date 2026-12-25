import {art,rulerIllustration} from './illustrations.js';
import {lessons,instruments,lengths,legacyPitchTarget,media,transferCases,diagnosisFields,solutions,legacyIndex,noiseReasons} from './data.js';
import {reasonFits,needsGuess,blindOrder,predictionEcho} from './model.js';
import {liveWave,rulerKey,vibeChip,vibeIcon} from './manipulations.js';
import {pitchScore} from './challenges.js';
const arr=x=>Array.isArray(x)?x:[];
// How high the beans hopped for strength n (1~3), as a small picture beside a record.
const beanGauge=n=>`<span class="bean-gauge" data-level="${n}" role="img" aria-label="콩알이 ${['','낮게','중간 높이로','높이'][n]} 튀었어"><img src="/image/generated/activity/bean-a.webp" alt="" draggable="false"></span>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// The drum skin seen from the side: it swings as far as the drum was hit hard, and lies flat when the drum is still.
const skinWindow=force=>`<div class="skin-window"><small>옆에서 본 북 가죽</small><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="skin-rest" d="M0 30H200"/><path class="skin-line" d="M0 30Q100 ${30-[0,14,32,54][force]} 200 30"/></svg></div>`;
// order (compare activity only): the choice indexes as they sit on screen, named 북 1 · 북 2 instead of their record letters.
function answerChoices(i,w,button,order=null,saved=false){
 const lesson=lessons[i];
 if(!lesson.choices)return '';
 const named=k=>order?`북 ${order.indexOf(k)+1}`:(lesson.base===4?['높아져.','낮아져.']:lesson.choices)[k];
 // 2026-12-11: the prediction stays beside the question as a small tag (no extra sentence to read).
 // 2026-12-22: once the activity is saved the discovery line echoes the prediction, so the tag leaves (it said it twice).
 const guess=saved&&predictionEcho(lesson,w.predict)?'':lesson.predict?.choices[w.predict];
 const q=lesson.base===4?'짧아질수록 소리의 높낮이는?':lesson.question,question=guess?`<span class="my-guess">내 예측 “${esc(guess)}”</span> ${q}`:q;
 const shown=order||lesson.choices.map((_,k)=>k);
 return `<section class="answer-group" role="group" aria-labelledby="answer-question-${i}">
  <h2 class="answer-question" id="answer-question-${i}">${question}</h2>
  <div class="answer-options">${shown.map(k=>button(named(k),'choice',`data-choice="${k}" aria-pressed="${w.choice===k}"`,`choice ${w.choice===k?'selected':''}`)).join('')}</div>
 </section>`;
}
export function activity(index,w,{state,playingUntil,lastObject,button,icon,prop,toolGraphic,wave,voiceButton,challengeView,previewVisual,visualForce,record='',saved=false,caseTry=()=>({miss:0,tried:[]})}){
 const choiceGroup=(i,w,order)=>answerChoices(i,w,button,order,saved);
 const diagnostic=(...args)=>diagnosticChoices(button,...args);
 const missing=(...args)=>missingRecord(button,icon,...args);
  const i=lessons[index].base;
  if(lessons[index].challenge)return challengeView(lessons[index].challenge,w,{button,icon,prop,toolGraphic,wave,playingUntil,previewVisual,visualForce,record,summary:lessons[index].summary});
  const live=playingUntil>Date.now();
  // 2026-12-01: facilities 2~5 open with a prediction beside the thing about to be tried. Nothing rings before it.
  if(needsGuess(index,w,Boolean(state.evidence[index]))){
   const predict=lessons[index].predict,picture={2:()=>toolGraphic('drum',true),4:()=>rulerIllustration(18),6:()=>art('travel-water'),8:()=>toolGraphic('drum')}[i]();
   return `<div class="guess-first"><figure class="guess-art">${picture}</figure>
    <section class="answer-group predict-group" role="group" aria-labelledby="predict-question"><h2 class="answer-question" id="predict-question">${predict.question}</h2><div class="answer-options">${predict.choices.map((choice,k)=>button(choice,'predict',`data-choice="${k}"`,'choice')).join('')}</div></section></div>`;
  }
  if(i===0){
   const observed=instruments.find(t=>t.id===lastObject),shown=observed||instruments[0];
   // Predict first, then ring. A save that already holds an observation (made before this step existed) goes straight on.
   const predict=lessons[index].predict,guess=predict.choices[w.predict],predicted=Boolean(guess)||arr(w.seen).length>0;
   return `<div class="vibration-workspace observe-workspace">
    <figure class="vibration-art ${live?'pulse':''} ${arr(w.seen).includes(shown.id)?'observed':''}" data-tap="[data-action='instrument'][data-tool='${shown.id}']">${toolGraphic(shown.id)}</figure>
    <div class="vibration-controls">
     ${predicted?'':`<section class="answer-group predict-group" role="group" aria-labelledby="predict-question"><h2 class="answer-question" id="predict-question">${predict.question}</h2><div class="answer-options">${predict.choices.map((choice,k)=>button(choice,'predict',`data-choice="${k}"`,'choice')).join('')}</div></section>`}
     <div class="experiment-label"><span>관찰 ${arr(w.seen).length} / 4</span></div>
     <div class="instruments ${predicted?'':'is-waiting'}" role="group" aria-label="관찰할 악기">${instruments.map(t=>button(
       `${icon(arr(w.seen).includes(t.id)?'check':'play')} <b>${t.name}</b>`,'instrument',
       `data-tool="${t.id}" aria-pressed="${observed?.id===t.id}" ${predicted?'':'disabled'}`,`instrument ${arr(w.seen).includes(t.id)?'observed':''}`)).join('')}</div>
     ${predicted?`<div class="observation-window">${observed?`<span>${observed.observation}</span>`:guess&&arr(w.seen).length<2?`<span>내 예측: ${guess} 울려서 확인해 봐.</span>`:''}${wave(observed ? .8 : 0,6,!observed,live?1700:0)}</div>`:''}
     ${arr(w.seen).length>=2?choiceGroup(index,w):''}
    </div>
   </div>`;
  }
  if(i===1){
   // Once both pictures are recorded they become the two answers: the learner points at the evidence itself.
   const both=w.started&&w.stopped;
   const picture=(k,label,body)=>both?button(`<b>${label}</b>${body}`,'choice',`data-choice="${k}" aria-pressed="${w.choice===k}" aria-label="${lessons[index].choices[k]}"`,`choice evidence-card ${w.choice===k?'selected':''}`):`<div><b>${label}</b>${body}</div>`;
   return `<div class="vibration-workspace fork-workspace">
   <figure class="vibration-art ${live?'pulse':''}" data-tap="#fork-control">${toolGraphic('fork')}</figure>
   <div class="vibration-controls">
    ${button(live?`${icon('hand')} 잡아서 멈추기`:`${icon('play')} 소리굽쇠 울리기`,live?'fork-stop':'fork-start','id="fork-control"','btn primary fork-control')}
    <section class="${both?'answer-group':''}" role="group" aria-labelledby="answer-question-${index}">
     <h2 class="answer-question" id="answer-question-${index}" ${both?'':'hidden'}>${lessons[index].question}</h2>
     <div class="comparison">
      ${picture(0,'잡기 전',w.started?wave(.8,5,false,live?4000:0):'<span class="wave-placeholder" aria-label="잡기 전 기록 대기"></span>')}
      ${picture(1,'잡은 뒤',w.stopped?wave(0,0,true):'<span class="wave-placeholder" aria-label="잡은 뒤 기록 대기"></span>')}
     </div>
    </section>
   </div>
  </div>`;
  }
  if(i===2)return `<div class="force-lab"><button class="drum-display strike-pad ${live?'pulse':''}" data-action="hit" data-drag-kind="strike" data-force="${(live&&visualForce)||w.force||1}" aria-label="직접 두드리거나 아래로 쓸어 북 치기">${toolGraphic('drum',true)}<span class="tool-caption">북 치기</span></button><div class="force-control"><label for="force">치는 세기 <b id="force-value">${['','약하게','보통','세게'][w.force||1]}</b></label><input id="force" type="range" min="1" max="3" step="1" value="${w.force||1}" aria-valuetext="${['','약하게','보통','세게'][w.force||1]}"><div class="range-ticks"><span>약하게</span><span>보통</span><span>세게</span></div><div class="live-scope" id="force-scope">${live?wave((visualForce||w.force||1)/3,5,false,1000):liveWave((w.force||1)/3,5)}${vibeChip('size',(live&&visualForce)||w.force||1)}</div></div></div><div class="sample-pair">${['a','b'].map(k=>`<section><span class="sample-letter">${k.toUpperCase()}</span>${w[k]?wave(w[k]/3,5):'<div class="empty-wave">아직 기록이 없어</div>'}<p>${w[k]?`${beanGauge(w[k])}${['','약하게','보통','세게'][w[k]]}`:`<span class="slot-ghost" aria-hidden="true">${beanGauge(1)}약하게</span>`}</p>${w[k]?button(`${k.toUpperCase()} 바꾸기`,'capture',`data-slot="${k}"`,'btn quiet'):`<span class="btn quiet slot-ghost" aria-hidden="true">${k.toUpperCase()} 바꾸기</span>`}</section>`).join('')}</div>`;
  if(i===3){
   const pair=state.evidence[legacyIndex(2)]?.observation;
   if(!pair)return missing(2,'비교할 내 실험이 아직 없어.');
   // 2026-12-17: a blind comparison. The two records come shuffled as 북 1 · 북 2 with the strength on a face-down card.
   // 2026-12-24 (user request): no sound either. The drums stand in glass rooms, so the evidence is the trembling while it
   // lasts (beans, drum skin). The height marks come as help after a wrong pick; the waves, the strengths and the sound
   // come with the saved answer.
   const heardPair=w.pairKey===`${pair.a},${pair.b}`,order=blindOrder(pair),solved=Boolean(state.evidence[index]);
   return `<div class="experiment-label"><span>같은 북 · ${solved?'유리방이 열렸어':'소리 없는 유리방'}</span>${solved?` <span class="vibe-key">${vibeIcon('size',3)}물결 높이는 떨림 크기</span>`:''}</div><div class="sample-pair large blind-pair">
    ${order.map((key,n)=>{
     const seen=heardPair&&w[key==='a'?'heardA':'heardB'],both=lastObject==='sample-both',playing=live&&(both||lastObject===`sample-${key}`);
     return `<section class="drum-booth ${seen?'is-heard':''} ${solved?'is-open':''}" style="--late:${both&&n?620:0}ms">
      <div class="sample-drum ${playing?'pulse':''} ${seen&&(solved||Number.isInteger(w.choice))?'has-peak':''}" data-force="${seen?pair[key]:0}" data-tap="[data-action='sample-play'][data-slot='${key}']"><span class="sample-letter">${n+1}</span>${toolGraphic('drum',true)}<span class="secret-card ${solved?'is-open':''}" ${solved?'':'role="img" aria-label="유리방이라 소리가 안 들려. 친 세기도 비밀"'}>${solved?`<small>실험 ${key.toUpperCase()}</small><b>${['','약하게','보통','세게'][pair[key]]} 쳤어</b>`:icon('mute')}</span></div>
      ${solved?wave(pair[key]/3,5):skinWindow(playing?pair[key]:0)}
      ${button(`${icon(solved?'volume':seen?'check':'play')} 북 ${n+1} ${solved?'소리 듣기':'떨림 보기'}`,'sample-play',`data-slot="${key}"`,'btn secondary')}
     </section>`;
    }).join('')}
   </div>${heardPair&&w.heardA&&w.heardB?choiceGroup(index,w,order.map(key=>key==='a'?0:1)):''}`;
  }
  if(i===4)return `<div class="ruler-demonstration"><div class="fixed-conditions"><span>같은 자 · 같은 힘</span></div><div class="ruler-bench illustrated-bench" data-tap="[data-action='pluck']">${rulerIllustration(w.length||18)}</div><div class="ruler-play-row">${button(`${icon('play')} ${arr(w.lengths).length?'다시 듣기':'튕겨 보기'}`,'pluck','','btn secondary')}<span>관찰 ${arr(w.lengths).length} / 3</span></div></div><div class="ruler-adjustment"><div class="ruler-slider"><label for="ruler-length">떨리는 길이 <output id="ruler-value">${w.length||18} cm</output></label><input id="ruler-length" type="range" min="6" max="18" step="6" value="${w.length||18}" aria-valuetext="${w.length||18} 센티미터"><div class="range-ticks"><span>6 cm</span><span>12 cm</span><span>18 cm</span></div></div><div class="live-scope" id="ruler-scope">${liveWave(.65,w.length===6?9:w.length===12?6:3)}${vibeChip('speed',(24-(w.length||18))/6)}</div>${arr(w.lengths).length>=2?choiceGroup(index,w):''}</div>`;
  if(i===5)return `<div class="target-row">
   ${button(`${icon('play')} 목표 신호 듣기`,'target','','btn secondary')}
   ${pitchScore(legacyPitchTarget,w.targetHeard)}
  </div><div class="pattern-slots" aria-label="내 신호">
   ${[0,1,2].map((_,k)=>`<span class="${w.pattern?.[k]?'filled':''}">${w.pattern?.[k]?`${w.pattern[k]} cm`:k+1}</span>`).join('<i aria-hidden="true">→</i>')}
  </div><div class="length-options" role="group" aria-label="신호를 연주할 자">
   ${lengths.map(l=>button(`${rulerKey(l.value)}<b>${l.value} cm</b>`,'note',`data-length="${l.value}" aria-label="${l.value} 센티미터 자" ${w.targetHeard?'':'disabled'}`,'length-card key')).join('')}
  </div><div class="inline-actions">${button('다시 연주하기','pattern-reset',w.targetHeard?'':'disabled','btn quiet')}</div>`;
  if(i===6)return `<div class="medium-grid">${media.map(m=>{
   const observed=arr(w.media).includes(m.id);
   return `<section class="medium-card illustrated-medium ${observed?'observed':''}" data-tap="[data-action='medium']">
    ${art(`travel-${m.id}`,`${m.source}에서 ${m.receiver}까지 소리가 전해지는 실험`,'concept-scene')}
    <div class="transmission-path"><span>${m.source}</span>${icon('arrow')}<span>${m.receiver}</span></div>
    ${button(`${icon(observed?'check':'play')} ${m.label} 듣기`,'medium',`data-medium="${m.id}"`,'btn secondary')}
   </section>`;
  }).join('')}</div>${media.every(m=>arr(w.media).includes(m.id))?choiceGroup(index,w):''}`;
  if(i===7){
   const k=w.currentCase||0,t=transferCases[k];
   return `<div class="case-tabs" role="group" aria-label="살펴볼 상황">
    ${transferCases.map((_,n)=>button(`${['문 밖','물속','탁자'][n]} ${w.verified?.[n]?icon('check'):''}`,'case',`data-case="${n}" aria-pressed="${k===n}"`,`btn ${k===n?'secondary':'quiet'}`)).join('')}
   </div><div class="scene-question case-story"><figure class="scene-figure">
    ${art(['case-door','case-underwater','case-table'][k],t.title,'scene-art')}
   </figure><div class="scene-copy"><p>${t.text}</p></div></div>
   <div class="medium-choices" role="group" aria-label="소리가 지나온 물질">
    ${t.order.map(n=>media[n]).map(m=>{const tries=caseTry(k),ruled=tries.miss>=3&&tries.tried.includes(m.id);return button(`${icon(m.id)} ${m.label}`,'case-choice',`data-medium="${m.id}" aria-pressed="${w.caseChoice===m.id}" `,`choice ${w.caseChoice===m.id?'selected':''} ${ruled?'tried-before':''}`);}).join('')}
   </div>`;
  }
  if(i===8)return `<div class="noise-story illustrated-noise" data-tap="[data-action='noise-scene']">
   ${art('library-noise','도서관에서 책 읽는 친구와 열린 문 밖 복도의 북 연습','concept-story')}
   <div><h3>“같은 줄을 자꾸 다시 읽게 돼.”${voiceButton('reader-complaint','책 읽는 친구 목소리 듣기')}</h3>
   ${button(`${icon(w.heard?'check':'play')} 현장 소리 듣기`,'noise-scene','','btn secondary')}</div>
  </div>${w.heard?diagnosisFields.map(field=>diagnostic(field.key,field.label,field.options,w)).join(''):''}`;
  if(i===9){
   if(!state.evidence[legacyIndex(8)])return missing(8,'어떤 친구가 불편한지 먼저 살펴봐.');
   const tools=arr(w.solutions),heardAfter=w.after&&w.afterKey===tools.slice().sort().join(',');
   return `<figure class="noise-scene-figure">${art('library-noise','도서관에서 책 읽는 친구와 열린 문 밖 복도의 북 연습','concept-story')}</figure><div class="solution-grid" role="group" aria-label="해결 도구">
    ${solutions.map(s=>button(`${art(s.id==='pad'?'drum-pad':`care-${s.id}`,'','concept-thumb')}<b>${s.label}</b>`,'solution',
     `data-solution="${s.id}" aria-pressed="${tools.includes(s.id)}"`,`solution concept-tool ${tools.includes(s.id)?'selected':''}`)).join('')}
   </div><div class="sample-pair compact">
    <section>${w.before?wave(.9,7):''}${button(`${icon(w.before?'check':'play')} 적용 전 듣기`,'noise-before','','btn secondary')}</section>
    <section>${heardAfter?wave(tools.includes('time')?0:noiseLevel(w),7,tools.includes('time')):''}
     ${button(`${icon(heardAfter?'check':'play')} 적용 후 듣기`,'noise-after',tools.length?'':'disabled','btn secondary')}
    </section>
   </div>${w.before&&heardAfter?`<section class="answer-group reason-group" role="group" aria-labelledby="reason-question">
    <h2 class="answer-question" id="reason-question">소리가 줄어든 까닭은? 네가 한 일에서 골라 봐.</h2>
    <div class="answer-options">${noiseReasons.map(r=>button(r.label,'reason',`data-reason="${r.id}" aria-pressed="${w.reason===r.id}"`,`choice ${w.reason===r.id?'selected':''}`)).join('')}</div>
   </section>${reasonFits(w)?choiceGroup(index,w):''}`:''}`;
  }
  return '';
}
function diagnosticChoices(button,key,label,options,w){return `<section class="diagnostic" role="group" aria-labelledby="diagnostic-${key}"><h3 id="diagnostic-${key}">${label}</h3><div>${options.map(([value,text])=>button(text,'diagnostic',`data-field="${key}" data-value="${value}" aria-pressed="${w[key]===value}"`,`choice ${w[key]===value?'selected':''}`)).join('')}</div></section>`;}
function missingRecord(button,icon,base,message){const i=legacyIndex(base);return `<div class="missing-record">${icon('book')}<h3>${message}</h3><p>네가 만든 기록을 가져와야 비교할 수 있어.</p>${button('관찰 활동에서 기록 만들기','goto',`data-route="lesson/${i}"`,'btn primary')}</div>`;}
export function noiseLevel(w){return .85*(arr(w.solutions).includes('pad')?.65:1)*(arr(w.solutions).includes('volume')?.4:1);}
