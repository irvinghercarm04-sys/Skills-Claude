/* Tostaduría Bruma — interacción y animaciones */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, parent) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(el);
  return el;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const hasGsap = typeof window.gsap !== 'undefined';
const money = (n) => n.toLocaleString('es-MX');
const rand = (a, b) => a + Math.random() * (b - a);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

/* ---------------------------------------------------------------
   Datos del menú
---------------------------------------------------------------- */
const MENU = {
  calientes: [
    { id: 'espresso', name: 'Espresso doble', price: 45, desc: 'Dos tiros de nuestro tueste medio, con crema espesa.', art: 'p-espresso', c: '#E3D3C0' },
    { id: 'americano', name: 'Americano de especialidad', price: 52, desc: 'Espresso alargado con agua a 92 °C. Limpio y dulce.', art: 'p-americano', c: '#F4C7B6' },
    { id: 'latte', name: 'Latte vainilla de la casa', price: 68, desc: 'Leche vaporizada y jarabe de vainilla que hacemos aquí.', art: 'p-latte', c: '#F3E3C7' },
    { id: 'cappuccino', name: 'Cappuccino canela', price: 64, desc: 'Espuma sedosa y canela recién molida encima.', art: 'p-cappuccino', c: '#D9E3E6' },
    { id: 'matcha', name: 'Matcha ceremonial', price: 75, desc: 'Batido a mano con chasen, solo o con leche.', art: 'p-matcha', c: '#DCE8C6' },
  ],
  frias: [
    { id: 'coldbrew', name: 'Cold brew cítrico', price: 72, desc: '18 horas de extracción en frío, con cáscara de naranja.', art: 'p-coldbrew', c: '#F6D9B4' },
    { id: 'icedlatte', name: 'Latte helado caramelo salado', price: 74, desc: 'Espresso, leche fría y caramelo con sal de Zapotitlán.', art: 'p-icedlatte', c: '#EFDCC5' },
    { id: 'tonic', name: 'Tonic espresso', price: 76, desc: 'Agua tónica con hielo y un espresso que flota encima.', art: 'p-tonic', c: '#D4E6E1' },
  ],
  pan: [
    { id: 'croissant', name: 'Croissant de mantequilla', price: 55, desc: 'Hojaldre de tres días, horneado cada mañana.', art: 'p-croissant', c: '#F6DDB0' },
    { id: 'panque', name: 'Panqué de limón y amapola', price: 58, desc: 'Húmedo, con glaseado de limón amarillo.', art: 'p-panque', c: '#F3EBB8' },
    { id: 'bagel', name: 'Bagel con queso crema y salmón', price: 115, desc: 'Salmón ahumado, queso crema, alcaparras y eneldo.', art: 'p-bagel', c: '#F6CDBE' },
    { id: 'sandwich', name: 'Sándwich de pavo y pesto', price: 110, desc: 'Pan de masa madre, pavo, pesto de albahaca y arúgula.', art: 'p-sandwich', c: '#DDE8C9' },
  ],
};
const ALL = [...MENU.calientes, ...MENU.frias, ...MENU.pan];

/* ---------------------------------------------------------------
   Partículas (salpicaduras) en un grupo SVG
---------------------------------------------------------------- */
function makeParticles(group, gravity = 900) {
  const list = [];
  function spawn(p) {
    p.el = svgEl('circle', { r: p.r, fill: p.color, cx: p.x, cy: p.y }, group);
    p.life = 0;
    list.push(p);
  }
  function step(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt;
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const floor = typeof p.floor === 'function' ? p.floor() : p.floor;
      if ((p.vy > 0 && p.y >= floor) || p.life > 2) {
        p.el.remove();
        list.splice(i, 1);
        p.onLand?.(p);
        continue;
      }
      p.el.setAttribute('cx', p.x.toFixed(1));
      p.el.setAttribute('cy', p.y.toFixed(1));
    }
  }
  return { spawn, step, clear: () => { list.forEach((p) => p.el.remove()); list.length = 0; } };
}
const systems = [];
if (hasGsap && !reduced) gsap.ticker.add((t, dms) => { const dt = Math.min(dms, 50) / 1000; systems.forEach((s) => s.step(dt)); });

/* ---------------------------------------------------------------
   Héroe: la cafetera sirve en el vaso
---------------------------------------------------------------- */
const hero = (() => {
  const svg = $('.machine');
  if (!svg) return {};
  const fill = $('.m-fill', svg);
  const surf = $('.m-surface', svg);
  const ripple = $('.m-ripple', svg);
  const streams = $$('.m-stream', svg);
  const needle = $('.m-needle', svg);
  const light = $('.m-light', svg);
  const steam = $('.m-steam', svg);
  const cup = $('.m-cup', svg);
  const label = $('[data-brew-t]');
  const btn = $('[data-brew]');
  const fx = makeParticles($('.m-splash', svg), 1100);
  systems.push(fx);

  const TOP = 590, EMPTY = 723, FULL = 634, CX = 510, SX = [474, 547];
  const s = { level: 0, top: TOP, bottom: TOP, flow: 0, bar: 0, t: 0 };
  const surfaceY = () => EMPTY - (EMPTY - FULL) * s.level;
  let busy = false, steamTl, splashAcc = 0;

  function draw() {
    const y = surfaceY();
    fill.setAttribute('y', y.toFixed(1));
    const rx = 55 - (y - FULL) / (EMPTY - FULL) * 10;
    surf.setAttribute('cy', y.toFixed(1));
    surf.setAttribute('rx', Math.max(0, rx).toFixed(1));
    surf.style.opacity = s.level > 0.01 ? 1 : 0;
    const bottom = Math.min(s.bottom, y);
    const top = Math.min(s.top, bottom);
    streams.forEach((st, i) => {
      st.setAttribute('y', top.toFixed(1));
      st.setAttribute('height', Math.max(0, bottom - top).toFixed(1));
      st.setAttribute('width', (3 + 3 * s.flow).toFixed(2));
      st.setAttribute('x', (SX[i] - (3 + 3 * s.flow) / 2).toFixed(1));
    });
    needle.setAttribute('transform', `rotate(${-70 + s.bar * 120})`);
    label.textContent = `Extracción ${Math.round(s.t)} s`;
  }
  function splashTick(dt) {
    const y = surfaceY();
    if (s.flow > 0.2 && s.bottom >= y - 1 && s.top < y - 4) {
      splashAcc += dt;
      while (splashAcc > 0.045) {
        splashAcc -= 0.045;
        const x = SX[Math.random() < 0.5 ? 0 : 1];
        fx.spawn({ x, y: y - 1, vx: rand(-90, 90), vy: rand(-240, -110), r: rand(1.2, 3), color: Math.random() < 0.4 ? '#D8A26A' : '#7A4527', floor: () => surfaceY() });
      }
    }
  }
  if (hasGsap && !reduced) gsap.ticker.add((t, dms) => splashTick(Math.min(dms, 50) / 1000));

  function crown(y) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI;
      fx.spawn({ x: CX + Math.cos(a) * 14, y, vx: Math.cos(a) * rand(60, 150), vy: -Math.sin(a) * rand(160, 300), r: rand(1.5, 3.4), color: '#6E3D22', floor: () => surfaceY() });
    }
  }
  function ripples() {
    return gsap.timeline({ repeat: -1 }).fromTo(ripple, { attr: { rx: 6, ry: 1.5 }, opacity: 0.9 }, { attr: { rx: 40, ry: 4 }, opacity: 0, duration: 0.7, ease: 'power2.out', onStart() { ripple.setAttribute('cy', surfaceY()); } });
  }
  function startSteam() {
    steamTl?.kill();
    const paths = $$('path', steam);
    gsap.to(steam, { opacity: 1, duration: 1 });
    steamTl = gsap.timeline({ repeat: -1 });
    paths.forEach((p, i) => {
      steamTl.fromTo(p, { y: 10, opacity: 0, scaleY: 0.8, transformOrigin: '50% 100%' }, { y: -30, opacity: 0.6, scaleY: 1.1, duration: 1.4, ease: 'sine.out' }, i * 0.5)
        .to(p, { y: -60, opacity: 0, duration: 1.2, ease: 'sine.in' }, i * 0.5 + 1.4);
    });
  }

  function brew(fresh = true) {
    if (busy) return;
    busy = true;
    btn.disabled = true;
    $('[data-brew-label]').textContent = 'Sirviendo…';
    if (reduced || !hasGsap) {
      s.level = 1; s.bar = 0; s.t = 27; s.top = s.bottom = TOP; draw();
      if (hasGsap) gsap.set(steam, { opacity: 1 });
      busy = false; btn.disabled = false; $('[data-brew-label]').textContent = 'Servir otro';
      return;
    }
    let rip;
    const tl = gsap.timeline({ onUpdate: draw, onComplete() { busy = false; btn.disabled = false; $('[data-brew-label]').textContent = 'Servir otro'; } });
    const handle = $('.m-handle', svg), body = $('.m-body', svg);
    let shake;
    if (fresh) {
      tl.to(steam, { opacity: 0, duration: 0.3 })
        .to(cup, { x: 420, rotation: 10, transformOrigin: '50% 100%', duration: 0.55, ease: 'power3.in' })
        .to(handle, { rotation: -38, svgOrigin: '478 535', duration: 0.45, ease: 'power2.inOut' }, '<')
        .add(() => { steamTl?.kill(); s.level = 0; s.t = 0; s.top = s.bottom = TOP; draw(); })
        .set(cup, { x: -420, rotation: -10 })
        .to(cup, { x: 0, rotation: 0, duration: 0.8, ease: 'back.out(1.4)' });
    } else {
      tl.set(handle, { rotation: -38, svgOrigin: '478 535' });
    }
    /* el maneral entra girando y se traba con un pequeño rebote */
    tl.to(handle, { rotation: 4, svgOrigin: '478 535', duration: 0.5, ease: 'power3.in' })
      .to(handle, { rotation: 0, svgOrigin: '478 535', duration: 0.35, ease: 'back.out(3)' })
      .to(body, { y: 2, duration: 0.06, yoyo: true, repeat: 1, ease: 'power1.inOut' }, '<')
      .to(light, { attr: { fill: '#FF6B3D' }, duration: 0.2 })
      .to(s, { bar: 1, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, '<')
      .add(() => { shake = gsap.to(body, { x: 0.8, duration: 0.05, repeat: -1, yoyo: true, ease: 'none' }); })
      .set(s, { flow: 1, top: TOP, bottom: TOP })
      .to(s, { bottom: EMPTY, duration: 0.3, ease: 'power2.in' })
      .add(() => { crown(surfaceY()); rip = ripples(); })
      .to(s, { level: 1, duration: 4.2, ease: 'power1.inOut' })
      .to(s, { t: 27, duration: 4.2, ease: 'none' }, '<')
      .to(s, { flow: 0.35, duration: 1, ease: 'power1.in' }, '-=1')
      .to(s, { top: () => surfaceY(), duration: 0.28, ease: 'power2.in' })
      .add(() => { rip?.kill(); shake?.kill(); gsap.to(body, { x: 0, duration: 0.2 }); gsap.set(ripple, { opacity: 0 }); s.flow = 0; startSteam(); drip(); puff(); })
      .to(s, { bar: 0, duration: 0.9, ease: 'power2.out' })
      .to(light, { attr: { fill: '#5A6470' }, duration: 0.3 }, '<');
  }
  /* bocanada de vapor en la lanceta */
  function puff() {
    const g = $('.m-wand-puff', svg);
    for (let i = 0; i < 7; i++) {
      const c = svgEl('circle', { cx: 778, cy: 650, r: 6, fill: '#fff', opacity: 0 }, g);
      gsap.timeline({ delay: 0.4 + i * 0.07, onComplete: () => c.remove() })
        .to(c, { opacity: 0.55, duration: 0.15 })
        .to(c, { attr: { cx: 778 + rand(-30, 30), cy: 650 - rand(60, 130), r: rand(14, 26) }, opacity: 0, duration: rand(1.2, 1.8), ease: 'power1.out' }, 0.05);
    }
  }
  function drip() {
    [0, 0.5].forEach((d, i) => {
      const c = svgEl('ellipse', { cx: SX[i], cy: TOP, rx: 2.4, ry: 3.4, fill: '#6E3D22' }, $('.m-splash', svg));
      gsap.fromTo(c, { attr: { cy: TOP } }, { attr: { cy: surfaceY() }, duration: 0.45, delay: 0.3 + d, ease: 'power2.in', onComplete() {
        c.remove();
        fx.spawn({ x: SX[i], y: surfaceY() - 1, vx: 0, vy: -120, r: 1.8, color: '#7A4527', floor: () => surfaceY() });
      } });
    });
  }
  btn?.addEventListener('click', () => brew(true));
  svg.addEventListener('click', () => brew(true));
  svg.style.cursor = 'pointer';
  draw();
  return { brew };
})();

/* ---------------------------------------------------------------
   Arma tu café
---------------------------------------------------------------- */
const ICON = {
  liquid: '<path d="M15 3c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15Z" fill="rgba(255,255,255,.9)"/>',
  foam: '<path d="M6 20a5 5 0 0 1 3-9 6 6 0 0 1 11-1 5 5 0 0 1 4 10Z" fill="rgba(255,255,255,.95)" stroke="rgba(0,0,0,.15)"/>',
  ice: '<rect x="7" y="7" width="16" height="16" rx="4" fill="rgba(255,255,255,.85)" stroke="rgba(28,35,48,.35)" transform="rotate(12 15 15)"/>',
  syrup: '<path d="M11 3h8v5l3 4v13a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V12l3-4Z" fill="rgba(255,255,255,.88)"/>',
  spice: '<g fill="rgba(255,255,255,.95)"><circle cx="9" cy="10" r="2.4"/><circle cx="18" cy="8" r="2"/><circle cx="14" cy="16" r="2.6"/><circle cx="22" cy="17" r="2"/><circle cx="9" cy="21" r="2"/><circle cx="18" cy="23" r="2.4"/></g>',
  sugar: '<g fill="rgba(255,255,255,.95)" stroke="rgba(28,35,48,.25)"><rect x="6" y="12" width="10" height="10" rx="2"/><rect x="14" y="7" width="10" height="10" rx="2" transform="rotate(14 19 12)"/></g><g fill="rgba(255,255,255,.9)"><circle cx="20" cy="23" r="1.3"/><circle cx="24" cy="20" r="1"/></g>',
  garnish: '<circle cx="15" cy="15" r="11" fill="rgba(255,255,255,.9)"/><g stroke="#F29A3A" stroke-width="2"><path d="M15 6v18M6 15h18M9 9l12 12M21 9 9 21"/></g>',
};
const INGS = [
  { id: 'espresso', name: 'Espresso', note: 'Doble, 60 ml', type: 'liquid', color: '#5A2C12', amt: 0.2, hot: 1, tint: 3 },
  { id: 'coldbrew', name: 'Cold brew', note: '18 h en frío', type: 'liquid', color: '#2E1A10', amt: 0.34, cold: 1, tint: 3 },
  { id: 'matcha', name: 'Matcha', note: 'Ceremonial', type: 'liquid', color: '#7FA347', amt: 0.16, hot: 1, tint: 2.2 },
  { id: 'agua', name: 'Agua caliente', short: 'Agua', note: 'A 92 °C', type: 'liquid', color: '#BFE0EC', alpha: 0.42, amt: 0.3, hot: 1, tint: 0.15, diluent: 1 },
  { id: 'leche', name: 'Leche vaporizada', short: 'Leche', note: 'Entera o vegetal', type: 'liquid', color: '#F4E2C6', amt: 0.3, tint: 1 },
  { id: 'espuma', name: 'Espuma de leche', short: 'Espuma', note: 'Sedosa', type: 'foam', color: '#FFFDF8', amt: 0.12 },
  { id: 'azucar', name: 'Azúcar', note: 'Mascabado', type: 'sugar', color: '#D9BE8C', amt: 0 },
  { id: 'hielo', name: 'Hielo', note: 'Tres cubos', type: 'ice', amt: 0, cold: 1 },
  { id: 'vainilla', name: 'Vainilla', note: 'Jarabe de la casa', type: 'syrup', color: '#E2BD7A', amt: 0.05, tint: 0.4 },
  { id: 'caramelo', name: 'Caramelo salado', short: 'Caramelo', note: 'Hecho aquí', type: 'syrup', color: '#C7762E', amt: 0.05, drizzle: 1, tint: 0.6 },
  { id: 'canela', name: 'Canela', note: 'Recién molida', type: 'spice', color: '#9A5A2C', amt: 0 },
  { id: 'naranja', name: 'Naranja', note: 'Cáscara fresca', type: 'garnish', color: '#F29A3A', amt: 0, cold: 1 },
];
const SWATCH = { espresso: '#5A321C', coldbrew: '#3A2519', matcha: '#7FA347', agua: '#7FB2C9', leche: '#D8C7AE', espuma: '#C9BCA8', azucar: '#C9A877', hielo: '#A9C7D6', vainilla: '#D8AE5E', caramelo: '#C7762E', canela: '#9A5A2C', naranja: '#F29A3A' };
const ING = Object.fromEntries(INGS.map((i) => [i.id, i]));
const RECIPES = [
  { name: 'Espresso doble', price: 45, req: ['espresso'], opt: [] },
  { name: 'Americano de especialidad', price: 52, req: ['espresso', 'agua'], opt: [] },
  { name: 'Latte vainilla de la casa', price: 68, req: ['espresso', 'leche', 'vainilla'], opt: ['espuma'] },
  { name: 'Cappuccino canela', price: 64, req: ['espresso', 'leche', 'espuma', 'canela'], opt: [] },
  { name: 'Matcha ceremonial', price: 75, req: ['matcha'], opt: ['leche', 'agua', 'espuma', 'hielo'] },
  { name: 'Cold brew cítrico', price: 72, req: ['coldbrew', 'naranja'], opt: ['hielo'] },
  { name: 'Latte helado caramelo salado', price: 74, req: ['espresso', 'leche', 'hielo', 'caramelo'], opt: [] },
];
const BASE = { espresso: 45, coldbrew: 60, matcha: 65 };
const EXTRA = { espresso: 18, leche: 12, espuma: 6, vainilla: 10, caramelo: 10, canela: 4, naranja: 5, agua: 4, azucar: 0, hielo: 3, coldbrew: 20, matcha: 25 };
/* Combinaciones que no dejamos armar (con el motivo que se muestra) */
const MAX_INGS = 6;
const BASES = ['espresso', 'coldbrew', 'matcha', 'leche'];
const ON_TOP = new Set(['espuma', 'canela', 'naranja', 'azucar']);
const CLASH = [
  ['naranja', 'leche', 'La naranja corta la leche.'],
  ['naranja', 'espuma', 'La naranja corta la espuma de leche.'],
  ['agua', 'leche', 'Agua y leche juntas: queda aguado. Elige una.'],
  ['agua', 'coldbrew', 'El cold brew ya viene listo: no lleva agua.'],
  ['coldbrew', 'matcha', 'Cold brew y matcha no combinan.'],
];
function blockReason(ids, id) {
  if (ids.includes(id)) return '';
  const ing = ING[id];
  if (ids.length >= MAX_INGS) return `Máximo ${MAX_INGS} ingredientes: con más ya no sabe a nada.`;
  if (ON_TOP.has(id) && !ids.some((x) => ING[x].type === 'liquid')) return id === 'azucar' ? 'El azúcar se disuelve en algo: primero agrega café, matcha o leche.' : `${ing.short || ing.name} va encima: primero agrega café, matcha o leche.`;
  const c = CLASH.find(([a, b]) => (a === id && ids.includes(b)) || (b === id && ids.includes(a)));
  return c ? c[2] : '';
}
const PRESETS = {
  cappuccino: ['espresso', 'leche', 'espuma', 'canela'],
  vainilla: ['espresso', 'leche', 'vainilla', 'espuma'],
  icedcaramel: ['hielo', 'caramelo', 'leche', 'espresso'],
  coldbrew: ['hielo', 'coldbrew', 'naranja'],
};

const builder = (() => {
  const list = $('[data-ings]');
  const svg = $('[data-glass]');
  if (!list || !svg) return {};
  const gLayers = $('[data-layers]', svg), gIce = $('[data-ice]', svg), gTop = $('[data-top]', svg);
  const gDrizzle = $('[data-drizzle]', svg), gGarnish = $('[data-garnish]', svg), gPour = $('[data-pour]', svg), gFx = $('[data-fx]', svg);
  const steam = $('[data-steam]', svg), cond = $('[data-cond]', svg), tilt = $('.b-tilt', svg);
  const fx = makeParticles(gFx, 1000);
  systems.push(fx);

  const BOTTOM = 332, H = 252, TOPY = 70;
  const wallL = (y) => 58 + (y - TOPY) * 16 / 250;
  const wallR = (y) => 242 - (y - TOPY) * 16 / 250;
  let chosen = [];
  const els = new Map();
  let surfY = BOTTOM, busy = false, steamTl;

  list.innerHTML = INGS.map((i) => `
    <li><button class="ing" type="button" data-ing="${i.id}" aria-pressed="false">
      <span class="ing__swatch" style="--c:${SWATCH[i.id]}"><svg viewBox="0 0 30 30" aria-hidden="true">${ICON[i.type]}</svg></span>
      <strong><span class="ing__l">${i.name}</span><span class="ing__s">${i.short || i.name}</span></strong><small>${i.note}</small>
    </button></li>`).join('');

  /* surface (brillo) y espuma */
  const surface = svgEl('ellipse', { cx: 150, cy: BOTTOM, rx: 0, ry: 5, fill: '#fff', opacity: 0 }, gTop);
  const spiceG = svgEl('g', {}, gTop);

  function stackOrder(ids) {
    const syr = ids.filter((id) => ING[id].type === 'syrup');
    const liq = ids.filter((id) => ING[id].type === 'liquid');
    const foam = ids.filter((id) => ING[id].type === 'foam');
    return [...syr, ...liq, ...foam];
  }
  /* Los líquidos de relleno (leche, agua, cold brew) se estiran para que el vaso
     quede casi lleno; espresso, matcha, jarabes y espuma conservan su medida. */
  const FILLERS = new Set(['coldbrew', 'agua', 'leche']);
  const FULL_AT = 0.9;
  function amounts(ids) {
    const fixed = ids.filter((id) => !FILLERS.has(id)).reduce((a, id) => a + ING[id].amt, 0);
    const fillW = ids.filter((id) => FILLERS.has(id)).reduce((a, id) => a + ING[id].amt, 0);
    const k = fillW ? Math.max(FULL_AT - fixed, 0.15) / fillW : 0;
    return Object.fromEntries(ids.map((id) => [id, FILLERS.has(id) ? ING[id].amt * k : ING[id].amt]));
  }
  function layout(ids) {
    let y = BOTTOM;
    const pos = {}, a = amounts(ids);
    stackOrder(ids).forEach((id) => { const h = a[id] * H; y -= h; pos[id] = { y, h }; });
    return { pos, surf: y };
  }
  const used = (ids) => Object.values(amounts(ids)).reduce((a, v) => a + v, 0);

  /* Mezcla de colores: los líquidos y jarabes se funden hacia un color común según
     cuánto hay de cada uno y cuánto tiñe (el espresso tiñe mucho, el agua casi nada).
     La espuma, la canela y la naranja quedan aparte. */
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const lerpC = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  // al promediar colores se apagan; esto les devuelve calidez
  function saturate(rgb, f) {
    const m = (rgb[0] + rgb[1] + rgb[2]) / 3;
    return toHex(rgb.map((v) => Math.max(0, Math.min(255, m + (v - m) * f))));
  }
  function mixTargets(ids) {
    const a = amounts(ids), parts = ids.filter((id) => ING[id].tint);
    let w = 0, rgb = [0, 0, 0], al = 0;
    let aw = 0;
    parts.forEach((id) => {
      const k = a[id] * ING[id].tint;
      if (!ING[id].diluent) { w += k; hex(ING[id].color).forEach((v, i) => { rgb[i] += v * k; }); }
      al += (ING[id].alpha ?? 1) * a[id]; aw += a[id];
    });
    const out = {};
    if (!w || parts.length < 2) { parts.forEach((id) => { out[id] = { fill: ING[id].color, o: ING[id].alpha ?? 1 }; }); return out; }
    const mix = saturate(rgb.map((v) => v / w), 1.45), mo = Math.min(1, al / aw + 0.16);
    parts.forEach((id) => {
      const t = ING[id].type === 'syrup' ? 0.7 : 0.92;
      const o0 = ING[id].alpha ?? 1;
      out[id] = { fill: lerpC(ING[id].color, mix, t), o: o0 + (mo - o0) * t };
    });
    return out;
  }
  function blendColors(dur, delay = 0) {
    const tg = mixTargets(chosen);
    chosen.forEach((id) => {
      const g = els.get(id), t = tg[id];
      if (!g || !t) return;
      const attrs = { fill: t.fill, 'fill-opacity': t.o };
      if (reduced || !hasGsap || !dur) { Object.entries(attrs).forEach(([k, v]) => g._rect.setAttribute(k, v)); return; }
      gsap.to(g._rect, { attr: attrs, duration: dur, delay, ease: 'sine.inOut', overwrite: 'auto' });
    });
  }

  function makeLayer(id) {
    const ing = ING[id];
    const g = svgEl('g', { class: 'b-layer' }, null);
    if (ing.type === 'foam') {
      const r = svgEl('rect', { x: 40, width: 220, y: BOTTOM, height: 0, fill: ing.color }, g);
      const bumps = svgEl('path', { fill: ing.color, d: '' }, g);
      g._bumps = bumps; g._rect = r;
    } else {
      const r = svgEl('rect', { x: 40, width: 220, y: BOTTOM, height: 0, fill: ing.color, 'fill-opacity': ing.alpha ?? 1, filter: 'url(#b-melt)' }, g);
      g._rect = r;
      if (ing.bubbles) { g._bub = svgEl('rect', { x: 40, width: 220, y: BOTTOM, height: 0, fill: 'url(#b-bubbles)' }, g); }
    }
    return g;
  }
  function setLayer(g, y, h) {
    g._rect.setAttribute('y', y); g._rect.setAttribute('height', h > 0.5 ? h + (g._bumps ? 0 : 9) : 0); // se encima sobre la capa de abajo para fundirse
    if (g._bub) { g._bub.setAttribute('y', y); g._bub.setAttribute('height', Math.max(0, h)); }
    if (g._bumps) {
      let d = `M40 ${y + 6}`;
      for (let x = 40; x <= 260; x += 22) d += ` q11 ${-10 - (x % 3) * 2} 22 0`;
      d += ` V${y + 8} H40Z`;
      g._bumps.setAttribute('d', h > 2 ? d : '');
    }
  }
  function renderOrderDom() {
    stackOrder(chosen).forEach((id) => gLayers.appendChild(els.get(id)));
  }

  function animateTo(dur, newId) {
    const { pos, surf } = layout(chosen);
    const tw = [];
    chosen.forEach((id) => {
      const g = els.get(id);
      if (!g || !pos[id]) return;
      const cur = g._state || { y: newId === id ? (ING[id].type === 'syrup' ? BOTTOM : surfY) : pos[id].y + pos[id].h, h: 0 };
      g._state = cur;
      if (reduced || !hasGsap || dur === 0) { cur.y = pos[id].y; cur.h = pos[id].h; setLayer(g, cur.y, cur.h); return; }
      tw.push(gsap.to(cur, { y: pos[id].y, h: pos[id].h, duration: dur, ease: id === newId ? 'power1.inOut' : 'power2.inOut', onUpdate: () => setLayer(g, cur.y, cur.h) }));
    });
    const s = { y: surfY };
    const apply = () => {
      surfY = s.y;
      const empty = surfY >= BOTTOM - 0.5;
      surface.setAttribute('cy', surfY);
      surface.setAttribute('rx', (wallR(surfY) - wallL(surfY)) / 2);
      surface.setAttribute('opacity', empty ? 0 : 0.28);
      placeIce(); placeSpice();
    };
    if (reduced || !hasGsap || dur === 0) { s.y = surf; apply(); }
    else gsap.to(s, { y: surf, duration: dur, ease: 'power1.inOut', onUpdate: apply });
    $('[data-meter]').style.height = `${Math.min(100, used(chosen) * 100)}%`;
    blendColors(dur ? dur + 0.6 : 0, dur ? dur * 0.5 : 0);
  }

  /* chorro de vertido + salpicaduras */
  function pour(ing, dur) {
    if (reduced || !hasGsap) return;
    const x = 150 + rand(-14, 14);
    const target = ing.type === 'syrup' ? () => Math.min(surfY, BOTTOM) : () => surfY;
    const st = svgEl('rect', { x: x - 5, y: -10, width: ing.type === 'syrup' ? 5 : 10, height: 0, rx: 4, fill: ing.type === 'foam' ? '#fff' : ing.color, 'fill-opacity': ing.alpha ? 0.8 : 1 }, gPour);
    const o = { top: -10, bot: -10, w: ing.type === 'syrup' ? 5 : 10 };
    let acc = 0, alive = true;
    const tick = (t, dms) => {
      const y = target();
      const b = Math.min(o.bot, y);
      st.setAttribute('y', Math.min(o.top, b)); st.setAttribute('height', Math.max(0, b - Math.min(o.top, b)));
      st.setAttribute('width', o.w); st.setAttribute('x', x - o.w / 2);
      if (alive && o.bot >= y - 1 && o.top < y - 6) {
        acc += dms / 1000;
        while (acc > 0.05) {
          acc -= 0.05;
          fx.spawn({ x: x + rand(-3, 3), y: y - 1, vx: rand(-110, 110), vy: rand(-260, -120), r: rand(1.5, 3.6), color: ing.type === 'foam' ? '#fff' : ing.color, floor: () => surfY });
        }
      }
    };
    gsap.ticker.add(tick);
    gsap.timeline({ onComplete() { alive = false; gsap.ticker.remove(tick); st.remove(); } })
      .to(o, { bot: 400, duration: 0.35, ease: 'power2.in' })
      .add(() => { for (let i = 0; i < 12; i++) fx.spawn({ x, y: target() - 1, vx: rand(-160, 160), vy: rand(-320, -140), r: rand(1.5, 4), color: ing.type === 'foam' ? '#fff' : ing.color, floor: () => surfY }); })
      .to(o, { w: 3, duration: dur * 0.4, ease: 'power1.in' }, `+=${dur * 0.55}`)
      .to(o, { top: 400, duration: 0.3, ease: 'power2.in' });
  }

  /* hielo */
  const ICE = [{ dx: -34, r: -14 }, { dx: 10, r: 18 }, { dx: 40, r: -6 }];
  let iceEls = [];
  function iceY(i) {
    const s = surfY < BOTTOM - 2 ? surfY - 10 + i * 6 : BOTTOM - 34 - i * 4;
    return Math.min(s, BOTTOM - 34);
  }
  function placeIce() {
    iceEls.forEach((el, i) => { if (!el._dropping) el.setAttribute('transform', `translate(${150 + ICE[i].dx} ${iceY(i)}) rotate(${ICE[i].r})`); });
  }
  function addIce() {
    iceEls = ICE.map((c, i) => {
      const g = svgEl('g', {}, gIce);
      svgEl('rect', { x: -17, y: -17, width: 34, height: 34, rx: 7, fill: '#fff', 'fill-opacity': 0.55, stroke: '#B9D3DF', 'stroke-width': 2 }, g);
      svgEl('path', { d: 'M-10 -8 l8 -4', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
      if (!reduced && hasGsap) {
        g._dropping = true;
        const o = { y: -60, r: c.r + 90 };
        gsap.to(o, { y: iceY(i), r: c.r, duration: 0.75, delay: i * 0.14, ease: 'bounce.out', onUpdate: () => g.setAttribute('transform', `translate(${150 + c.dx} ${o.y}) rotate(${o.r})`), onComplete() {
          g._dropping = false; placeIce();
          if (surfY < BOTTOM - 2) for (let k = 0; k < 6; k++) fx.spawn({ x: 150 + c.dx, y: surfY - 1, vx: rand(-90, 90), vy: rand(-200, -80), r: rand(1.2, 2.6), color: '#fff', floor: () => surfY });
        } });
      }
      return g;
    });
    placeIce();
  }
  function removeIce() { iceEls.forEach((e) => e.remove()); iceEls = []; }

  /* canela */
  let spiceDots = [];
  function placeSpice() { spiceG.setAttribute('transform', `translate(0 ${surfY - BOTTOM})`); }
  function addSpice() {
    spiceDots = [];
    for (let i = 0; i < 46; i++) {
      const x = rand(80, 220), yy = BOTTOM + rand(-4, 6);
      const c = svgEl('circle', { cx: x, cy: yy, r: rand(1, 2.4), fill: '#9A5A2C', opacity: 0 }, spiceG);
      spiceDots.push(c);
      if (!reduced && hasGsap) {
        const off = surfY - BOTTOM;
        gsap.fromTo(c, { attr: { cy: -20 - off - rand(0, 80) }, opacity: 1 }, { attr: { cy: yy }, duration: rand(0.6, 1.1), delay: rand(0, 0.5), ease: 'power2.in' });
      } else c.setAttribute('opacity', 1);
    }
    placeSpice();
  }
  function removeSpice() { spiceDots.forEach((d) => d.remove()); spiceDots = []; }

  /* azúcar: caen dos cubitos, salpican, se hunden y se disuelven */
  function addSugar() {
    if (reduced || !hasGsap) return;
    [128, 168].forEach((x0, i) => {
      const g = svgEl('g', {}, gFx.parentNode);
      svgEl('rect', { x: -12, y: -12, width: 24, height: 24, rx: 4, fill: '#FFFDF7', stroke: '#D9C9AE', 'stroke-width': 1.5 }, g);
      svgEl('rect', { x: -8, y: -8, width: 7, height: 7, rx: 1.5, fill: '#fff' }, g);
      const p = { y: -30, r: rand(-30, 30), s: 1, o: 1 };
      const draw = () => g.setAttribute('transform', `translate(${x0} ${p.y}) rotate(${p.r}) scale(${p.s})`);
      draw();
      gsap.timeline({ delay: i * 0.22, onUpdate: draw, onComplete: () => g.remove() })
        .to(p, { y: () => surfY - 4, r: '+=140', duration: 0.55, ease: 'power2.in' })
        .add(() => {
          for (let k = 0; k < 8; k++) fx.spawn({ x: x0 + rand(-4, 4), y: surfY - 1, vx: rand(-120, 120), vy: rand(-260, -120), r: rand(1.4, 3), color: '#fff', floor: () => surfY });
          gTop.appendChild(g); // ya dentro del líquido: queda recortado por el vaso
          gsap.fromTo(g, { opacity: 1 }, { opacity: 0, duration: 1.1, ease: 'power1.in' });
        })
        .to(p, { y: () => Math.min(BOTTOM - 16, surfY + 70), r: '+=60', s: 0.35, duration: 1.1, ease: 'power1.out' });
    });
    // destellos que suben mientras se disuelve
    for (let k = 0; k < 14; k++) {
      const c = svgEl('circle', { cx: rand(100, 200), cy: Math.min(BOTTOM - 10, surfY + rand(40, 120)), r: rand(0.8, 1.8), fill: '#fff', opacity: 0 }, gTop);
      gsap.timeline({ delay: 0.7 + rand(0, 0.8), onComplete: () => c.remove() })
        .to(c, { opacity: 0.8, duration: 0.2 })
        .to(c, { attr: { cy: '-=40' }, opacity: 0, duration: 1.2, ease: 'sine.out' });
    }
  }

  /* caramelo en las paredes */
  function addDrizzle() {
    const paths = ['M78 74c8 40-6 70 6 120s-4 70 2 110', 'M222 74c-10 50 4 80-6 130s6 60-2 100', 'M110 72c4 26-4 40 2 60', 'M190 72c-4 30 6 46-2 70'];
    paths.forEach((d, i) => {
      const p = svgEl('path', { d, stroke: '#C7762E', 'stroke-width': i < 2 ? 6 : 4, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 }, gDrizzle);
      if (!reduced && hasGsap) {
        const L = p.getTotalLength();
        gsap.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.2, delay: i * 0.15, ease: 'power2.out' });
      }
    });
  }
  /* naranja en el borde */
  function addOrange() {
    const g = svgEl('g', {}, gGarnish);
    svgEl('circle', { r: 30, fill: '#F29A3A' }, g);
    svgEl('circle', { r: 24, fill: '#F8C26A' }, g);
    svgEl('path', { d: 'M0 -22V22M-22 0H22M-16 -16 16 16M16 -16-16 16', stroke: '#F29A3A', 'stroke-width': 2.5 }, g);
    svgEl('rect', { x: -4, y: 20, width: 8, height: 26, fill: '#EDEFEC' }, g);
    if (!reduced && hasGsap) {
      const o = { y: -120, r: -200 };
      gsap.to(o, { y: 74, r: 0, duration: 0.9, ease: 'back.out(1.8)', onUpdate: () => g.setAttribute('transform', `translate(236 ${o.y}) rotate(${o.r})`) });
    } else g.setAttribute('transform', 'translate(236 74)');
  }

  function updateTemp() {
    const hasLiquid = chosen.some((id) => ['liquid', 'foam'].includes(ING[id].type));
    const cold = chosen.some((id) => ING[id].cold);
    const hot = hasLiquid && !cold && chosen.some((id) => ING[id].hot || id === 'leche');
    if (!hasGsap) return;
    gsap.to(cond, { opacity: cold ? 1 : 0, duration: 0.6 });
    if (hot && !steamTl) {
      gsap.to(steam, { opacity: 1, duration: 0.6 });
      steamTl = gsap.timeline({ repeat: -1 });
      $$('path', steam).forEach((p, i) => steamTl.fromTo(p, { y: 8, opacity: 0 }, { y: -24, opacity: 0.6, duration: 1.3, ease: 'sine.out' }, i * 0.45).to(p, { y: -50, opacity: 0, duration: 1, ease: 'sine.in' }, i * 0.45 + 1.3));
      if (reduced) steamTl.progress(0.5).pause();
    } else if (!hot && steamTl) { steamTl.kill(); steamTl = null; gsap.to(steam, { opacity: 0, duration: 0.4 }); }
  }

  function info() {
    const set = new Set(chosen);
    const m = RECIPES.find((r) => r.req.every((x) => set.has(x)) && chosen.every((x) => x === 'azucar' || r.req.includes(x) || r.opt.includes(x)));
    const kick = $('[data-match-kicker]'), nm = $('[data-match]'), rec = $('[data-recipe]');
    let price = 0, name;
    if (!chosen.length) { kick.textContent = 'Tu creación'; nm.textContent = 'Vaso vacío'; rec.textContent = 'Sin ingredientes todavía.'; }
    else if (m) { price = m.price; name = m.name; kick.textContent = '¡Está en el menú!'; nm.textContent = m.name; }
    else {
      const base = chosen.find((id) => BASE[id]);
      price = base ? BASE[base] : 35;
      chosen.forEach((id) => { if (id !== base) price += EXTRA[id] || 0; });
      name = 'Creación de la casa';
      kick.textContent = 'Tu creación';
      nm.textContent = name;
    }
    kick.classList.toggle('is-menu', !!m);
    if (chosen.length) {
      const near = !m && RECIPES.map((r) => ({ r, miss: r.req.filter((x) => !set.has(x)), extra: chosen.filter((x) => x !== 'azucar' && !r.req.includes(x) && !r.opt.includes(x)) })).filter((o) => o.miss.length === 1 && !o.extra.length)[0];
      rec.textContent = chosen.map((id) => ING[id].name).join(' · ') + (near ? ` — agrega ${ING[near.miss[0]].name.toLowerCase()} y tienes un ${near.r.name}.` : '');
      if (!hasBase()) rec.textContent = chosen.map((id) => ING[id].name).join(' · ') + ' — falta la base: espresso, cold brew, matcha o leche.';
    }
    $('[data-bprice]').textContent = price;
    $('[data-add-drink]').disabled = !hasBase();
    $('[data-undo]').disabled = !chosen.length;
    $('[data-empty]').disabled = !chosen.length;
    $('[data-glass-empty]').classList.toggle('is-off', chosen.length > 0);
    $$('[data-ing]').forEach((b) => {
      const id = b.dataset.ing, on = set.has(id);
      b.setAttribute('aria-pressed', on);
      const why = on ? '' : blockReason(chosen, id);
      b.classList.toggle('is-blocked', !!why);
      b.setAttribute('aria-disabled', why ? 'true' : 'false');
      if (why) b.title = why; else b.removeAttribute('title');
    });
    return { price, name: name || 'Creación de la casa', match: m };
  }

  const hasBase = () => chosen.some((id) => BASES.includes(id));
  function add(id) {
    const ing = ING[id];
    if (chosen.includes(id)) return remove(id);
    if (blockReason(chosen, id)) return;
    chosen.push(id);
    const dur = 1.1;
    if (ing.type === 'ice') addIce();
    else if (ing.type === 'spice') addSpice();
    else if (ing.type === 'sugar') addSugar();
    else if (ing.type === 'garnish') addOrange();
    else {
      const g = makeLayer(id);
      els.set(id, g);
      gLayers.appendChild(g);
      renderOrderDom();
      pour(ing, dur);
      if (ing.drizzle) addDrizzle();
      if (reduced || !hasGsap) animateTo(0);
      else gsap.delayedCall(0.3, () => animateTo(dur, id));
    }
    if (!hasGsap || reduced || ['ice', 'spice', 'garnish', 'sugar'].includes(ing.type)) animateTo(0);
    if (hasGsap && !reduced) gsap.fromTo(tilt, { rotation: 0 }, { rotation: rand(-2, 2), duration: 0.15, yoyo: true, repeat: 1, transformOrigin: '50% 100%' });
    info(); updateTemp();
  }
  function remove(id) {
    chosen = chosen.filter((x) => x !== id);
    const ing = ING[id];
    if (ing.type === 'ice') removeIce();
    else if (ing.type === 'spice') removeSpice();
    else if (ing.type === 'garnish') gGarnish.innerHTML = '';
    else if (ing.type === 'sugar') { /* ya está disuelta */ }
    else {
      const g = els.get(id);
      els.delete(id);
      if (ing.drizzle) gDrizzle.innerHTML = '';
      if (g && hasGsap && !reduced) gsap.to(g, { opacity: 0, duration: 0.3, onComplete: () => g.remove() });
      else g?.remove();
    }
    // sin líquido, lo que va encima ya no tiene dónde quedarse
    if (!chosen.some((x) => ING[x].type === 'liquid')) chosen.filter((x) => ON_TOP.has(x)).forEach((x) => remove(x));
    animateTo(0.6);
    info(); updateTemp();
  }
  function empty(then) {
    if (!chosen.length) { then?.(); return; }
    const finish = () => {
      chosen = []; els.clear();
      gLayers.innerHTML = ''; gDrizzle.innerHTML = ''; gGarnish.innerHTML = '';
      removeIce(); removeSpice(); fx.clear();
      surfY = BOTTOM; animateTo(0); info(); updateTemp();
      then?.();
    };
    if (reduced || !hasGsap) return finish();
    busy = true;
    gsap.timeline({ onComplete() { busy = false; } })
      .to(tilt, { rotation: -32, x: -20, transformOrigin: '30% 90%', duration: 0.5, ease: 'power2.in' })
      .add(() => { for (let i = 0; i < 26; i++) fx.spawn({ x: 64, y: 90, vx: rand(-220, -60), vy: rand(-120, 40), r: rand(2, 5), color: '#6B4430', floor: 420 }); })
      .to([gLayers, gIce, gTop, gDrizzle, gGarnish], { opacity: 0, duration: 0.35 })
      .add(finish)
      .set([gLayers, gIce, gTop, gDrizzle, gGarnish], { opacity: 1 })
      .to(tilt, { rotation: 0, x: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
  }

  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ing]');
    if (!b || busy) return;
    const why = blockReason(chosen, b.dataset.ing);
    if (why) {
      toast(why, true);
      if (hasGsap && !reduced) gsap.fromTo(b, { x: 0 }, { x: 6, duration: 0.06, repeat: 5, yoyo: true, ease: 'sine.inOut', clearProps: 'x' });
      return;
    }
    add(b.dataset.ing);
  });
  $('[data-undo]').addEventListener('click', () => { if (chosen.length && !busy) remove(chosen.at(-1)); });
  $('[data-empty]').addEventListener('click', () => { if (!busy) empty(); });
  let presetTimer = [];
  $$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    presetTimer.forEach(clearTimeout); presetTimer = [];
    empty(() => {
      PRESETS[b.dataset.preset].forEach((id, i) => presetTimer.push(setTimeout(() => add(id), (reduced ? 0 : 900) * i + 200)));
    });
  }));
  $('[data-add-drink]').addEventListener('click', (e) => {
    const r = info();
    const detail = r.match ? '' : chosen.map((id) => ING[id].name.toLowerCase()).join(', ');
    cart.add({ name: r.name, price: r.price, detail }, e.currentTarget);
    burst(e.currentTarget);
  });

  info();
  /* en tableta y móvil, el botón flotante no tapa los ingredientes */
  const fab = $('.fab');
  const app = $('#arma-app');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => fab.classList.toggle('is-away', en.isIntersecting && innerWidth <= 900), { threshold: 0.35 });
    io.observe(app);
  }
  return { add };
})();

/* ---------------------------------------------------------------
   Menú: pestañas, platillos y vista previa que sigue al cursor
---------------------------------------------------------------- */
(() => {
  const host = $('[data-panels]');
  const tabs = $$('[data-tab]');
  const pill = $('.tabs__pill');
  const keys = ['calientes', 'frias', 'pan'];
  const ids = ['p-calientes', 'p-frias', 'p-pan'];
  host.innerHTML = keys.map((k, i) => `
    <div class="panel" role="tabpanel" id="${ids[i]}" aria-labelledby="${tabs[i].id}" ${i ? 'hidden' : ''}>
      <ul class="items" role="list">${MENU[k].map((p) => `
        <li class="item" data-art="${p.art}" data-c="${p.c}">
          <span class="item__art" style="--c:${p.c}"><svg viewBox="0 0 200 200" aria-hidden="true"><use href="#${p.art}"/></svg></span>
          <div><h3>${p.name}</h3><p>${p.desc}</p></div>
          <div class="item__end"><span class="money">$${p.price}</span><button class="add" type="button" data-add="${p.id}" aria-label="Agregar ${p.name} al pedido">Agregar</button></div>
        </li>`).join('')}
      </ul>
    </div>`).join('');

  function movePill(t) { pill.style.width = `${t.offsetWidth}px`; pill.style.transform = `translate(${t.offsetLeft}px, ${t.offsetTop - 5}px)`; }
  function select(t, focus) {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    const panel = $(`#${t.getAttribute('aria-controls')}`);
    $$('.panel', host).forEach((p) => (p.hidden = p !== panel));
    movePill(t);
    if (focus) t.focus();
    if (hasGsap && !reduced) gsap.fromTo($$('.item', panel), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, ease: 'power3.out' });
    window.ScrollTrigger?.refresh();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  const ro = new ResizeObserver(() => movePill($('[data-tab][aria-selected="true"]')));
  ro.observe($('.tabs'));
  if (document.fonts) document.fonts.ready.then(() => movePill($('[data-tab][aria-selected="true"]')));

  /* vista previa */
  const peek = $('[data-peek]');
  if (fine && hasGsap && !reduced) {
    const use = $('use', peek);
    const qx = gsap.quickTo(peek, 'x', { duration: 0.45, ease: 'power3' });
    const qy = gsap.quickTo(peek, 'y', { duration: 0.45, ease: 'power3' });
    let rot = 0;
    host.addEventListener('pointermove', (e) => { qx(e.clientX + 24); qy(e.clientY - 180); });
    host.addEventListener('pointerover', (e) => {
      const it = e.target.closest('.item');
      if (!it) return;
      if (+gsap.getProperty(peek, 'opacity') < 0.05) { gsap.set(peek, { x: e.clientX + 24, y: e.clientY - 180 }); }
      use.setAttribute('href', `#${it.dataset.art}`);
      peek.style.background = it.dataset.c;
      rot = rot > 0 ? -8 : 8;
      gsap.to(peek, { opacity: 1, scale: 1, rotation: rot, duration: 0.45, ease: 'back.out(2)' });
    });
    host.addEventListener('pointerleave', () => gsap.to(peek, { opacity: 0, scale: 0.4, duration: 0.3 }));
    $$('.item', host).forEach((it) => it.addEventListener('pointerleave', (e) => { if (!e.relatedTarget?.closest?.('.item')) gsap.to(peek, { opacity: 0, scale: 0.4, duration: 0.3 }); }));
  }
})();

/* ---------------------------------------------------------------
   Galería
---------------------------------------------------------------- */
(() => {
  const track = $('[data-gal-track]');
  const dark = new Set(['coldbrew', 'tonic']);
  const bg = { espresso: '#E3D3C0', americano: '#F4C7B6', latte: '#F3E3C7', cappuccino: '#CFDCE0', matcha: '#CFE0B5', coldbrew: '#3A2519', icedlatte: '#EFD7BC', tonic: '#20303F', croissant: '#F6DDB0', panque: '#F0E6A6', bagel: '#F6CDBE', sandwich: '#D5E4BE' };
  track.innerHTML = ALL.map((p) => `
    <article class="card ${dark.has(p.id) ? 'card--dark' : ''}" style="--c:${bg[p.id]}">
      <div class="card__art"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(p.name)}"><use href="#${p.art}"/></svg></div>
      <h3>${p.name}</h3>
      <p>${p.desc}</p>
      <div class="card__foot"><span class="money">$${p.price}</span><button class="add" type="button" data-add="${p.id}" aria-label="Agregar ${p.name} al pedido">Agregar</button></div>
    </article>`).join('');
  const step = (d) => { const c = $('.card', track); track.scrollBy({ left: d * (c.offsetWidth + 18), behavior: reduced ? 'auto' : 'smooth' }); };
  $$('[data-gal]').forEach((b) => b.addEventListener('click', () => step(+b.dataset.gal)));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  if (fine && !reduced) {
    $$('.card', track).forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-6px)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }
})();

/* ---------------------------------------------------------------
   Pedido (carrito, hoja y aviso de demostración)
---------------------------------------------------------------- */
const cart = (() => {
  let items = [];
  const counts = $$('[data-count]');
  const fab = $('.fab');
  function waMessage() {
    if (!items.length) return '¡Hola, Tostaduría Bruma! Quiero hacer un pedido.';
    const lines = items.map((c) => `• ${c.qty}× ${c.name}${c.detail ? ` (${c.detail})` : ''} — $${money(c.price * c.qty)}`);
    const total = items.reduce((a, c) => a + c.price * c.qty, 0);
    const name = $('[data-name]').value.trim();
    const entrega = $('input[name="entrega"]:checked').value;
    return ['¡Hola, Tostaduría Bruma! Quiero hacer este pedido:', '', ...lines, '', `Total: $${money(total)} MXN`, `Entrega: ${entrega}`, name ? `Nombre: ${name}` : null].filter((l) => l !== null).join('\n');
  }
  function render() {
    const ul = $('[data-order]');
    ul.innerHTML = items.map((c, i) => `
      <li>
        <strong>${esc(c.name)}</strong><span class="money">$${money(c.price * c.qty)}</span>
        ${c.detail ? `<small>${esc(c.detail)}</small>` : '<small>Precio unitario $' + c.price + '</small>'}
        <div class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="Quitar uno de ${esc(c.name)}">−</button><span>${c.qty}</span><button type="button" data-q="${i}" data-d="1" aria-label="Agregar uno de ${esc(c.name)}">+</button></div>
      </li>`).join('');
    $('[data-order-empty]').hidden = items.length > 0;
    const n = items.reduce((a, c) => a + c.qty, 0);
    counts.forEach((el) => { el.hidden = !n; el.textContent = n; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
    $('[data-total]').textContent = money(items.reduce((a, c) => a + c.price * c.qty, 0));
  }
  $('[data-order]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    const it = items[+b.dataset.q];
    it.qty += +b.dataset.d;
    if (it.qty <= 0) items.splice(+b.dataset.q, 1);
    render();
  });
  function add(item, from) {
    const ex = items.find((c) => c.name === item.name && c.detail === item.detail);
    if (ex) ex.qty++; else items.push({ ...item, qty: 1 });
    fly(from, () => { render(); fab.classList.remove('wiggle'); void fab.offsetWidth; fab.classList.add('wiggle'); });
    toast(`${item.name} agregado al pedido`);
  }

  /* hoja */
  const sheet = $('[data-sheet]');
  const panel = $('.sheet__panel');
  let open = false, lastFocus;
  const mobile = () => innerWidth <= 640;
  function openSheet() {
    lastFocus = document.activeElement;
    open = true;
    sheet.hidden = false;
    lenis?.stop();
    if (hasGsap && !reduced) {
      gsap.fromTo('.sheet__scrim', { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo(panel, mobile() ? { yPercent: 105 } : { xPercent: 105 }, { xPercent: 0, yPercent: 0, duration: 0.6, ease: 'power4.out' });
      gsap.fromTo('.demo-tab', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.25, ease: 'back.out(2)' });
      gsap.fromTo($$('.order li'), { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, delay: 0.2, stagger: 0.05, ease: 'power3.out' });
    }
    setTimeout(() => $('[data-close].icon-btn').focus(), 60);
  }
  function closeSheet() {
    if (!open) return;
    open = false;
    const done = () => { sheet.hidden = true; lenis?.start(); lastFocus?.focus(); };
    if (!hasGsap || reduced) return done();
    gsap.to('.sheet__scrim', { opacity: 0, duration: 0.3 });
    gsap.to(panel, { ...(mobile() ? { yPercent: 105 } : { xPercent: 105 }), duration: 0.45, ease: 'power3.in', onComplete: done });
  }
  $$('[data-open-order]').forEach((b) => b.addEventListener('click', openSheet));
  $$('[data-close]').forEach((b) => b.addEventListener('click', closeSheet));

  /* aviso de demostración (no abre WhatsApp) — mismo aviso que Gelato Cielo */
  const demo = $('[data-demo]');
  const demoCard = $('.demo__card');
  let demoOpen = false;
  function openDemo() {
    demoOpen = true;
    $('[data-demo-msg]').textContent = waMessage();
    $('[data-demo-time]').textContent = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    demo.hidden = false;
    if (hasGsap && !reduced) {
      gsap.fromTo('.demo__scrim', { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo(demoCard, { y: 40, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.6)' });
      gsap.fromTo('.chat__bubble', { y: 16, scale: 0.9, opacity: 0, transformOrigin: '100% 0%' }, { y: 0, scale: 1, opacity: 1, duration: 0.55, delay: 0.3, ease: 'back.out(2)' });
    }
    setTimeout(() => $('.demo__actions [data-demo-close]').focus(), 50);
  }
  function closeDemo() {
    if (!demoOpen) return;
    demoOpen = false;
    const done = () => { demo.hidden = true; $('[data-send]').focus(); };
    if (!hasGsap || reduced) return done();
    gsap.to('.demo__scrim', { opacity: 0, duration: 0.25 });
    gsap.to(demoCard, { y: 30, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: done });
  }
  $('[data-send]').addEventListener('click', openDemo);
  $$('[data-demo-close]').forEach((b) => b.addEventListener('click', closeDemo));
  $('[data-demo-copy]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(waMessage()); b.textContent = 'Mensaje copiado'; }
    catch { b.textContent = 'No se pudo copiar'; }
    setTimeout(() => (b.textContent = 'Copiar mensaje'), 2000);
  });
  document.addEventListener('keydown', (e) => {
    const trap = (root, sel) => {
      const f = $$(sel, root).filter((el) => !el.disabled && el.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    };
    if (demoOpen) { if (e.key === 'Escape') closeDemo(); if (e.key === 'Tab') trap(demoCard, 'button'); return; }
    if (!open) return;
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Tab') trap(panel, 'button, a[href], input');
  });

  render();
  counts.forEach((el) => el.classList.remove('bump'));
  return { add };
})();

/* botones «Agregar» del menú y la galería */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (!b) return;
  const p = ALL.find((x) => x.id === b.dataset.add);
  cart.add({ name: p.name, price: p.price, detail: '' }, b);
  const old = b.textContent;
  b.classList.add('is-done'); b.textContent = '¡Listo!';
  setTimeout(() => { b.classList.remove('is-done'); b.textContent = old; }, 1300);
});

/* grano que vuela al botón de pedido */
function fly(from, done) {
  const fab = $('.fab');
  if (!from || !hasGsap || reduced) return done();
  const a = from.getBoundingClientRect(), b = fab.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'fly';
  $('[data-fly]').appendChild(el);
  const x0 = a.left + a.width / 2 - 11, y0 = a.top + a.height / 2 - 15;
  const x1 = b.left + b.width / 2 - 11, y1 = b.top + b.height / 2 - 15;
  gsap.set(el, { x: x0, y: y0, rotation: 0, scale: 0.6 });
  gsap.timeline({ onComplete() { el.remove(); done(); } })
    .to(el, { x: x1, duration: 0.8, ease: 'power1.inOut' }, 0)
    .to(el, { y: Math.min(y0, y1) - 140, duration: 0.38, ease: 'power2.out' }, 0)
    .to(el, { y: y1, duration: 0.42, ease: 'power2.in' }, 0.38)
    .to(el, { rotation: 540, scale: 1.1, duration: 0.8, ease: 'none' }, 0)
    .to(el, { scale: 0.3, opacity: 0.4, duration: 0.15 }, 0.68);
}
/* lluvia de granos */
function burst(from) {
  if (!from || !hasGsap || reduced) return;
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const el = document.createElement('span');
    el.className = 'fly';
    $('[data-fly]').appendChild(el);
    gsap.set(el, { x: r.left + r.width / 2, y: r.top, scale: rand(0.4, 0.8), rotation: rand(0, 360) });
    gsap.to(el, { x: `+=${rand(-160, 160)}`, duration: 1.1, ease: 'power1.out' });
    gsap.to(el, { y: `-=${rand(80, 200)}`, duration: 0.45, ease: 'power2.out' });
    gsap.to(el, { y: `+=${rand(260, 380)}`, opacity: 0, rotation: `+=${rand(-360, 360)}`, duration: 0.8, delay: 0.45, ease: 'power2.in', onComplete: () => el.remove() });
  }
}

/* aviso flotante */
let toastT;
function toast(msg, wrap = false) {
  const t = $('[data-toast]');
  t.textContent = msg;
  t.classList.toggle('toast--wrap', wrap);
  t.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('is-on'), 2200);
}

/* ---------------------------------------------------------------
   Horario en vivo (hora de Puebla)
---------------------------------------------------------------- */
(() => {
  const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const sched = (d) => (d === 0 || d === 6 ? [8 * 60 + 30, 21 * 60 + 30] : [7 * 60 + 30, 21 * 60]);
  const fmt = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const order = [1, 2, 3, 4, 5, 6, 0];
  $('[data-hours]').innerHTML = order.map((d) => `<tr data-day="${d}"><th scope="row">${DAYS[d]}</th><td>${fmt(sched(d)[0])} – ${fmt(sched(d)[1])}</td></tr>`).join('');
  function now() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, min: (+get('hour') % 24) * 60 + +get('minute') };
  }
  function update() {
    const { day, min } = now();
    const [o, c] = sched(day);
    let text, isOpen = false;
    if (min >= o && min < c) { isOpen = true; text = `Abierto ahora · cierra a las ${fmt(c)}`; }
    else if (min < o) text = `Cerrado · abrimos hoy a las ${fmt(o)}`;
    else text = `Cerrado · abrimos mañana a las ${fmt(sched((day + 1) % 7)[0])}`;
    $$('[data-status], [data-status-big]').forEach((el) => {
      el.classList.toggle('is-open', isOpen); el.classList.toggle('is-closed', !isOpen);
      $('span', el).textContent = text;
    });
    $$('[data-hours] tr').forEach((tr) => tr.classList.toggle('today', +tr.dataset.day === day));
  }
  update();
  setInterval(update, 60000);
})();

/* ---------------------------------------------------------------
   Mapa de referencia
---------------------------------------------------------------- */
(() => {
  const map = $('[data-map]');
  if (!map) return;
  const blocks = $('.map__blocks', map);
  for (let x = -40; x < 600; x += 86) {
    for (let y = -30; y < 520; y += 70) {
      const bx = x + 7, by = y + 7, w = 72, h = 56;
      if (bx < 300 && bx + w > 300) continue;
      if (by < 260 && by + h > 260) continue;
      if (bx + w > 206 && bx < 298 && by + h > 262 && by < 432) continue;
      svgEl('rect', { x: bx, y: by, width: w, height: h, rx: 6 }, blocks);
    }
  }
  const pin = $('.map__pin-body', map), shadow = $('.map__pin-shadow', map), route = $('.map__route', map);
  if (hasGsap && !reduced && window.ScrollTrigger) {
    gsap.set(pin, { y: -260, opacity: 0 });
    gsap.set(shadow, { scale: 0.2, transformOrigin: '50% 50%' });
    const len = route.getTotalLength();
    gsap.set(route, { strokeDasharray: `${len}`, strokeDashoffset: len });
    gsap.timeline({ scrollTrigger: { trigger: map, start: 'top 75%', once: true } })
      .from(map, { y: 60, opacity: 0, rotation: 2, duration: 0.9, ease: 'power3.out' })
      .from($$('rect', blocks), { scale: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: { each: 0.008, from: 'center' }, ease: 'back.out(2)' }, '-=0.5')
      .to(route, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' })
      .add(() => { route.setAttribute('stroke-dasharray', '2 12'); route.style.strokeDashoffset = 0; route.classList.add('is-march'); gsap.to(route, { strokeDashoffset: -28, duration: 1, repeat: -1, ease: 'none' }); })
      .to(pin, { y: 0, opacity: 1, duration: 0.9, ease: 'bounce.out' }, '-=0.3')
      .to(shadow, { scale: 1, duration: 0.9, ease: 'bounce.out' }, '<');
    $('.map__pin', map).addEventListener('click', () => {
      gsap.timeline().to(pin, { y: -40, duration: 0.25, ease: 'power2.out' }).to(pin, { y: 0, duration: 0.6, ease: 'bounce.out' });
      toast('Te esperamos en la 5 Oriente ☕︎');
    });
  }
})();

/* ---------------------------------------------------------------
   Historia: el grano se tuesta con el scroll
---------------------------------------------------------------- */
(() => {
  const body = $('.bean__body'), crack = $('.bean__crack');
  const temp = $('[data-temp]'), bar = $('[data-roast-bar]'), stage = $('[data-roast-stage]');
  const STOPS = [[143, 163, 91], [201, 178, 90], [183, 118, 59], [107, 58, 30], [62, 33, 18]];
  const CR = [[95, 112, 54], [150, 120, 50], [110, 64, 30], [58, 30, 14], [30, 16, 8]];
  const mix = (arr, t) => {
    const s = t * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(s)), f = s - i;
    return `rgb(${arr[i].map((v, k) => Math.round(v + (arr[i + 1][k] - v) * f)).join(',')})`;
  };
  let lastStage = '';
  function set(p) {
    body.setAttribute('fill', mix(STOPS, p));
    crack.setAttribute('stroke', mix(CR, p));
    temp.textContent = Math.round(24 + p * 188);
    bar.style.width = `${p * 100}%`;
    const st = p < 0.25 ? 'Grano verde' : p < 0.5 ? 'Secado' : p < 0.75 ? 'Primer crack' : 'Tueste medio, listo';
    if (st !== lastStage) {
      if (st === 'Primer crack' && lastStage === 'Secado' && hasGsap && !reduced) gsap.fromTo('[data-bean]', { rotation: -6 }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1.2, 0.3)' });
      stage.textContent = st; lastStage = st;
    }
  }
  if (!hasGsap || !window.ScrollTrigger || reduced) { set(1); $$('.chapters li').forEach((l) => l.classList.add('is-on')); return; }
  set(0);
  ScrollTrigger.create({ trigger: '[data-chapters]', start: 'top 70%', end: 'bottom 60%', scrub: 0.6, onUpdate: (s) => set(s.progress) });
  gsap.to('[data-bean]', { y: -30, rotation: 8, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.chapters li').forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 70%', end: 'bottom 40%', toggleClass: 'is-on' }));
})();

/* ---------------------------------------------------------------
   Scroll suave, navegación y entradas
---------------------------------------------------------------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ lerp: 0.11 });
  if (hasGsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  else { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) { e.preventDefault(); lenis.scrollTo(0); return; }
    const t = $(id);
    if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -70 }); }
  }));
}
(() => {
  const nav = $('#nav');
  let last = 0;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-solid', y > innerHeight * 0.75);
    nav.classList.toggle('is-hidden', y > last && y > innerHeight);
    last = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

if (hasGsap && !reduced) {
  const tl = gsap.timeline({ delay: 0.15 });
  tl.from('.hero h1 .line > span', { yPercent: 110, duration: 1, stagger: 0.1, ease: 'power4.out' })
    .from('[data-hero]:not(h1)', { y: 24, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, '-=0.6')
    .from('.machine', { y: 60, opacity: 0, duration: 1, ease: 'power3.out' }, 0.2)
    .from('.hero__controls', { y: 20, opacity: 0, duration: 0.6 }, '-=0.4')
    .add(() => hero.brew?.(false), '-=0.2');

  /* niebla que reacciona al cursor */
  if (fine) {
    const fogs = $$('.fog');
    addEventListener('pointermove', (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      fogs.forEach((f, i) => gsap.to(f, { xPercent: x * (8 + i * 6), yPercent: y * (10 + i * 4), duration: 1.6, ease: 'power2.out', overwrite: 'auto' }));
      gsap.to('.machine', { rotationY: x * 8, rotationX: -y * 6, transformPerspective: 900, duration: 1, ease: 'power2.out', overwrite: 'auto' });
    }, { passive: true });
  }
  gsap.to('.volcano', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* marquesina infinita que acelera con el scroll */
  const mq = gsap.to('[data-marquee]', { xPercent: -50, duration: 30, ease: 'none', repeat: -1 });
  ScrollTrigger.create({ onUpdate: (s) => { const v = Math.min(4, 1 + Math.abs(s.getVelocity()) / 600); gsap.to(mq, { timeScale: v, duration: 0.2, overwrite: true, onComplete: () => gsap.to(mq, { timeScale: 1, duration: 0.8 }) }); } });

  ScrollTrigger.batch('[data-reveal]', { start: 'top 85%', once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }) });
  /* entradas al aparecer en pantalla (IntersectionObserver: robusto en móvil) */
  const enter = (trigger, targets, from) => {
    const t = $(trigger);
    if (!t) return;
    const { duration, stagger, ease, ...start } = from;
    gsap.set(targets, start);
    const io = new IntersectionObserver((ents) => {
      if (!ents.some((e) => e.isIntersecting)) return;
      io.disconnect();
      gsap.to(targets, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: duration || 0.7, stagger: stagger || 0, ease: ease || 'power3.out', clearProps: 'transform,opacity' });
    }, { threshold: 0.12 });
    io.observe(t);
  };
  enter('[data-ings]', '.ing', { y: 40, opacity: 0, scale: 0.9, stagger: 0.04, ease: 'back.out(1.6)', duration: 0.6 });
  enter('.glass-panel', '.glass-panel', { y: 50, opacity: 0, duration: 0.9 });
  enter('[data-panels]', '#p-calientes .item', { y: 30, opacity: 0, stagger: 0.07, duration: 0.6 });
  enter('[data-gal-track]', '.card', { x: 120, opacity: 0, rotation: 4, stagger: 0.07, duration: 0.9 });
  enter('.footer', '.footer__word', { y: 60, opacity: 0, duration: 1.1, ease: 'power4.out' });
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
} else {
  $$('[data-reveal]').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
  hero.brew?.(false);
}
})();
