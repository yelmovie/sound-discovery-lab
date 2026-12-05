// Copied 2026-12-06 from '2 animal/tools/synth-wrong.mjs' (same author, code-made, no sample). 11 uses variant i:
// node scripts/audio/synth-wrong.mjs out.wav i → media/audio/sfx/wrong-20261206.mp3 (libmp3lame q2).
// Makes the wrong-answer cue (assets/sfx/wrong.mp3 is variant i, see assets/CREDITS.md): node tools/synth-wrong.mjs out.wav i
// Soft "try again" cue: two falling notes, rounded tone, the second drooping a little. Writes 48k mono 16-bit WAV.
import {writeFileSync} from 'node:fs';
const [out,variant='a']=process.argv.slice(2),SR=48000;
const V={
  a:{notes:[[392,0,.17],[311.13,.15,.34]],glide:-0.6,h:[1,.35,.12]},   // G4 -> Eb4 (minor third down)
  b:{notes:[[440,0,.16],[329.63,.14,.36]],glide:-1,h:[1,.25,.08]},     // A4 -> E4 (fourth down)
  c:{notes:[[349.23,0,.18],[261.63,.16,.38]],glide:-1.5,h:[1,.4,.15,.05]}, // F4 -> C4, warmer
  d:{notes:[[311.13,0,.15],[233.08,.14,.4]],glide:-2,h:[1,.5,.2]},     // Eb4 -> Bb3, low "bwomp"
  e:{notes:[[311.13,0,.17,-1],[246.94,.16,.42,-3]],h:[1,.6,.4,.25,.15,.08],vib:0},          // soft reed, both notes bend down
  f:{notes:[[293.66,0,.18,-1],[220,.17,.46,-2.5]],h:[1,.7,.45,.3,.18,.1],vib:5.5},         // "wah-wah" with a slow wobble
  g:{notes:[[277.18,0,.16,-1.5],[207.65,.15,.45,-4]],h:[1,.55,.35,.2,.1],vib:0},          // lower, deeper droop
  h:{notes:[[261.63,0,.18,-1],[196,.17,.46,-3]],h:[1,.15,.45,.08,.25,.05,.14,.03,.08],vib:0},   // soft square-ish (odd harmonics)
  i:{notes:[[233.08,0,.2,-2],[174.61,.19,.5,-4]],h:[1,.2,.5,.1,.3,.06,.18,.04,.1],vib:6},      // lower, wobbling "bwomp bwomp"
  j:{notes:[[293.66,0,.19,-1.5],[220,.18,.48,-3.5]],h:[1,.3,.5,.15,.3,.1,.2,.06,.12],vib:0},   // brighter reed between e and h
};
const v=V[variant],len=Math.ceil((Math.max(...v.notes.map(([,t,d])=>t+d))+.05)*SR),buf=new Float32Array(len);
v.notes.forEach(([f0,t0,dur,bend],i)=>{
  const last=i===v.notes.length-1;let ph=0;
  for(let n=0;n<dur*SR;n++){
    const t=n/SR,k=t/dur;
    const f=f0*(bend!==undefined?2**(bend*Math.max(0,k-.2)/.8/12)*(1+(v.vib&&last?.012*Math.sin(2*Math.PI*v.vib*t):0)):last?2**(v.glide*Math.max(0,k-.3)/12):1);ph+=2*Math.PI*f/SR;
    const env=Math.min(1,t/.012)*Math.exp(-t*(last?5.5:9))*(k>.85?(1-k)/.15:1);
    let s=0;v.h.forEach((a,j)=>s+=a*Math.sin(ph*(j+1)));
    buf[Math.round(t0*SR)+n]+=s*env*(last?.95:.8);
  }
});
let peak=0;for(const x of buf)peak=Math.max(peak,Math.abs(x));
const data=Buffer.alloc(44+len*2);data.write('RIFF',0);data.writeUInt32LE(36+len*2,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);data.writeUInt32LE(SR,24);data.writeUInt32LE(SR*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(len*2,40);
for(let i=0;i<len;i++)data.writeInt16LE(Math.round(buf[i]/peak*.5*32767),44+i*2);
writeFileSync(out,data);
