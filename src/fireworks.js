import * as THREE from 'three';
const MAX = 40000, TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
export const material = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { scale: { value: 400 } },
  vertexShader: `attribute float size;attribute vec3 color;varying vec3 c;uniform float scale;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c*(pow(1.-d,2.)*1.6),1.);}`
});
export function points(n) {
  const g = new THREE.BufferGeometry();
  for (const [k, s] of [['position',3],['color',3],['size',1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
  const p = new THREE.Points(g, material()); p.frustumCulled = false; return p;
}
const palettes = [['#ffd98a','#ffb83d'],['#ffe7b0'],['#ff6fae','#e8e8ff'],['#ff2f92','#ff9ac6'],['#a46bff','#c9a8ff','#4b6bff'],['#e8eeff','#ffffff'],['#59e1ff','#4b6bff']].map(p => p.map(c => new THREE.Color(c)));
const types = ['heart','star','spiral','flower','chrysanthemum','peony','willow','palm','rings','multi','gold','glitter','comet','random'];

function shape(type, i, n) {
  const a = i / n * TAU, u = rnd(-1, 1), th = rnd(0, TAU), q = Math.sqrt(1 - u * u);
  const sphere = [q * Math.cos(th), u, q * Math.sin(th)];
  if (type === 'heart') return [Math.sin(a) ** 3, (13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16, 0];
  if (type === 'star') {
    const s = i / n * 10, k = s | 0, f = s - k;
    const v = j => { const r = j % 2 ? .42 : 1, t = j * Math.PI / 5; return [r * Math.sin(t), r * Math.cos(t)]; };
    const p = v(k), r = v(k + 1); return [p[0] + (r[0]-p[0])*f, p[1] + (r[1]-p[1])*f, 0];
  }
  if (type === 'spiral') { const f = Math.random(), t = f * TAU * 1.6 + (i % 3) * TAU / 3; return [f * Math.cos(t), f * Math.sin(t), 0]; }
  if (type === 'flower') { const r = i % 4 ? .35 + .65 * Math.abs(Math.cos(3 * a)) : .25; return [r * Math.cos(a), r * Math.sin(a), 0]; }
  if (type === 'rings') return i % 2 ? [Math.cos(a), Math.sin(a) * .35, Math.sin(a) * .5] : [.6*Math.cos(a), .6*Math.sin(a), 0];
  if (type === 'palm') { const t = (i % 9) / 9 * TAU, f = rnd(.4, 1); return [Math.cos(t) * f, (.5 + Math.sin(t) * .5) * f, 0]; }
  const r = type === 'peony' || type === 'multi' ? 1 : rnd(type === 'random' ? .2 : .75, 1);
  return sphere.map(v => v * r);
}

export class Fireworks {
  constructor(scene, onBurst, onLaunch) {
    this.mesh = points(MAX); scene.add(this.mesh);
    this.p = Array.from({ length: MAX }, () => ({ life: 0 }));
    this.cursor = 0; this.budget = MAX; this.rockets = []; this.onBurst = onBurst; this.onLaunch = onLaunch;
    this.last = 0;
  }
  setBudget(n) { this.budget = n; this.cursor = 0; this.p.forEach(p => p.life = 0); this.mesh.geometry.attributes.size.array.fill(0); this.mesh.geometry.setDrawRange(0, n); }
  emit(x, y, z, vx, vy, vz, c, life, size, drag, grav, trail = 0) {
    const i = this.cursor; this.cursor = (i + 1) % this.budget;
    Object.assign(this.p[i], { x, y, z, vx, vy, vz, c, life, max: life, size, drag, grav, trail });
  }
  launch(x, y, z, layer, type = pick(types)) {
    this.rockets.push({ x, y: 0, z, ty: y, t: 0, d: rnd(.8, 1.4), layer, type });
    if (layer < 2) this.onLaunch();
  }
  burst(x, y, z, layer, type, child) {
    const shaped = ['heart','star','spiral','flower','rings'].includes(type);
    const pal = type === 'gold' || type === 'willow' || type === 'chrysanthemum' ? palettes[0] : type === 'glitter' ? palettes[5] : type === 'heart' ? palettes[3] : pick(palettes);
    const R = [9, 6, 3.2][layer] * (child ? .4 : 1), share = this.budget / MAX;
    const n = Math.max(60, [520, 300, 130][layer] * (child ? .25 : 1) * (.5 + share / 2) | 0);
    const drag = 1.7, long = type === 'willow' || type === 'gold';
    for (let i = 0; i < n; i++) {
      let s = shape(type, i, n);
      if (type === 'comet') { if (i > 24) break; const t = i / 24 * TAU; s = [Math.cos(t), Math.sin(t), rnd(-.3, .3)]; }
      const j = shaped ? .03 : .08, v = R * drag;
      this.emit(x, y, z, (s[0]+rnd(-j,j))*v, (s[1]+rnd(-j,j))*v, s[2]*v, pick(pal),
        long ? rnd(3, 4.2) : rnd(2, 2.8), [.75, .6, .45][layer] * rnd(.7, 1.3), drag,
        shaped ? .7 : long ? 3.6 : 2.2,
        type === 'comet' ? 1 : (long || type === 'chrysanthemum' || type === 'palm') && layer < 2 ? .25 : shaped ? 0 : .04);
    }
    if (!child) {
      this.onBurst(x, pal[0], layer);
      if (type === 'multi') for (let k = 0; k < 5; k++) this.rockets.push({ x: x + rnd(-R, R), y: y + rnd(-R, R), ty: y + rnd(-R, R), z, t: -rnd(.4, 1), d: .01, layer, type: 'peony', child: true });
    }
  }
  update(dt) {
    for (let k = this.rockets.length - 1; k >= 0; k--) {
      const r = this.rockets[k]; r.t += dt;
      if (r.t < 0) continue;
      const f = Math.min(1, r.t / r.d); r.y = r.ty * (1 - (1 - f) ** 2);
      if (!r.child) this.emit(r.x, r.y, r.z, rnd(-.3,.3), -1, 0, palettes[0][0], .5, .45, 1, 1);
      if (f === 1) { this.burst(r.x, r.ty, r.z, r.layer, r.type, r.child); this.rockets.splice(k, 1); }
    }
    const { position, color, size } = this.mesh.geometry.attributes;
    for (let i = 0; i < this.budget; i++) {
      const p = this.p[i];
      if (p.life <= 0) { size.array[i] = 0; continue; }
      p.life -= dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = Math.max(0, p.life / p.max), tw = f < .4 && Math.random() < .25 ? 2 : 1, a = Math.min(1, f * 2) * tw;
      position.array.set([p.x, p.y, p.z], i * 3); color.array.set([p.c.r*a, p.c.g*a, p.c.b*a], i * 3); size.array[i] = p.size;
      if (p.trail && Math.random() < p.trail * dt * 30 * this.budget / MAX) this.emit(p.x, p.y, p.z, 0, -.3, 0, p.c, .6, p.size * .55, 1, .6);
    }
    position.needsUpdate = color.needsUpdate = size.needsUpdate = true;
  }
}

export class Lettering {
  constructor(scene) { this.n = 5000; this.mesh = points(this.n); this.mesh.visible = false; scene.add(this.mesh); }
  async show(width) {
    await document.fonts.load('160px "Great Vibes"');
    const c = document.createElement('canvas'); c.width = 800; c.height = 420;
    const g = c.getContext('2d'); g.font = '170px "Great Vibes", cursive'; g.textAlign = 'center'; g.fillStyle = '#fff';
    g.fillText('Happy', 400, 170); g.fillText('New Year', 400, 350);
    const d = g.getImageData(0, 0, 800, 420).data, hits = [];
    for (let y = 0; y < 420; y += 2) for (let x = 0; x < 800; x += 2) if (d[(y * 800 + x) * 4 + 3] > 128) hits.push([x, y]);
    const s = width / 720;
    this.t = Array.from({ length: this.n }, (_, i) => { const [x, y] = hits[i * hits.length / this.n | 0]; return [(x - 400) * s, 19 + (210 - y) * s, -30]; });
    this.from = this.t.map(() => [rnd(-35, 35), rnd(0, 45), rnd(-45, -20)]);
    this.age = 0; this.mesh.visible = true;
  }
  hide() { this.mesh.visible = false; }
  update(dt) {
    if (!this.mesh.visible) return;
    this.age += dt;
    const { position, color, size } = this.mesh.geometry.attributes;
    for (let i = 0; i < this.n; i++) {
      const f = Math.min(1, Math.max(0, (this.age - i / this.n * 2) / 2.5)), e = 1 - (1 - f) ** 3;
      for (let k = 0; k < 3; k++) position.array[i*3+k] = this.from[i][k] + (this.t[i][k] - this.from[i][k]) * e + Math.sin(this.age * 3 + i + k) * .04;
      const a = (Math.random() < .03 ? 1.4 : .5) * f;
      color.array.set([a, a * .76, a * .36], i * 3); size.array[i] = .42;
    }
    position.needsUpdate = color.needsUpdate = size.needsUpdate = true;
  }
}
