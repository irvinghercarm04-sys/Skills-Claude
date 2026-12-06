/* Cosmic Menús — service worker sencillo.
   Guarda los estilos e íconos para abrir rápido. Las páginas siempre se piden al servidor
   (así siempre ves los datos reales). Sin internet muestra un aviso. */
var CACHE = 'cosmic-admin-v1';
var ASSETS = ['assets/admin.css?v=1', 'assets/admin.js?v=1', 'assets/qr.js?v=1', 'assets/icons/icon-192.png', 'offline.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(function () { return caches.match('offline.html'); }));
    return;
  }
  if (req.url.indexOf('/assets/') > -1) {
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req); }));
  }
});
