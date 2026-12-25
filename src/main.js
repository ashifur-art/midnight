import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import '@fontsource/great-vibes';
import { buildWorld } from './world.js';
import { Fireworks, Lettering } from './fireworks.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a);
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
catch (e) { document.body.innerHTML = '<p style="padding:40px">This experience needs WebGL. Try an up-to-date browser with hardware acceleration turned on.</p>'; throw e; }
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .1, 250);
const world = buildWorld(scene);
const fw = new Fireworks(scene, (x, c, layer) => { world.react(x, c, layer); audio.boomSound(layer === 0); }, audio.launchSound);
const text = new Lettering(scene);
const composer = new EffectComposer(renderer);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .65, .5, .25);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
const presets = { high: [2, 40000], balanced: [1.5, 24000], low: [1, 12000] };
let quality = innerWidth < 800 ? 'balanced' : 'high', half = 30;
function resize() {
  const [pr, budget] = presets[quality], ratio = Math.min(devicePixelRatio, pr);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 70 : 55; camera.updateProjectionMatrix();
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight); bloom.enabled = quality !== 'low';
  const tan = Math.tan(camera.fov * Math.PI / 360);
  half = 56 * tan * camera.aspect;
  world.moon.position.set(-76 * tan * camera.aspect * .62, camera.aspect < 1 ? 36 : 28, -60);
  const scale = innerHeight * ratio / (2 * tan);
  scene.traverse(o => { if (o.isPoints) o.material.uniforms.scale.value = scale; });
  if (fw.budget !== budget || !fw.ready) { fw.setBudget(budget); fw.ready = true; }
  if (text.mesh.visible) text.show(textWidth());
}
const textWidth = () => Math.min(30, 46 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * 1.8);
$('quality').value = quality; resize(); addEventListener('resize', resize);

let entered = false, finale = -1, show = 0, next = 0;
function startFinale() { finale = 0; text.hide(); }
function schedule(dt) {
  show += dt; next -= dt;
  if (entered && finale < 0 && show > 45) startFinale();
  let gap = entered ? .42 : 1;
  if (finale >= 0) {
    const before = finale; finale += dt; gap = .18;
    if (before < 8 && finale >= 8) { text.show(textWidth()); $('live').textContent = 'Happy New Year'; }
    if (finale > 36) { finale = -1; show = 0; text.hide(); }
  }
  audio.state.energy = finale >= 0 ? 2 : show > 20 ? 1 : 0;
  if (next > 0) return;
  next = gap * rnd(.6, 1.4);
  const writing = text.mesh.visible;
  // hero, medium and distant layers; keep the moon side and lettering clear
  const layer = writing ? 2 : Math.random() < .2 ? 0 : Math.random() < .55 ? 1 : 2;
  const x = rnd(-half, half) * .85, high = x < -half * .3 ? 20 : 31;
  fw.launch(x, layer === 2 ? rnd(9, 17) : rnd(15, high), layer === 2 ? -52 : rnd(-44, -36), layer);
  fw.launch(rnd(-half, half), rnd(8, 16), -55, 2);
  if (finale >= 0 && !writing) fw.launch(rnd(-half, half) * .7, rnd(18, 30), -40, 0);
}

$('enter').onclick = () => {
  audio.start(); entered = true; show = 0; next = 0; $('enter').remove();
  ['heart','star','spiral','flower','gold'].forEach((t, i) => fw.launch((i - 2) * half * .34, 19 + (i % 2) * 6, -40, 1, t));
};
$('gear').onclick = () => { $('panel').hidden = !$('panel').hidden; $('gear').setAttribute('aria-expanded', !$('panel').hidden); };
$('mute').onclick = () => { audio.state.muted = !audio.state.muted; $('mute').textContent = `Music: ${audio.state.muted ? 'off' : 'on'}`; audio.levels(); };
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
if (!document.documentElement.requestFullscreen) $('full').hidden = true;
$('quality').onchange = e => { quality = e.target.value; resize(); };
$('mvol').oninput = e => { audio.state.mvol = +e.target.value; audio.levels(); };
$('svol').oninput = e => { audio.state.svol = +e.target.value; audio.levels(); };
$('play').onclick = () => { audio.state.playing = !audio.state.playing; $('play').textContent = audio.state.playing ? 'Pause music' : 'Play music'; audio.levels(); };
$('file').onchange = e => { const f = e.target.files[0]; if (!f) return; if (!entered) $('enter').click(); audio.upload(f); $('track').textContent = f.name; $('play').textContent = 'Pause music'; };
$('reset').onclick = () => { audio.reset(); $('track').textContent = 'Midnight Theme (synth)'; $('file').value = ''; $('play').textContent = 'Pause music'; };
$('finale').onclick = () => { if (!entered) $('enter').click(); startFinale(); $('panel').hidden = true; };
document.addEventListener('visibilitychange', () => audio.visibility(document.hidden));

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05); t += dt;
  schedule(dt); fw.update(dt); text.update(dt); world.update(t, dt);
  camera.position.set(calm ? 0 : Math.sin(t * .12) * .5, 5, 16); camera.lookAt(0, camera.aspect < 1 ? 9 : 8, -20);
  composer.render();
});
