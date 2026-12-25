let ctx, music, sfx, noise, el, url, timer, step = 0, voices = 0;
export const state = { muted: false, playing: true, mvol: .6, svol: .5, energy: 0, custom: false };
export function levels() {
  if (!ctx) return;
  music.gain.value = state.muted || !state.playing || state.custom ? 0 : state.mvol;
  sfx.gain.value = state.svol;
  if (el) { el.volume = state.mvol; el.muted = state.muted; state.playing ? el.play().catch(() => {}) : el.pause(); }
}
function note(midi, t, dur, vol, type = 'sine', attack = .02) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(music); o.start(t); o.stop(t + dur);
}
// D major: D, A, Bm, G
const chords = [[50,54,57],[45,49,52],[47,50,54],[43,47,50]];
const tune = [78,81,76,73,74,78,79,83];
function bar() {
  if (!state.playing || state.custom) return;
  const t = ctx.currentTime + .05, c = chords[step % 4], e = state.energy;
  c.forEach(n => note(n + 12, t, 3.4, .045, 'triangle', .8));
  [0,1,2,1,0,1,2,1].forEach((i, k) => note(c[i] + 24, t + k * .4, 1.2, .07));
  note(tune[step % 8], t, 1.6, .09); note(tune[(step + 1) % 8], t + 1.6, 1.6, .07);
  if (e > 0) c.forEach(n => note(n + 24, t, 3.4, .012 * e, 'sawtooth', 1));
  if (e > 1) [0,1.6].forEach(d => note(c[0] - 12, t + d, .8, .3));
  step++;
}
export function start() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  music = ctx.createGain(); sfx = ctx.createGain();
  music.connect(ctx.destination); sfx.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  noise.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1);
  levels(); bar(); timer = setInterval(bar, 3200);
}
function burstNoise(freq, dur, vol, type = 'lowpass', delay = 0) {
  if (!ctx || voices > 14) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + delay;
  s.buffer = noise; f.type = type; f.frequency.value = freq * (.8 + Math.random() * .4);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(sfx); voices++;
  s.onended = () => { voices--; s.disconnect(); f.disconnect(); g.disconnect(); };
  s.start(t, Math.random()); s.stop(t + dur);
}
export const launchSound = () => burstNoise(1400, .7, .05, 'bandpass');
export function boomSound(near) {
  burstNoise(near ? 350 : 180, near ? 1.4 : .9, near ? .6 : .18);
  if (near) for (let i = 0; i < 4; i++) burstNoise(5000, .06, .08, 'highpass', .25 + Math.random());
}
export function upload(file) {
  reset(); url = URL.createObjectURL(file); el = new Audio(url); el.loop = true;
  state.custom = true; state.playing = true; levels();
}
export function reset() {
  if (el) { el.pause(); URL.revokeObjectURL(url); el = null; }
  state.custom = false; state.playing = true; levels();
}
export function visibility(hidden) { if (ctx) hidden ? (ctx.suspend(), el?.pause()) : (ctx.resume(), levels()); }
