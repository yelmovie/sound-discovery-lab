// 2026-11-30 map upgrade (docs/MAP-UPGRADE-20261130.md): medallion nodes on the road, signal cables that carry sound
// waves to the sound core, the noise speakers' base with its sound-bar gauge, and three stars per place.
// Everything here is derived from the existing record (stageDone, mapHits, restoration); nothing new is saved.
// Pictures are GPT-made sprites (image/generated/map-nodes); code only places, lights and moves them.
import {stageDone} from './model.js';
import {mapVillainStages} from './map-villain-content.js';
import {findRoute,distance} from './map-world.js';

const HITS=3,ART='/image/generated/map-nodes/';
// Road points with a sparkle to pick up, the companions' rest stop, and where the base stands (world pixels, off the roads).
// 2026-12-11: the first sparkle moved from the northWest junction up the forest path; the junction lies on the top edge
// of the opening view, so its medallion was cut by the screen and sat under the home button.
export const treasureNodes=['forest','eastMid','westBottom'];
export const restNode='spawn';
export const basePlace={x:1530,y:528,width:200};
// Sprites painted on the map canvas (data.js lists every file of the folder for the build: mapNodeAssets).
const nodeSprites=['medal-0','medal-1','medal-2','medal-3','medal-4','medal-core','medal-villain','medal-treasure','medal-rest','badge-check','badge-lock','star','star-off','connector','sparkle'];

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
const seenStars=new WeakMap(),fallenShown=new WeakSet();
const ok=image=>Boolean(image?.complete&&image.naturalWidth>0);
const back=n=>{const c=1.70158,k=n-1;return 1+(c+1)*k*k*k+c*k*k;}; // overshoot, then settle

export function mountMapNodes({frame,page,world,state,done,walkTo,fx=()=>{},reduced=()=>false,quiet=()=>false,signal}){
  const doc=frame.ownerDocument,routes=cableRoutes(world),now=()=>performance.now();
  const art=Object.fromEntries(nodeSprites.map(name=>{const image=new Image();image.decoding='async';image.src=`${ART}${name}.webp`;return [name,image];}));
  // A locked medallion is the same picture without colour, made once.
  const greys=new Map();
  function grey(image){
    if(greys.has(image))return greys.get(image);
    const c=doc.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const x=c.getContext('2d');
    x.drawImage(image,0,0);x.globalCompositeOperation='saturation';x.fillStyle='#808080';x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='multiply';x.fillStyle='#b4bcc2';x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='destination-in';x.drawImage(image,0,0);greys.set(image,c);return c;
  }
  const place=(el,p)=>{el.style.left=`${p.x/world.width*100}%`;el.style.top=`${p.y/world.height*100}%`;};
  const nodes=[];
  function addNode(node,button){
    node.el=button;node.tapAt=-1e9;place(button,{x:node.p.x,y:node.p.y-22});nodes.push(node);
    button.addEventListener('click',()=>{node.tapAt=now();node.onTap?.(node);},{signal});return node;
  }
  function button(kind,label){
    const b=doc.createElement('button');b.type='button';b.className=`map-node map-node-${kind}`;b.dataset.node=kind;b.setAttribute('aria-label',label);frame.append(b);return b;
  }
  // Facility and core nodes: the app renders their buttons (data-action="travel"), this module draws and labels them.
  const stageNodes=[...frame.querySelectorAll('[data-node="stage"]')].map(b=>{
    const stage=Number(b.dataset.stage);
    return addNode({kind:'stage',stage,p:world.doors[stage],sprite:art[stage===5?'medal-core':`medal-${stage}`],size:66,locked:b.getAttribute('aria-disabled')==='true',pops:[0,0,0]},b);
  });
  const before=seenStars.get(state);
  function readStars(animate){
    const stars=Array.from({length:5},(_,i)=>mapStars(state,i)),last=seenStars.get(state)??before??stars,at=now()+(animate?0:700);
    for(const node of stageNodes){
      if(node.stage>4){node.done=Boolean(state.restored);node.el.setAttribute('aria-label',`${node.el.dataset.name}${node.locked?' · 잠김':''}`);continue;}
      node.stars=stars[node.stage];node.done=node.stars[0];
      node.stars.forEach((lit,k)=>{if(lit&&!last[node.stage][k])node.pops[k]=at+k*160;});
      const count=node.stars.filter(Boolean).length;node.el.dataset.stars=String(count);
      // Learning (star 1) is read apart from the two map-play stars, so a won fight never sounds like finished study.
      node.el.setAttribute('aria-label',`${node.el.dataset.name} · 학습 ${node.stars[0]?'복구 완료':'복구 전'} · 지도 놀이 별 ${count-node.stars[0]}개 / 2개${node.locked?' · 잠김':''}`);
    }
    seenStars.set(state,stars);
  }
  readStars(false);
  function pick(node){
    if(node.pickedAt)return;node.pickedAt=now();fx('treasure');
    node.el.disabled=true;node.el.remove();
  }
  for(const id of treasureNodes)addNode({kind:'treasure',p:world.nodes[id],sprite:art['medal-treasure'],size:52,onTap:node=>walkTo(node.p,()=>pick(node))},button('treasure','반짝이 줍기'));
  const bubble=doc.createElement('img');bubble.className='map-rest-bubble';bubble.alt='';bubble.hidden=true;bubble.src=`${ART}bubble-rest.webp`;frame.append(bubble);
  let cheerTimer=0;
  function cheer(node){if(quiet())return;place(bubble,{x:node.p.x,y:node.p.y-96});bubble.hidden=false;clearTimeout(cheerTimer);cheerTimer=setTimeout(()=>{bubble.hidden=true;},2400);}
  addNode({kind:'rest',p:world.nodes[restNode],sprite:art['medal-rest'],size:52,onTap:node=>walkTo(node.p,()=>cheer(node))},button('rest','쉼터에서 쉬기'));
  // A waiting noise speaker stands on its own medallion; tapping it walks next to it.
  const foes=mapVillainStages.filter((s,i)=>done[i]&&(state.mapHits?.[s.id]??0)<HITS).map(s=>
    ({id:s.id,node:addNode({kind:'villain',p:{x:s.x,y:s.y},sprite:art['medal-villain'],size:50,onTap:node=>walkTo(node.p,null,58)},button('villain','방해 스피커에게 가기'))}));

  // The base and its gauge: one bar and one crack per noise speaker driven off; all five topple it.
  const base=doc.createElement('div');base.className='map-base';base.setAttribute('aria-hidden','true');
  base.style.width=`${basePlace.width/world.width*100}%`;place(base,basePlace);
  // The tower stands inside the shield: the dome is painted behind it, and once more, faintly, as the glass in front.
  base.innerHTML=`<img class="map-base-dome" src="${ART}dome.webp" alt="" draggable="false"><img class="map-base-tower" src="/image/generated/map-noise-base.webp" alt="" draggable="false"><img class="map-base-ruins" src="${ART}base-ruins.webp" alt="" draggable="false"><img class="map-base-dome map-base-dome-front" src="${ART}dome.webp" alt="" draggable="false"><img class="map-base-dome map-base-dome-cracked" src="${ART}dome-cracked.webp" alt="" draggable="false"><img class="map-base-dust" src="${ART}dust.webp" alt="" draggable="false">`;
  frame.append(base);
  const gauge=doc.createElement('div');gauge.className='map-base-gauge';gauge.setAttribute('role','img');
  gauge.innerHTML=`<img class="map-gauge-plaque" src="${ART}gauge-plaque.webp" alt="" draggable="false"><span class="map-gauge-bars">${[1,2,3,4,5].map(n=>`<span class="map-gauge-bar" data-bar="${n-1}"><img class="on" src="${ART}bar-${n}.webp" alt=""><img class="off" src="${ART}bar-x-${n}.webp" alt=""><img class="puff" src="${ART}dust.webp" alt=""></span>`).join('')}</span><img class="map-gauge-check" src="${ART}badge-check.webp" alt="">`;
  page.append(gauge);
  function paintBase(animate){
    const down=defeatedCount(state.mapHits),fallen=down>=5,calm=reduced();
    gauge.querySelectorAll('[data-bar]').forEach((bar,i)=>{const broken=i>=5-down;if(animate&&!calm&&broken&&!bar.classList.contains('broken'))bar.classList.add('snap');bar.classList.toggle('broken',broken);});
    gauge.setAttribute('aria-label',`${fallen?'방해 스피커 본거지가 무너졌어':`방해 스피커 본거지 · 소리 막대 ${5-down}칸 남음`} · 지도 놀이 기록이야. 학습 증거와는 따로 세.`);
    gauge.classList.toggle('fallen',fallen);
    if(animate&&!calm&&base.dataset.cracks!==String(down)){base.classList.remove('struck');void base.offsetWidth;base.classList.add('struck');}
    base.dataset.cracks=String(down);
    if(fallen&&!base.classList.contains('fallen')){
      const live=animate&&!fallenShown.has(state)&&!calm;fallenShown.add(state);
      base.classList.add('fallen');if(live){base.classList.add('falling');fx('base-fall');}
    }
  }
  paintBase(false);

  // Called after the app saved a hit: the speaker leaves (~0.7 s), then its bar breaks and its star lights up.
  function sync(){
    setTimeout(()=>{
      if(signal.aborted)return;
      for(const foe of foes)if(state.mapHits?.[foe.id]===HITS&&!foe.node.gone){foe.node.gone=true;foe.node.el.remove();}
      paintBase(true);readStars(true);
    },reduced()?0:700);
  }
  // Per frame: walking onto a sparkle picks it up; walking onto the rest stop cheers (opening the map there does not).
  let started=false;
  function update(position){
    for(const node of nodes){
      if(node.gone||node.pickedAt)continue;
      const d=distance(position,node.p);
      if(d<30&&node.kind==='treasure'&&started)pick(node);
      if(node.kind==='rest'){if(d<30&&!node.arrived){node.arrived=true;if(started)cheer(node);}else if(d>60)node.arrived=false;}
    }
    started=true;
  }
  function sprite(c,image,x,y,width,scale=1,alpha=1){
    if(!image||!(image instanceof HTMLCanvasElement)&&!ok(image))return 0;
    const w=width*scale,h=w*(image.naturalHeight??image.height)/(image.naturalWidth??image.width);
    c.globalAlpha=alpha;c.drawImage(image,x-w/2,y-h,w,h);c.globalAlpha=1;return h;
  }
  function paintNode(c,t,node){
    if(!ok(node.sprite))return;
    const calm=reduced(),{x,y}=node.p,foot=y+12,age=t-node.tapAt;
    // Tap: the medallion dips, springs up and settles.
    let scale=!calm&&age<320?1-Math.sin(age/320*Math.PI*2)*.1*(1-age/320):1,lift=0,alpha=1;
    if(node.kind==='treasure'){
      if(node.pickedAt){const e=(t-node.pickedAt)/(calm?1:800);if(e>=1){node.gone=true;return;}
        // Picked up: hop, burst of sparkles, then the coin rises and fades.
        lift=e<.25?e/.25*26:26+(e-.25)*70;scale=e<.25?1+e:1.25-(e-.25)*.9;alpha=e<.45?1:1-(e-.45)/.55;
        sprite(c,art.sparkle,x,foot-18-lift,90,.6+e*.9,e<.2?e/.2:1-(e-.2)/.8);
      }else if(!calm)lift=Math.abs(Math.sin(t/520+x))*5;
    }
    const open=node.kind==='stage'?!node.locked&&!node.done:node.kind!=='villain'&&!node.pickedAt;
    if(open){ // a soft light under a node that can be visited now
      const pulse=calm?.5:.5+.5*Math.sin(t/430+x),glow=c.createRadialGradient(x,foot-node.size*.5,2,x,foot-node.size*.5,node.size*.95);
      glow.addColorStop(0,`rgba(255,240,170,${.5+.25*pulse})`);glow.addColorStop(1,'rgba(255,224,130,0)');c.fillStyle=glow;c.fillRect(x-node.size,foot-node.size*1.5,node.size*2,node.size*2);
    }
    const height=sprite(c,node.locked?grey(node.sprite):node.sprite,x,foot-lift,node.size,scale,alpha);
    if(node.kind!=='stage')return;
    if(node.locked)sprite(c,art['badge-lock'],x+node.size*.3,foot-height*.12,node.size*.44);
    else if(node.done)sprite(c,art['badge-check'],x+node.size*.3,foot-height*.12,node.size*.44);
    if(!node.stars)return;
    // Stars: pop out, flash, settle.
    node.stars.forEach((lit,k)=>{
      const sx=x+(k-1)*20,sy=foot+21,e=node.pops[k]?(t-node.pops[k])/520:1;
      if(!lit||e<0){sprite(c,art['star-off'],sx,sy,18);return;}
      if(e<1&&!calm){sprite(c,art.sparkle,sx,sy+12,44,.5+e,1-e);sprite(c,art.star,sx,sy+(1-back(e))*4,18,Math.max(.1,back(e)));}
      else sprite(c,art.star,sx,sy,18);
    });
  }
  // Characters and nodes are painted back to front together, so a walker passes in front of or behind a medallion.
  // A walker standing on a node is drawn in front of it.
  const actors=()=>nodes.filter(node=>!node.gone).map(node=>({p:{x:node.p.x,y:node.p.y-6},draw:(c,t)=>paintNode(c,t,node)}));

  // Signal cables: the wire and its brass junctions are painted once; sound-wave pulses travel on top.
  const wires=doc.createElement('canvas');wires.width=world.width;wires.height=world.height;let wired=false;
  art.connector.addEventListener('load',()=>{wired=false;},{signal});
  const cableState=route=>{const lit=route.stage===null||done[route.stage];return {lit,open:lit||!stageNodes.find(node=>node.stage===route.stage)?.locked};};
  const junction=p=>(world.adjacency[Object.keys(world.nodes).find(id=>world.nodes[id].x===p.x&&world.nodes[id].y===p.y)]?.length??0)>2;
  function bakeWires(){
    wired=true;const c=wires.getContext('2d');c.clearRect(0,0,wires.width,wires.height);c.lineCap=c.lineJoin='round';
    const joints=new Map();
    for(const route of routes){
      if(route.points.length<2)continue;const {lit,open}=cableState(route);
      c.beginPath();route.points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));
      c.setLineDash([]);c.globalAlpha=1;if(open){c.strokeStyle='rgba(18,38,52,.3)';c.lineWidth=8;c.stroke();}
      if(open){c.strokeStyle=lit?'rgba(120,236,255,.35)':'rgba(190,231,238,.2)';c.lineWidth=14;c.stroke();}
      c.setLineDash(open?[]:[3,13]);c.strokeStyle=lit?'#8af6ff':open?'#cfeef3':'#eef4f2';c.lineWidth=lit?4.5:open?3.5:3;c.globalAlpha=lit?1:open?.8:.5;c.stroke();
      if(open){c.strokeStyle='#ffffff';c.lineWidth=1.4;c.globalAlpha=lit?.9:.5;c.stroke();}
      // A brass junction wherever the cable meets another road.
      if(open)for(const p of route.points.slice(1,-1))if(junction(p))joints.set(`${p.x},${p.y}`,p);
    }
    c.setLineDash([]);c.globalAlpha=1;
    for(const p of joints.values())sprite(c,art.connector,p.x,p.y+11,22);
  }
  function paintCables(c,t){
    if(!wired)bakeWires();
    c.drawImage(wires,0,0);
    const calm=reduced();
    for(const route of routes){
      const {lit,open}=cableState(route);if(!open||route.points.length<2)continue;
      const count=Math.max(1,Math.round(route.total/(lit?230:420))),speed=lit?150:70,width=lit?46:36;
      for(let k=0;k<count;k++){
        const head=calm?(k+.5)/count*route.total:((t/1000*speed)+k*route.total/count)%route.total,at=along(route,head);
        // Fade in at the facility and out at the core so pulses do not pop.
        const edge=Math.min(1,head/40,(route.total-head)/40);
        c.save();c.translate(at.x,at.y);c.rotate(Math.atan2(at.dy,at.dx));c.globalAlpha=(lit?1:.55)*Math.max(0,edge);
        // 2026-12-24: a round ripple, small at both ends (the old picture was a jagged line that read as a graph).
        c.beginPath();for(let x=-width/2;x<=width/2;x++)c.lineTo(x,Math.sin(x/width*Math.PI*4)*Math.cos(x/width*Math.PI)*6);
        c.lineJoin=c.lineCap='round';c.strokeStyle='#1f9fc4';c.lineWidth=5.5;c.stroke();c.strokeStyle='#e9fdff';c.lineWidth=2.6;c.stroke();c.restore();
      }
    }
  }
  return {update,paintCables,actors,sync,destroy(){clearTimeout(cheerTimer);for(const node of nodes)if(node.kind!=='stage')node.el.remove();bubble.remove();base.remove();gauge.remove();}};
}
