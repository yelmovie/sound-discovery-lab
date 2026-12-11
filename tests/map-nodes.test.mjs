import test from 'node:test';
import assert from 'node:assert/strict';
import {worldMap,nearestRoad,canWalk} from '../src/map-world.js';
import {cableRoutes,treasureNodes,restNode,basePlace,mapStars,defeatedCount} from '../src/map-nodes.js';
import {freshState} from '../src/model.js';

test('signal cables follow painted roads from every facility and the meeting place to the core',()=>{
  const routes=cableRoutes(worldMap);assert.equal(routes.length,6);
  for(const route of routes){
    assert.ok(route.points.length>=2&&route.total>0);
    for(let i=1;i<route.points.length;i++)for(let k=0;k<=10;k++){const a=route.points[i-1],b=route.points[i];
      assert.ok(nearestRoad({x:a.x+(b.x-a.x)*k/10,y:a.y+(b.y-a.y)*k/10}).distance<.001);}
  }
});
test('sparkle and rest nodes stand on roads, away from doors; the base stands off every road',()=>{
  for(const id of [...treasureNodes,restNode]){const p=worldMap.nodes[id];assert.ok(canWalk(p),id);
    for(const door of worldMap.doors)assert.ok(Math.hypot(p.x-door.x,p.y-door.y)>60,`${id} near door ${door.stage}`);}
  const half=basePlace.width/2,h=basePlace.width*512/420/2;
  for(let x=basePlace.x-half;x<=basePlace.x+half;x+=8)for(let y=basePlace.y-h;y<=basePlace.y+h;y+=8)assert.ok(!canWalk({x,y}),`base covers road at ${x},${y}`);
});
// 2026-12-11: the map opens with the explorer at the meeting place, and on screens up to 16:9 the view then starts at
// 37.5% of the map height (.map-world is 1.6 screens tall). A sparkle on that line is cut by the screen top, under the header buttons.
test('no sparkle straddles the top edge of the opening view',()=>{
  const top=worldMap.height*(1-1/1.6);
  for(const id of treasureNodes){const y=worldMap.nodes[id].y;assert.ok(y+38<top||y-54>top+60,`${id} at y ${y}, view top ${top}`);}
});
test('stars and the base gauge come only from the existing record',()=>{
  const state=freshState();assert.deepEqual(mapStars(state,0),[false,false,false]);assert.equal(defeatedCount(state.mapHits),0);
  state.evidence={0:{},1:{},2:{},3:{}};state.mapHits={0:3,1:2};state.restoration={0:[0,1,2]};
  assert.equal(mapStars(state,0)[1],true);assert.equal(mapStars(state,0)[2],true);assert.equal(mapStars(state,1)[1],false);
  assert.equal(defeatedCount({0:3,1:3,2:3,3:3,4:3}),5);assert.equal(defeatedCount({0:2}),0);
});
