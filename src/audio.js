import { interfaceSounds, backgroundMusic } from './data.js';
import { instrumentSamples } from './samples.js';
// Suno tracks (references/suno): the main theme loops everywhere; the finale plays once on the ending/certificate
// and while the map finale dialog is open.
const finaleScenes=new Set(['result']);
const effectKinds=new Set(['ui','success','feedback']);
// Map villain fight cues keep playing under a voice line (villain, Pio or a reader): a voice never mutes or drops them.
// Achievement-card cues are not in this list.
// Completion chimes that a following voice line waits out instead of cutting.
const ringOut=new Set(['success','badge']);
export const combatCues=new Set(['swing','hit1','hit2','finish','exit','victory','appear','bump']);
const bounded=(value,min,max,fallback)=>Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;

// Experiment sounds from this level up count as loud: a drum struck 세게 (1), the noise scenes (.85), the dragged chair (.7).
export const LOUD_LEVEL=.7;
export class SoundEngine {
  constructor(){
    this.context=null;this.nodes=[];this.generation=0;this.effectGeneration=0;this.combatGeneration=0;this.muted=false;this.onStatus=()=>{};
    // 2026-12-22: the first loud experiment sound of a sitting waits until the learner has set the device volume. onLoud shows
    // the note; answerLoud() then plays the held sound. Without onLoud nothing is held. While the note is open (loudHeld)
    // voice lines and the answer chime wait, so the coach never describes a sound that has not played yet and a line
    // that is speaking can never swallow the held sound.
    this.volumeChecked=false;this.onLoud=null;this.loudHeld=false;
    this.bgm=true;this.sfx=true;this.experiments=true;this.lastExperiment=null;this.bgmVolume=.55;this.sfxVolume=1;this.scene='home';
    this.music=new Map();this.track='main';this.mapFinale=false;this.finaleDone=false;this.holdUntil=0;this.holdTimer=null;this.duckUntil=0;this.duckTimer=null;
    this.quiet=false;this.unlocked=false;this.needsGesture=false;this.destroyed=false;this.bgmBus=null;this.mediaRoutes=new WeakMap();this.mediaRamp=0;
    this.buffers=new Map();this.layers=new Set();this.chimes=new Set();this.chimeUntil=0;this.stepTurn=0;this.stepNode=null;this.effectClock=0;this.effectClocks=new Map();this.effectRequest=0;this.effectNode=null;
    this.visibilityHandler=()=>{
      if(typeof document!=='undefined'&&document.hidden){
        this.needsGesture=true;this.stop();this.stopLayers();this.stopBgm();
        if(this.context?.state==='running')this.context.suspend().catch(()=>{});
      }
    };
    if(typeof document!=='undefined')document.addEventListener('visibilitychange',this.visibilityHandler);
  }
  configure(settings={}){
    const wasMuted=this.muted,wasSfx=this.sfx,wasExperiments=this.experiments;
    for(const key of ['muted','bgm','sfx','experiments'])if(typeof settings[key]==='boolean')this[key]=settings[key];
    if(Number.isFinite(settings.bgmVolume))this.bgmVolume=bounded(settings.bgmVolume,0,1,.55);
    // Effects volume (settings 0-100 %, default 100 % = the levels before it existed) scales interface, fight, reward
    // and footstep cues only. Experiment sounds keep their own levels: their loudness is what the learner compares.
    if(Number.isFinite(settings.sfxVolume))this.sfxVolume=bounded(settings.sfxVolume,0,1,1);
    if(this.muted!==wasMuted){this.stop();this.stopLayers();}
    else {
      if(wasSfx&&!this.sfx){this.stop({keepExperiments:true});this.stopLayers();}
      if(wasExperiments&&!this.experiments)this.stop({keepEffects:true});
    }
    this.syncBgm();
  }
  setQuiet(value){this.quiet=Boolean(value);if(this.quiet)this.stop({keepCombat:true});this.syncBgm();}
  setMuted(value){this.configure({muted:Boolean(value)});}
  setScene(scene){this.scene=scene;this.syncBgm();}
  // The map finale music never plays over a victory jingle. The card set's full-set jingle is the celebration of the
  // last villain: it rings on to its end and the finale music rises from silence over about 1.2 s under it.
  setMapFinale(open){
    this.mapFinale=Boolean(open);
    const jingle=this.mapFinale&&this.effectNode?.effect==='card-complete';
    if(this.mapFinale&&!jingle)this.fadeEffect();
    if(jingle&&this.bgmBus&&this.context){const t=this.context.currentTime;this.bgmBus.gain.cancelScheduledValues?.(t);this.bgmBus.gain.setValueAtTime(0,t);}
    this.syncBgm(jingle?.4:.08);
  }
  async unlock(){
    if(this.destroyed||typeof document!=='undefined'&&document.hidden)return false;
    this.unlocked=true;this.needsGesture=false;
    if(this.muted)return false;
    const ready=await this.ready();if(ready)this.syncBgm();return ready;
  }
  // keepCombat: a voice starting stops experiment and interface sounds but lets map fight cues ring on.
  stop({keepCombat=false,keepExperiments=false,keepEffects=false}={}){
    if(!keepExperiments)this.generation++;if(!keepEffects)this.effectGeneration++;if(!keepCombat&&!keepEffects)this.combatGeneration++;
    if(!keepExperiments&&this.holdUntil){this.holdUntil=0;clearTimeout(this.holdTimer);this.holdTimer=null;this.syncBgm();}
    const kept=this.nodes.filter(entry=>entry.effect?(keepEffects||keepCombat&&combatCues.has(entry.effect)):keepExperiments);
    for(const entry of this.nodes)if(!kept.includes(entry))this.disconnect(entry);
    this.nodes=kept;if(!kept.includes(this.effectNode))this.effectNode=null;
    this.onStatus(this.muted||!this.experiments?'실험 소리 꺼짐 · 떨림을 눈으로 관찰해 봐':'소리 준비됨');
  }
  disconnect({source,gain}){
    source.onended=null;
    try{source.stop();}catch{}
    try{source.disconnect();gain.disconnect();}catch{}
  }
  async ready(combat=false){
    if(this.destroyed||this.quiet&&!combat||this.muted||this.needsGesture||typeof document!=='undefined'&&document.hidden)return false;
    // Before the first tap or key the browser refuses audio: nothing is tried, so no refused or stale cue plays later.
    if(globalThis.navigator?.userActivation?.hasBeenActive===false)return false;
    try{
      if(!this.context){const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;this.context=new Audio();}
      if(this.context.state==='suspended')await this.context.resume();
      if(this.destroyed||this.quiet&&!combat||this.muted||this.needsGesture||typeof document!=='undefined'&&document.hidden)return false;
      if(this.context.state!=='running')throw Error('Audio unavailable');
      return true;
    }catch{this.onStatus('소리를 시작하지 못했어 · 기기의 소리 설정을 확인해 줘');return false;}
  }
  tone({frequency=440,level=.4,duration=1.1,kind='ruler',delay=0}={}){
    const isEffect=effectKinds.has(kind);
    if(!this.context||this.context.state!=='running'||this.quiet||this.muted||(isEffect?!this.sfx:!this.experiments)||this.needsGesture||this.destroyed)return;
    const c=this.context,start=c.currentTime+bounded(delay,0,30,0),length=bounded(duration,.04,15,1.1);
    const osc=c.createOscillator(),gain=c.createGain();osc.type=kind==='rubber'?'triangle':'sine';
    const pitch=bounded(frequency,40,10000,440);osc.frequency.setValueAtTime(pitch,start);
    if(kind==='drum')osc.frequency.exponentialRampToValueAtTime(pitch*.58,start+.22);
    const peak=Math.max(.001,bounded(level,0,1,.4)*(effectKinds.has(kind)?.025*this.sfxVolume:.23));
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(peak,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(gain);gain.connect(c.destination);osc.start(start);osc.stop(start+length+.03);
    const entry={source:osc,gain,...(isEffect?{effect:kind}:{})};this.nodes.push(entry);
    osc.onended=()=>{
      osc.disconnect();gain.disconnect();this.nodes=this.nodes.filter(n=>n!==entry);
      if(!this.nodes.length)this.onStatus(this.muted||!this.experiments?'실험 소리 꺼짐':'재생 끝');
    };
    if(kind==='drum'){
      const count=Math.floor(c.sampleRate*.12),buffer=c.createBuffer(1,count,c.sampleRate),samples=buffer.getChannelData(0);
      for(let i=0;i<count;i++)samples[i]=(Math.random()*2-1)*(1-i/count);
      const noise=c.createBufferSource(),ng=c.createGain();noise.buffer=buffer;ng.gain.value=peak*.18;
      noise.connect(ng);ng.connect(c.destination);noise.start(start);
      const ne={source:noise,gain:ng};this.nodes.push(ne);noise.onended=()=>{noise.disconnect();ng.disconnect();this.nodes=this.nodes.filter(n=>n!==ne);};
    }
  }
  async play(options={}){
    this.lastExperiment={sequence:false,notes:[{...options}]};
    if(!this.experiments||this.muted){this.onStatus('실험 소리 꺼짐 · 그림과 글로 관찰해 봐');return;}
    if(this.holdLoud([options]))return;
    this.stop();const generation=this.generation;
    if(!await this.ready()||generation!==this.generation)return;
    try{
      const sample=await this.loadInstrument(options.kind||'ruler');
      if(generation!==this.generation||this.quiet||this.muted||!this.experiments||this.needsGesture||this.destroyed)return;
      this.holdBgm((options.duration??1.1)+.3);
      if(!this.recordedTone(options,sample))this.tone(options);
      this.onStatus(sample?'소리 재생 중':'녹음 대신 비교용 소리로 재생 중');
    }catch{if(generation===this.generation){this.stop();this.onStatus('소리를 재생하지 못했어');}}
  }
  async sequence(notes){
    const sequence=notes.slice(0,32).map(note=>({...note}));
    this.lastExperiment={sequence:true,notes:sequence};
    if(!this.experiments||this.muted){this.onStatus('실험 소리 꺼짐 · 그림과 글로 관찰해 봐');return;}
    if(this.holdLoud(sequence))return;
    this.stop();const generation=this.generation;
    if(!await this.ready()||generation!==this.generation)return;
    try{
      const samples=await Promise.all(sequence.map(note=>this.loadInstrument(note.kind||'ruler')));
      if(generation!==this.generation||this.quiet||this.muted||!this.experiments||this.needsGesture||this.destroyed)return;
      this.holdBgm(Math.max(0,sequence.length-1)*.62+.8);
      sequence.forEach((note,i)=>{const options={...note,delay:i*.62,duration:.5};if(!this.recordedTone(options,samples[i]))this.tone(options);});
      this.onStatus(samples.every(Boolean)?'신호 재생 중':'녹음 대신 비교용 소리로 재생 중');
    }catch{if(generation===this.generation){this.stop();this.onStatus('소리를 재생하지 못했어');}}
  }
  holdLoud(notes){
    if(this.volumeChecked||!this.onLoud||!notes.some(note=>(note.level??.4)>=LOUD_LEVEL))return false;
    this.loudHeld=true;this.onLoud();return true;
  }
  // The note was answered: ok plays the held sound first, then lets the waiting voice line and chime go on.
  async answerLoud(ok){
    if(ok){this.volumeChecked=true;await this.replay();}
    this.loudHeld=false;
  }
  replay(){
    const last=this.lastExperiment;if(!last)return false;
    return last.sequence?this.sequence(last.notes):this.play(last.notes[0]);
  }
  async loadInstrument(kind){
    const spec=instrumentSamples[kind];
    if(!spec||typeof this.context?.decodeAudioData!=='function')return null;
    const key=`instrument:${spec.src}`;
    try{
      if(!this.buffers.has(key))this.buffers.set(key,fetch(spec.src).then(r=>{if(!r.ok)throw Error('Sample unavailable');return r.arrayBuffer();}).then(data=>this.context.decodeAudioData(data)));
      return {spec,buffer:await this.buffers.get(key)};
    }catch{this.buffers.delete(key);return null;}
  }
  recordedTone({frequency=440,level=.4,duration=1.1,delay=0}={},sample){
    if(!sample?.buffer||!Number.isFinite(sample.buffer.duration))return false;
    if(this.context?.state!=='running'||this.quiet||this.muted||!this.experiments||this.needsGesture||this.destroyed)return false;
    const c=this.context,rate=sample.spec.pitch?bounded(frequency/sample.spec.reference,.25,4,1):1;
    // spec.start skips a recording's quiet lead-in; spec.rateLevel (ruler) raises faster plays by √rate so a shorter
    // ruler is not quieter only because the sped-up recording is shorter.
    const offset=Math.min(sample.spec.start??0,sample.buffer.duration*.9);
    const length=Math.min(bounded(duration,.04,15,1.1),(sample.buffer.duration-offset)/rate),start=c.currentTime+bounded(delay,0,30,0);
    const source=c.createBufferSource(),gain=c.createGain(),peak=bounded(level,0,1,.4)*.6*(sample.spec.gain??1)*(sample.spec.rateLevel?Math.sqrt(rate):1);
    source.buffer=sample.buffer;source.playbackRate.setValueAtTime(rate,start);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(peak,start+.004);
    gain.gain.setValueAtTime(peak,start+Math.max(.005,length-.025));gain.gain.linearRampToValueAtTime(0,start+length);
    source.connect(gain);gain.connect(c.destination);source.start(start,offset);source.stop(start+length+.02);
    const entry={source,gain};this.nodes.push(entry);
    source.onended=()=>{source.disconnect();gain.disconnect();this.nodes=this.nodes.filter(n=>n!==entry);if(!this.nodes.length)this.onStatus('재생 끝');};
    return true;
  }
  // One effect voice at a time: a new cue fades the previous one out. The same cue waits 90 ms before repeating.
  // polite cues skip while an experiment sound is playing so they never mix into a comparison.
  async effect(name='tap',{polite=false}={}){
    const cue=interfaceSounds[name],now=Date.now();
    if(!this.sfx||!cue||polite&&now<this.holdUntil||name!=='badge'&&(now-(this.effectClocks.get(name)??-Infinity)<90||now-this.effectClock<40))return;
    this.effectClock=now;this.effectClocks.set(name,now);const combat=combatCues.has(name),clock=()=>combat?this.combatGeneration:this.effectGeneration;
    const generation=clock(),request=++this.effectRequest;
    if(!await this.ready(combat)||generation!==clock())return;
    try{
      if(!this.buffers.has(cue.src))this.buffers.set(cue.src,fetch(`/${cue.src}`).then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer();}).then(b=>this.context.decodeAudioData(b)));
      const buffer=await this.buffers.get(cue.src);
      if(generation!==clock()||request!==this.effectRequest||this.quiet&&!combat||!this.sfx||this.muted||this.needsGesture||this.destroyed)return;
      this.fadeEffect();
      const c=this.context,source=c.createBufferSource(),gain=c.createGain(),rate=cue.rate??1,start=c.currentTime;
      source.buffer=buffer;source.playbackRate.value=rate;source.playbackRate.setValueAtTime(rate,start);const level=(cue.gain??.16)*this.sfxVolume;gain.gain.setValueAtTime(level,start);
      source.connect(gain);gain.connect(c.destination);
      const entry={source,gain,effect:name};this.nodes.push(entry);this.effectNode=entry;
      // Completion chimes ring to their end: a voice line that follows waits for them (voiceWait).
      if(ringOut.has(name))this.chimeUntil=Math.max(this.chimeUntil,Date.now()+Math.min(2000,(Number.isFinite(buffer?.duration)?buffer.duration/rate:1)*1000));
      source.onended=()=>{source.disconnect();gain.disconnect();this.nodes=this.nodes.filter(n=>n!==entry);if(this.effectNode===entry)this.effectNode=null;};source.start(start);
      this.duckBgm(Math.min(cue.max??4,Number.isFinite(buffer?.duration)?buffer.duration/rate:.4,4));
      // A stop can only be scheduled after start, so the fade for long cues comes last.
      if(cue.max&&Number.isFinite(buffer?.duration)&&buffer.duration/rate>cue.max){gain.gain.setValueAtTime(level,start+cue.max-.12);gain.gain.linearRampToValueAtTime(0,start+cue.max);source.stop(start+cue.max+.02);}
    }catch{if(generation===clock())this.tone({frequency:name==='success'?660:480,kind:'ui',level:.4,duration:.12});}
  }
  sample(src){
    if(!this.buffers.has(src))this.buffers.set(src,fetch(`/${src}`).then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer();}).then(b=>this.context.decodeAudioData(b)));
    return this.buffers.get(src);
  }
  // Layered cues (the map's unlock sound and footsteps) play beside the one effect voice: they never fade it and
  // are never faded by it, a voice or a new screen. Only the sound switches, a hidden tab or destroy stop them.
  async layer(name,{delay=0,rate=1,level=1,replace=null}={}){
    const cue=interfaceSounds[name];
    if(!cue||!this.sfx||!await this.ready(true))return null;
    try{
      const buffer=await this.sample(cue.src);
      if(!this.sfx||this.muted||this.needsGesture||this.destroyed||this.context?.state!=='running')return null;
      const c=this.context,source=c.createBufferSource(),gain=c.createGain(),start=c.currentTime+bounded(delay,0,5,0),peak=(cue.gain??.16)*level*this.sfxVolume;
      source.buffer=buffer;source.playbackRate.value=rate;gain.gain.setValueAtTime(peak,start);
      source.connect(gain);gain.connect(c.destination);
      if(replace)this.fadeLayer(replace);
      const entry={source,gain,effect:name};this.layers.add(entry);
      source.onended=()=>{source.disconnect();gain.disconnect();this.layers.delete(entry);};source.start(start);
      const length=Number.isFinite(buffer?.duration)?buffer.duration/rate:0;
      if(!name.startsWith('step-'))this.duckBgm(bounded(delay,0,5,0)+Math.min(cue.max??4,length||.4,4));
      if(cue.max&&length>cue.max){gain.gain.setValueAtTime(peak,start+cue.max-.08);gain.gain.linearRampToValueAtTime(0,start+cue.max);source.stop(start+cue.max+.02);}
      return entry;
    }catch{return null;}
  }
  fadeLayer(entry){
    if(!this.layers.has(entry))return;
    try{const t=this.context.currentTime;entry.gain.gain.cancelScheduledValues?.(t);entry.gain.gain.setValueAtTime(entry.gain.gain.value,t);entry.gain.gain.linearRampToValueAtTime(0,t+.02);entry.source.stop(t+.025);}catch{this.disconnect(entry);this.layers.delete(entry);}
  }
  stopLayers(){for(const entry of this.layers)this.disconnect(entry);this.layers.clear();this.stepNode=null;}
  // One footstep: the two recordings alternate with a slight random speed change (±5 %) so the walk is not
  // mechanical. A step only replaces the previous step, at half level under a voice line.
  async step(){
    const name=this.stepTurn++%2?'step-2':'step-1',previous=this.stepNode;
    const entry=await this.layer(name,{rate:1+(Math.random()*2-1)*.05,level:this.quiet?.5:1,replace:previous});
    if(entry)this.stepNode=entry;
  }
  // A newly opened facility: the unlock click, then the ding-dong 0.12 s later.
  unlockCue(){void this.layer('unlock-open');void this.layer('unlock-ding',{delay:.12});}
  // Milliseconds a voice line should still wait: an experiment sound is playing, or an answer chime is about to
  // ring or is still ringing (1.2 s, the length of the success chime), so the line never cuts it.
  get voiceWait(){return this.loudHeld||this.chimes.size?100:Math.max(0,this.holdUntil-Date.now(),this.chimeUntil-Date.now());}
  // Answer chime after wait ms, or after the experiment sound that is still playing then has ended, so it never
  // masks the end of the sound being compared. ok() is checked when it rings (still on the same screen).
  chime(name,wait=0,ok=()=>true){
    const ticket={};this.chimes.add(ticket);
    const tick=()=>{
      const left=this.loudHeld?100:this.holdUntil-Date.now();if(left>0){setTimeout(tick,left+60);return;}
      this.chimes.delete(ticket);if(!ok())return;this.chimeUntil=Date.now()+1200;void this.effect(name);
    };
    setTimeout(tick,wait);
  }
  // A voice line or an experiment sound is playing: effects stay out of it (dropped, or skipped when polite).
  get masked(){return this.quiet||Date.now()<this.holdUntil;}
  fadeEffect(){
    const entry=this.effectNode;if(!entry)return;this.effectNode=null;
    try{const t=this.context.currentTime;entry.gain.gain.setValueAtTime(entry.gain.gain.value,t);entry.gain.gain.linearRampToValueAtTime(0,t+.025);entry.source.stop(t+.03);}catch{this.disconnect(entry);}
  }
  canBgm(){
    return !this.destroyed&&this.unlocked&&!this.needsGesture&&!this.muted&&this.bgm&&this.bgmVolume>0&&!(typeof document!=='undefined'&&document.hidden);
  }
  // Experiment sounds are compared without music, so the theme falls silent while they play.
  holdBgm(seconds){
    this.holdUntil=Math.max(this.holdUntil,Date.now()+seconds*1000);
    clearTimeout(this.holdTimer);this.holdTimer=setTimeout(()=>{this.holdTimer=null;this.holdUntil=0;this.syncBgm();},this.holdUntil-Date.now());
    // The music leaves within ~0.2 s (time constant 70 ms): out of the way of the sound being compared, never a cut.
    this.syncBgm(.07);
  }
  // 2026-12-17 (user request): while an effect rings, the main theme steps aside (to silence within ~0.15 s) and comes
  // back when the cue ends. Footsteps do not count, or the map would lose its music while walking. Unlike holdBgm this
  // is not "an experiment sound is playing": polite cues, masked and voiceWait ignore it. The finale song is never cut.
  duckBgm(seconds){
    this.duckUntil=Math.max(this.duckUntil,Date.now()+(seconds+.1)*1000);
    clearTimeout(this.duckTimer);this.duckTimer=setTimeout(()=>{this.duckTimer=null;this.duckUntil=0;this.syncBgm(.12);},this.duckUntil-Date.now());
    this.syncBgm(.04);
  }
  // The opening film carries its own music and Pio's lines, so the theme waits until the film stops.
  releaseBgm(){clearTimeout(this.holdTimer);this.holdTimer=null;this.holdUntil=0;this.syncBgm();}
  syncBgm(constant=.08){
    // Once the finale has played through on the finale dialog, ending or certificate, the main theme carries on
    // at 0.45 of its level instead of leaving silence; leaving those screens restores it.
    const finaleWanted=this.mapFinale||finaleScenes.has(this.scene);if(!finaleWanted)this.finaleDone=false;
    const afterFinale=finaleWanted&&this.finaleDone,track=finaleWanted&&!afterFinale?'finale':'main';
    if(track!==this.track){this.music.get(this.track)?.element.pause();this.track=track;if(track==='finale'){const finale=this.music.get('finale');if(finale)finale.element.currentTime=0;}}
    if(!this.canBgm()||this.context?.state!=='running'){this.stopBgm();return;}
    const c=this.context;
    // A new bus starts silent so the theme fades in instead of starting at full gain for the first 0.3 s.
    if(!this.bgmBus){this.bgmBus=c.createGain();this.bgmBus.gain.value=0;this.bgmBus.gain.setValueAtTime(0,c.currentTime);this.bgmBus.connect(c.destination);}
    // 9~16 mix standard (2026-12-05, earshot): at the default 55% the theme sits 7 LU under the voices (main −20.5,
    // finale −21.0 vs voices −13.4 LUFS) and a voice line ducks it to 9 LU under (×.8). Concept films stop it.
    const level=Date.now()<this.holdUntil||this.scene==='concept'||track==='main'&&Date.now()<this.duckUntil?0:this.bgmVolume*(this.quiet?.8:1);
    this.bgmBus.gain.setTargetAtTime(level,c.currentTime,constant);
    const player=this.player(track);
    if(!player.routed)player.element.volume=Math.min(1,level);
    if(player.element.paused)player.element.play()?.catch?.(()=>{});
  }
  player(track){
    let player=this.music.get(track);
    if(player)return player;
    const element=new Audio(`/${backgroundMusic[track]}`);element.preload='auto';element.loop=track==='main';
    if(element.dataset)element.dataset.track=track;
    element.addEventListener?.('ended',()=>{if(track==='finale'){this.finaleDone=true;this.syncBgm();}});
    let routed=false;
    // Routing through the Web Audio bus lets volume and ducking work on iPad, where element.volume is fixed.
    try{if(typeof this.context?.createMediaElementSource==='function'){this.context.createMediaElementSource(element).connect(this.bgmBus);routed=true;}}catch{}
    player={element,routed};this.music.set(track,player);return player;
  }
  // iPad Safari ignores HTMLMediaElement.volume (2026-12-06): a same-origin film plays through its own GainNode on the
  // shared context, connected once per element, while the context runs. Otherwise its element.volume is ramped as before.
  mediaVolume(element,level,ramp=0){
    const target=Math.max(0,Math.min(1,Number(level)||0)),c=this.context;
    let gain=this.mediaRoutes.get(element);
    if(!gain&&c?.state==='running'&&!this.destroyed&&typeof c.createMediaElementSource==='function'){
      try{
        const src=element.currentSrc||element.src||element.querySelector?.('source')?.src||'',here=globalThis.location?.href;
        if(!src||!here||new URL(src,here).origin===new URL(here).origin){
          const node=c.createMediaElementSource(element);gain=c.createGain();gain.gain.setValueAtTime(element.volume??1,c.currentTime);
          node.connect(gain);gain.connect(c.destination);element.volume=1;this.mediaRoutes.set(element,gain);
        }
      }catch{gain=null;}
    }
    if(gain){
      const now=c.currentTime;gain.gain.cancelScheduledValues?.(now);gain.gain.setValueAtTime(gain.gain.value,now);
      if(ramp>0)gain.gain.linearRampToValueAtTime(target,now+ramp);else gain.gain.setValueAtTime(target,now);
      return true;
    }
    const from=element.volume,start=globalThis.performance?.now?.()??0,run=++this.mediaRamp,frame=globalThis.requestAnimationFrame;
    if(!(ramp>0)||typeof frame!=='function'){element.volume=target;return false;}
    const step=now=>{if(run!==this.mediaRamp||element.isConnected===false)return;const t=Math.min(1,(now-start)/(ramp*1000));element.volume=from+(target-from)*t;if(t<1)frame(step);};
    frame(step);return false;
  }
  stopBgm(){
    for(const {element} of this.music.values())element.pause();
  }
  destroy(){
    this.destroyed=true;this.stop();this.stopLayers();this.stopBgm();clearTimeout(this.holdTimer);clearTimeout(this.duckTimer);
    if(typeof document!=='undefined')document.removeEventListener('visibilitychange',this.visibilityHandler);
    try{this.bgmBus?.disconnect();}catch{}
    this.context?.close?.().catch(()=>{});
  }
}
