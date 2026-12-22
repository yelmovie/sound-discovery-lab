// Sound log for the QA runs (2026-12-22). Read-only: it only listens to what the page plays.
// audioTap(page,out,label) writes <out>/audio-log.jsonl (one row per event, wall-clock ms) and <out>/mix.webm (the mixed
// output: Web Audio plus the voice clips), so overlaps can be read from the log and levels measured from the recording.
// Rows: media-playing/pause/ended (voice clips, theme, films) · start/gain/end (effects, experiment sounds, tones)
//       state (theme level, voice line, experiment hold) whenever it changes. `step` is the QA step that was running.
// shortcut: the theme level in `state` is the bus gain the engine asked for, sampled every 100 ms, not a meter.
import {appendFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

function tap(){
  if(window.__qaTap)return;window.__qaTap=true;
  const send=(k,d={})=>{try{window.qaAudio({t:Date.now(),k,...d});}catch{}};
  const short=u=>String(u||'').split('?')[0].split('/').slice(-2).join('/'),round=(n,p=100)=>Math.round(n*p)/p;
  let ctx=null,dest=null,rec=null,queue=Promise.resolve();
  function record(stream){
    try{
      rec=new MediaRecorder(stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000});
      rec.ondataavailable=e=>{if(!e.data.size)return;queue=queue.then(async()=>{const b=new Uint8Array(await e.data.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));await window.qaAudioChunk(btoa(s));});};
      rec.start(3000);send('rec-start');
    }catch(e){send('rec-error',{text:String(e)});}
  }
  window.__qaAudioStop=()=>new Promise(done=>{if(!rec||rec.state==='inactive')return queue.then(done);rec.onstop=()=>queue.then(done);rec.stop();});
  // Voice clips, the theme and films.
  const routed=new WeakSet(),seen=new WeakMap(),play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){
    const name=short(this.currentSrc||this.src);
    if(!seen.has(this)){
      for(const e of ['playing','pause','ended'])this.addEventListener(e,()=>send('media-'+e,{src:seen.get(this),tag:this.tagName,vol:round(this.volume),muted:this.muted,at:round(this.currentTime),dur:round(this.duration||0)}));
      // A clip that plays straight to the speakers is copied into the recording.
      this.addEventListener('playing',()=>{try{if(ctx&&dest&&!routed.has(this)&&!this.__qaCopied){this.__qaCopied=true;ctx.createMediaStreamSource(this.captureStream()).connect(dest);}}catch(e){send('tap-error',{text:String(e)});}});
    }
    seen.set(this,name);return play.apply(this,arguments);
  };
  const route=AudioContext.prototype.createMediaElementSource;
  AudioContext.prototype.createMediaElementSource=function(element){routed.add(element);return route.apply(this,arguments);};
  // Everything that reaches the speakers through Web Audio also reaches the recorder.
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(target,...rest){
    if(target instanceof AudioDestinationNode&&typeof target.context.createMediaStreamDestination==='function'){
      const c=target.context;
      if(!c.__qaDest){c.__qaDest=c.createMediaStreamDestination();ctx=c;dest=c.__qaDest;record(dest.stream);}
      connect.call(this,c.__qaDest);
    }
    if(target instanceof GainNode)this.__qaGain=target;
    return connect.call(this,target,...rest);
  };
  // Names for decoded recordings: the address each one was fetched from.
  const urls=new WeakMap(),names=new WeakMap(),body=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
  Response.prototype.arrayBuffer=function(){const url=this.url;return body.call(this).then(b=>{urls.set(b,short(url));return b;});};
  BaseAudioContext.prototype.decodeAudioData=function(data,...rest){const url=urls.get(data),p=decode.call(this,data,...rest);return p?.then?p.then(b=>{names.set(b,url);return b;}):p;};
  let id=0;
  const hook=(proto,kind)=>{const start=proto.start;proto.start=function(when=0,...rest){
    const n=++id,delay=Math.max(0,(when||0)-this.context.currentTime);
    send('start',{id:n,kind,src:kind==='buf'?names.get(this.buffer)||`(made ${round(this.buffer?.duration||0)}s)`:`tone ${Math.round(this.frequency?.value||0)}Hz`,delay:Math.round(delay*1000),rate:kind==='buf'?round(this.playbackRate.value):1,dur:kind==='buf'?round(this.buffer?.duration||0):0});
    setTimeout(()=>send('gain',{id:n,g:this.__qaGain?round(this.__qaGain.gain.value,1000):null}),delay*1000+40);
    this.addEventListener('ended',()=>send('end',{id:n}));
    return start.call(this,when,...rest);};};
  hook(AudioBufferSourceNode.prototype,'buf');hook(AudioScheduledSourceNode.prototype,'tone');
  // The engine's own view: theme level, the voice line being read, and whether an experiment sound holds the floor.
  let app=null,last='';
  setInterval(async()=>{
    if(!app){if(!document.querySelector('#app [data-action]'))return;try{app=await import('/src/app.js');}catch{return;}}
    const s=app.sound;if(!s)return;
    const row={bgm:s.bgmBus?round(s.bgmBus.gain.value):null,track:s.track,scene:s.scene,voice:app.voice?.playing||null,quiet:s.quiet,hold:s.holdUntil>Date.now(),duck:s.duckUntil>Date.now(),held:Boolean(s.loudHeld)};
    const text=JSON.stringify(row);if(text!==last){last=text;send('state',row);}
  },100);
}

export async function audioTap(page,out,label=()=>''){
  const log=path.join(out,'audio-log.jsonl'),mix=path.join(out,'mix.webm');
  await writeFile(log,'');await writeFile(mix,'');
  let chain=Promise.resolve();
  await page.exposeFunction('qaAudio',row=>{chain=chain.then(()=>appendFile(log,JSON.stringify({...row,step:label()})+'\n'));});
  await page.exposeFunction('qaAudioChunk',chunk=>{chain=chain.then(()=>appendFile(mix,Buffer.from(chunk,'base64')));return chain;});
  await page.addInitScript(tap);
  /** Call before the page closes: flushes the recording. */
  return async()=>{await page.evaluate(()=>window.__qaAudioStop?.()).catch(()=>{});await chain;return {log,mix};};
}
