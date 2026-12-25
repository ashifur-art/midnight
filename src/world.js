import * as THREE from 'three';
import { points } from './fireworks.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const V = (x, y, z) => new THREE.Vector3(x, y, z), std = (o) => new THREE.MeshStandardMaterial({ roughness: .75, ...o });

function canvasTex(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glow = (rgb) => canvasTex(128, g => { const r = g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0, `rgba(${rgb},.7)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0,0,128,128); });

// curved, cupped, pointed petal; base at origin, grows along +Y
function petalGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 6, 10), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + .5, w = Math.sin(Math.PI * Math.min(.98, v * .9 + .05)) * .24;
    p.setXYZ(i, u * w, v, u * u * w * .55 - v * v * .28 + Math.abs(u) * .02);
    const c = .45 + .55 * v - (Math.abs(u) < .1 ? .12 : 0); col.push(c, c, c);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

export function buildWorld(scene) {
  scene.background = canvasTex(256, (g) => { const r = g.createLinearGradient(0,0,0,256); ['#03051a','#111650','#40286b','#8b4a86'].forEach((c,i) => r.addColorStop([0,.4,.68,1][i], c)); g.fillStyle = r; g.fillRect(0,0,256,256); });
  scene.fog = new THREE.Fog('#271e50', 35, 140);
  scene.add(new THREE.HemisphereLight('#aab4ff', '#24143a', 1.5));
  const moonLight = new THREE.DirectionalLight('#dfe4ff', 1.6); moonLight.position.set(-10, 20, 8); scene.add(moonLight);

  const stars = points(2500), a = stars.geometry.attributes;
  for (let i = 0; i < 2500; i++) { a.position.array.set([rnd(-110,110), rnd(4,85), rnd(-100,-85)], i*3); const s = rnd(.25,1); a.color.array.set([s,s,s*1.2], i*3); a.size.array[i] = rnd(.3,.9); }
  scene.add(stars);

  const moon = new THREE.Group();
  const craters = canvasTex(512, g => { g.fillStyle = '#e9e7f2'; g.fillRect(0,0,512,512); for (let i = 0; i < 260; i++) { const r = Math.random() ** 3 * 45 + 2; g.fillStyle = `rgba(110,112,150,${rnd(.08,.3)})`; g.beginPath(); g.arc(rnd(0,512), rnd(0,512), r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(); } });
  moon.add(new THREE.Mesh(new THREE.SphereGeometry(3.6, 48, 32), new THREE.MeshBasicMaterial({ map: craters, fog: false })));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('190,185,255'), fog: false, depthWrite: false })); halo.scale.setScalar(18); moon.add(halo);
  scene.add(moon);

  const cloudMat = new THREE.SpriteMaterial({ map: glow('150,130,200'), opacity: .25, fog: false, depthWrite: false });
  const clouds = Array.from({ length: 40 }, (_, i) => { const s = new THREE.Sprite(cloudMat); s.position.set(rnd(-80,80), i < 26 ? rnd(12,22) : rnd(1,5), -80); s.scale.set(rnd(14,28), rnd(3,7), 1); scene.add(s); return s; });

  [[-75, 16, '#4b4b86'], [-60, 10, '#30336a']].forEach(([z, h, base], k) => {
    const g = new THREE.PlaneGeometry(200, h, 160, 8), p = g.attributes.position, col = [], lo = new THREE.Color(base), snow = new THREE.Color('#cfd3f5');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), v = p.getY(i) / h + .5, ridge = .5 + .22*Math.sin(x*.09+k*3) + .15*Math.sin(x*.23+k) + .07*Math.sin(x*.71);
      p.setXYZ(i, x, v * h * ridge - 1, Math.sin(x * .5 + v * 7) * 1.5 * (1 - v));
      const c = lo.clone().lerp(snow, THREE.MathUtils.clamp((v * ridge - .38 + Math.sin(x*1.9)*.06) * 3.5, 0, 1)); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std({ vertexColors: true, flatShading: true, side: 2, fog: false })); m.position.z = z; scene.add(m);
  });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 90), std({ color: '#1b2448', roughness: 1 })); ground.rotation.x = -Math.PI/2; ground.position.z = -28; scene.add(ground);

  const dummy = new THREE.Object3D();
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); return m; };
  const put = (m, i, pos, scale, rot = [0,0,0], color) => { dummy.position.copy(pos); dummy.scale.set(...scale); dummy.rotation.set(...rot); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, new THREE.Color(color)); };

  const pines = inst(new THREE.ConeGeometry(1, 3, 9), std({ color: '#12233d' }), 750);
  for (let i = 0; i < 250; i++) { const x = rnd(-70,70), z = Math.abs(x) < 14 ? rnd(-52,-30) : rnd(-50,-10), s = rnd(.6,1.5);
    for (let t = 0; t < 3; t++) put(pines, i*3+t, V(x, s*(1+t*.9), z), [s*(1-t*.25), s*.7, s*(1-t*.25)]); }

  // pond with organic edge
  const edge = a => 1 + .12*Math.sin(3*a) + .07*Math.sin(5*a+1), PX = 4.6, PZ = 3.2, PC = -4;
  const shapePts = Array.from({ length: 80 }, (_, i) => { const a = i/80*Math.PI*2; return new THREE.Vector2(Math.cos(a)*PX*edge(a), Math.sin(a)*PZ*edge(a)); });
  const water = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, fx: { value: new THREE.Vector4() }, f: { value: [0,1,2,3].map(() => new THREE.Color(0)) }, mx: { value: -2 } },
    vertexShader: `varying vec3 w;uniform float t;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=sin(p.x*2.+t)*.025+sin(p.z*3.-t*1.4)*.02;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;uniform float t,mx;uniform vec4 fx;uniform vec3 f[4];
    void main(){float r=sin(w.z*9.+t*2.+sin(w.x*3.))*.5+sin(w.z*17.-t*3.+w.x*5.)*.5;vec3 c=vec3(.025,.05,.16)+r*.02;float x=w.x+r*.12;float g=smoothstep(.1,.9,r);
    for(int i=0;i<4;i++)c+=f[i]*exp(-pow((x-fx[i])*2.2,2.))*(.15+g*.6);c+=vec3(.7,.72,1.)*exp(-pow((x-mx)*2.5,2.))*g*.5;gl_FragColor=vec4(c,1.);}` });
  const pondGeo = new THREE.ShapeGeometry(new THREE.Shape(shapePts), 8); pondGeo.rotateX(-Math.PI/2);
  const pond = new THREE.Mesh(pondGeo, water); pond.position.set(0, .08, PC); scene.add(pond);
  const rocks = inst(new THREE.DodecahedronGeometry(1, 1), std({ color: '#565a7c', flatShading: true }), 60);
  for (let i = 0; i < 60; i++) { const a = i/60*Math.PI*2, s = rnd(.18,.45); put(rocks, i, V(Math.cos(a)*PX*edge(-a)*1.04, .08, PC+Math.sin(a)*PZ*edge(-a)*1.04), [s*1.3, s*.7, s], [rnd(0,3), rnd(0,3), 0]); }

  // flowers
  const flowers = [];
  const colors = ['#ff73b9','#ffd7ea','#f4f1ff','#a96cff','#c4a2ff','#6f8dff'];
  const add = (x, z, s, h) => { if ((x/(PX*1.2))**2 + ((z-PC)/(PZ*1.25))**2 < 1) return; flowers.push({ x, z, s: s*rnd(.8,1.2), h: h*rnd(.7,1.3), c: pick(colors), p: rnd(0,6), d: rnd(0,5), yaw: rnd(0,6), tilt: rnd(.2,.6) }); };
  [-4.6,-2.9,3,4.7,-8,8].forEach(x => add(x, rnd(1.5,3), 1.05, 1.2)); [-1.8,2].forEach(x => add(x, 2.6, .8, .7));
  for (let i = 0; i < 90; i++) { const a = rnd(0,6.28), k = rnd(1.25,1.8); add(Math.cos(a)*PX*k, PC+Math.sin(a)*PZ*k, .48, .7); }
  for (let i = 0; i < 90; i++) add(pick([-1,1])*rnd(3,18), rnd(-10,3), .5, .8);
  const N = flowers.length, petal = petalGeometry();
  const petals = inst(petal, std({ vertexColors: true, side: 2, roughness: .55, emissive: '#2a1238' }), N*12);
  const leaves = inst(petal, std({ vertexColors: true, side: 2, color: '#2f7a5a' }), N*5);
  const stems = inst(new THREE.CylinderGeometry(.025, .035, 1, 6).translate(0,.5,0), std({ color: '#2d6b4c' }), N);
  const hearts = inst(new THREE.SphereGeometry(1, 8, 6), std({ color: '#ffd36b', emissive: '#a86a10' }), N*8);
  const outer = new THREE.Object3D(), inner = new THREE.Object3D(), head = new THREE.Object3D(); head.add(outer); outer.add(inner);
  flowers.forEach((f, i) => { for (let j = 0; j < 12; j++) petals.setColorAt(i*12+j, new THREE.Color(f.c)); });

  const tufts = inst(petal, std({ vertexColors: true, side: 2, color: '#28584f' }), 1600);
  for (let i = 0; i < 1600; i++) { let x = rnd(-20,20), z = rnd(-14,5); if ((x/(PX*1.15))**2 + ((z-PC)/(PZ*1.2))**2 < 1) x += 10; put(tufts, i, V(x,0,z), [rnd(.1,.25), rnd(.3,.8), .4], [rnd(-.4,.4), rnd(0,6), rnd(-.5,.5)]); }
  const lav = inst(new THREE.SphereGeometry(1, 6, 5), std({ color: '#9d7bea', emissive: '#27154d' }), 900);
  for (let i = 0; i < 90; i++) { const x = pick([-1,1])*rnd(5.5,13), z = rnd(-9,2), h = rnd(.6,1.3); for (let j = 0; j < 10; j++) put(lav, i*10+j, V(x+rnd(-.05,.05), h*(.5+j*.06), z), [.055,.08,.055]); }

  function animateFlowers(t) {
    flowers.forEach((f, i) => {
      const bloom = THREE.MathUtils.smoothstep(t - f.d, 0, 6), sway = Math.sin(t*1.3 + f.p)*.06;
      const top = V(f.x + sway*f.h, f.h, f.z);
      put(stems, i, V(f.x,0,f.z), [1, f.h, 1], [0, 0, -sway]);
      head.position.copy(top); head.rotation.set(f.tilt, 0, -sway); head.scale.setScalar(f.s);
      for (let j = 0; j < 12; j++) {
        const inside = j >= 6, open = .12 + bloom * (inside ? .75 : 1.25);
        outer.rotation.set(0, f.yaw + j*Math.PI/3 + (inside ? .52 : 0), 0);
        inner.rotation.set(open, 0, 0); inner.scale.setScalar(inside ? .65 : 1);
        head.updateMatrixWorld(true); petals.setMatrixAt(i*12+j, inner.matrixWorld);
      }
      for (let j = 0; j < 8; j++) put(hearts, i*8+j, V(top.x + Math.cos(j)*.09*f.s*(j>0), top.y + (.08 + (j%3)*.06)*f.s, top.z + Math.sin(j)*.09*f.s*(j>0)), [.035*f.s, .035*f.s, .035*f.s]);
      for (let j = 0; j < 5; j++) put(leaves, i*5+j, V(f.x, f.h*(.1+j*.12), f.z), [f.s*.55, f.s*.8, f.s], [.9 + sway, f.yaw + j*2.4, 0]);
    });
    [petals, stems, hearts, leaves].forEach(m => m.instanceMatrix.needsUpdate = true);
  }

  const snow = points(600), sn = snow.geometry.attributes;
  for (let i = 0; i < 600; i++) { sn.position.array.set([rnd(-30,30), rnd(0,25), rnd(-35,6)], i*3); sn.color.array.set([.4,.42,.55], i*3); sn.size.array[i] = .09; }
  scene.add(snow);
  const shoot = points(30); scene.add(shoot); let sx = 0, sy = 40, st = 9;

  const flash = new THREE.PointLight('#ffffff', 0, 70, 1); flash.position.set(0, 12, -6); scene.add(flash);
  let slot = 0;
  return {
    moon,
    react(x, color, layer) {
      if (layer > 1) return;
      flash.color.copy(color); flash.intensity = layer ? 8 : 18;
      water.uniforms.fx.value.setComponent(slot, x * .15); water.uniforms.f.value[slot].copy(color); slot = (slot + 1) % 4;
    },
    update(t, dt) {
      water.uniforms.t.value = t; water.uniforms.mx.value = moon.position.x * .15;
      water.uniforms.f.value.forEach(c => c.multiplyScalar(Math.exp(-dt))); flash.intensity *= Math.exp(-2.5*dt);
      animateFlowers(t);
      clouds.forEach(c => { c.position.x += dt*.4; if (c.position.x > 90) c.position.x = -90; });
      for (let i = 0; i < 600; i++) { let y = sn.position.array[i*3+1] - dt*.5; sn.position.array[i*3+1] = y < 0 ? 25 : y; } sn.position.needsUpdate = true;
      st += dt; if (st > 6) { st = 0; sx = rnd(-40,30); sy = rnd(30,45); }
      const q = shoot.geometry.attributes;
      for (let i = 0; i < 30; i++) { const a = st < 1.2 ? (1 - i/30)*(1 - st/1.2) : 0; q.position.array.set([sx + st*22 - i*.25, sy - st*9 + i*.1, -65], i*3); q.color.array.set([a,a,a], i*3); q.size.array[i] = .7; }
      q.position.needsUpdate = q.color.needsUpdate = q.size.needsUpdate = true;
    }
  };
}
