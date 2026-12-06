/* Cosmic Menús — QR descargable y tarjeta imprimible */
(function () {
  'use strict';
  var box = document.getElementById('qrBox');
  if (!box) return;
  var url = box.dataset.url, name = box.dataset.name, slug = box.dataset.slug;
  var qrCanvas = null;

  function start() {
    if (!window.QRCode) { document.getElementById('qrLoading').textContent = 'No se pudo cargar el generador de QR. Revisa tu internet y recarga.'; return; }
    var holder = document.getElementById('qrRender');
    new QRCode(holder, { text: url, width: 1000, height: 1000, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
    qrCanvas = holder.querySelector('canvas');
    var png = withMargin(qrCanvas, 80).toDataURL('image/png');
    document.getElementById('qrImg').src = png;
    document.getElementById('cardQr').src = png;
    document.getElementById('qrLoading').hidden = true;
  }

  // El QR necesita un borde blanco para que la cámara lo lea bien
  function withMargin(src, m) {
    var c = document.createElement('canvas');
    c.width = src.width + m * 2; c.height = src.height + m * 2;
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingEnabled = false;
    x.drawImage(src, m, m);
    return c;
  }

  function download(canvas, file) {
    canvas.toBlob(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = file;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/png');
  }

  function wrap(ctx, text, maxW) {
    var words = text.split(/\s+/), lines = [], line = '';
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }

  // Tarjeta 1200 x 1700 px (buena para imprimir en tamaño media carta o más chica)
  function card() {
    var W = 1200, H = 1700, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), font = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.font = '800 92px ' + font;
    var lines = wrap(x, name, W - 160).slice(0, 3), lh = 104, top = 120 + lines.length * lh + 40;
    x.fillStyle = box.dataset.color; x.fillRect(0, 0, W, top);
    x.fillStyle = box.dataset.on; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    lines.forEach(function (l, i) { x.fillText(l, W / 2, 120 + 80 + i * lh); });
    var q = 860, qy = top + 70;
    x.imageSmoothingEnabled = false;
    x.drawImage(qrCanvas, (W - q) / 2, qy, q, q);
    x.fillStyle = '#16142b'; x.font = '800 74px ' + font;
    x.fillText('Escanea para ver el menú', W / 2, qy + q + 130);
    x.fillStyle = '#6b6880'; x.font = '500 40px ' + font;
    x.fillText(url.replace(/^https?:\/\//, ''), W / 2, qy + q + 200);
    x.fillStyle = '#8e8aa3'; x.font = '500 32px ' + font;
    x.fillText(box.dataset.brand, W / 2, H - 60);
    return c;
  }

  document.getElementById('dlQr').addEventListener('click', function () { if (qrCanvas) download(withMargin(qrCanvas, 80), 'qr-' + slug + '.png'); });
  document.getElementById('dlCard').addEventListener('click', function () { if (qrCanvas) download(card(), 'tarjeta-' + slug + '.png'); });

  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
