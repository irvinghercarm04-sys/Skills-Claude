// Gelato Cielo · escena 3D de cono/vaso con bolas de gelato (Three.js)
import * as THREE from '../vendor/three.module.min.js';

export const FLAVORS = {
  pistacho:      { name: 'Pistacho tostado',      color: '#B9C98C', sheen: '#E6EFC9', bits: [{ c: '#6E8E36', n: 46, s: 0.06, shape: 'chunk' }] },
  stracciatella: { name: 'Stracciatella',         color: '#F5EDDF', sheen: '#FFFFFF', bits: [{ c: '#2A1A13', n: 40, s: 0.075, shape: 'shard' }] },
  chocolate:     { name: 'Chocolate amargo 70%',  color: '#5A3224', sheen: '#8C5A45', bits: [{ c: '#2A160F', n: 26, s: 0.06, shape: 'chunk' }] },
  fresa:         { name: 'Fresa albahaca',        color: '#F294A8', sheen: '#FFD3DC', bits: [{ c: '#4E7A2E', n: 30, s: 0.035, shape: 'fleck' }, { c: '#C9334F', n: 18, s: 0.05, shape: 'chunk' }] },
  mango:         { name: 'Mango habanero',        color: '#F7A833', sheen: '#FFE0A3', bits: [{ c: '#D8361E', n: 30, s: 0.035, shape: 'fleck' }] },
  coco:          { name: 'Coco maracuyá',         color: '#F8F3E8', sheen: '#FFFFFF', bits: [{ c: '#F0B92E', n: 34, s: 0.07, shape: 'shard' }, { c: '#1E1A16', n: 22, s: 0.028, shape: 'seed' }] },
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- utilidades ---------- */
function rand(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

function scoopGeometry(seed) {
  const g = new THREE.SphereGeometry(1, 120, 80);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const ang = Math.atan2(v.z, v.x);
    const n =
      0.045 * Math.sin(3.1 * v.x + 1.7 * v.y + seed) +
      0.03 * Math.sin(5.3 * v.y - 2.1 * v.z + seed * 2.1) +
      0.02 * Math.sin(9.7 * v.z + 4.1 * v.x + seed * 0.7) +
      0.022 * Math.sin(ang * 3 + v.y * 9 + seed); // surco de la cuchara
    let r = 1 + n;
    let x = v.x * r, y = v.y * r, z = v.z * r;
    if (y < -0.42) { // falda ondulada donde la bola se apoya
      const t = (-0.42 - y);
      y = -0.42 - t * 0.28;
      const ruffle = 1.1 + 0.06 * Math.sin(ang * 11 + seed) + 0.03 * Math.sin(ang * 23);
      x *= ruffle; z *= ruffle;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function waffleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#D89A52'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#A8682C'; x.lineWidth = 14;
  for (let i = -256; i < 512; i += 64) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke();
    x.beginPath(); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke();
  }
  x.strokeStyle = 'rgba(255,220,160,.35)'; x.lineWidth = 3;
  for (let i = -256; i < 512; i += 64) {
    x.beginPath(); x.moveTo(i + 6, 0); x.lineTo(i + 262, 256); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function cupTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#7CC3E8';
  for (let i = 0; i < 512; i += 64) x.fillRect(i, 0, 26, 128);
  x.fillStyle = '#2A1B17'; x.fillRect(0, 108, 512, 20);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(42,27,23,.38)'); g.addColorStop(1, 'rgba(42,27,23,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const bitGeo = {
  chunk: new THREE.DodecahedronGeometry(1, 0),
  shard: new THREE.BoxGeometry(1.6, 0.35, 1),
  fleck: new THREE.BoxGeometry(1, 0.2, 0.6),
  seed: new THREE.SphereGeometry(1, 8, 6),
};

function makeScoop(id, seed) {
  const f = FLAVORS[id];
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: f.color, roughness: 0.68, metalness: 0,
    sheen: 1, sheenColor: new THREE.Color(f.sheen), sheenRoughness: 0.45,
    clearcoat: 0.12, clearcoatRoughness: 0.6,
  });
  const body = new THREE.Mesh(scoopGeometry(seed), mat);
  group.add(body);
  const r = rand(seed * 13 + 7);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), pos = new THREE.Vector3();
  f.bits.forEach((b) => {
    const im = new THREE.InstancedMesh(bitGeo[b.shape], new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.5 }), b.n);
    for (let i = 0; i < b.n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(1 - r() * 1.25); // casquete superior
      pos.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).multiplyScalar(1.0);
      e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e);
      const k = b.s * (0.6 + r() * 0.8); s.set(k, k, k);
      m4.compose(pos, q, s); im.setMatrixAt(i, m4);
    }
    group.add(im);
  });
  group.userData.id = id;
  return group;
}

/* ---------- escena ---------- */
export function createGelatoScene(canvas, opts = {}) {
  const gsap = window.gsap;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.6, opts.distance || 10.5);

  scene.add(new THREE.HemisphereLight('#DDF1FF', '#F3D9B8', 1.6));
  const key = new THREE.DirectionalLight('#FFF3E0', 2.4); key.position.set(4, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#9FD6F5', 1.8); rim.position.set(-5, 3, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight('#FFD9E2', 0.6); fill.position.set(-3, -2, 4); scene.add(fill);

  const root = new THREE.Group(); scene.add(root);      // inclinación por puntero
  const spin = new THREE.Group(); root.add(spin);        // giro
  const stack = new THREE.Group(); spin.add(stack);      // contenido centrado

  // contenedores
  const cone = new THREE.Group();
  const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(1.02, 2.9, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: waffleTexture(), roughness: 0.85, side: THREE.DoubleSide }));
  coneMesh.rotation.x = Math.PI; coneMesh.position.y = -1.45; cone.add(coneMesh);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.09, 16, 64), new THREE.MeshStandardMaterial({ color: '#C98944', roughness: 0.8 }));
  lip.rotation.x = Math.PI / 2; cone.add(lip);

  const cup = new THREE.Group();
  const cupMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.95, 1.5, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: cupTexture(), roughness: 0.55, side: THREE.DoubleSide }));
  cupMesh.position.y = -0.75; cup.add(cupMesh);
  const cupBase = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), new THREE.MeshStandardMaterial({ color: '#F4EEE4' }));
  cupBase.rotation.x = -Math.PI / 2; cupBase.position.y = -1.5; cup.add(cupBase);
  const cupLip = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 12, 64), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 }));
  cupLip.rotation.x = Math.PI / 2; cup.add(cupLip);
  const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 0.04), new THREE.MeshStandardMaterial({ color: '#7CC3E8', roughness: 0.4 }));
  spoon.position.set(0.7, 0.75, 0.35); spoon.rotation.z = -0.45; cup.add(spoon);
  cup.visible = false;
  stack.add(cone, cup);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  // ingredientes flotantes (solo héroe)
  const floaters = [];
  if (opts.floaters) {
    const defs = [
      { geo: new THREE.SphereGeometry(0.16, 20, 14), c: '#8DAA4C', sx: 1, sy: 0.7, sz: 1.35 },     // pistache
      { geo: new THREE.BoxGeometry(0.3, 0.3, 0.3), c: '#F6A12C', sx: 1, sy: 1, sz: 1 },            // mango
      { geo: new THREE.BoxGeometry(0.34, 0.1, 0.24), c: '#3A2117', sx: 1, sy: 1, sz: 1 },          // chocolate
      { geo: new THREE.ConeGeometry(0.15, 0.3, 16), c: '#E8455F', sx: 1, sy: 1, sz: 1 },           // fresa
      { geo: new THREE.SphereGeometry(0.2, 20, 14), c: '#F8F3E8', sx: 1, sy: 1, sz: 1 },           // coco
      { geo: new THREE.SphereGeometry(0.11, 16, 12), c: '#F7C843', sx: 1, sy: 1, sz: 1 },          // maracuyá
    ];
    const r = rand(42);
    for (let i = 0; i < 18; i++) {
      const d = defs[i % defs.length];
      const m = new THREE.Mesh(d.geo, new THREE.MeshStandardMaterial({ color: d.c, roughness: 0.55 }));
      m.scale.set(d.sx, d.sy, d.sz);
      const a = (i / 18) * Math.PI * 2 + r() * 0.3;
      const rad = 3.1 + r() * 1.6;
      m.userData = { a, rad, y: -1.8 + r() * 4.4, sp: 0.05 + r() * 0.08, bob: r() * 6, rs: (r() - 0.5) * 1.4 };
      root.add(m); floaters.push(m);
    }
  }

  let vessel = 'cono';
  let scoops = []; // {id, mesh}
  let seedCounter = 1;

  function layout(n, v) {
    if (v === 'cono') {
      return [
        [], [[0, 0.5, 0, 0.98]],
        [[0, 0.5, 0, 0.98], [0, 1.42, 0, 0.86]],
        [[0, 0.5, 0, 0.98], [0, 1.42, 0, 0.86], [0, 2.2, 0, 0.74]],
      ][n];
    }
    return [
      [], [[0, 0.35, 0, 1.08]],
      [[-0.55, 0.32, 0.05, 0.86], [0.55, 0.3, -0.05, 0.86]],
      [[-0.58, 0.3, 0.1, 0.8], [0.58, 0.28, 0.05, 0.8], [0, 1.08, -0.05, 0.74]],
    ][n];
  }

  function stackCenter() {
    const n = scoops.length;
    if (vessel === 'cono') return [-0.1, 0.2, 0.55, 0.95][n];
    return [-0.75, -0.35, -0.35, -0.05][n];
  }

  function relayout(animateNew) {
    const L = layout(scoops.length, vessel);
    scoops.forEach((s, i) => {
      const [x, y, z, k] = L[i];
      if (animateNew === s && gsap && !reduced) {
        s.mesh.position.set(x, y + 4.5, z); s.mesh.scale.setScalar(k * 0.7);
        gsap.to(s.mesh.position, { y, duration: 0.85, ease: 'bounce.out' });
        gsap.to(s.mesh.scale, { x: k, z: k, duration: 0.5, ease: 'power2.out' });
        gsap.fromTo(s.mesh.scale, { y: k * 0.7 }, { y: k, duration: 1.1, ease: 'elastic.out(1, 0.35)', delay: 0.35 });
        gsap.fromTo(s.mesh.rotation, { y: -1.2 }, { y: s.mesh.rotation.y, duration: 1, ease: 'power3.out' });
      } else if (gsap && !reduced) {
        gsap.to(s.mesh.position, { x, y, z, duration: 0.6, ease: 'power3.out' });
        gsap.to(s.mesh.scale, { x: k, y: k, z: k, duration: 0.6, ease: 'power3.out' });
      } else {
        s.mesh.position.set(x, y, z); s.mesh.scale.setScalar(k);
      }
    });
    const cy = -stackCenter();
    if (gsap && !reduced) gsap.to(stack.position, { y: cy, duration: 0.8, ease: 'power3.out' });
    else stack.position.y = cy;
  }

  function addScoop(id) {
    const mesh = makeScoop(id, seedCounter++ * 1.37);
    mesh.rotation.y = Math.random() * 6;
    stack.add(mesh);
    const s = { id, mesh };
    scoops.push(s);
    relayout(s);
  }

  function removeAt(i) {
    const [s] = scoops.splice(i, 1);
    if (gsap && !reduced) {
      gsap.to(s.mesh.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.35, ease: 'back.in(2)', onComplete: () => stack.remove(s.mesh) });
    } else stack.remove(s.mesh);
    relayout();
  }

  function setScoops(ids) {
    // conserva las bolas que ya coinciden en orden y anima el resto
    let i = 0;
    while (i < scoops.length && i < ids.length && scoops[i].id === ids[i]) i++;
    for (let j = scoops.length - 1; j >= i; j--) removeAt(j);
    ids.slice(i).forEach((id, k) => setTimeout(() => addScoop(id), reduced ? 0 : k * 160));
  }

  function setVessel(v) {
    if (v === vessel) return;
    vessel = v;
    const show = v === 'cono' ? cone : cup, hide = v === 'cono' ? cup : cone;
    if (gsap && !reduced) {
      gsap.to(hide.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, ease: 'power2.in', onComplete: () => { hide.visible = false; } });
      show.visible = true; show.scale.setScalar(0.01);
      gsap.to(show.scale, { x: 1, y: 1, z: 1, duration: 0.7, delay: 0.2, ease: 'back.out(1.8)' });
    } else { hide.visible = false; show.visible = true; show.scale.setScalar(1); }
    relayout();
  }

  // interacción: inclinación con el puntero + arrastrar para girar
  let tx = 0, ty = 0, vel = 0, dragging = false, lastX = 0;
  const host = opts.pointerTarget || canvas;
  host.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    tx = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    ty = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    if (dragging) { vel = (e.clientX - lastX) * 0.012; lastX = e.clientX; }
  });
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  const up = () => { dragging = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  host.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const base = opts.distance || 10.5;
    camera.position.z = camera.aspect < 0.8 ? base * (0.8 / camera.aspect) * 0.92 : base;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true, t0 = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(canvas);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = (now - t0) / 1000;
    if (!reduced) {
      root.rotation.x += (tx - root.rotation.x) * 0.06;
      root.rotation.z += (-ty * 0.25 - root.rotation.z) * 0.06;
      spin.rotation.y += vel + (dragging ? 0 : 0.0035);
      vel *= 0.94;
      root.position.y = Math.sin(t * 1.1) * 0.12;
      floaters.forEach((m) => {
        const u = m.userData;
        const a = u.a + t * u.sp;
        m.position.set(Math.cos(a) * u.rad, u.y + Math.sin(t * 0.9 + u.bob) * 0.25, Math.sin(a) * u.rad * 0.55 - 0.5);
        m.rotation.x = t * u.rs; m.rotation.y = t * u.rs * 0.7;
      });
    }
    const lowest = vessel === 'cono' ? -2.9 : -1.5;
    shadow.position.y = stack.position.y + lowest - 0.35 + root.position.y * 0.2;
    shadow.material.opacity = 0.85 - root.position.y;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  if (opts.initial) setScoops(opts.initial);
  if (opts.vessel) setVessel(opts.vessel);

  return { setScoops, setVessel, get scoops() { return scoops.map((s) => s.id); } };
}
