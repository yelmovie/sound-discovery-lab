import { rulerIllustration } from './illustrations.js';
import { TAP_SLIP } from './finger-taps.js';
/** Pointer Events provide the same manipulation on tablets, boards and mice.
 * Every drag also has the existing tap/keyboard path. Only pointerup commits.
 * Each finger drags its own card, so a palm that slides on one card does not stop the hand that carries another.
 */
export function bindManipulations(root,{session,commit,unlock,pickup=()=>{},dropped=()=>{}}){
 const held=new Map();let suppressUntil=0;
 const letGo=mine=>{held.delete(mine.id);mine.ghost?.remove();mine.source.classList.remove('drag-source');root.querySelectorAll('.drop-ready').forEach(e=>e.classList.remove('drop-ready'));};
 const letGoAll=()=>held.forEach(letGo);
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const source=e.target.closest('[data-drag-kind]'),context=session();if(!source||!context||source.disabled)return;
  unlock();held.set(e.pointerId,{source,session:context,id:e.pointerId,kind:source.dataset.dragKind,value:source.dataset.value,x:e.clientX,y:e.clientY});
  source.setPointerCapture(e.pointerId);
 });
 root.addEventListener('pointermove',e=>{
  const drag=held.get(e.pointerId);if(!drag)return;
  const started=drag.started,dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!started&&(!drag.source.isConnected||Math.hypot(dx,dy)<(drag.kind==='strike'?9:TAP_SLIP)))return;
  drag.started=true;
  e.preventDefault();
  // The drum swipe shows its strength on the meter instead of a floating copy of the drum.
  if(drag.kind==='strike'){drag.source.closest('.swipe-lab')?.setAttribute('data-swipe',String(strength(e.clientY-drag.y)));return;}
  if(!started){pickup();drag.source.classList.add('drag-source');drag.ghost=drag.source.cloneNode(true);drag.ghost.removeAttribute('id');drag.ghost.setAttribute('aria-hidden','true');drag.ghost.className='drag-ghost';drag.ghost.style.width=`${Math.min(190,drag.source.getBoundingClientRect().width)}px`;document.body.append(drag.ghost);}
  drag.ghost.style.left=`${e.clientX}px`;drag.ghost.style.top=`${e.clientY}px`;
  root.querySelectorAll('[data-drop-kind]').forEach(el=>el.classList.toggle('drop-ready',el.dataset.dropKind===drag.kind&&inside(el,e)));
 });
 root.addEventListener('pointerup',e=>{
  const current=held.get(e.pointerId);if(!current)return;letGo(current);
  if(current.started){
   e.preventDefault();suppressUntil=Date.now()+500;
   const target=[...root.querySelectorAll('[data-drop-kind]')].find(el=>el.dataset.dropKind===current.kind&&inside(el,e));
   if(current.kind==='strike'||target)letGoAll();
   if(current.kind==='strike')commit([{action:current.source.dataset.strikeAction||'strike',value:String(strength(e.clientY-current.y))}],current.session);
   else if(target){
    if(current.kind!=='solution')dropped();
    if(current.kind==='parcel')commit([{action:'challenge-parcel',value:current.value},{action:'challenge-slot',value:target.dataset.value}],current.session);
    else if(current.kind==='sensor')commit([{action:'challenge-zone',value:target.dataset.value}],current.session);
    else if(current.kind==='solution')commit([{action:'challenge-solution',value:current.value}],current.session);
    else if(current.kind==='note')commit([{action:'challenge-note',value:current.value,slot:target.dataset.value}],current.session);
   }
  }
 });
 for(const type of ['pointercancel','lostpointercapture'])root.addEventListener(type,e=>{const mine=held.get(e.pointerId);if(mine)letGo(mine);});
 // While one finger drags, another finger's tap is not an answer.
 root.addEventListener('click',e=>{if([...held.values()].some(h=>h.started&&h.source.isConnected)||Date.now()<suppressUntil&&(e.target===root||e.target.closest('[data-drag-kind]'))){suppressUntil=0;e.preventDefault();e.stopImmediatePropagation();}},true);
 root.addEventListener('keydown',e=>{if(e.key==='Escape')letGoAll();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)letGoAll();});
}
// Short, medium and long swipes; wide bands so a child's quick flick lands where they meant.
function strength(dy){const d=Math.abs(dy);return d<55?1:d<120?2:3;}
function inside(el,e){const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}

export function liveWave(level=1,cycles=5){
 const amplitude=Math.min(1,Math.max(0,Number(level)||0)),frequency=Math.min(18,Math.max(0,Number(cycles)||0));
 const points=Array.from({length:161},(_,i)=>`${(i*1.5).toFixed(1)},${(40+Math.sin(i/160*Math.PI*2*frequency)*amplitude*27).toFixed(2)}`).join(' ');
 return `<svg class="live-wave" viewBox="0 0 240 80" preserveAspectRatio="none" aria-hidden="true"><path class="scope-center" d="M0 40H240"/><polyline class="scope-trace-underlay" points="${points}"/><polyline class="scope-trace" points="${points}"/></svg>`;
}
export function rulerKey(length){return rulerIllustration(length);}
// 2026-12-22: the side of the vibration an experiment changes, as a small picture and a word, so 떨림 크기 (how tall the wave
// is) and 떨림 빠르기 (how many waves fit) read apart with the sound off. step 1–3; the arrow marks what to read.
const vibeNames={size:['크기','작게','중간','크게'],speed:['빠르기','느리게','중간','빠르게']};
const vibeStep=step=>Math.min(3,Math.max(1,Math.round(Number(step))||1));
export const vibeWord=(kind,step)=>`${vibeNames[kind==='speed'?'speed':'size'][vibeStep(step)]}${vibeStep(step)===2?'으로':''} 떨려`;
export function vibeIcon(kind,step){
 const n=vibeStep(step),size=kind!=='speed',amp=size?[3.5,6.5,10][n-1]:6,mid=size?13:9,waves=size?2:n,end=(10+32/waves).toFixed(1);
 const points=Array.from({length:33},(_,i)=>`${10+i},${(mid-Math.sin(i/32*Math.PI*2*waves)*amp).toFixed(1)}`).join(' ');
 const arrow=size?`M5 ${13-amp}V${13+amp}M2 ${16-amp}l3-3 3 3M2 ${10+amp}l3 3 3-3`:`M10 22H${end}M13 19.5l-3 2.5 3 2.5M${end-3} 19.5l3 2.5-3 2.5`;
 return `<svg viewBox="0 0 44 26" aria-hidden="true"><polyline points="${points}"/><path d="${arrow}"/></svg>`;
}
export function vibeChip(kind,step){
 const key=kind==='speed'?'speed':'size',n=vibeStep(step);
 return `<span class="vibe-chip" data-vibe="${key}" data-step="${n}">${vibeIcon(key,n)}떨림 ${vibeNames[key][0]} <b>${vibeNames[key][n]}</b></span>`;
}
