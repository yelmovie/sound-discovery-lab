// Mount the existing attack action beside the map hand tool.
// 2026-11-30: a large picture button (tuning fork on a purple dome). It lights up while the timing ring is in its perfect window.
const styles=`
[data-map-attack-toolbar]{align-items:center}
html body button.map-attack-dock[data-map-attack-dock]:not([hidden]){
 appearance:none!important;position:relative!important;inset:auto!important;
 display:inline-block!important;flex:0 0 92px!important;
 width:92px!important;min-width:92px!important;max-width:92px!important;
 height:92px!important;min-height:92px!important;max-height:92px!important;
 margin:0 2px!important;padding:0!important;border:0!important;border-radius:50%!important;
 background:url("/image/generated/map-nodes/attack-button.webp") center/contain no-repeat transparent!important;
 box-shadow:none!important;filter:drop-shadow(0 4px 5px #17262488);
 transform:none;pointer-events:auto!important;touch-action:manipulation;
 cursor:pointer;vertical-align:middle;animation:map-attack-in .35s cubic-bezier(.3,1.5,.5,1) both;transition:transform .08s,filter .15s;
}
html body button.map-attack-dock[data-map-attack-dock][hidden]{display:none!important}
html body button.map-attack-dock[data-map-attack-dock][data-ready="true"]{filter:drop-shadow(0 0 10px #7ff3ff) drop-shadow(0 0 4px #fff) brightness(1.12)}
html body button.map-attack-dock[data-map-attack-dock]:active{transform:scale(.9)!important;filter:brightness(1.25) drop-shadow(0 2px 3px #17262488)}
html body button.map-attack-dock[data-map-attack-dock]:focus-visible{outline:3px solid #fff!important;outline-offset:2px}
@keyframes map-attack-in{from{transform:scale(.3) rotate(-25deg);opacity:0}}
@media (max-width:760px),(max-height:560px){html body button.map-attack-dock[data-map-attack-dock]:not([hidden]){flex-basis:72px!important;width:72px!important;min-width:72px!important;max-width:72px!important;height:72px!important;min-height:72px!important;max-height:72px!important}}
@media (prefers-reduced-motion:reduce){html body button.map-attack-dock[data-map-attack-dock]{animation:none!important;transition:none!important}}
`;
export function dockMapAttack(button,findHand){
 const doc=button.ownerDocument;
 if(!doc.querySelector('style[data-map-attack-dock-style]')){
  const sheet=doc.createElement('style');sheet.dataset.mapAttackDockStyle='';sheet.textContent=styles;doc.head.append(sheet);
 }
 button.classList.add('map-attack-dock');button.dataset.mapAttackDock='';
 button.title='공격 · 스페이스바';
 return ()=>{
  const hand=findHand();
  if(!hand?.isConnected||!hand.parentElement)return false;
  if(hand.nextElementSibling!==button){hand.after(button);hand.parentElement.dataset.mapAttackToolbar='';}
  return !hand.hidden;
 };
}
