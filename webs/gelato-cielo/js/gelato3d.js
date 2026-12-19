// Gelato Cielo · escena 3D de cono/vaso con bolas de gelato (Three.js)
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

export const FLAVORS = {
  pistacho:      { name: 'Pistacho tostado',     color: '#B7C487', vein: '#8FA35A', veinAmt: 0.35, speck: '#6C7F3A', bits: [{ c: '#7E9A3E', c2: '#C9A66B', n: 34, s: 0.07, shape: 'chunk' }] },
  stracciatella: { name: 'Stracciatella',        color: '#F3ECDD', vein: '#3A2117', veinAmt: 0.9,  speck: '#4A2C1F', bits: [{ c: '#2A1810', n: 30, s: 0.085, shape: 'shard' }] },
  chocolate:     { name: 'Chocolate amargo 70%', color: '#5B3324', vein: '#3B1E14', veinAmt: 0.5,  speck: '#2A140D', bits: [{ c: '#2A160F', n: 22, s: 0.06, shape: 'chunk' }] },
  fresa:         { name: 'Fresa albahaca',       color: '#F2A1B0', vein: '#C8324F', veinAmt: 0.85, speck: '#3F6B27', bits: [{ c: '#4E7A2E', n: 22, s: 0.035, shape: 'fleck' }, { c: '#B8203F', n: 12, s: 0.06, shape: 'chunk' }] },
  mango:         { name: 'Mango habanero',       color: '#F6A43A', vein: '#E0601E', veinAmt: 0.6,  speck: '#C2321A', bits: [{ c: '#C8301B', n: 18, s: 0.03, shape: 'fleck' }] },
  coco:          { name: 'Coco maracuyá',        color: '#F7F2E6', vein: '#EEB322', veinAmt: 0.95, speck: '#D9CBB0', bits: [{ c: '#1E1A16', n: 26, s: 0.026, shape: 'seed' }, { c: '#F0B92E', n: 10, s: 0.06, shape: 'shard' }] },
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- ruido 3D (Perlin mejorado) ---------- */
const P = new Uint8Array(512);
(() => { const p = [...Array(256).keys()]; let s = 1337; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; })();
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
function grad(h, x, y, z) { const u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
function noise(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
function fbm(x, y, z, o = 4) { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < o; i++) { a += amp * noise(x * f, y * f, z * f); f *= 2.03; amp *= 0.5; } return a; }
function rand(seed) { let s = Math.floor(seed * 1000) % 233280 + 1; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

/* ---------- texturas compartidas ---------- */
let grainTex = null;
function grainTexture() {
  if (grainTex) return grainTex;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    // cristales finos + poros: lo que hace que el gelato no parezca plástico
    const v = 0.5 + 0.28 * noise(i / 6, j / 6, 0.5) + 0.16 * noise(i / 2.2, j / 2.2, 3.1) + 0.12 * noise(i / 22, j / 22, 7.7);
    const pore = noise(i / 3.5, j / 3.5, 9.2) > 0.42 ? -0.35 : 0;
    const g = Math.max(0, Math.min(255, (v + pore) * 255)), k = (j * N + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  grainTex = new THREE.CanvasTexture(c); grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.repeat.set(3, 2);
  return grainTex;
}

function scoopGeometry(seed, f) {
  const g = new THREE.SphereGeometry(1, 150, 100);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color(f.color), vein = new THREE.Color(f.vein), speck = new THREE.Color(f.speck), c = new THREE.Color();
  const v = new THREE.Vector3();
  const sx = seed * 3.7, sy = seed * 1.9;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const ang = Math.atan2(v.z, v.x);
    // forma: bulto general + rizos que deja la cuchara al enrollar la bola
    const big = fbm(v.x * 1.3 + sx, v.y * 1.3 + sy, v.z * 1.3, 3);
    const curl = Math.sin(ang * 2 + v.y * 7 + big * 6 + seed) ;
    const ridge = Math.pow(1 - Math.abs(curl), 6) * 0.06;            // crestas de la cuchara
    const lumps = fbm(v.x * 3.2 + sx, v.y * 3.2, v.z * 3.2 + sy, 3) * 0.075;   // grumos
    const crumbs = Math.max(0, noise(v.x * 14 + sx, v.y * 14, v.z * 14)) * 0.018; // bordes rotos
    let r = 1 + big * 0.12 + ridge + lumps + crumbs;
    let x = v.x * r, y = v.y * r, z = v.z * r;
    let lip = 0;
    if (y < -0.3) { // labio que se desborda donde la bola se apoya
      const t = -0.3 - y;
      const ruffle = 1.05 + 0.05 * Math.sin(ang * 9 + seed + big * 4) + 0.04 * noise(ang * 3, seed, 1);
      const k = Math.min(1, t / 0.18);
      x *= 1 + (ruffle - 1) * k; z *= 1 + (ruffle - 1) * k;
      y = -0.3 - t * 0.5;
      lip = k;
    }
    p.setXYZ(i, x, y, z);
    // color: cavidades más oscuras, vetas del sabor, puntitos
    const cavity = THREE.MathUtils.clamp(0.5 + (lumps + ridge * 0.5) * 4 - lip * 0.25, 0, 1);
    const shade = 0.72 + 0.34 * cavity + 0.08 * v.y;
    c.copy(base).multiplyScalar(shade);
    const vn = fbm(v.x * 2.2 + sy, v.y * 2.2 + seed, v.z * 2.2, 4);
    const band = Math.pow(1 - Math.min(1, Math.abs(vn) * (f.veinAmt > 0.8 ? 9 : 5)), 3) * f.veinAmt;
    c.lerp(vein, band);
    if (noise(v.x * 26 + seed, v.y * 26, v.z * 26) > 0.5) c.lerp(speck, 0.55);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Cono de galleta: cuadros en relieve, horneado irregular y borde bañado en chocolate con chispas.
// El borde del cono (uv.y = 0) cae en la parte de abajo del lienzo.
let coneTex = null;
function coneTextures() {
  if (coneTex) return coneTex;
  const W = 1024, H = 512, COLS = 16, ROWS = 8, cw = W / COLS, ch = H / ROWS;
  const BAND = 0.2 * H; // franja de chocolate junto al borde
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [mc, m] = mk(), [bc, b] = mk(), [rc, r] = mk();
  const rnd = rand(77);
  // borde ondulado del chocolate, con gotas hacia la punta
  const edge = [];
  const dripLen = [38, 22, 52, 30, 44, 26, 34];
  for (let x = 0; x <= W; x += 3) {
    let y = H - BAND + 8 * Math.sin((x / W) * Math.PI * 10) + 4 * Math.sin((x / W) * Math.PI * 26 + 1.3);
    const k = Math.floor((x + 40) / 170), d = Math.abs(((x + 40) % 170) - 85);
    if (d < 16) y -= dripLen[k % dripLen.length] * Math.pow(Math.cos((d / 16) * Math.PI / 2), 0.6);
    edge.push([x, y]);
  }
  const bandPath = (ctx) => { ctx.beginPath(); ctx.moveTo(0, H); edge.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(W, H); ctx.closePath(); };

  // --- color ---
  const g = m.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#C98A45'); g.addColorStop(0.6, '#DDA45C'); g.addColorStop(1, '#E7B46C');
  m.fillStyle = g; m.fillRect(0, 0, W, H);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = i * cw, y = j * ch, p = 9;
    // bolsillo hundido: más oscuro arriba-izquierda, luz abajo-derecha
    const pg = m.createLinearGradient(x + p, y + p, x + cw - p, y + ch - p);
    const tone = 0.9 + rnd() * 0.2;
    pg.addColorStop(0, `rgba(120,64,22,${0.55 * tone})`); pg.addColorStop(0.55, `rgba(176,104,44,${0.35 * tone})`); pg.addColorStop(1, `rgba(255,214,150,${0.35 * tone})`);
    m.fillStyle = pg; m.beginPath(); m.roundRect(x + p, y + p, cw - 2 * p, ch - 2 * p, 7); m.fill();
  }
  // cresta tostada entre bolsillos
  m.strokeStyle = 'rgba(150,84,30,.45)'; m.lineWidth = 3;
  for (let i = 0; i <= COLS; i++) { m.beginPath(); m.moveTo(i * cw, 0); m.lineTo(i * cw, H); m.stroke(); }
  for (let j = 0; j <= ROWS; j++) { m.beginPath(); m.moveTo(0, j * ch); m.lineTo(W, j * ch); m.stroke(); }
  // horneado irregular
  for (let k = 0; k < 90; k++) {
    const x = rnd() * W, y = rnd() * H, rr = 20 + rnd() * 70;
    const sg = m.createRadialGradient(x, y, 0, x, y, rr);
    sg.addColorStop(0, `rgba(${rnd() < 0.5 ? '120,60,18' : '255,220,160'},${0.08 + rnd() * 0.1})`); sg.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = sg; m.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let k = 0; k < 4000; k++) { m.fillStyle = `rgba(${rnd() < 0.6 ? '110,55,15' : '255,235,200'},${rnd() * 0.22})`; m.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
  // chocolate
  m.save(); bandPath(m); m.clip();
  const cg = m.createLinearGradient(0, H - BAND - 40, 0, H);
  cg.addColorStop(0, '#3E2216'); cg.addColorStop(1, '#2B160D');
  m.fillStyle = cg; m.fillRect(0, 0, W, H);
  const sprinkle = ['#F294A8', '#B9C98C', '#F7A833', '#7CC3E8', '#FFFDF8'];
  for (let k = 0; k < 160; k++) {
    m.save(); m.translate(rnd() * W, H - BAND * 0.85 + rnd() * BAND * 0.8); m.rotate(rnd() * Math.PI);
    m.fillStyle = sprinkle[k % sprinkle.length]; m.beginPath(); m.roundRect(-6, -2, 12, 4, 2); m.fill(); m.restore();
  }
  m.restore();

  // --- relieve ---
  b.fillStyle = '#fff'; b.fillRect(0, 0, W, H);
  b.filter = 'blur(4px)'; b.fillStyle = '#1a1a1a';
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { b.beginPath(); b.roundRect(i * cw + 10, j * ch + 10, cw - 20, ch - 20, 8); b.fill(); }
  b.filter = 'none';
  b.fillStyle = '#d8d8d8'; bandPath(b); b.fill();
  // --- rugosidad (canal verde): galleta mate, chocolate brillante ---
  r.fillStyle = 'rgb(0,215,0)'; r.fillRect(0, 0, W, H);
  r.fillStyle = 'rgb(0,80,0)'; bandPath(r); r.fill();

  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  coneTex = { map: tex(mc, true), bump: tex(bc), rough: tex(rc) };
  return coneTex;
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
  shard: new THREE.BoxGeometry(1.7, 0.28, 1.1),
  fleck: new THREE.BoxGeometry(1, 0.18, 0.6),
  seed: new THREE.SphereGeometry(1, 10, 8).scale(1, 0.7, 1.3),
};

function scoopMaterial(f) {
  const tex = grainTexture();
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.5, roughnessMap: tex, bumpMap: tex, bumpScale: 1.1,
    sheen: 0.6, sheenColor: new THREE.Color(f.color).lerp(new THREE.Color('#ffffff'), 0.6), sheenRoughness: 0.5,
    clearcoat: 0.35, clearcoatRoughness: 0.45, // brillo húmedo de gelato recién servido
  });
}

function makeScoop(id, seed, withDrips) {
  const f = FLAVORS[id];
  const group = new THREE.Group();
  const mat = scoopMaterial(f);
  const body = new THREE.Mesh(scoopGeometry(seed, f), mat);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  const r = rand(seed * 13 + 7);
  if (withDrips) { // escurridos que bajan por el cono
    const dmat = mat.clone(); dmat.vertexColors = false; dmat.color = new THREE.Color(f.color).multiplyScalar(0.92);
    for (let i = 0; i < 4; i++) {
      const a = r() * Math.PI * 2, len = 0.25 + r() * 0.45;
      const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.08 + r() * 0.05, len, 6, 14), dmat);
      d.position.set(Math.cos(a) * 0.98, -0.4 - len / 2, Math.sin(a) * 0.98);
      d.rotation.set(-Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32);
      d.castShadow = true;
      group.add(d);
    }
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), spinQ = new THREE.Quaternion();
  f.bits.forEach((b) => {
    const mats = new THREE.MeshPhysicalMaterial({ color: b.c2 ? '#ffffff' : b.c, roughness: b.shape === 'shard' ? 0.3 : 0.6, clearcoat: b.shape === 'shard' ? 0.6 : 0 });
    const im = new THREE.InstancedMesh(bitGeo[b.shape], mats, b.n);
    im.castShadow = true;
    const tint = new THREE.Color();
    for (let i = 0; i < b.n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(1 - r() * 1.3);
      nrm.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      pos.copy(nrm).multiplyScalar(0.99 + r() * 0.04); // medio hundidos en la superficie
      q.setFromUnitVectors(up, nrm); spinQ.setFromAxisAngle(nrm, r() * 6); q.premultiply(spinQ);
      if (b.shape === 'shard') q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r() - 0.5, 0, r() - 0.5)));
      const k = b.s * (0.55 + r() * 0.9); if (b.shape === 'chunk') s.set(k * (1 + r() * 0.6), k * (0.45 + r() * 0.35), k * (0.8 + r() * 0.4)); else s.set(k, k, k);
      m4.compose(pos, q, s); im.setMatrixAt(i, m4);
      if (b.c2) im.setColorAt(i, tint.set(r() < 0.35 ? b.c2 : b.c));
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
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.6, opts.distance || 10.5);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight('#DDF1FF', '#E9C9A3', 0.9));
  const key = new THREE.DirectionalLight('#FFF1DC', 2.6); key.position.set(3.5, 7, 5);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5, near: 1, far: 20 });
  scene.add(key);
  const rim = new THREE.DirectionalLight('#A9DBF7', 2.2); rim.position.set(-5, 3, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight('#FFD9E2', 0.5); fill.position.set(-3, -2, 4); scene.add(fill);

  const root = new THREE.Group(); scene.add(root);      // inclinación por puntero
  const spin = new THREE.Group(); root.add(spin);        // giro
  const stack = new THREE.Group(); spin.add(stack);      // contenido centrado

  // contenedores
  const cone = new THREE.Group();
  const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(1.02, 2.9, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: coneTextures().map, bumpMap: coneTextures().bump, bumpScale: 3, roughnessMap: coneTextures().rough, roughness: 1, side: THREE.DoubleSide }));
  coneMesh.receiveShadow = true; coneMesh.castShadow = true;
  coneMesh.rotation.x = Math.PI; coneMesh.position.y = -1.45; cone.add(coneMesh);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.11, 20, 96), new THREE.MeshPhysicalMaterial({ color: '#33190F', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
  lip.receiveShadow = true;
  lip.rotation.x = Math.PI / 2; cone.add(lip);

  const cup = new THREE.Group();
  const cupMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.95, 1.5, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: cupTexture(), roughness: 0.55, side: THREE.DoubleSide }));
  cupMesh.position.y = -0.75; cupMesh.receiveShadow = true; cup.add(cupMesh);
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
      m.userData = { base: m.scale.clone(), a, rad, y: -1.8 + r() * 4.4, sp: 0.05 + r() * 0.08, bob: r() * 6, rs: (r() - 0.5) * 1.4 };
      root.add(m); floaters.push(m);
    }
  }

  let vessel = 'cono';
  let scoops = []; // {id, mesh}
  let seedCounter = 1;

  function layout(n, v) {
    if (v === 'cono') {
      return [
        [], [[0, 0.52, 0, 1.0]],
        [[0, 0.52, 0, 1.0], [0, 1.56, 0, 0.88]],
        [[0, 0.52, 0, 1.0], [0, 1.56, 0, 0.88], [0, 2.45, 0, 0.76]],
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
    if (vessel === 'cono') return [-0.2, 0.05, 0.4, 0.75][n];
    return [-0.75, -0.35, -0.35, -0.05][n];
  }

  function relayout(animateNew) {
    const L = layout(scoops.length, vessel);
    scoops.forEach((s, i) => {
      const [x, y, z, k] = L[i];
      if (animateNew === s && gsap && !reduced) {
        s.mesh.position.set(x, y + 1.6, z); s.mesh.scale.setScalar(k * 0.25);
        gsap.to(s.mesh.position, { y, duration: 0.8, ease: 'bounce.out' });
        gsap.to(s.mesh.scale, { x: k, z: k, duration: 0.45, ease: 'back.out(2)' });
        gsap.fromTo(s.mesh.scale, { y: k * 0.25 }, { y: k, duration: 1.1, ease: 'elastic.out(1, 0.35)', delay: 0.2 });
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
    const mesh = makeScoop(id, seedCounter++ * 1.37, false);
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

  const tmpV = new THREE.Vector3();
  let orbit = 1, orbitY = 1;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const base = opts.distance || 10.5;
    camera.position.z = camera.aspect < 0.8 ? base * (0.8 / camera.aspect) * 0.92 : base;
    camera.updateProjectionMatrix();
    // medio ancho/alto visible en el plano de la escena, menos un margen
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    orbit = Math.min(1, (halfW - 0.6) / 4.9);
    orbitY = Math.min(1, (halfH - 0.6) / 2.8);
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
        m.position.set(Math.cos(a) * u.rad * orbit, (u.y + Math.sin(t * 0.9 + u.bob) * 0.25) * orbitY, Math.sin(a) * u.rad * 0.55 - 0.5);
        m.rotation.x = t * u.rs; m.rotation.y = t * u.rs * 0.7;
        // nunca tocan el borde del lienzo: se encogen antes de llegar
        m.getWorldPosition(tmpV).project(camera);
        const edge = Math.max(Math.abs(tmpV.x), Math.abs(tmpV.y));
        const k = THREE.MathUtils.smoothstep(1 - edge, 0.04, 0.2);
        m.scale.copy(m.userData.base).multiplyScalar(k);
        m.visible = k > 0.01;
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
