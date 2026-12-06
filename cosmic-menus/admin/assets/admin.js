/* Cosmic Menús — panel */
(function () {
  'use strict';
  var d = document;

  // Instalar como app (PWA)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = d.getElementById('installBtn'); if (b) b.hidden = false;
  });
  d.addEventListener('click', function (e) {
    if (e.target.id === 'installBtn' && deferred) { deferred.prompt(); deferred = null; e.target.hidden = true; }
  });

  // Confirmar antes de borrar
  d.addEventListener('submit', function (e) {
    var msg = e.target.getAttribute('data-confirm');
    if (msg && !window.confirm(msg)) { e.preventDefault(); return; }
    var btn = e.submitter || e.target.querySelector('button:not([type=button])');
    if (btn && e.target.enctype === 'multipart/form-data') { setTimeout(function () { btn.disabled = true; btn.textContent = 'Guardando…'; }, 0); }
  });

  // Mostrar el nombre de la foto elegida
  d.addEventListener('change', function (e) {
    var t = e.target;
    if (t.type === 'file' && t.closest('.file-btn')) {
      var lab = t.closest('.file-btn'), span = lab.querySelector('span');
      if (t.files && t.files[0]) { lab.classList.add('has-file'); span.textContent = '✓ ' + t.files[0].name; }
    }
  });

  // Copiar enlace
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b) return;
    var inp = d.querySelector(b.getAttribute('data-copy'));
    var done = function () { var t = b.textContent; b.textContent = '¡Copiado!'; setTimeout(function () { b.textContent = t; }, 1600); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(inp.value).then(done, function () { inp.select(); d.execCommand('copy'); done(); });
    else { inp.select(); d.execCommand('copy'); done(); }
  });

  // ===== Formulario del negocio: slug y vista previa en vivo =====
  var form = d.getElementById('bizForm');
  if (!form) return;
  var nameI = form.querySelector('[name=name]'), slugI = form.querySelector('[name=slug]'), warn = d.getElementById('slugWarn');
  var frame = d.getElementById('preview');
  var slugTouched = slugI.value !== '';

  function slugify(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  nameI.addEventListener('input', function () { if (!slugTouched) slugI.value = slugify(nameI.value); });
  slugI.addEventListener('input', function () { slugTouched = true; checkSlug(); });
  slugI.addEventListener('blur', function () { slugI.value = slugify(slugI.value); checkSlug(); });
  function checkSlug() { if (warn) warn.hidden = !slugI.dataset.original || slugI.value === slugI.dataset.original; }

  function state() {
    var tpl = form.querySelector('[name=template]:checked');
    return {
      type: 'cosmic-preview',
      template: tpl ? tpl.value : 'taqueria',
      primary: form.color_primary.value, bg: form.color_bg.value, text: form.color_text.value,
      font: form.font.value, name: nameI.value, tagline: form.tagline.value
    };
  }
  function send() { if (frame && frame.contentWindow) frame.contentWindow.postMessage(state(), location.origin); }
  function syncCodes() { form.querySelectorAll('.color').forEach(function (l) { l.querySelector('code').textContent = l.querySelector('input').value; }); }

  form.addEventListener('change', function (e) {
    if (e.target.name === 'template') {
      var r = e.target.dataset;
      form.color_primary.value = r.primary; form.color_bg.value = r.bg; form.color_text.value = r.text; form.font.value = r.font;
      syncCodes();
    }
    send();
  });
  form.addEventListener('input', function (e) {
    if (e.target.type === 'color') syncCodes();
    if (['color_primary', 'color_bg', 'color_text', 'name', 'tagline'].indexOf(e.target.name) > -1) send();
  });
  if (frame) frame.addEventListener('load', send);
})();
