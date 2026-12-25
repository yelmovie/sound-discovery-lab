import { conceptArtAssets } from './illustrations.js';
import { recordedAudioAssets } from './samples.js';
import { voiceAssets } from './voice.js';
export const backgrounds = [
  'vibration-lab-night','vibration-lab-day','volume-arena-stage','volume-arena-day','tuning-workshop-instruments',
  'tuning-workshop-drafting','transmission-lab-tanks','transmission-lab-map','classroom-living-room','living-room'
].map(name => `image/backgrounds/${name}.jpg`);
// 2026-12-01: the noise care centre activities (17~20) play in the centre's reading lounge, not a living room.
backgrounds[8]=backgrounds[9]='image/backgrounds/noise-center-20261201.jpg';
export const characters = 'image/characters/character-sheet.jpg';
export const titleLogo = 'image/branding/title-logo.webp';
export const titleBackground = 'image/backgrounds/title-city.webp';
export const props = Object.fromEntries(['core','ring','tuning-fork','fork-stand','drum','mallet','kalimba','tine','transmitter','receiver'].map(name => [name, `image/generated/${name}.png`]));
export const mapReactionAssets={hero:'image/generated/map-hero-reaction.webp',ally:'image/generated/map-ally-reaction.webp'};
// Map upgrade (2026-11-30): GPT-made sprites for nodes, stars, cables, gauge, base, timing ring and attack button
// (docs/MAP-UPGRADE-20261130.md). Words on them are drawn by code.
export const mapNodeAssets=['medal-0','medal-1','medal-2','medal-3','medal-4','medal-core','medal-villain','medal-treasure','medal-rest','badge-check','badge-lock','star','star-off','bubble-rest','attack-button','ring-target','ring-wave','burst','connector','sparkle','pip-on','pip-off','dust','gauge-plaque','bar-1','bar-2','bar-3','bar-4','bar-5','bar-x-1','bar-x-2','bar-x-3','bar-x-4','bar-x-5','base-ruins','dome','dome-cracked'].map(name=>`image/generated/map-nodes/${name}.webp`);
export const villageAssets = ['image/generated/ullim-village.webp','image/generated/map-noise-base.webp',...mapNodeAssets,'image/generated/map-villain-poses-left.webp',...Object.values(mapReactionAssets),...['explorer-walk-lite','bird-walk-lite'].map(name => `image/generated/${name}.webp`)];
import { conceptAssets } from './concepts.js';
// 2026-11-17: round/evidence success, pin taps, drag pick-up and slot drops use CC0 Freesound clips (media/audio/sources-20261117.json).
// Effects sound like instruments so the whole city plays like one (CC0, media/audio/sfx/sources.json).
// gain is the playback level, rate the playback speed, max a fade-out length in seconds.
const sfx=name=>`media/audio/sfx/${name}.mp3`;
export const interfaceSounds={
 // 2026-12-16: every effect level doubled (+6 dB; appear .7→1, its peak allows no more). The theme plays at about
 // −20.5 LUFS (bgmVolume .55) and the effects played at −28…−36, so they were hard to hear over it; now −22…−30.
 // Relative levels are unchanged. Measured with ffmpeg ebur128, not auditioned on a speaker.
 tap:{src:sfx('su-xylophone-02'),gain:.26},open:{src:sfx('su-triangle-01'),gain:.5},drop:{src:'media/audio/place_wood.ogg',gain:.32},
 hint:{src:sfx('su-kalimba-01'),gain:.3},success:{src:sfx('su-glockenspiel-01'),gain:1},badge:{src:'media/audio/restore_chime.ogg',gain:.44},
 pin:{src:sfx('su-xylophone-01'),gain:.3},swipe:{src:sfx('su-xylophone-04'),gain:.18},slot:{src:sfx('su-xylophone-03'),gain:.24},
 // 2026-12-06: wrong answers get two soft falling notes (scripts/audio/synth-wrong.mjs i, same cue as game 2). The old
 // su-muffled-02 read as a kalimba note (earshot error 1.3 < success chime 1.9); now error 2.6 > success 2.1, and it plays as loud
 // as success.
 retry:{src:sfx('wrong-20261206'),gain:.38,max:.8},
 // Map villains (noise speakers): a drum launches a sound wave, bells take the hits, the gong-like clank ends the fight.
 swing:{src:sfx('su-drum-small-01'),gain:.44},hit1:{src:sfx('su-battle-hit-02'),gain:.68,max:.75},hit2:{src:sfx('su-battle-hit-02'),gain:.68,rate:1.19,max:.75},
 finish:{src:sfx('su-battle-hit-01'),gain:.6},exit:{src:sfx('su-battle-exit-01'),gain:.4},appear:{src:sfx('su-speaker-on-01'),gain:1},
 bump:{src:sfx('su-muffled-01'),gain:.4},victory:{src:sfx('victory-jingle-02'),gain:.4},
 // Achievement cards (map-reward-cards.js): fly in and out, reveal (the two rarest use the longer jingle), land in a slot, full set.
 'card-whoosh':{src:sfx('wind-whoosh-03'),gain:.6},'card-reveal':{src:sfx('reward-01'),gain:.48},'card-epic':{src:sfx('reward-03'),gain:.44},
 'card-slot':{src:sfx('pickup-01'),gain:.6},'card-complete':{src:sfx('victory-jingle-01'),gain:.4},
 // Map (2026-11-19): footsteps alternate while the explorer walks; a facility or the core that has just opened gets
 // the unlock click and, 0.12 s later, the restore ding-dong. Both play beside the effect voice (audio.js layer/step).
 'step-1':{src:sfx('step-01'),gain:.36,max:.3},'step-2':{src:sfx('step-02'),gain:.36,max:.3},
 'unlock-open':{src:'media/audio/maximize_008.ogg',gain:.4},'unlock-ding':{src:sfx('su-restore-dingdong-01'),gain:.4},
 // Map upgrade (2026-11-30, map-nodes.js): layered beside the fight cues, so a voice line never cuts them.
 perfect:{src:sfx('su-glockenspiel-02'),gain:.4,max:.9},treasure:{src:sfx('pickup-01'),gain:.48},'base-fall':{src:sfx('su-drum-big-01'),gain:.48,max:1.3}
};
// Suno background music supplied by the user on 2026-11-17 (originals in references/suno).
export const backgroundMusic={main:'media/audio/bgm/main-theme.mp3',finale:'media/audio/bgm/final-theme.mp3'};
// Pictures of the 3D run stage (docs/RUN-STAGE-3D-PLAN-20261117.md). Words and marks on them are drawn by code.
export const runStageAssets=['paving', 'drum-top', 'water', 'skyline', 'explorer-jump', 'lily', 'island', 'balloon', 'gate-arch', 'gate-door', 'workshop-floor', 'wood', 'drum-side', 'air-tile', 'friend'].map(name=>`image/generated/run-stage/${name}.webp`);
// Meshy 3D models (2026-11-21) for the parts of the run stage that never move: the gate arch and the drum bodies (docs/MESHY-3D-RUN-STAGE-20261121.md).
export const runStageModels=['gate-arch', 'drum'].map(name=>`media/models/run-stage/${name}.glb`);
// Achievement cards of the five map villains, in map order: card art (640×960) then its slot thumbnail (96×144).
// Activity polish (2026-12-01): GPT-made pictures for the activity screens (docs/ACTIVITY-POLISH-20261201.md).
export const activityAssets=['signal-friends','react-quiet','react-ok','react-loud','strength-1','strength-2','strength-3','ruler-blade','chime-long','chime-middle','chime-short','bean-a','bean-b','signal-ring','signal-rest','sound-booth','puppet-stage','puppet-mouse','puppet-puppy','puppet-elephant','core-1','core-2','core-3','core-4','core-5'].map(name=>`image/generated/activity/${name}.webp`);
// Achievement record (2026-12-01): one medal per level, GPT-made (docs/SCORE-120-20261201.md).
export const recordAssets=['level-solo','level-helped','level-trying'].map(name=>`image/generated/record/${name}.webp`);
export const rewardCardAssets=[0,1,2,3,4].flatMap(n=>['card','thumb'].map(kind=>`image/generated/reward-cards/${kind}-${n+1}-${n}.webp`));
// Opening film (2026-11-21): Google Flow Veo 3.1 clips cut together with the app's recorded Pio lines (docs/RIGHTS-LEDGER-20261121.md).
export const introFilm = { src: 'media/intro/intro-ullim.mp4', poster: 'media/intro/intro-ullim.jpg', seconds: 25 };
export const finaleFilm = { src: 'media/finale/final-ullim.mp4', poster: 'media/finale/final-ullim.jpg', seconds: 29 };
export const assets = [...new Set(['image/certificate-frame-20261122.webp',...[introFilm,finaleFilm].flatMap(f=>Object.values(f).filter(v=>typeof v==='string')),'media/fonts/NanumSquareNeoTTF-bRg.woff2','media/fonts/NanumSquareNeoTTF-cBd.woff2','media/fonts/NanumSquareNeoTTF-dEb.woff2','media/fonts/NanumSquareNeo-OFL.txt',...voiceAssets,...recordedAudioAssets, ...conceptArtAssets,...backgrounds, characters, titleLogo, titleBackground, ...Object.values(props), ...villageAssets, ...runStageAssets, ...recordAssets, ...runStageModels, ...rewardCardAssets, ...activityAssets, 'image/generated/pio-guide.svg','image/generated/dialogue/pio.webp','image/generated/ui/tap-hand.webp',...conceptAssets,...Object.values(interfaceSounds).map(c=>c.src),'media/audio/sfx/sources.json',...Object.values(backgroundMusic),'media/audio/sources-20261117.json','media/audio/License.txt','media/audio/sources.json','media/concepts/manifest.json'])];
export { APP_VERSION } from './version.js';
// Curriculum link per facility. Teacher review is still pending, so needsReview stays true until a reviewer signs off.
export const CURRICULUM_REVIEW = Object.freeze({needsReview:true, source:'2022 개정 과학과 교육과정 3~4학년군 (7) 소리의 성질', reviewer:null, reviewedAt:null});
export const stages = [
  {name:'진동 연구소', short:'진동', color:'#22d3df', icon:'wave', x:132,y:141, mission:'멈춘 연구소에 소리를 되찾아 줘.', reward:'물체의 떨림을 제어하는 힘', standards:['4과07-01'], objective:'소리가 나는 물체는 떨리고, 떨림이 멈추면 소리도 멈춘다는 것을 관찰로 설명한다.', review:CURRICULUM_REVIEW, restored:'연구소의 실험 장치가 다시 움직여!'},
  {name:'볼륨 경기장', short:'크기', color:'#ffbf58', icon:'volume', x:305,y:93, mission:'멀리 있는 친구에게 신호를 보내 줘.', reward:'소리의 크기를 조절하는 힘', standards:['4과07-02'], objective:'같은 물체를 치는 세기를 바꿔 큰 소리와 작은 소리를 구분하고 만들어 낸다.', review:CURRICULUM_REVIEW, restored:'친구들에게 경기 시작 신호가 들려!'},
  {name:'조율 공방', short:'높낮이', color:'#c1a3ff', icon:'music', x:491,y:148, mission:'공방의 뒤섞인 멜로디를 고쳐 줘.', reward:'소리의 높낮이를 조절하는 힘', standards:['4과07-02'], objective:'떨리는 부분의 길이를 바꿔 높은 소리와 낮은 소리를 구분하고 만들어 낸다.', review:CURRICULUM_REVIEW, restored:'공방에서 다시 멜로디가 흘러나와!'},
  {name:'전달 네트워크', short:'전달', color:'#69dcb4', icon:'network', x:456,y:277, mission:'끊어진 도시의 통신을 되살려 줘.', reward:'소리가 전달되는 길을 찾는 힘', standards:['4과07-03'], objective:'소리가 공기·물·고체를 통해 전달되는 것을 관찰하고 생활 상황에 적용한다.', review:CURRICULUM_REVIEW, restored:'물속과 땅 위의 친구들이 연결됐어!'},
  {name:'소음 관리센터', short:'배려', color:'#ffa0a9', icon:'leaf', x:188,y:280, mission:'모두가 편안한 도서관을 만들어 줘.', reward:'상황에 맞게 소리를 다루는 힘', standards:['4과07-03'], objective:'불편한 소리를 줄이는 방법을 찾아 상황에 맞게 실천하고 필요한 소리는 살린다.', review:CURRICULUM_REVIEW, restored:'책 읽는 친구들이 편안해졌어!'}
];
// 2026-12-22: the second question "어떻게 알았어?" (basis cards, 2026-12-11) is gone: it repeated the same pick five
// times. A wrong conclusion still locks the options until the observation is redone (choice-lock.js).
export const legacyLessons = [
  {title:'소리는 어디에서 시작될까?', task:'물체를 눌러 소리를 만들고, 떨리는 모습을 관찰해 봐.', goal:'서로 다른 물체 2개 이상 관찰하기', question:'소리가 나는 물체의 공통점은?', choices:['물체가 떨려.','북처럼 큰 물체만 떨려.'], answer:0, summary:'소리가 나는 물체는 떨려.',
   // 2026-11-30: a prediction comes before the first ring. It has no right answer and is never graded.
   // 2026-12-21: `fits` is the choice the experiment bears out; the finished activity echoes the prediction back (model.js predictionEcho).
   predict:{question:'울리기 전에 예측해 봐. 소리가 나는 동안 물체는 어떻게 될까?',choices:['떨릴 거야.','가만히 있을 거야.','잘 모르겠어.'],fits:0}},
  // 2026-11-30: the answer is one of the two recorded pictures (before / after the grab), so it cannot be picked without the observation.
  {title:'떨림을 멈추면 어떻게 될까?', task:'소리굽쇠를 울린 다음, 손으로 눌러 떨림을 멈춰 봐.', goal:'울리기 → 눌러 멈추기 → 전후 비교', question:'소리가 멈춘 것을 알려 주는 그림은 어느 쪽일까?', choices:['잡기 전 그림','잡은 뒤 그림'],answer:1,summary:'물체의 떨림이 멈추면 소리도 멈춰.'},
  {title:'콩알이 춤추는 북 실험',task:'북 위 콩알을 보면서 다른 세기로 쳐 봐. 두 소리가 A와 B에 바로 담겨.',goal:'서로 다른 세기의 A/B 실험 만들기',summary:'같은 북을 세기만 바꿔 쳤더니 콩알이 튀는 높이가 달라졌어.',
   // 2026-12-01: every facility opens with a prediction, like the first one. No right answer, never graded.
   predict:{question:'북 위에 콩알을 올렸어. 북을 더 세게 치면 콩알은 어떻게 될까?',choices:['더 높이 튈 거야.','똑같이 튈 거야.','잘 모르겠어.'],fits:0}},
  {title:'어느 북의 소리가 더 클까?',task:'소리가 안 들리는 유리방이야. 북이 떨리는 모습만 보고 소리가 더 클 북을 찾아봐.',goal:'두 북의 떨림만 보고 더 큰 소리 맞히기',question:'소리가 더 클 북은?',choices:['실험 A','실험 B'],summary:'콩알이 더 높이 튄 북이 더 크게 떨렸고 소리도 더 컸어. 더 세게 친 북이었지.'},
  {title:'떨리는 길이가 달라지면?',task:'손잡이로 길이를 바꾸면 자가 튕겨져. 서로 다른 소리를 비교해 봐.',goal:'재료·두께·힘은 그대로, 길이 2가지 이상 비교',question:'떨리는 부분이 짧아지면?',choices:['더 높은 소리가 나.','더 낮은 소리가 나.'],answer:0,summary:'같은 자는 떨리는 부분이 짧을수록 더 높은 소리가 나.',
   predict:{question:'튕겨 보기 전에 예측해 봐. 자의 떨리는 부분을 짧게 하면 소리는 어떻게 될까?',choices:['더 높아질 거야.','더 낮아질 거야.','잘 모르겠어.'],fits:0}},
  {title:'공방의 세 음을 되찾아 줘',task:'목표 신호를 듣고, 길이를 골라 같은 순서로 연주해 봐.',goal:'낮음 → 높음 → 중간 소리로 연주하기',summary:'긴 자 → 짧은 자 → 중간 자로 목표 신호를 연주했어.'},
  {title:'소리가 지나가는 세 가지 길',task:'공기·물·고체에서 각각 소리가 전해지는지 실험해 봐.',goal:'세 물질에서 각각 실험하기',question:'소리가 전달될 수 있는 것은?',choices:['공기만 가능해.','공기, 물, 고체 모두 가능해.'],answer:1,summary:'소리는 공기, 물, 고체를 통해 전달될 수 있어.',
   predict:{question:'실험하기 전에 예측해 봐. 물속에서도 소리가 들릴까?',choices:['들릴 거야.','안 들릴 거야.','잘 모르겠어.'],fits:0}},
  {title:'새로운 곳에서도 통할까?',task:'상황을 읽고 주로 어떤 물질을 통해 소리가 전해지는지 확인해 봐.',goal:'새 상황 3개에 전달 원리 적용하기',summary:'목소리는 공기, 물속 돌 소리는 물, 탁자의 두드림은 고체로 전달돼.'},
  {title:'누구에게 불편한 소리일까?',task:'동아리의 북소리 때문에 책 읽기가 어려워졌어. 현장 정보를 살펴봐.',goal:'위치 · 상황 · 영향을 받는 사람 연결하기',summary:'도서관 옆 복도의 북소리가 독서 중인 친구들의 집중을 방해했어.',
   predict:{question:'들어 보기 전에 예측해 봐. 신나는 북소리는 누구에게나 듣기 좋을까?',choices:['누구에게나 좋을 거야.','불편한 사람도 있을 거야.','잘 모르겠어.'],fits:1}},
  {title:'소리도, 친구도 배려해 줘',task:'살펴본 상황에 맞게 해결책을 적용하고 독서 시간의 소리를 비교해 봐.',goal:'해결책 적용 → 전후 소리 듣기 → 효과 설명',question:'바꾼 뒤 독서 시간에는?',choices:['독서를 방해하는 소리가 줄어.','북소리가 영영 사라져.'],answer:0,summary:'장소와 상황에 맞는 해결책으로 소리의 불편함을 줄일 수 있어.'}
];
export const instruments = [
  {id:'rubber',name:'고무줄',action:'튕기기',frequency:330,part:'고무줄',observation:'팽팽한 고무줄이 주로 떨려.'},
  {id:'ruler',name:'자',action:'튕기기',frequency:220,part:'책상 밖 부분',observation:'자의 책상 밖으로 나온 부분이 주로 떨려.'},
  {id:'drum',name:'작은 북',action:'두드리기',frequency:140,part:'북의 막',observation:'북 윗면의 팽팽한 막이 주로 떨려.'},
  {id:'fork',name:'소리굽쇠',action:'울리기',frequency:520,part:'두 갈래 끝',observation:'소리굽쇠의 두 갈래 끝이 주로 떨려.'}
];
// 18:12:6 cm play the ruler at ×1 : ×1.5 : ×2.5, the same ratio as the pitch concept film. 2026-12-06: back to 650 Hz
// now that the ruler recording has a clear pitch (earshot f0 107 → 160 → 267 Hz; the click recording had none).
export const lengths = [{value:18,label:'긴 자',pitch:'낮음',frequency:260},{value:12,label:'중간 자',pitch:'중간',frequency:390},{value:6,label:'짧은 자',pitch:'높음',frequency:650}];
export const legacyPitchTarget = Object.freeze([18, 6, 12]);
// 2026-12-01: the first miss names the material the learner picked, so each wrong choice gets its own look-again line.
export const mediumMiss={air:'공기를 골랐구나. 소리가 지나간 길이 정말 공기로만 채워져 있었는지 그림을 다시 봐.',water:'물을 골랐구나. 소리가 지나간 길에 물이 있었는지 그림에서 다시 찾아봐.',solid:'고체를 골랐구나. 소리가 지나간 길에 단단한 물체가 이어져 있었는지 그림을 다시 봐.'};
export const media = [
  {id:'air',label:'공기',source:'북',receiver:'친구의 귀',detail:'북과 귀 사이의 공기를 통해 소리가 전해져.'},
  {id:'water',label:'물',source:'물속 종',receiver:'물속 소리 감지기',detail:'물속에서 울린 종의 소리가 물을 통해 전해져.'},
  {id:'solid',label:'고체',source:'탁자 두드림',receiver:'탁자에 댄 감지기',detail:'탁자의 떨림이 고체인 탁자를 따라 전해져.'}
];
export const transferCases = [
  {title:'문 밖에서 친구가 불러',text:'열린 문 밖 친구의 목소리가 귀에 들려. 사이에 있는 것은?',answer:'air',order:[1,2,0],sound:'hey',why:'두 친구 사이에는 공기가 있었지.'},
  {title:'물속에서 돌을 톡톡',text:'물속 돌 두 개를 부딪칠 때, 물속 감지기에 소리가 전해져.',answer:'water',order:[1,0,2],sound:'stones',why:'돌과 감지기가 모두 물속에 있었지.'},
  {title:'탁자에 귀를 대 봐',text:'탁자 한쪽을 살짝 두드렸더니, 탁자에 댄 귀로 들렸어.',answer:'solid',order:[0,2,1],why:'단단한 탁자가 손에서 귀까지 이어져 있었지.'}
];
export const diagnosisFields = [
  {key:'place',label:'소리가 나는 위치',answer:'library',options:[['field','운동장 반대편'],['library','도서관 옆 복도']]},
  {key:'situation',label:'소리가 불편한 상황',answer:'reading',options:[['reading','독서하는 시간'],['festival','함께 북 치는 축제']]},
  {key:'person',label:'영향을 받는 사람',answer:'reader',options:[['drummer','공연 중인 연주자'],['reader','책 읽는 친구']]}
];
export const solutions = [
  {id:'pad',label:'북 아래 패드',detail:'바닥으로 전해지는 떨림을 줄여.'},
  {id:'volume',label:'더 작은 세기로',detail:'북을 살살 쳐 소리 크기를 줄여.'},
  {id:'time',label:'연습 시간 바꾸기',detail:'독서 시간이 끝난 뒤에 연습해.'}
];
// 2026-11-30: the learner says in plain words which of two observations made the noise smaller. A reason counts
// only when one of its tools is among the solutions the learner really applied.
export const noiseReasons = [
  {id:'source',label:'북이 덜 떨리거나 쉬어서 소리가 작아졌어.',tools:['volume','time']},
  {id:'path',label:'패드가 바닥으로 건너가는 떨림을 줄였어.',tools:['pad']}
];
// 2026-12-22: a third, common wrong idea per question, shown in a fixed mixed order (`order`) so the right answer
// is not always in the same place. Saved answers stay option indexes, so earlier saves read the same.
// 2026-12-24: each answer is checked as it is chosen. `hint` shows after a wrong pick (it never names the answer), `why` after a right one.
export const finalTasks = [
  {q:'공연의 북에서 소리가 나려면?',options:['북의 막이 떨려야 해.','북이 크고 무거워야 해.','북 안에 소리가 들어 있어야 해.'],order:[2,0,1],answer:0,why:'북의 막이 떨리면 소리가 나.',alt:'무대 위 큰북 앞에서 북채를 든 아이',hint:'북을 친 뒤 관찰한 부분과, 손으로 잡아 멈췄을 때를 떠올려 봐.'},
  {q:'같은 북으로 더 큰 시작 신호를 내려면?',options:['더 살살 두드려.','더 세게 두드려.','더 빨리 여러 번 두드려.'],order:[1,2,0],answer:1,why:'세게 치면 북이 더 크게 떨려서 소리도 커져.',alt:'운동장 출발선에서 북 하나를 앞에 두고 생각하는 아이',hint:'같은 북으로 기록한 A와 B에서 치는 세기와 떨림의 폭을 비교해 봐.'},
  {q:'같은 자로 더 높은 신호를 내려면?',options:['떨리는 부분을 짧게 해.','떨리는 부분을 길게 해.','자를 더 세게 튕겨.'],order:[2,1,0],answer:0,why:'떨리는 부분이 짧으면 더 빨리 떨려서 높은 소리가 나.',alt:'책상 끝에 자를 대고 튕기려는 아이',hint:'같은 힘으로 자를 튕겼을 때, 책상 밖 길이와 높낮이를 비교해 봐.'},
  {q:'무대 바닥을 두드린 소리가 바닥에 댄 감지기에 도착해. 무엇을 통해 왔을까?',options:['고체인 무대 바닥','공기 (소리는 공기로만 전해져.)','아무것도 없어. 단단한 바닥은 소리를 막아.'],order:[1,0,2],answer:0,why:'소리는 고체를 통해서도 전해져.',alt:'무대 바닥을 두드리는 아이와 멀리 바닥에 놓인 감지기',hint:'무대 바닥과 감지기가 직접 맞닿은 곳에서 주된 전달 경로를 찾아봐.'},
  {q:'공연 연습이 옆 교실의 독서를 방해해. 어떻게 할까?',options:['친구들이 참게 해.','세기를 줄이고 연습 시간을 조정해.','소리를 더 크게 해서 책 읽는 소리를 덮어.'],order:[0,2,1],answer:1,why:'소리의 세기와 시간을 조정하면 모두가 편해.',alt:'북을 연습하는 교실과 책을 읽는 옆 교실',hint:'누가, 언제, 어디에서 불편한지와 연습도 함께 할 수 있는 방법을 살펴봐.'}
];

// Stable source IDs keep the original ten observations readable after the upgrade.
export const legacyIndex = n => Math.floor(n / 2) * 4 + n % 2;
const newLessons = [
  {challenge:'parts', title:'어디가 먼저 떨리기 시작할까?', task:'처음 보는 악기를 직접 튕기거나 두드려 보고, 먼저 떨리기 시작한 부분을 찾아 줘.', goal:'새 악기 세 개에서 먼저 떨리기 시작한 부분 찾기', summary:'우쿨렐레의 줄, 트라이앵글의 쇠막대, 실로폰의 음판처럼 직접 튕기거나 두드린 부분이 먼저 떨리기 시작해. 몸통은 그 떨림을 받아 함께 울려.'},
  {challenge:'rhythm', title:'울림새의 리듬 의뢰', task:'물체를 울리고 멈추며 울림새의 신호를 만들어 줘.', goal:'소리와 쉼을 섞은 신호 두 개 만들기', summary:'물체를 울리면 소리가 나고, 떨림을 멈추면 소리도 멈춰.'},
  {challenge:'signal', title:'딱 알맞은 신호를 보내 줘', task:'같은 북을 치는 세기를 바꿔 요청한 크기의 신호를 보내 줘.', goal:'다른 크기의 신호 세 개 만들기', summary:'같은 북의 소리 크기를 치는 세기로 조절했어.'},
  {challenge:'sort', title:'인형극 발소리를 북으로 내 줘', task:'움직이는 세기 표시를 딱 맞는 순간에 멈춰, 나온 동물에게 어울리는 발소리를 북으로 내 줘.', goal:'발소리 연주 두 판 성공하기', summary:'같은 북을 살살 치면 작게 떨려 작은 소리가, 세게 치면 크게 떨려 큰 소리가 났어.'},
  {challenge:'melody', title:'멜로디 편지를 배달해 줘', task:'목표를 듣고 길이가 다른 자로 같은 순서의 소리를 만들어 줘.', goal:'길이가 다른 자로 새 멜로디 두 개 연주하기', summary:'떨리는 길이를 바꾸어 낮고 높은 소리를 섞어 연주했어.'},
  {challenge:'mix', title:'크기와 높낮이를 따로 조절해', task:'자의 길이와 튕기는 세기를 각각 조절해 주문한 소리를 만들어 줘.', goal:'크기와 높낮이가 다른 소리 세 개 만들기', summary:'같은 자에서 길이로 높낮이를, 튕기는 세기로 크기를 조절했어.'},
  {challenge:'sensor', title:'소리 감지기를 옮겨 줘', task:'새로운 장소 그림을 보고, 소리가 지나온 물질에 감지기를 놓아 줘.', goal:'운동장·수족관·벽 너머에서 소리 길 찾기', summary:'운동장은 공기, 수족관은 물, 벽 너머는 고체를 통해 소리가 전해졌어.'},
  {challenge:'classify', title:'주민들의 소리 길을 찾아 줘', task:'주민의 이야기를 읽고, 관찰한 소리가 지나온 물질에 연결해 줘.', goal:'철봉과 실 전화기에서 소리 길 찾기', summary:'일상생활에서도 공기·물·고체를 통해 소리가 전달되는 예를 찾았어.'},
  {challenge:'solutions', title:'소음 해결 가방을 열어 줘', task:'현장 그림을 보고 알맞은 도구를 고르면 적용 전후 소리를 비교할 수 있어.', goal:'서로 다른 불편 네 가지 해결하기', summary:'소리가 나는 곳과 시간, 듣는 사람을 살펴 해결책을 골랐어.'},
  {challenge:'festival', title:'모두가 즐거운 축제를 준비해', task:'음악·안내 방송·의자를 조절해 세 주민의 요청을 함께 해결해 줘.', goal:'필요한 소리는 살리고 불편한 소리는 줄이기', summary:'필요한 안내는 들리게 하고, 음악과 의자를 끌 때 나는 소리를 줄이는 약속을 만들었어.'}
];
const learningFocus = [
  ['소리가 날 때 물체의 어느 곳이 떨릴까?', '소리가 나는 물체에는 떨림이 있어.'],
  ['떨림을 멈추면 소리도 달라질까?', '떨림을 멈추면 그 물체의 소리도 멈춰.'],
  ['직접 튕기거나 두드리면 어느 부분이 먼저 떨리기 시작할까?', '직접 튕기거나 두드린 줄, 쇠막대, 음판이 먼저 떨리기 시작해.'],
  ['울림과 쉼을 어떻게 만들 수 있을까?', '떨림을 시작하고 멈추며 신호를 만들었어.'],
  ['같은 북을 치는 세기만 바꾸면 어떨까?', '세기를 바꿨더니 콩알이 튀는 높이가 달라졌어.'],
  ['세게 친 북과 살살 친 북은 어떻게 다를까?', '세게 치면 더 큰 소리가 나고 콩알도 더 높이 튀어.'],
  ['친구에게 알맞은 소리 크기는 얼마일까?', '가까이엔 살살, 멀리엔 세게 쳐서 알맞게 맞췄어.'],
  ['가까운 곳과 먼 곳에는 북을 어떻게 쳐야 할까?', '같은 북도 세게 칠수록 크게 떨려 더 큰 소리가 나.'],
  ['같은 자의 떨리는 길이만 바꾸면 어떨까?', '같은 자는 떨리는 부분이 짧을수록 높은 소리가 나.'],
  ['어느 길이의 자로 목표 신호를 만들까?', '떨리는 길이를 골라 높낮이를 맞췄어.'],
  ['낮은 소리와 높은 소리를 어떻게 섞을까?', '떨리는 길이를 바꿔 멜로디를 만들었어.'],
  ['높은 소리를 작게도 낼 수 있을까?', '길이로 높낮이, 튕기는 세기로 크기를 조절해.'],
  ['소리는 어떤 물질을 통해 전해질까?', '소리는 공기·물·고체를 통해 전달돼.'],
  ['소리를 내는 곳과 듣는 곳 사이에는 무엇이 있을까?', '사이의 물질을 살펴 소리의 전달을 설명했어.'],
  ['새로운 곳에서는 소리가 무엇을 지나올까?', '운동장·수족관·벽 너머에서도 공기·물·고체로 소리가 전해져.'],
  ['생활 속 소리는 어떤 물질을 통해 전해질까?', '철봉과 팽팽한 실도 소리를 전달하는 고체야.'],
  ['같은 소리도 누구에게는 불편할까?', '듣는 사람과 상황에 따라 소음이 될 수 있어.'],
  ['북 연습이 독서를 덜 방해하게 하려면?', '세기·시간·떨림을 바꿔 불편한 소리를 줄여.'],
  ['어떤 방법이 이 친구의 불편을 줄일까?', '상황에 맞춰 소리 크기·시간·장소를 바꿔.'],
  ['필요한 안내도 들리게 하려면 어떻게 할까?', '필요한 소리는 살리고 불편한 소리는 줄여.']
];
const nextInquiries = [
  '떨림이 소리를 만들었어. 이번에는 같은 북의 소리 크기를 바꿔 볼까?',
  '소리 크기를 바꿨어. 이번에는 높은 소리와 낮은 소리를 만들어 볼까?',
  '크기와 높낮이를 조절했어. 이 소리는 무엇을 통해 친구에게 전해질까?',
  '소리가 전해지는 길을 찾았어. 친구가 불편한 소리는 어떻게 줄일까?',
  '다섯 가지 발견으로 필요한 소리는 살리고 모두가 즐거운 축제를 열어 보자!'
];
stages.forEach((stage, index) => { stage.nextInquiry = nextInquiries[index]; });
export const lessons = stages.flatMap((stage,s) => [
  {...legacyLessons[s*2],base:s*2,stage:s,phase:'관찰'},
  {...legacyLessons[s*2+1],base:s*2+1,stage:s,phase:'비교'},
  {...newLessons[s*2],stage:s,phase:'응용'},
  {...newLessons[s*2+1],stage:s,phase:'의뢰'}
]).map((lesson, index) => ({
  ...lesson,
  standards: stages[lesson.stage].standards,
  inquiry: learningFocus[index][0],
  discovery: learningFocus[index][1]
}));
export const LESSON_COUNT = lessons.length;
export const stageLessons = s => [s*4,s*4+1,s*4+2,s*4+3];
export const achievements = [
  {name:'떨림 탐정',item:'울림 렌즈',promise:'소리가 나는 곳에서 떨림을 찾아볼게.'},
  {name:'크기 조절사',item:'신호 북',promise:'주변 사람에게 알맞은 소리 크기를 생각할게.'},
  {name:'멜로디 장인',item:'조율 열쇠',promise:'소리의 크기와 높낮이를 구분해 볼게.'},
  {name:'소리 길잡이',item:'통신 나침반',promise:'무엇을 통해 소리가 전해졌는지 살펴볼게.'},
  {name:'소리 배려가',item:'배려 배지',promise:'필요한 소리는 살리고, 불편한 소리는 줄일게.'}
];
