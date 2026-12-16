import createAudio from '/star-sdk/audio.js';

// Every game sound goes through the Star Audio SDK (no raw Web Audio).
const audio = createAudio();
audio.preload({
  'sfx.plasma': {waveform: 'square', frequency: [1100, 620, 260], duration: .09, volume: .22},
  'sfx.bolt': {synth: 'laser', volume: .35},
  'sfx.hit': {synth: 'hit', volume: .45},
  'sfx.kill': {synth: 'explosion', volume: .55},
  'sfx.groan': {waveform: 'sawtooth', frequency: [160, 130, 105, 85], duration: .5, volume: .16},
  'sfx.bite': {waveform: 'square', frequency: [120, 80, 55], duration: .16, volume: .3},
  'sfx.hurt': {synth: 'hurt', volume: .6},
  'sfx.pickup': {synth: 'powerup', volume: .55},
  'sfx.jump': {synth: 'jump', volume: .4},
  'sfx.waveStart': {waveform: 'triangle', frequency: [220, 330, 440, 660], duration: .4, volume: .3},
  'sfx.waveClear': {synth: 'success', volume: .5},
  'sfx.gameOver': {waveform: 'sawtooth', frequency: [330, 247, 185, 110, 70], duration: .9, volume: .35},
});

export function sfx(name) {
  audio.play(name);
}
