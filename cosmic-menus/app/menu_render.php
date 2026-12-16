<?php
declare(strict_types=1);

/* Dibuja el menú público. Lo usan menu/index.php y admin/preview.php (vista previa). */

/** Colores, plantilla y fuente ya validados para un negocio. */
function menu_theme(array $b): array
{
    $tpls = templates();
    $tpl = isset($tpls[$b['template'] ?? '']) ? $b['template'] : 'taqueria';
    $d = $tpls[$tpl];
    $primary = valid_color($b['color_primary'] ?? null, $d['primary']);
    return [
        'template' => $tpl,
        'primary'  => $primary,
        'bg'       => valid_color($b['color_bg'] ?? null, $d['bg']),
        'text'     => valid_color($b['color_text'] ?? null, $d['text']),
        'on'       => on_color($primary),
        'font'     => font_info((string)($b['font'] ?: $d['font'])),
    ];
}

/** Partículas decorativas. Cada plantilla les da su forma y movimiento con CSS. */
function fx_html(int $n, string $class): string
{
    $r = fn(float $a, float $b) => $a + mt_rand() / mt_getrandmax() * ($b - $a);
    $out = '<div class="' . $class . '" aria-hidden="true">';
    for ($i = 0; $i < $n; $i++) {
        $out .= sprintf('<i style="--x:%.1f%%;--y:%.1f%%;--d:%.1fs;--t:%.1fs;--w:-%.1fs;--s:%.2f;--dx:%dpx"></i>',
            $r(0, 100), $r(4, 94), $r(7, 14), $r(2.6, 5.5), $r(0, 14), $r(0.6, 1.4), (int)$r(-50, 50));
    }
    return $out . '</div>';
}

function papel_picado_svg(): string
{
    $colors = ['#ff4f9a', '#ffc93c', '#2ec4b6', '#3a86ff', '#ff7a00'];
    $flags = '';
    foreach ($colors as $i => $c) {
        $x = 4 + $i * 48;
        $d = "M{$x} 4h40v28l-5 6-5-6-5 6-5-6-5 6-5-6-5 6-5-6z"
           . 'M' . ($x + 20) . ' 9l7 8-7 8-7-8z'
           . 'M' . ($x + 6) . ' 11h5v5h-5z M' . ($x + 29) . ' 11h5v5h-5z'
           . 'M' . ($x + 6) . ' 24l3 4 3-4z M' . ($x + 28) . ' 24l3 4 3-4z';
        $flags .= "<path fill='$c' fill-rule='evenodd' d='$d'/>";
    }
    $svg = "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='44' viewBox='0 0 240 44'>"
         . "<path d='M0 4.5h240' stroke='#5a3e36' stroke-width='1.4'/>$flags</svg>";
    return 'data:image/svg+xml,' . rawurlencode($svg);
}

function menu_css(): string
{
    $papel = papel_picado_svg();
    return <<<CSS
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;
  --radius:16px;--card:color-mix(in srgb,var(--bg) 35%,#fff);--shadow:0 2px 12px rgba(0,0,0,.06);--card-border:1px solid color-mix(in srgb,var(--text) 8%,transparent);--muted:color-mix(in srgb,var(--text) 72%,transparent)}
img{display:block;max-width:100%}
h1,h2,h3{margin:0;line-height:1.1}
h1,h2{font-family:var(--title-font);font-weight:var(--title-weight)}
a{color:inherit}
.hero{position:relative;isolation:isolate;overflow:hidden;text-align:center;padding:44px 20px 34px;color:var(--on-primary);
  background:linear-gradient(140deg,var(--primary),color-mix(in srgb,var(--primary) 55%,#000))}
.hero.has-cover{color:#fff;background:#222}
.hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.hero.has-cover::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.66))}
.hero-in{position:relative;z-index:1;max-width:640px;margin:0 auto;animation:rise .7s ease both}
.logo{width:96px;height:96px;border-radius:50%;object-fit:cover;margin:0 auto 14px;border:3px solid #fff;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.28)}
.hero h1{font-size:clamp(2rem,8.5vw,3rem);overflow-wrap:anywhere}
.tagline{margin:10px auto 0;max-width:32ch;font-size:1.02rem;opacity:.93}
.wave{display:none}
.cats{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 90%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
  border-bottom:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.cats-in{display:flex;gap:8px;overflow-x:auto;padding:10px 16px;max-width:720px;margin:0 auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.cats-in::-webkit-scrollbar{display:none}
.chip{flex:none;padding:8px 16px;border-radius:999px;text-decoration:none;font-weight:650;font-size:.93rem;white-space:nowrap;
  background:color-mix(in srgb,var(--text) 7%,transparent);transition:background-color .25s,color .25s,box-shadow .25s;-webkit-tap-highlight-color:transparent}
.chip.on{background:var(--primary);color:var(--on-primary)}
main{max-width:720px;margin:0 auto;padding:4px 16px 20px}
.cat{padding-top:26px;scroll-margin-top:60px}
.cat h2{font-size:1.65rem;margin:0 0 14px}
.item{display:flex;gap:14px;align-items:flex-start;padding:14px;margin-bottom:12px;border-radius:var(--radius);background:var(--card);box-shadow:var(--shadow);border:var(--card-border)}
.item-txt{flex:1;min-width:0}
.item h3{font-size:1.06rem;font-weight:700;overflow-wrap:anywhere}
.badge{display:inline-block;margin-bottom:6px;font-size:.68rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:var(--primary);color:var(--on-primary)}
.desc{margin:5px 0 0;font-size:.92rem;color:var(--muted);overflow-wrap:anywhere}
.price{display:inline-block;margin-top:8px;font-weight:800;font-size:1.05rem;color:var(--primary)}
.ph{flex:none;width:96px;height:96px;padding:0;border:0;border-radius:calc(var(--radius) - 4px);overflow:hidden;cursor:zoom-in;background:color-mix(in srgb,var(--text) 8%,transparent);-webkit-tap-highlight-color:transparent}
.ph img{width:100%;height:100%;object-fit:cover}
.empty{text-align:center;padding:48px 16px;color:var(--muted)}
footer{max-width:720px;margin:16px auto 0;text-align:center;padding:26px 20px 40px;font-size:.95rem;border-top:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.f-block{margin:0 auto 18px;max-width:40ch}
.f-label{display:block;font-size:.72rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--primary);margin-bottom:4px}
.f-block a{text-decoration-color:color-mix(in srgb,var(--primary) 60%,transparent);text-underline-offset:3px}
.credit{margin-top:26px;font-size:.8rem;color:var(--muted)}
.credit a{font-weight:700;text-decoration:none}
.lb{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.9);opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
.lb.open{opacity:1;visibility:visible}
.lb img{max-height:78vh;border-radius:14px;transform:scale(.94);transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.lb.open img{transform:none}
.lb p{color:#fff;margin:14px 0 0;font-weight:600;text-align:center}
.lb-x{position:absolute;top:max(12px,env(safe-area-inset-top));right:12px;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:28px;line-height:1;cursor:pointer}
.js .rv{opacity:0;transform:translateY(16px);transition:opacity .55s ease,transform .55s cubic-bezier(.2,.8,.2,1)}
.js .rv.in{opacity:1;transform:none}
.logo{animation:pop .8s cubic-bezier(.2,.9,.3,1.35) .15s both}
@keyframes pop{from{opacity:0;transform:scale(.55)}}
.badge{position:relative;overflow:hidden}
.badge::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.6) 50%,transparent 70%);transform:translateX(-120%);animation:shine 4s ease-in-out infinite}
@keyframes shine{0%,65%{transform:translateX(-120%)}100%{transform:translateX(120%)}}

/* ---------- Partículas ---------- */
.fx,.fx-page{pointer-events:none;overflow:hidden}
.fx{position:absolute;inset:0;z-index:0}
.fx-page{display:none;position:fixed;inset:0;z-index:0}
main,footer{position:relative;z-index:1}
.wave{z-index:2}
.fx i,.fx-page i{position:absolute;left:var(--x);display:block;opacity:0;will-change:transform,opacity}
.fx.paused i{animation-play-state:paused}
.fx i:nth-child(5n+1){--pc:#ff4f9a}.fx i:nth-child(5n+2){--pc:#ffc93c}.fx i:nth-child(5n+3){--pc:#2ec4b6}.fx i:nth-child(5n+4){--pc:#3a86ff}.fx i:nth-child(5n){--pc:#ff7a00}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.notice{position:sticky;top:0;z-index:20;background:#111;color:#fff;text-align:center;font:600 12px/1 system-ui;padding:7px}
.na{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px}
.na .logo{border-color:var(--primary)}
.na h1{font-size:2rem;margin-bottom:10px}
.na p{max-width:30ch;color:var(--muted);margin:0 auto}

/* ---------- Taquería ---------- */
.t-taqueria{--radius:14px;--card:color-mix(in srgb,var(--bg) 25%,#fff);--card-border:2px solid color-mix(in srgb,var(--text) 85%,transparent);--shadow:4px 4px 0 var(--primary)}
.t-taqueria .hero{padding-top:72px}
.t-taqueria .hero::before{content:"";position:absolute;left:0;right:0;top:0;height:44px;z-index:1;background:url("$papel") repeat-x left top/240px 44px;animation:sway 5s ease-in-out infinite alternate;transform-origin:top}
.t-taqueria .hero h1{font-size:clamp(2.7rem,13vw,4rem);text-transform:uppercase;letter-spacing:.02em}
.t-taqueria .cat h2{font-size:2.5rem;text-transform:uppercase;letter-spacing:.03em;color:var(--primary);padding-bottom:6px;border-bottom:3px dashed color-mix(in srgb,var(--primary) 45%,transparent)}
.t-taqueria .item h3{font-family:var(--title-font);font-weight:var(--title-weight);font-size:1.4rem;text-transform:uppercase;letter-spacing:.03em}
.t-taqueria .chip{font-family:var(--title-font);font-weight:var(--title-weight);font-size:1.12rem;letter-spacing:.05em;text-transform:uppercase;border-radius:10px}
.t-taqueria .price{font-size:1.15rem}
.t-taqueria .fx i{top:-16px;width:calc(11px*var(--s));height:calc(16px*var(--s));border-radius:2px;background:var(--pc);animation:confetti var(--d) linear var(--w) infinite}
@keyframes confetti{0%{opacity:0;transform:translate3d(0,0,0) rotate3d(1,1,0,0deg)}8%{opacity:.95}88%{opacity:.95}100%{opacity:0;transform:translate3d(var(--dx),540px,0) rotate3d(1,1,0,900deg)}}
@keyframes sway{from{transform:skewX(-1.5deg)}to{transform:skewX(1.5deg)}}

/* ---------- Cafetería ---------- */
.t-cafe{--radius:22px;--card:color-mix(in srgb,var(--bg) 30%,#fff);--shadow:0 8px 24px color-mix(in srgb,var(--primary) 12%,transparent);--card-border:1px solid color-mix(in srgb,var(--primary) 10%,transparent)}
.t-cafe .hero{border-radius:0 0 34px 34px;padding-bottom:40px}
.t-cafe .cat h2{display:flex;align-items:center;gap:14px;color:var(--primary);font-style:italic}
.t-cafe .cat h2::after{content:"";flex:1;height:1px;background:color-mix(in srgb,var(--primary) 25%,transparent)}
.t-cafe .item h3{font-family:var(--title-font);font-weight:var(--title-weight);font-size:1.15rem}
.t-cafe .chip{border-radius:14px}
.t-cafe .chip.on{box-shadow:0 4px 12px color-mix(in srgb,var(--primary) 30%,transparent)}
.t-cafe .ph{border-radius:18px}
.t-cafe .fx i{bottom:-60px;width:calc(70px*var(--s));height:calc(110px*var(--s));border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.5),transparent);animation:steam var(--d) ease-in var(--w) infinite}
@keyframes steam{0%{opacity:0;transform:translate3d(0,0,0) scale(.5)}25%{opacity:.9}100%{opacity:0;transform:translate3d(var(--dx),-420px,0) scale(1.7)}}

/* ---------- Mariscos ---------- */
.t-mariscos{--radius:16px;--card:color-mix(in srgb,var(--bg) 20%,#fff);--shadow:0 6px 18px color-mix(in srgb,var(--primary) 12%,transparent);--card-border:0}
.t-mariscos .hero{padding-bottom:70px}
.t-mariscos .wave{display:block;position:absolute;left:0;bottom:-1px;width:100%;height:46px;color:var(--bg)}
.t-mariscos .cat h2{color:var(--primary);text-decoration:underline wavy color-mix(in srgb,var(--primary) 40%,transparent);text-decoration-thickness:2px;text-underline-offset:8px}
.t-mariscos .item{border-left:4px solid var(--primary)}
.t-mariscos .fx i{bottom:-24px;width:calc(16px*var(--s));height:calc(16px*var(--s));border-radius:50%;border:1.5px solid rgba(255,255,255,.6);background:radial-gradient(circle at 32% 30%,rgba(255,255,255,.7),rgba(255,255,255,.08) 62%);animation:bubble var(--d) ease-in var(--w) infinite}
@keyframes bubble{0%{opacity:0;transform:translate3d(0,0,0)}12%{opacity:1}50%{transform:translate3d(var(--dx),-230px,0)}90%{opacity:.8}100%{opacity:0;transform:translate3d(0,-460px,0)}}
.t-mariscos .wave path{transform-box:fill-box}
.t-mariscos .wave .w1{animation:tide 16s linear infinite}
.t-mariscos .wave .w2{animation:tide 10s linear infinite}
@keyframes tide{to{transform:translateX(-50%)}}
.t-mariscos .chip.on{box-shadow:0 4px 14px color-mix(in srgb,var(--primary) 35%,transparent)}

/* ---------- Elegante ---------- */
.t-elegante{--radius:18px;--card:color-mix(in srgb,var(--text) 6%,transparent);--shadow:0 10px 30px rgba(0,0,0,.35);--card-border:1px solid color-mix(in srgb,var(--primary) 26%,transparent);
  background:radial-gradient(circle at 12% 18%,color-mix(in srgb,var(--primary) 16%,transparent),transparent 42%),radial-gradient(circle at 88% 62%,color-mix(in srgb,var(--primary) 10%,transparent),transparent 46%),var(--bg)}
.t-elegante .hero:not(.has-cover){color:var(--text);background:linear-gradient(170deg,color-mix(in srgb,var(--primary) 18%,var(--bg)),transparent)}
.t-elegante .hero h1{color:var(--primary);letter-spacing:.02em}
.t-elegante .hero.has-cover h1{color:#fff}
.t-elegante .logo{border-color:var(--primary)}
.t-elegante .cats{background:color-mix(in srgb,var(--bg) 80%,transparent)}
.t-elegante .chip{background:transparent;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 18%,transparent)}
.t-elegante .chip.on{background:transparent;color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary)}
.t-elegante .cat h2{display:flex;align-items:center;gap:14px;justify-content:center;text-align:center;color:var(--primary);letter-spacing:.04em}
.t-elegante .cat h2::before,.t-elegante .cat h2::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--primary))}
.t-elegante .cat h2::after{background:linear-gradient(270deg,transparent,var(--primary))}
.t-elegante .item{-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.t-elegante .item h3{font-family:var(--title-font);font-weight:var(--title-weight);font-size:1.18rem}
.t-elegante .fx i,.t-elegante .fx-page i{top:var(--y);width:calc(11px*var(--s));height:calc(11px*var(--s));background:var(--primary);clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);animation:twinkle var(--t) ease-in-out var(--w) infinite}
.t-elegante .fx-page{display:block}
.t-elegante .fx-page i{width:calc(7px*var(--s));height:calc(7px*var(--s))}
@keyframes twinkle{0%,100%{opacity:0;transform:translateY(0) scale(.2) rotate(0)}50%{opacity:.95;transform:translateY(-14px) scale(1) rotate(90deg)}}
.t-elegante .cat h2::before,.t-elegante .cat h2::after{transition:transform 1s cubic-bezier(.2,.8,.2,1) .2s}
.js .t-elegante .cat h2.rv::before{transform:scaleX(0);transform-origin:right}
.js .t-elegante .cat h2.rv::after{transform:scaleX(0);transform-origin:left}
.js .t-elegante .cat h2.rv.in::before,.js .t-elegante .cat h2.rv.in::after{transform:none}
.t-elegante .badge::after{background:linear-gradient(110deg,transparent 30%,color-mix(in srgb,var(--primary) 55%,transparent) 50%,transparent 70%)}
.t-elegante .badge{background:transparent;color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary)}

@media (min-width:760px){.hero{padding-top:64px;padding-bottom:52px}.t-taqueria .hero{padding-top:90px}}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation:none!important;transition:none!important}
  .js .rv{opacity:1;transform:none}
  .fx,.fx-page{display:none!important}
}
CSS;
}

function menu_js(): string
{
    return <<<'JS'
(function(){
var d=document,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var items=[].slice.call(d.querySelectorAll('.rv'));
if('IntersectionObserver' in window&&!reduce){
  var io=new IntersectionObserver(function(es){var k=0;es.forEach(function(e){if(e.isIntersecting){e.target.style.transitionDelay=Math.min(k++*70,350)+'ms';e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -6% 0px'});
  items.forEach(function(el){io.observe(el);});
  var hero=d.querySelector('.hero'),fx=d.querySelector('.fx');
  if(hero&&fx)new IntersectionObserver(function(es){fx.classList.toggle('paused',!es[0].isIntersecting);}).observe(hero);
}else{items.forEach(function(el){el.classList.add('in');});}
var nav=d.querySelector('.cats'),strip=d.querySelector('.cats-in'),chips=[].slice.call(d.querySelectorAll('.chip')),secs=chips.map(function(c){return d.getElementById(c.getAttribute('href').slice(1));});
var cur=-1,ticking=false;
function setActive(){
  ticking=false;var off=(nav?nav.offsetHeight:0)+24,idx=0;
  for(var i=0;i<secs.length;i++){if(secs[i]&&secs[i].getBoundingClientRect().top<=off)idx=i;}
  if((window.innerHeight+window.scrollY)>=d.documentElement.scrollHeight-4)idx=secs.length-1;
  if(idx===cur)return;cur=idx;
  chips.forEach(function(c,i){c.classList.toggle('on',i===idx);if(i===idx)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current');});
  var c=chips[idx];if(c&&strip)strip.scrollTo({left:c.offsetLeft-strip.clientWidth/2+c.offsetWidth/2,behavior:reduce?'auto':'smooth'});
}
if(chips.length){window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(setActive);}},{passive:true});setActive();}
chips.forEach(function(c,i){c.addEventListener('click',function(e){var s=secs[i];if(!s)return;e.preventDefault();
  window.scrollTo({top:s.getBoundingClientRect().top+window.scrollY-(nav?nav.offsetHeight:0)+1,behavior:reduce?'auto':'smooth'});});});
var lb=d.querySelector('.lb');if(!lb)return;var lbImg=lb.querySelector('img'),lbCap=lb.querySelector('p'),last=null;
function close(){lb.classList.remove('open');lb.setAttribute('aria-hidden','true');if(last)last.focus();}
d.addEventListener('click',function(e){var b=e.target.closest('.ph');if(!b)return;last=b;lbImg.src=b.getAttribute('data-full');lbImg.alt=b.getAttribute('data-name')||'';lbCap.textContent=b.getAttribute('data-name')||'';lb.classList.add('open');lb.setAttribute('aria-hidden','false');lb.querySelector('.lb-x').focus();});
lb.addEventListener('click',close);d.addEventListener('keydown',function(e){if(e.key==='Escape'&&lb.classList.contains('open'))close();});
})();
JS;
}

/** Recibe cambios del panel (vista previa en vivo). */
function preview_js(): string
{
    $fonts = [];
    foreach (fonts() as $name => $_) $fonts[$name] = font_info($name);
    $map = json_encode($fonts, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return <<<JS
(function(){var F=$map,b=document.body,r=document.documentElement;
[].forEach.call(document.querySelectorAll('.rv'),function(el){el.classList.add('in');});
function on(h){h=h.replace('#','');var l=[0,2,4].map(function(i){var c=parseInt(h.substr(i,2),16)/255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4);});var L=.2126*l[0]+.7152*l[1]+.0722*l[2];return 1.05/(L+.05)>=(L+.05)/.05?'#ffffff':'#111111';}
window.addEventListener('message',function(e){if(e.origin!==location.origin)return;var m=e.data;if(!m||m.type!=='cosmic-preview')return;
 if(m.template){b.className=b.className.replace(/\\bt-[a-z]+\\b/,'t-'+m.template);}
 if(/^#[0-9a-f]{6}$/i.test(m.primary||'')){r.style.setProperty('--primary',m.primary);r.style.setProperty('--on-primary',on(m.primary));}
 if(/^#[0-9a-f]{6}$/i.test(m.bg||''))r.style.setProperty('--bg',m.bg);
 if(/^#[0-9a-f]{6}$/i.test(m.text||''))r.style.setProperty('--text',m.text);
 if(m.font&&F[m.font]){var l=document.getElementById('gf');if(l&&l.href!==F[m.font].url)l.href=F[m.font].url;r.style.setProperty('--title-font',F[m.font].family);r.style.setProperty('--title-weight',F[m.font].weight);}
 if(typeof m.name==='string'){var h=document.querySelector('.hero h1');if(h)h.textContent=m.name||'Nombre del negocio';}
 if(typeof m.tagline==='string'){var t=document.querySelector('.tagline');if(t){t.textContent=m.tagline;t.hidden=!m.tagline;}}
});})();
JS;
}

/** <head> común. */
function menu_head(string $title, array $th, string $description, ?string $icon, bool $noindex): void
{
    $vars = sprintf('--primary:%s;--on-primary:%s;--bg:%s;--text:%s;--title-font:%s;--title-weight:%d',
        $th['primary'], $th['on'], $th['bg'], $th['text'], $th['font']['family'], $th['font']['weight']);
    ?>
<!DOCTYPE html>
<html lang="es-MX" style="<?= e($vars) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?></title>
<meta name="description" content="<?= e($description) ?>">
<meta name="theme-color" content="<?= e($th['template'] === 'elegante' ? $th['bg'] : $th['primary']) ?>">
<?php if ($noindex): ?><meta name="robots" content="noindex"><?php endif; ?>
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($description) ?>">
<link rel="icon" href="<?= $icon ? e($icon) : 'data:,' ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link id="gf" rel="stylesheet" href="<?= e($th['font']['url']) ?>">
<script>document.documentElement.className='js'</script>
<style><?= menu_css() ?></style>
</head>
<?php
}

/** Página completa del menú. */
function render_menu(array $b, array $cats, bool $preview = false): void
{
    $th = menu_theme($b);
    $name = (string)$b['name'];
    $desc = $b['tagline'] ? $name . ' — ' . $b['tagline'] : 'Menú digital de ' . $name;
    menu_head($name . ' · Menú', $th, $desc, $b['logo'] ? upload_url($b['logo']) : null, $preview);
    $cover = $b['cover'] ? upload_url($b['cover']) : '';
    $mapUrl = 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode($name . ', ' . $b['address']);
    ?>
<body class="t-<?= e($th['template']) ?>">
<?php if ($preview): ?><div class="notice">Vista previa<?= empty($b['active']) ? ' · negocio desactivado' : '' ?></div><?php endif; ?>
<header class="hero<?= $cover ? ' has-cover' : '' ?>">
  <?php if ($cover): ?><img class="hero-bg" src="<?= e($cover) ?>" alt="" fetchpriority="high" decoding="async"><?php endif; ?>
  <?= fx_html(18, 'fx') ?>
  <div class="hero-in">
    <?php if ($b['logo']): ?><img class="logo" src="<?= e(upload_url($b['logo'])) ?>" alt="Logo de <?= e($name) ?>" width="96" height="96"><?php endif; ?>
    <h1><?= e($name) ?></h1>
    <p class="tagline"<?= $b['tagline'] ? '' : ' hidden' ?>><?= e($b['tagline']) ?></p>
  </div>
  <svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path class="w1" fill="currentColor" opacity=".45" d="M0 40C480 80 960 0 1440 40S2400 0 2880 40V80H0z"/><path class="w2" fill="currentColor" d="M0 56C480 26 960 80 1440 56S2400 80 2880 56V80H0z"/></svg>
</header>
<?php if ($cats): ?>
<nav class="cats" aria-label="Categorías"><div class="cats-in">
<?php foreach ($cats as $c): ?>  <a class="chip" href="#c<?= (int)$c['id'] ?>"><?= e($c['name']) ?></a>
<?php endforeach; ?></div></nav>
<?php endif; ?>
<?= fx_html(14, 'fx-page') ?>
<main>
<?php if (!$cats): ?><p class="empty">Muy pronto verás aquí nuestro menú.</p><?php endif; ?>
<?php foreach ($cats as $c): ?>
<section class="cat" id="c<?= (int)$c['id'] ?>">
  <h2 class="rv"><?= e($c['name']) ?></h2>
<?php foreach ($c['items'] as $it): ?>
  <article class="item rv">
    <div class="item-txt">
      <?php if ($it['featured']): ?><span class="badge">★ Recomendado</span><?php endif; ?>
      <h3><?= e($it['name']) ?></h3>
      <?php if ($it['description']): ?><p class="desc"><?= e($it['description']) ?></p><?php endif; ?>
      <?php if ($it['price'] !== null && $it['price'] !== ''): ?><span class="price"><?= e(format_price($it['price'])) ?></span><?php endif; ?>
    </div>
    <?php if ($it['photo']): ?><button class="ph" type="button" data-full="<?= e(upload_url($it['photo'])) ?>" data-name="<?= e($it['name']) ?>" aria-label="Ver foto de <?= e($it['name']) ?>"><img src="<?= e(upload_url($it['photo'], true)) ?>" alt="" width="96" height="96" loading="lazy" decoding="async"></button><?php endif; ?>
  </article>
<?php endforeach; ?>
</section>
<?php endforeach; ?>
</main>
<footer>
  <?php if (trim((string)$b['hours']) !== ''): ?><div class="f-block"><span class="f-label">Horario</span><?= nl2br(e(trim((string)$b['hours']))) ?></div><?php endif; ?>
  <?php if (trim((string)$b['address']) !== ''): ?><div class="f-block"><span class="f-label">Dirección</span><a href="<?= e($mapUrl) ?>" target="_blank" rel="noopener"><?= e($b['address']) ?></a></div><?php endif; ?>
  <p class="credit">Menú digital por <a href="<?= e(BRAND_URL) ?>" target="_blank" rel="noopener"><?= e(BRAND_NAME) ?></a></p>
</footer>
<div class="lb" aria-hidden="true" role="dialog" aria-label="Foto del platillo"><button class="lb-x" type="button" aria-label="Cerrar">×</button><img alt=""><p></p></div>
<script><?= menu_js() ?></script>
<?php if ($preview): ?><script><?= preview_js() ?></script><?php endif; ?>
</body>
</html>
<?php
}

/** "Este menú no está disponible por el momento" */
function render_unavailable(array $b): void
{
    $th = menu_theme($b);
    menu_head((string)$b['name'], $th, 'Menú no disponible', null, true);
    ?>
<body class="t-<?= e($th['template']) ?>">
<div class="na">
  <?php if ($b['logo']): ?><img class="logo" src="<?= e(upload_url($b['logo'])) ?>" alt="" width="96" height="96"><?php endif; ?>
  <h1><?= e($b['name']) ?></h1>
  <p>Este menú no está disponible por el momento.</p>
</div>
</body>
</html>
<?php
}

/** Menú que no existe. */
function render_not_found(): void
{
    $th = menu_theme(['template' => 'cafe', 'font' => 'Poppins', 'color_primary' => '#5b3df5', 'color_bg' => '#f6f5fb', 'color_text' => '#1b1930']);
    menu_head('Menú no encontrado', $th, 'Menú no encontrado', null, true);
    ?>
<body class="t-cafe">
<div class="na">
  <h1>Menú no encontrado</h1>
  <p>Revisa que el enlace esté bien escrito o vuelve a escanear el código QR.</p>
  <p class="credit">Menús digitales por <a href="<?= e(BRAND_URL) ?>"><?= e(BRAND_NAME) ?></a></p>
</div>
</body>
</html>
<?php
}
