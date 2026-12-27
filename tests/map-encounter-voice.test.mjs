import test from 'node:test';
import assert from 'node:assert/strict';
import { mountMapEncounters } from '../src/map-encounters.js';

// A small stand-in DOM: enough for the encounter layer to mount, find the nearest villain and take a hit.
class El {
  constructor(doc){this.ownerDocument=doc;this.style={setProperty(){}};this.dataset={};this.hidden=false;this.textContent='';this.children=[];this.attrs={};
    this.classList={add(){},contains:()=>false};this.listeners={};this.clientWidth=800;this.clientHeight=600;this.isConnected=false;}
  append(...nodes){this.children.push(...nodes);}remove(){}after(){}
  setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  closest(){return null;}querySelector(){return null;}querySelectorAll(){return [];}contains(){return false;}
  getBoundingClientRect(){return {left:0,top:0,right:0,bottom:0,width:0,height:0};}focus(){}
}
function harness({width=800,height=600,calm=false,speaking}={}){
  const timers=[];let clock=1000;
  const view={performance:{now:()=>clock},setTimeout:(fn,ms)=>{timers.push({at:clock+ms,fn});return timers.length;},clearTimeout(){},addEventListener(){},HTMLElement:El};
  const doc={defaultView:view,hidden:false,head:new El(),activeElement:null,createElement(){return new El(doc);},createElementNS(){return new El(doc);},querySelector:()=>null,querySelectorAll:()=>[]};
  doc.head.ownerDocument=doc;
  const host=new El(doc),events=[];host.clientWidth=width;host.clientHeight=height;
  const advance=ms=>{clock+=ms;for(const t of timers.splice(0).sort((a,b)=>a.at-b.at)){if(t.at<=clock)t.fn();else timers.push(t);}};
  const map=mountMapEncounters({host,stages:[{id:'0',name:'연구소',x:100,y:100,lines:['도발!'],hit:['하나!','둘!'],finish:'퇴장!'}],art:{left:'a.png'},
    tone:kind=>events.push([clock,'sfx',kind]),reduced:()=>calm,voice:text=>{events.push([clock,'voice',text]);return speaking;}});
  const frame={hero:{x:110,y:100},ally:null,project:p=>({x:p.x,y:p.y}),scale:1};
  return {map,events,advance,frame,host,update:()=>map.update({...frame,now:clock}),attack:()=>{const find=el=>el.listeners?.click?el:el.children?.map(find).find(Boolean);find(host).listeners.click();}};
}

test('a hit or exit villain line starts about 300 ms after its fight cue; a taunt is not delayed',()=>{
  const h=harness();
  h.update();
  const taunt=h.events.find(e=>e[1]==='voice');assert.deepEqual(taunt.slice(1),['voice','도발!']);
  assert.ok(h.events.some(e=>e[1]==='sfx'&&e[2]==='appear'));
  for(let n=1;n<=3;n++){
    h.advance(3000);h.update();h.events.length=0;
    h.attack();
    assert.deepEqual(h.events.map(e=>e[2]),['swing'],'only the swing at the press');
    h.advance(110);
    assert.deepEqual(h.events.map(e=>e[2]),['swing',n===3?'finish':'hit'],'the strike lands before any voice');
    h.advance(190);
    const said=h.events.find(e=>e[1]==='voice');
    assert.ok(said,'the line follows');assert.equal(said[2],n===3?'퇴장!':['하나!','둘!'][n-1]);
    assert.ok(said[0]-h.events[0][0]>=300,'at least 300 ms after the swing');
  }
  h.advance(600);assert.ok(h.events.some(e=>e[2]==='exit'),'the exit cue still plays on the third hit');
  h.map.destroy();
});

function defeat(options){
  const h=harness(options);
  const layer=h.host.children[0],foe=layer.children.find(e=>e.className==='map-encounter-foe');
  const bubble=foe.children.find(e=>e.className==='map-encounter-say');
  h.update();
  for(let i=0;i<3;i++){h.advance(700);h.update();h.attack();}
  const step=ms=>{h.advance(ms);h.update();};
  return {...h,foe,bubble,step,style:layer.children[0].textContent};
}

for(const [width,height] of [[1280,800],[1024,768]])for(const calm of [false,true]){
  test(`the speaker stays with its last line at ${width}x${height}, reduced motion ${calm}`,()=>{
    let active=true;
    const h=defeat({width,height,calm,speaking:()=>active});
    for(const elapsed of [300,900,1700,1900]){
      h.step(elapsed);
      assert.equal(h.foe.hidden,false);
      assert.equal(h.foe.dataset.exited,'false');
      assert.equal(h.bubble.hidden,false);
      assert.equal(h.bubble.textContent,'퇴장!');
    }
    assert.match(h.style,/\[data-pose="exit"\]\[data-exited="true"\][^{}]*\{animation:map-encounter-exit/);
    active=false;h.step(130);assert.equal(h.bubble.hidden,false);
    h.step(100);assert.equal(h.bubble.hidden,true);
    if(!calm){assert.equal(h.foe.dataset.exited,'true');assert.equal(h.foe.hidden,false);h.step(610);}
    assert.equal(h.foe.hidden,true);h.map.destroy();
  });
}
test('muted farewell has a reading interval and a stalled voice cannot keep the card waiting forever',()=>{
  for(const speaking of [undefined,()=>true]){
    const h=defeat({speaking});
    h.step(300);h.step(1200);assert.equal(h.foe.dataset.exited,'false');
    h.step(1300);assert.equal(h.bubble.hidden,!speaking);
    h.step(speaking?5300:610);assert.equal(h.foe.hidden,true);h.map.destroy();
  }
});
