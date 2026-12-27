import test from 'node:test';
import assert from 'node:assert/strict';
import { createRewardCards } from '../src/reward-cards.js';

test('one click as the collection appears releases the map after the celebration', async t => {
  const win = new EventTarget();
  let removed = false, confirmed = 0;
  class Node extends EventTarget {
    classList = { add(){}, remove(){} };
    style = {};
    dataset = {};
    children = new Map();
    querySelector(key) {
      if (!this.children.has(key)) this.children.set(key, new Node());
      return this.children.get(key);
    }
    animate(){ return {finished: Promise.resolve()}; }
    replaceWith(){}
    remove(){ if (this.className === 'rc-layer') removed = true; }
    hasAttribute(){ return false; }
    setAttribute(){}
    removeAttribute(){}
    focus(){ if (this === layer.querySelector('.rc-take')) queueMicrotask(() => this.dispatchEvent(new Event('click'))); }
    append(...nodes){
      const ok = nodes.find(n => n.textContent === '멋져요!');
      if (ok) queueMicrotask(() => { confirmed++; ok.dispatchEvent(new Event('click')); });
    }
  }
  let layer;
  const root = new Node();
  const env = {
    HTMLElement: Node, matchMedia: () => ({matches: true}), requestAnimationFrame: queueMicrotask,
    addEventListener: win.addEventListener.bind(win), removeEventListener: win.removeEventListener.bind(win),
    document: { addEventListener(){}, body: new Node(), querySelectorAll: () => [],
      createElement: () => new Node() }
  };
  env.document.body.append = child => { layer = child; };
  const original = Object.getOwnPropertyDescriptors(globalThis);
  t.after(() => {
    for (const key of Object.keys(env)) {
      if (original[key]) Object.defineProperty(globalThis,key,original[key]);
      else delete globalThis[key];
    }
  });
  Object.assign(globalThis,env);
  const cards = createRewardCards({setName:'test',cards:[{}],theme:{},inertRoot:()=>root});
  let timer;
  try {
    await Promise.race([cards.reveal(0,null,[true]),new Promise((_,reject)=>{
      timer = setTimeout(() => reject(new Error('early confirmation was dropped')),1500);
    })]);
  } finally { clearTimeout(timer); }
  assert.equal(confirmed,1);
  assert.equal(removed,true);
  assert.equal(root.inert,false);
});
