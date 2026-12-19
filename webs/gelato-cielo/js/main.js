import { createGelatoScene, FLAVORS } from './gelato3d.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PRICES = { 1: 55, 2: 85, 3: 110 };
const money = (n) => n.toLocaleString('es-MX');

gsap.registerPlugin(ScrollTrigger);

/* ---------- scroll suave ---------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = $(id); if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: id === '#top' ? 0 : -70 });
  }));
}

/* ---------- navegación ---------- */
const nav = $('#nav');
let lastY = 0;
function onScroll(y) {
  nav.classList.toggle('is-solid', y > 40);
  nav.classList.toggle('is-hidden', y > 500 && y > lastY && !sheetOpen);
  lastY = y;
}
if (lenis) lenis.on('scroll', (l) => onScroll(l.scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

/* ---------- horario en vivo (hora de Puebla) ---------- */
function pueblaNow() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, h: +get('hour'), m: +get('minute') };
}
function updateStatus() {
  const { day, h } = pueblaNow();
  const open = day !== 1 && h >= 12 && h < 22;
  let txt;
  if (open) txt = 'Abierto ahora · cerramos a las 22:00';
  else if (day === 1) txt = 'Hoy lunes descansamos · abrimos el martes a las 12:00';
  else if (h < 12) txt = 'Cerrado · abrimos hoy a las 12:00';
  else txt = day === 0 ? 'Cerrado · abrimos el martes a las 12:00' : 'Cerrado · abrimos mañana a las 12:00';
  $$('[data-status], [data-status-big]').forEach((el) => {
    el.classList.toggle('is-open', open); el.classList.toggle('is-closed', !open);
    el.querySelector('span').textContent = el.hasAttribute('data-status') ? (open ? 'Abierto ahora · hasta las 22:00' : (day === 1 ? 'Lunes cerrado' : 'Cerrado ahora')) : txt;
  });
  $$('[data-hours] tr').forEach((tr) => tr.classList.toggle('is-today', +tr.dataset.day === day));
}
updateStatus(); setInterval(updateStatus, 60000);

/* ---------- héroe ---------- */
const heroCanvas = $('#hero3d');
const COMBOS = [
  ['pistacho', 'fresa', 'mango'],
  ['chocolate', 'stracciatella'],
  ['coco', 'mango', 'fresa'],
  ['stracciatella', 'pistacho', 'chocolate'],
  ['mango', 'coco'],
];
const hero = createGelatoScene(heroCanvas, { floaters: true, distance: 14, pointerTarget: $('.hero') });
function showCombo(c) {
  hero.setScoops(c);
  $('[data-hero-dots]').innerHTML = c.map((id) => `<i style="--c:${FLAVORS[id].color}"></i>`).join('');
  $('[data-hero-names]').textContent = c.map((id) => FLAVORS[id].name).join(' · ');
}
let comboIdx = 0, heroVisible = true;
new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(heroCanvas);

const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.1 });
gsap.set('.hero [data-hero]', { opacity: 1 });
// tamaño final del escenario 3D desde el primer cuadro (antes saltaba al primer scroll)
gsap.set('[data-hero-stage]', { scale: 0.86 });
if (!reduced) {
  intro
    .from('.hero h1 .line > span', { yPercent: 115, duration: 1.2, stagger: 0.09 })
    .from('.hero .eyebrow', { y: 16, opacity: 0, duration: 0.9 }, 0.1)
    .from('.hero .lead, .hero__actions', { y: 26, opacity: 0, duration: 1, stagger: 0.08 }, 0.45)
    .fromTo('[data-hero-stage]', { scale: 0.74, opacity: 0 }, { scale: 0.86, opacity: 1, duration: 1.6 }, 0)
    .from('.hero__photo', { scale: 0, rotate: -30, duration: 1.1, ease: 'back.out(1.7)' }, 0.7)
    .from('.flavor-tag', { y: -20, opacity: 0, duration: 0.8 }, 0.9)
    .from('.hero__strip > div', { y: 30, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.6)
    .add(() => showCombo(COMBOS[0]), 0.35);
  setInterval(() => {
    if (!heroVisible || document.hidden) return;
    comboIdx = (comboIdx + 1) % COMBOS.length;
    showCombo(COMBOS[comboIdx]);
  }, 4200);
  // el escenario se aleja suavemente al bajar
  gsap.fromTo('[data-hero-stage]', { yPercent: 0, scale: 0.86 }, { yPercent: 12, scale: 0.8, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__copy', { yPercent: -10, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });
} else {
  $$('.hero [data-hero]').forEach((el) => (el.style.opacity = 1));
  showCombo(COMBOS[0]);
}

/* ---------- marquesina con velocidad del scroll ---------- */
const track = $('[data-marquee]');
if (!reduced) {
  let x = 0, boost = 0;
  if (lenis) lenis.on('scroll', (l) => { boost = Math.min(Math.abs(l.velocity) * 0.6, 14) * Math.sign(l.velocity || 1); });
  gsap.ticker.add(() => {
    const half = track.scrollWidth / 2;
    x -= 0.8 + Math.abs(boost);
    boost *= 0.92;
    if (-x >= half) x += half;
    track.style.transform = `translate3d(${x}px,0,0)`;
  });
}

/* ---------- pedido (carrito) ---------- */
const STORE = 'gelato-cielo-pedido';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(STORE)) || []; } catch { cart = []; }
const toastEl = $('[data-toast]');
let toastT;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('is-on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
}
function addToCart(item) {
  const key = item.name + '|' + (item.detail || '');
  const found = cart.find((c) => c.key === key);
  if (found) found.qty++; else cart.push({ key, qty: 1, ...item });
  saveCart(true);
  toast(`Agregado: ${item.name}`);
}
function saveCart(bump) {
  localStorage.setItem(STORE, JSON.stringify(cart));
  renderCart();
  const n = cart.reduce((a, c) => a + c.qty, 0);
  $$('[data-count]').forEach((el) => {
    el.textContent = n; el.hidden = n === 0;
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  });
}
function waMessage() {
  if (!cart.length) return '¡Hola, Gelato Cielo! Quiero hacer un pedido.';
  const lines = cart.map((c) => `• ${c.qty}× ${c.name}${c.detail ? ` (${c.detail})` : ''} — $${money(c.price * c.qty)}`);
  const total = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const name = $('[data-name]').value.trim();
  const entrega = $('input[name="entrega"]:checked').value;
  return [
    '¡Hola, Gelato Cielo! Quiero hacer este pedido:', '', ...lines, '',
    `Total: $${money(total)} MXN`, `Entrega: ${entrega}`, name ? `Nombre: ${name}` : null,
  ].filter((l) => l !== null).join('\n');
}
function renderCart() {
  const ul = $('[data-order]');
  ul.innerHTML = cart.map((c, i) => `
    <li>
      <strong>${c.name}</strong><span class="money">$${money(c.price * c.qty)}</span>
      <small>${c.detail ? c.detail + ' · ' : ''}$${money(c.price)} c/u</small>
      <span class="qty">
        <button type="button" data-q="${i}" data-d="-1" aria-label="Quitar uno de ${c.name}">−</button>
        <span>${c.qty}</span>
        <button type="button" data-q="${i}" data-d="1" aria-label="Agregar uno de ${c.name}">+</button>
      </span>
    </li>`).join('');
  $('[data-order-empty]').hidden = cart.length > 0;
  $('[data-total]').textContent = money(cart.reduce((a, c) => a + c.price * c.qty, 0));
  $('[data-send-label]').textContent = cart.length ? 'Enviar pedido por WhatsApp' : 'Escribir por WhatsApp';
}
$('[data-order]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const c = cart[+b.dataset.q]; c.qty += +b.dataset.d;
  if (c.qty <= 0) cart.splice(+b.dataset.q, 1);
  saveCart();
});
$$('[data-add]').forEach((b) => b.addEventListener('click', () => addToCart(JSON.parse(b.dataset.add))));
saveCart();

/* ---------- hoja de pedido ---------- */
const sheet = $('[data-sheet]');
const panel = $('.sheet__panel');
let sheetOpen = false, lastFocus = null;
const mobile = () => matchMedia('(max-width: 640px)').matches;
function openSheet() {
  if (sheetOpen) return;
  sheetOpen = true; lastFocus = document.activeElement;
  sheet.hidden = false; lenis?.stop();
  toastEl.classList.remove('is-on');
  if (!reduced) {
    gsap.fromTo('.sheet__scrim', { opacity: 0 }, { opacity: 1, duration: 0.4 });
    gsap.fromTo(panel, mobile() ? { yPercent: 105 } : { xPercent: 105 }, { xPercent: 0, yPercent: 0, duration: 0.7, ease: 'expo.out' });
    gsap.fromTo('.demo-tab', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.25, ease: 'back.out(2)' });
    gsap.fromTo('.order li', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, delay: 0.3, ease: 'power3.out' });
  }
  setTimeout(() => $('[data-close].icon-btn').focus(), 50);
}
function closeSheet() {
  if (!sheetOpen) return;
  sheetOpen = false;
  const done = () => { sheet.hidden = true; lenis?.start(); lastFocus?.focus(); };
  if (reduced) return done();
  gsap.to('.sheet__scrim', { opacity: 0, duration: 0.3 });
  gsap.to(panel, { ...(mobile() ? { yPercent: 105 } : { xPercent: 105 }), duration: 0.45, ease: 'power3.in', onComplete: done });
}
$$('[data-open-order]').forEach((b) => b.addEventListener('click', openSheet));
$$('[data-close]').forEach((b) => b.addEventListener('click', closeSheet));
/* ---------- aviso de demostración (no abre WhatsApp) ---------- */
const demo = $('[data-demo]');
const demoCard = $('.demo__card');
let demoOpen = false;
function openDemo() {
  demoOpen = true;
  $('[data-demo-msg]').textContent = waMessage();
  $('[data-demo-time]').textContent = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  demo.hidden = false;
  if (!reduced) {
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
  if (reduced) return done();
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
  if (demoOpen) {
    if (e.key === 'Escape') closeDemo();
    if (e.key === 'Tab') {
      const f = $$('button', demoCard);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
    return;
  }
  if (!sheetOpen) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') {
    const f = $$('button, a[href], input', panel).filter((el) => !el.disabled && el.offsetParent);
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});

/* ---------- selector de sabores ---------- */
let sel = [];
let vessel = 'cono';
let builder = null;
const builderCanvas = $('#builder3d');
// la segunda escena se crea al acercarse, para no gastar GPU en la carga
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  builder = createGelatoScene(builderCanvas, { distance: 12, vessel });
  builder.setScoops(sel);
}, { rootMargin: '400px' }).observe(builderCanvas);

function renderBuilder() {
  $$('[data-flavor]').forEach((b) => {
    const i = sel.indexOf(b.dataset.flavor);
    b.setAttribute('aria-pressed', i > -1);
    b.querySelector('.flavor__badge').textContent = i > -1 ? i + 1 : '';
  });
  const slots = [0, 1, 2].map((i) => {
    const id = sel[i];
    if (!id) return `<li class="empty">Bola ${i + 1}</li>`;
    return `<li><i style="--c:${FLAVORS[id].color}"></i><span>${FLAVORS[id].name}</span><button type="button" data-rm="${i}" aria-label="Quitar ${FLAVORS[id].name}"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></li>`;
  });
  $('[data-slots]').innerHTML = slots.join('');
  const n = sel.length;
  const target = n ? PRICES[n] : 0;
  const priceEl = $('[data-price]');
  const from = +priceEl.textContent || 0;
  if (reduced) priceEl.textContent = target;
  else gsap.to({ v: from }, { v: target, duration: 0.6, ease: 'power3.out', onUpdate() { priceEl.textContent = Math.round(this.targets()[0].v); } });
  $('[data-size-label]').textContent = n ? `${n} ${n === 1 ? 'bola' : 'bolas'} en ${vessel}` : 'Elige tu primer sabor';
  $('[data-add-gelato]').disabled = n === 0;
  $('[data-empty]').classList.toggle('is-gone', n > 0);
  $$('.tiers span').forEach((s, i) => s.classList.toggle('is-on', i + 1 === n));
  builder?.setScoops(sel);
}
$('[data-flavors]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-flavor]'); if (!b) return;
  const id = b.dataset.flavor;
  const i = sel.indexOf(id);
  if (i > -1) sel.splice(i, 1);
  else if (sel.length < 3) sel.push(id);
  else { b.classList.remove('is-shake'); void b.offsetWidth; b.classList.add('is-shake'); toast('Máximo tres bolas: quita una para cambiar'); return; }
  renderBuilder();
});
$('[data-slots]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  sel.splice(+b.dataset.rm, 1); renderBuilder();
});
$$('[data-vessel]').forEach((b) => b.addEventListener('click', () => {
  vessel = b.dataset.vessel;
  $$('[data-vessel]').forEach((x) => x.setAttribute('aria-checked', x === b));
  $('.seg').dataset.v = vessel;
  builder?.setVessel(vessel);
  renderBuilder();
}));
$('[data-add-gelato]').addEventListener('click', () => {
  const n = sel.length; if (!n) return;
  addToCart({ name: `Gelato ${n} ${n === 1 ? 'bola' : 'bolas'} en ${vessel}`, detail: sel.map((id) => FLAVORS[id].name).join(' + '), price: PRICES[n] });
  sel = []; renderBuilder();
});
renderBuilder();

/* ---------- pestañas del menú ---------- */
const tabs = $$('[data-tab]');
const pill = $('.tabs__pill');
function placePill(t) { pill.style.width = t.offsetWidth + 'px'; pill.style.transform = `translateX(${t.offsetLeft}px)`; }
function selectTab(t) {
  tabs.forEach((x) => {
    const on = x === t;
    x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    $('#' + x.getAttribute('aria-controls')).hidden = !on;
  });
  placePill(t);
  const p = $('#' + t.getAttribute('aria-controls'));
  if (!reduced) gsap.fromTo(p.querySelectorAll('.card, .tier, .flavor-list li'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' });
  ScrollTrigger.refresh();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); selectTab(n);
  });
});
requestAnimationFrame(() => placePill(tabs[0]));
addEventListener('resize', () => placePill(tabs.find((t) => t.getAttribute('aria-selected') === 'true')));
document.fonts?.ready.then(() => placePill(tabs.find((t) => t.getAttribute('aria-selected') === 'true')));

/* ---------- apariciones y scroll ---------- */
if (!reduced) {
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: 'expo.out', overwrite: true }),
  });
  // titular de ingredientes palabra por palabra
  $$('[data-words]').forEach((h) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w.trim()) { frag.append(w); return; }
          const s = document.createElement('span'); s.dataset.w = ''; s.textContent = w; frag.append(s);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(h);
    gsap.from(h.querySelectorAll('[data-w]'), { yPercent: 60, opacity: 0, rotate: 4, duration: 0.9, stagger: 0.04, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  // las fotos de ingredientes se deslizan dentro de su marco
  $$('.ing__img img').forEach((img) => gsap.fromTo(img, { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // línea del proceso
  const steps = $('[data-steps]');
  const items = $$('li', steps);
  ScrollTrigger.create({
    trigger: steps, start: 'top 70%', end: 'bottom 55%', scrub: true,
    onUpdate: (st) => {
      steps.style.setProperty('--p', st.progress.toFixed(3));
      items.forEach((li, i) => li.classList.toggle('is-on', st.progress >= i / (items.length - 1) - 0.02));
    },
  });
  gsap.from('.process__img img', { scale: 1.15, ease: 'none', scrollTrigger: { trigger: '.process', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.visit__img img', { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.from('.footer__word', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 85%' } });
} else {
  $$('[data-steps] li').forEach((li) => li.classList.add('is-on'));
  $('[data-steps]').style.setProperty('--p', 1);
}
