import {stages} from './data.js';
import {stageDone} from './model.js';
// 2026-12-25: once 조율 공방 is finished the three notes are asked for by pitch, so the bar lengths decide the order.
// Before that any order lights the signal, as it always did; a signal completed earlier stays completed.
export const signalOrder=(state,stage)=>stageDone(state,2)?(stage%2?[2,1,0]:[0,1,2]):null;
/** The note the request waits for, or null while any order goes. */
export const nextNote=(state,stage)=>signalOrder(state,stage)?.find(note=>!(state.restoration?.[stage]??[]).includes(note))??null;
export function strikeSignalNote(state,stage,note){
 if(!stageDone(state,stage)||![0,1,2].includes(note))return false;
 const played=state.restoration?.[stage]??[];if(played.includes(note))return false;
 if(signalOrder(state,stage)&&nextNote(state,stage)!==note)return false;
 state.restoration={...state.restoration,[stage]:[...played,note]};return true;
}
// Note 0 · 1 · 2 = 도 · 미 · 솔 on the long · middle · short bar. The bars never stand in the asked order.
const bars=[['long','긴 막대'],['middle','중간 막대'],['short','짧은 막대']],places=stage=>stage%2?[0,2,1]:[1,0,2];
export function mountSignalRestoration(host,state,save,play){
 const available=stages.map((_,i)=>i).filter(i=>stageDone(state,i));if(!host||!available.length)return;
 let stage=available.find(i=>(state.restoration?.[i]?.length??0)<3)??available[0],missed=false;
 const panel=document.createElement('details');panel.className='signal-restoration';host.append(panel);
 function draw(){const played=state.restoration?.[stage]??[],done=played.length===3,order=signalOrder(state,stage);
 const ask=order?`${order[0]?'높은 소리에서 낮은 소리로':'낮은 소리에서 높은 소리로'} 울려 줘!`:'세 막대를 하나씩 울려 줘!';
 const line=done?stages[stage].restored+' 세 음의 빛이 축하 신호가 됐어!':missed?'그 소리는 아직 차례가 아니야. 막대 길이를 견줘 보고 다시 골라 봐.':'막대를 누르면 소리가 나. 소리가 꺼져 있어도 빛으로 보여.';
 panel.innerHTML=`<summary>♫ ${done?'축하 신호 완성':'세 음으로 축하 신호'}</summary><div class="signal-work"><label>축하할 시설 <select aria-label="축하할 시설">${available.map(i=>`<option value="${i}" ${i===stage?'selected':''}>${stages[i].name}</option>`).join('')}</select></label><p class="signal-ask"><b>${done?'✦ 울림도시 ✦':ask}</b></p><div class="signal-sky ${done?'celebrating':''}" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i<played.length?'lit':''}"></i>`).join('')}</div><div class="signal-keys">${places(stage).map(i=>`<button data-note="${i}" class="${played.includes(i)?'played':''}" aria-pressed="${played.includes(i)}" aria-label="${bars[i][1]} 치기"><img src="/image/generated/activity/chime-${bars[i][0]}.webp" alt="" draggable="false"><b>${played.includes(i)?`✓ ${['도','미','솔'][i]}`:'치기'}</b></button>`).join('')}</div><p role="status">${line}</p><button data-fold>지도 계속 보기</button></div>`;
 panel.querySelector('select').onchange=e=>{stage=+e.target.value;missed=false;draw();panel.querySelector('select').focus();};
 panel.querySelectorAll('[data-note]').forEach(b=>b.onclick=()=>{const note=+b.dataset.note,again=(state.restoration?.[stage]??[]).includes(note);play([261.63,329.63,392][note]);const lit=strikeSignalNote(state,stage,note);if(lit)save();missed=!lit&&!again;draw();const key=panel.querySelector(`[data-note="${note}"]`);key.classList.add('struck');key.focus();if(missed||panel.querySelector('.celebrating'))panel.querySelector('[role=status]').scrollIntoView({block:'nearest'});});
 panel.querySelector('[data-fold]').onclick=()=>{panel.open=false;panel.querySelector('summary').focus();};
 }
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){panel.open=false;panel.querySelector('summary').focus();}});draw();
}
