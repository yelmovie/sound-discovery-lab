// 2026-11-30 map upgrade (docs/MAP-UPGRADE-20261130.md): round nodes on the road, signal cables that carry sound
// waves to the sound core, the noise speakers' base with its five-bar gauge, and three stars per place.
// Everything here is derived from the existing record (stageDone, mapHits, restoration); nothing new is saved.
import {stageDone} from './model.js';
import {mapVillainStages} from './map-villain-content.js';
import {findRoute,distance} from './map-world.js';

const HITS=3;
// Junctions with a sparkle to pick up, the companions' rest stop, and where the base stands (world pixels, off the roads).
export const treasureNodes=['northWest','eastMid','westBottom'];
export const restNode='spawn';
export const basePlace={x:1566,y:528,width:196};

// Star 1: the place's lessons are done. Star 2: its noise speaker was driven off (also its card). Star 3: its
// three-note celebration signal on the map was played.
export function mapStars(state,stage){
  return [stageDone(state,stage),state.mapHits?.[String(stage)]===HITS,(state.restoration?.[stage]?.length??0)>=3];
}
export const defeatedCount=hits=>mapVillainStages.filter(s=>hits?.[s.id]===HITS).length;

// Cables run along the painted roads from each facility and from the meeting place to the sound core.
export function cableRoutes(world){
  const core=world.doors[5];
  return [...world.doors.slice(0,5).map(door=>({stage:door.stage,points:findRoute(door,core,world)})),{stage:null,points:findRoute(world.spawn,core,world)}]
    .map(route=>{const lengths=route.points.slice(1).map((p,i)=>distance(route.points[i],p));return {...route,lengths,total:lengths.reduce((a,b)=>a+b,0)};});
}
function along(route,offset){
  let left=Math.max(0,Math.min(route.total,offset));
  for(let i=0;i<route.lengths.length;i++){
    if(left<=route.lengths[i]||i===route.lengths.length-1){const a=route.points[i],b=route.points[i+1],n=route.lengths[i]?left/route.lengths[i]:0;
      return {x:a.x+(b.x-a.x)*n,y:a.y+(b.y-a.y)*n,dx:(b.x-a.x)/(route.lengths[i]||1),dy:(b.y-a.y)/(route.lengths[i]||1)};}
    left-=route.lengths[i];
  }
  return {...route.points.at(-1),dx:1,dy:0};
}

const svg=(d,extra='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"${extra}><path d="${d}"/></svg>`;
const ICON={
  villain:'M7 4h10v16H7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M17 14h3v3h-2',
  treasure:'M12 2l2.4 6.2L21 9l-5 4.4L17.5 20 12 16.6 6.5 20 8 13.4 3 9l6.6-.8z',
  rest:'M9 17V5l10-2v12M9 17a3 3 0 1 1-3-3 3 3 0 0 1 3 3m10-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3',
};
// Five rising volume bars. A bar breaks (cracks, greys) for each noise speaker driven off.
const BAR=[[2,18],[8,14],[14,10],[20,6],[26,2]];
const CRACKS=['M44 30l8 10-5 8 9 9','M70 22l-6 12 7 6-4 11','M30 52l10-3 4 9 10-2','M80 46l-9 6 2 10-8 6','M52 14l3 12-7 6 6 10'];
const seenStars=new WeakMap();
let fallenShown=new WeakSet();

export function mountMapNodes({frame,page,world,state,done,walkTo,fx=()=>{},reduced=()=>false,signal}){
  const doc=frame.ownerDocument,routes=cableRoutes(world);
  const place=(el,p)=>{el.style.left=`${p.x/world.width*100}%`;el.style.top=`${p.y/world.height*100}%`;};
  const stageButtons=[...frame.querySelectorAll('[data-node="stage"]')];
  for(const b of stageButtons){const stage=Number(b.dataset.stage);place(b,world.doors[stage]);}
  // Stars sit under each facility node; a star that was not lit on the last visit pops in.
  const before=seenStars.get(state);
  function paintStars(){
    const now=Array.from({length:5},(_,i)=>mapStars(state,i)),last=seenStars.get(state)??before??now;
    for(const b of stageButtons){
      const i=Number(b.dataset.stage);if(i>4)continue;
      let row=b.querySelector('.map-node-stars');if(!row){row=doc.createElement('span');row.className='map-node-stars';b.append(row);}
      row.innerHTML=now[i].map((lit,k)=>`<i class="${lit?'lit':''}${lit&&!last[i][k]?' pop':''}">${svg(ICON.treasure)}</i>`).join('');
      const count=now[i].filter(Boolean).length;b.dataset.stars=String(count);
      b.setAttribute('aria-label',`${b.dataset.name} · 별 ${count}개 / 3개`);
    }
    seenStars.set(state,now);
  }
  paintStars();

  const nodes=[];
  function addNode(kind,p,label,onTap){
    const b=doc.createElement('button');b.type='button';b.className=`map-node map-node-${kind}`;b.dataset.node=kind;
    b.setAttribute('aria-label',label);b.innerHTML=`<span class="map-node-disc">${svg(ICON[kind])}</span>`;place(b,p);frame.append(b);
    b.addEventListener('click',()=>onTap(node),{signal});
    const node={kind,p,el:b,label,near:false};nodes.push(node);return node;
  }
  const picked=new Set();
  function pick(node){
    if(picked.has(node))return;picked.add(node);fx('treasure');
    node.el.classList.add('picked');node.el.disabled=true;node.el.setAttribute('aria-label','반짝이를 주웠어');
    setTimeout(()=>node.el.remove(),reduced()?0:700);
  }
  for(const id of treasureNodes)addNode('treasure',world.nodes[id],'반짝이 줍기',node=>walkTo(node.p,()=>pick(node)));
  const rest=addNode('rest',world.nodes[restNode],'쉼터에서 쉬기',node=>walkTo(node.p,()=>cheer(node)));
  const bubble=doc.createElement('span');bubble.className='map-rest-bubble';bubble.setAttribute('aria-hidden','true');bubble.hidden=true;
  bubble.innerHTML=svg(ICON.rest)+svg('M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z');frame.append(bubble);
  let cheerTimer=0;
  function cheer(node){place(bubble,{x:node.p.x,y:node.p.y-100});bubble.hidden=false;clearTimeout(cheerTimer);cheerTimer=setTimeout(()=>{bubble.hidden=true;},2200);}
  const foes=mapVillainStages.filter((s,i)=>done[i]&&(state.mapHits?.[s.id]??0)<HITS).map(s=>
    ({id:s.id,node:addNode('villain',s,`방해 스피커에게 가기`,node=>walkTo(node.p))}));

  // The base and its gauge: one bar and one crack per noise speaker driven off; all five topple it.
  const base=doc.createElement('div');base.className='map-base';base.setAttribute('aria-hidden','true');
  base.style.width=`${basePlace.width/world.width*100}%`;place(base,basePlace);
  base.innerHTML=`<span class="map-base-shield"></span><img src="/image/generated/map-noise-base.webp" alt="" draggable="false"><svg class="map-base-cracks" viewBox="0 0 100 70">${CRACKS.map(d=>`<path d="${d}"/>`).join('')}</svg><span class="map-base-dust"></span>`;
  frame.append(base);
  const gauge=doc.createElement('div');gauge.className='map-base-gauge';gauge.setAttribute('role','img');
  gauge.innerHTML=`<span class="map-base-icon">${svg(ICON.villain)}</span><svg class="map-base-bars" viewBox="0 0 32 26">${BAR.map(([x,y],i)=>`<rect data-bar="${i}" x="${x}" y="${y}" width="5" height="${26-y}" rx="1.4"/>`).join('')}</svg>`;
  page.append(gauge);
  function paintBase(animate){
    const down=defeatedCount(state.mapHits),fallen=down>=5;
    gauge.querySelectorAll('[data-bar]').forEach((bar,i)=>{const broken=i>=5-down;bar.classList.toggle('broken',broken);if(animate&&broken&&!bar.dataset.broken)bar.classList.add('snap');bar.dataset.broken=broken?'1':'';});
    gauge.setAttribute('aria-label',fallen?'방해 스피커 본거지가 무너졌어':`방해 스피커 본거지 · 소리 막대 ${5-down}칸 남음`);
    gauge.classList.toggle('fallen',fallen);
    base.querySelectorAll('.map-base-cracks path').forEach((p,i)=>p.classList.toggle('on',i<down));
    base.dataset.cracks=String(down);
    if(fallen&&!base.classList.contains('fallen')){
      const live=animate&&!fallenShown.has(state)&&!reduced();fallenShown.add(state);
      base.classList.add('fallen');if(live){base.classList.add('falling');fx('base-fall');}
    }
  }
  paintBase(false);

  // Called after the app saved a hit: the speaker leaves (~0.7 s), then its bar breaks and its star lights up.
  function sync(){
    setTimeout(()=>{
      if(signal.aborted)return;
      for(const foe of foes)if(state.mapHits?.[foe.id]===HITS&&foe.node.el.isConnected)foe.node.el.remove();
      paintBase(true);paintStars();
    },reduced()?0:700);
  }
  // Per frame: nodes under the walker fade so the characters stay visible, and walking onto a node uses it.
  let started=false;
  function update(position){
    for(const node of nodes){
      if(!node.el.isConnected)continue;
      const d=distance(position,node.p),near=d<48;
      if(near!==node.near){node.near=near;node.el.classList.toggle('is-here',near);}
      if(d<30&&node.kind==='treasure'&&started)pick(node);
      if(node.kind==='rest'){if(d<30&&!node.arrived){node.arrived=true;if(started)cheer(node);}else if(d>60)node.arrived=false;}
    }
    started=true;
  }
  // Signal cables on the canvas: a lit cable carries sound waves to the core, an open one a faint pulse,
  // a locked one stays a grey dashed wire.
  function paintCables(c,t){
    const calm=reduced();
    for(const route of routes){
      if(route.points.length<2)continue;
      const lit=route.stage===null||done[route.stage],open=route.stage===null||lit||frame.querySelector(`[data-node="stage"][data-stage="${route.stage}"]:not([aria-disabled="true"])`);
      c.save();c.lineCap=c.lineJoin='round';
      c.beginPath();route.points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));
      c.strokeStyle='rgba(16,35,48,.42)';c.lineWidth=9;c.stroke();
      c.setLineDash(open?[]:[10,10]);c.strokeStyle=lit?'#7ff3ff':open?'#bfe7ee':'#8b98a1';c.lineWidth=lit?4:3;c.globalAlpha=lit?.95:open?.7:.55;c.stroke();
      c.setLineDash([]);c.globalAlpha=1;
      if(open){
        const count=Math.max(2,Math.round(route.total/220)),speed=lit?150:70;
        for(let k=0;k<count;k++){
          const head=calm?(k+.5)/count*route.total:((t/1000*speed)+k*route.total/count)%route.total;
          c.beginPath();
          for(let s=0;s<=16;s++){const at=along(route,head-30+s*3.75),wave=Math.sin(s/16*Math.PI*4)*Math.sin(s/16*Math.PI)*(lit?8:5);c.lineTo(at.x-at.dy*wave,at.y+at.dx*wave);}
          c.strokeStyle=lit?'#ffffff':'#e9fbff';c.lineWidth=lit?3:2;c.globalAlpha=lit?.95:.6;c.stroke();c.globalAlpha=1;
        }
      }
      c.restore();
    }
  }
  return {update,paintCables,sync,destroy(){clearTimeout(cheerTimer);for(const node of nodes)node.el.remove();bubble.remove();base.remove();gauge.remove();}};
}
