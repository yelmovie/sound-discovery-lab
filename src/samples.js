// Pitch references are playback controls; the game does not show measured Hz/dB.
// gain evens out the recordings (0.5 s RMS: fork -8, drum -15, wood -23, ruler -29, rubber -35 dBFS) so a medium or
// object never sounds louder just because of its recording; ruler/rubber stay capped to avoid clipping at full force.
export const instrumentSamples={
 drum:{src:'/media/audio/experiments/drum.ogg',pitch:false,reference:150,gain:1},
 // 2026-12-05 earshot (weakness F): rubber 2→3.4 (M −34.3 → −29.7); ruler rateLevel, i.e. peak×√rate, keeps 18/12/6 cm
 // equally loud. 2026-12-06: ruler-twang-20261206 (CC0, f0 153 Hz) replaces the pitchless click; reference 372 plays
 // 260/390/650 Hz at ×0.7/×1.05/×1.75, the range where its pitch stays detectable (f0 107/160/267, I −29.6/−30.1/−29.0).
 // 2026-12-15: rubber-twang-20261215 (CC0, a plucked elastic band, f0 ~130 Hz) replaces the 0.1 s snap that was over
 // before it could be heard. An echo tail is mixed in so it rings for about 2 s (file 2.5 s; the user asked for a longer,
 // ringing sound). gain .85 puts its loudest 0.4 s at about −26 LUFS (drum −28.3, fork −28.0) at the default level .4;
 // at level 1 the peak stays under .5, so it never clips. Not auditioned on a speaker.
 rubber:{src:'/media/audio/experiments/rubber-twang-20261215.ogg',pitch:false,reference:330,gain:.85},
 ruler:{src:'/media/audio/experiments/ruler-twang-20261206.ogg',pitch:true,reference:372,gain:.5,rateLevel:true},
 fork:{src:'/media/audio/experiments/fork.ogg',pitch:true,reference:440,gain:.46},
 solid:{src:'/media/audio/place_wood.ogg',pitch:false,reference:440,gain:2.2},
 music:{src:'/media/audio/restore_chime.ogg',pitch:false,reference:523.25},
 // 2026-12-15: the unfamiliar instruments of the 'parts' challenge play their own recordings (CC0, Freesound): the
 // ukulele used the rubber band and the xylophone the wood-placing click. gain puts the loudest 0.4 s near −25.5 LUFS
 // at the challenge's level .5, like the other experiment sounds. Not auditioned on a speaker.
 ukulele:{src:'/media/audio/experiments/ukulele-20261215.ogg',pitch:false,reference:262,gain:.7},
 xylophone:{src:'/media/audio/experiments/xylophone-20261215.ogg',pitch:false,reference:392,gain:1},
 // 2026-12-01: the sounds the pictures show (media/audio/experiments/sources.json: Pixabay recordings, the whistle from
 // Suno). Played at one speed; only the level changes, so 'before' and 'after' are the same sound, quieter.
 // gain brings each one's loudest 0.4 s to about the drum's (-14 dBFS RMS), capped so full level never clips
 // (measured 2026-12-01, .work/activity-polish-20261201/loudness.json). The shrill whistle sits a little lower.
 whistle:{src:'/media/audio/experiments/whistle.ogg',pitch:false,reference:440,gain:1.2},
 dolphin:{src:'/media/audio/experiments/dolphin.ogg',pitch:false,reference:440,gain:1},
 // start: the loud scrape begins 0.55 s in; short plays (0.5 s) used to end before it (M −36.1 → −22.5).
 chair:{src:'/media/audio/experiments/chair.ogg',pitch:false,reference:440,gain:1.9,start:.55},
 cheer:{src:'/media/audio/experiments/cheer.ogg',pitch:false,reference:440,gain:1.15},
 hammer:{src:'/media/audio/experiments/hammer.ogg',pitch:false,reference:440,gain:1.7},
 sing:{src:'/media/audio/experiments/sing.ogg',pitch:false,reference:440,gain:.75},
 hey:{src:'/media/audio/experiments/hey.ogg',pitch:false,reference:440,gain:1.25},
 stones:{src:'/media/audio/experiments/stones.ogg',pitch:false,reference:440,gain:1.4},
 metal:{src:'/media/audio/experiments/metal.ogg',pitch:false,reference:440,gain:.9},
 phone:{src:'/media/audio/experiments/phone.ogg',pitch:false,reference:440,gain:1.1}
};
export const recordedAudioAssets=[...Object.values(instrumentSamples).map(s=>s.src.slice(1)),'media/audio/experiments/sources.json','media/audio/experiments/VCSL-LICENSE.txt'];
export function transferSound(medium,level=.4){return {kind:medium==='air'?'drum':medium==='water'?'fork':'solid',frequency:medium==='air'?150:440,level};}
