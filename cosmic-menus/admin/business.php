<?php
declare(strict_types=1);

// Un negocio: pestañas Datos y diseño / Menú / QR.
require __DIR__ . '/../app/admin.php';
require __DIR__ . '/../app/admin_menu.php';
require_login();

$id  = (int)($_GET['id'] ?? $_POST['id'] ?? 0);
$tab = in_array($_GET['tab'] ?? '', ['datos', 'menu', 'qr'], true) ? $_GET['tab'] : 'datos';
$b   = $id ? find_business($id) : null;
if ($id && !$b) { flash('Ese negocio ya no existe.', 'err'); redirect('index.php'); }

$tpls   = templates();
$errors = [];
$form   = $b ?? ['id' => 0, 'name' => '', 'slug' => '', 'tagline' => '', 'address' => '', 'hours' => '', 'template' => 'taqueria',
                 'color_primary' => $tpls['taqueria']['primary'], 'color_bg' => $tpls['taqueria']['bg'], 'color_text' => $tpls['taqueria']['text'],
                 'font' => $tpls['taqueria']['font'], 'logo' => null, 'cover' => null, 'active' => 1, 'notes' => ''];

/* ================= Acciones (formularios) ================= */
if (is_post()) {
    check_csrf();
    $action = (string)($_POST['action'] ?? '');
    $back = fn(string $t, string $anchor = '') => 'business.php?id=' . $id . '&tab=' . $t . ($anchor ? '#' . $anchor : '');

    if ($action === 'save_business') {
        $tpl = isset($tpls[$_POST['template'] ?? '']) ? $_POST['template'] : 'taqueria';
        $d = $tpls[$tpl];
        $form = array_merge($form, [
            'name'          => trim((string)($_POST['name'] ?? '')),
            'slug'          => slugify((string)($_POST['slug'] ?? '')),
            'tagline'       => trim((string)($_POST['tagline'] ?? '')),
            'address'       => trim((string)($_POST['address'] ?? '')),
            'hours'         => trim((string)($_POST['hours'] ?? '')),
            'template'      => $tpl,
            'color_primary' => valid_color($_POST['color_primary'] ?? null, $d['primary']),
            'color_bg'      => valid_color($_POST['color_bg'] ?? null, $d['bg']),
            'color_text'    => valid_color($_POST['color_text'] ?? null, $d['text']),
            'font'          => isset(fonts()[$_POST['font'] ?? '']) ? $_POST['font'] : $d['font'],
            'active'        => isset($_POST['active']) ? 1 : 0,
            'notes'         => trim((string)($_POST['notes'] ?? '')),
        ]);
        if ($form['slug'] === '') $form['slug'] = slugify($form['name']);

        if ($form['name'] === '') $errors[] = 'Escribe el nombre del negocio.';
        if (mb_strlen($form['name']) > 150) $errors[] = 'El nombre es demasiado largo.';
        if ($form['slug'] === '') $errors[] = 'Escribe la dirección del menú (por ejemplo: taqueria-el-kachorro).';
        if (in_array($form['slug'], reserved_slugs(), true)) $errors[] = 'Esa dirección está reservada, elige otra.';
        $st = db()->prepare('SELECT COUNT(*) FROM businesses WHERE slug = ? AND id <> ?');
        $st->execute([$form['slug'], $id]);
        if ($st->fetchColumn() > 0) $errors[] = 'Ya existe otro negocio con la dirección "' . $form['slug'] . '". Elige otra.';
        $form['tagline'] = mb_substr($form['tagline'], 0, 200);
        $form['address'] = mb_substr($form['address'], 0, 255);

        if (!$errors) {
            // Fotos
            $photoMsgs = [];
            foreach (['logo' => 'logo', 'cover' => 'cover'] as $field => $kind) {
                if (has_upload($field)) {
                    try {
                        $new = process_upload($field, $kind);
                        delete_upload($form[$field]);
                        $form[$field] = $new;
                    } catch (RuntimeException $ex) {
                        $photoMsgs[] = ($field === 'logo' ? 'Logo: ' : 'Portada: ') . $ex->getMessage();
                    }
                } elseif (!empty($_POST['remove_' . $field])) {
                    delete_upload($form[$field]);
                    $form[$field] = null;
                }
            }
            $cols = ['name', 'slug', 'tagline', 'address', 'hours', 'template', 'color_primary', 'color_bg', 'color_text', 'font', 'logo', 'cover', 'active', 'notes'];
            $vals = array_map(fn($c) => $form[$c] === '' && !in_array($c, ['name', 'slug'], true) ? null : $form[$c], $cols);
            if ($b) {
                $sql = 'UPDATE businesses SET ' . implode(', ', array_map(fn($c) => "$c = ?", $cols)) . ', updated_at = ? WHERE id = ?';
                db()->prepare($sql)->execute([...$vals, now(), $id]);
                flash('Cambios guardados. El menú ya está actualizado.');
            } else {
                $sql = 'INSERT INTO businesses (' . implode(', ', $cols) . ', created_at, updated_at) VALUES (' . str_repeat('?, ', count($cols)) . '?, ?)';
                db()->prepare($sql)->execute([...$vals, now(), now()]);
                $id = (int)db()->lastInsertId();
                flash('Negocio creado. Ahora agrega su menú.');
            }
            foreach ($photoMsgs as $m) flash($m, 'err');
            redirect($b ? $back('datos') : 'business.php?id=' . $id . '&tab=menu');
        }
        $tab = 'datos';
    }

    if ($b && $action === 'delete_business') {
        if (trim((string)($_POST['confirm_name'] ?? '')) !== $b['name']) {
            flash('Para borrar, escribe el nombre exacto del negocio.', 'err');
            redirect($back('datos', 'borrar'));
        }
        delete_business_full($b);
        flash('Negocio "' . $b['name'] . '" borrado.');
        redirect('index.php');
    }

    if ($b && $action === 'add_category') {
        $name = mb_substr(trim((string)($_POST['name'] ?? '')), 0, 100);
        if ($name !== '') {
            db()->prepare('INSERT INTO categories (business_id, name, position) VALUES (?, ?, ?)')
                ->execute([$id, $name, next_position('categories', 'business_id', $id)]);
            $cid = (int)db()->lastInsertId();
            flash('Categoría "' . $name . '" agregada.');
            redirect($back('menu', 'cat' . $cid));
        }
        redirect($back('menu'));
    }

    $cid = (int)($_POST['category_id'] ?? 0);
    $iid = (int)($_POST['item_id'] ?? 0);

    if ($b && $action === 'rename_category') {
        $name = mb_substr(trim((string)($_POST['name'] ?? '')), 0, 100);
        if ($name !== '') db()->prepare('UPDATE categories SET name = ? WHERE id = ? AND business_id = ?')->execute([$name, $cid, $id]);
        redirect($back('menu', 'cat' . $cid));
    }
    if ($b && $action === 'delete_category') {
        delete_category_full($cid, $id);
        flash('Categoría borrada.');
        redirect($back('menu'));
    }
    if ($b && $action === 'move_category') {
        move_row('categories', $cid, (string)($_POST['dir'] ?? ''), 'business_id', $id);
        redirect($back('menu', 'cat' . $cid));
    }
    if ($b && in_array($action, ['toggle_available', 'toggle_featured', 'move_item'], true)) {
        $st = db()->prepare('SELECT * FROM items WHERE id = ? AND business_id = ?');
        $st->execute([$iid, $id]);
        if ($it = $st->fetch()) {
            if ($action === 'toggle_available') db()->prepare('UPDATE items SET available = ? WHERE id = ?')->execute([$it['available'] ? 0 : 1, $iid]);
            if ($action === 'toggle_featured')  db()->prepare('UPDATE items SET featured = ? WHERE id = ?')->execute([$it['featured'] ? 0 : 1, $iid]);
            if ($action === 'move_item') move_row('items', $iid, (string)($_POST['dir'] ?? ''), 'category_id', (int)$it['category_id']);
        }
        redirect($back('menu', 'i' . $iid));
    }
    if (!$errors) redirect($b ? $back($tab) : 'index.php');
}

/* ================= Pantalla ================= */
$title = $b ? $b['name'] : 'Nuevo negocio';
admin_header($title);
$link = $b ? menu_link($b['slug']) : '';
?>
<div class="biz-head">
  <a class="back" href="index.php" aria-label="Volver a negocios">‹</a>
  <div class="biz-head-txt">
    <h1><?= e($title) ?></h1>
    <?php if ($b): ?><span class="pill <?= $b['active'] ? 'on' : 'off' ?>"><?= $b['active'] ? 'Activo' : 'Inactivo' ?></span>
    <a class="small-link" href="<?= e($link) ?>" target="_blank" rel="noopener">Ver menú ↗</a><?php endif; ?>
  </div>
</div>

<?php if ($b): ?>
<nav class="tabs">
  <a href="?id=<?= $id ?>&tab=datos" class="<?= $tab === 'datos' ? 'on' : '' ?>">Datos y diseño</a>
  <a href="?id=<?= $id ?>&tab=menu" class="<?= $tab === 'menu' ? 'on' : '' ?>">Menú</a>
  <a href="?id=<?= $id ?>&tab=qr" class="<?= $tab === 'qr' ? 'on' : '' ?>">QR</a>
</nav>
<?php endif; ?>

<?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>

<?php if ($tab === 'datos'): /* ======================= DATOS Y DISEÑO ======================= */ ?>
<form method="post" enctype="multipart/form-data" class="biz-form" id="bizForm">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="save_business">
  <input type="hidden" name="id" value="<?= $id ?>">

  <div class="split">
  <section class="card">
    <h2>Datos del negocio</h2>
    <div class="field"><label for="name">Nombre</label>
      <input id="name" name="name" required maxlength="150" value="<?= e($form['name']) ?>" placeholder="Taquería El Kachorro"></div>
    <div class="field"><label for="slug">Dirección del menú</label>
      <div class="prefix-input"><span><?= e(preg_replace('#^https?://#', '', MENU_URL)) ?>/</span>
      <input id="slug" name="slug" maxlength="60" value="<?= e($form['slug']) ?>" data-original="<?= e($b['slug'] ?? '') ?>" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="taqueria-el-kachorro" pattern="[a-z0-9\-]+"></div>
      <p class="help">Solo minúsculas, números y guiones.</p>
      <?php if ($b): ?><div class="flash warn" id="slugWarn" hidden>⚠️ Si cambias la dirección, <b>el QR que ya está impreso dejará de funcionar</b>. Tendrías que imprimir uno nuevo.</div><?php endif; ?>
    </div>
    <div class="field"><label for="tagline">Frase</label>
      <input id="tagline" name="tagline" maxlength="200" value="<?= e($form['tagline']) ?>" placeholder="Los tacos más chidos de Puebla"></div>
    <div class="field"><label for="address">Dirección del local</label>
      <input id="address" name="address" maxlength="255" value="<?= e($form['address']) ?>" placeholder="Av. Reforma 123, Centro, Puebla"><p class="help">Al tocarla, el comensal la abre en Google Maps.</p></div>
    <div class="field"><label for="hours">Horario</label>
      <textarea id="hours" name="hours" rows="3" placeholder="Lunes a sábado: 6 pm – 1 am&#10;Domingo: 2 pm – 11 pm"><?= e($form['hours']) ?></textarea></div>
  </section>

  <section class="card">
    <h2>Diseño</h2>
    <div class="field"><span class="label">Plantilla</span>
      <div class="tpl-grid">
      <?php foreach ($tpls as $key => $t): ?>
        <label class="tpl">
          <input type="radio" name="template" value="<?= e($key) ?>" <?= $form['template'] === $key ? 'checked' : '' ?>
                 data-primary="<?= e($t['primary']) ?>" data-bg="<?= e($t['bg']) ?>" data-text="<?= e($t['text']) ?>" data-font="<?= e($t['font']) ?>">
          <span class="tpl-card" style="background:<?= e($t['bg']) ?>;color:<?= e($t['text']) ?>">
            <span class="tpl-bar" style="background:<?= e($t['primary']) ?>"></span>
            <b><?= e($t['label']) ?></b><small><?= e($t['desc']) ?></small>
          </span>
        </label>
      <?php endforeach; ?>
      </div>
      <p class="help">Al elegir una plantilla se ponen sus colores y fuente; después puedes cambiarlos.</p>
    </div>
    <div class="color-grid">
      <label class="color"><input type="color" name="color_primary" value="<?= e($form['color_primary']) ?>"><span>Principal</span><code><?= e($form['color_primary']) ?></code></label>
      <label class="color"><input type="color" name="color_bg" value="<?= e($form['color_bg']) ?>"><span>Fondo</span><code><?= e($form['color_bg']) ?></code></label>
      <label class="color"><input type="color" name="color_text" value="<?= e($form['color_text']) ?>"><span>Texto</span><code><?= e($form['color_text']) ?></code></label>
    </div>
    <div class="field"><label for="font">Fuente de títulos</label>
      <select id="font" name="font">
        <?php foreach (fonts() as $fname => $_): ?><option <?= $form['font'] === $fname ? 'selected' : '' ?>><?= e($fname) ?></option><?php endforeach; ?>
      </select></div>
  </section>

  <aside class="split-side">
    <div class="preview-box">
      <div class="preview-head"><b>Vista previa en vivo</b><small>Así se verá al guardar</small></div>
      <div class="phone"><iframe id="preview" src="preview.php?id=<?= $id ?>" title="Vista previa del menú" loading="lazy"></iframe></div>
    </div>
  </aside>

  <section class="card">
    <h2>Imágenes</h2>
    <?php foreach (['logo' => ['Logo', 'Se ve en círculo. Mejor si es cuadrado.'], 'cover' => ['Foto de portada', 'Va arriba, detrás del nombre. Una foto horizontal del local o de los platillos.']] as $field => [$lab, $hlp]): ?>
    <div class="field img-field">
      <span class="label"><?= $lab ?></span>
      <?php if ($form[$field]): ?>
        <img class="img-current <?= $field ?>" src="<?= e(upload_url($form[$field])) ?>" alt="">
        <label class="check"><input type="checkbox" name="remove_<?= $field ?>" value="1"> Quitar <?= mb_strtolower($lab) ?></label>
      <?php endif; ?>
      <label class="file-btn"><input type="file" name="<?= $field ?>" accept="image/jpeg,image/png,image/webp"><span>📷 <?= $form[$field] ? 'Cambiar' : 'Elegir' ?> foto</span></label>
      <p class="help"><?= $hlp ?></p>
    </div>
    <?php endforeach; ?>
  </section>

  <section class="card">
    <h2>Estado</h2>
    <label class="switch-row">
      <span><b>Menú activo</b><small>Si lo apagas, el menú dirá “Este menú no está disponible por el momento”.</small></span>
      <input type="checkbox" name="active" value="1" class="switch" <?= $form['active'] ? 'checked' : '' ?>>
    </label>
    <div class="field"><label for="notes">Notas internas (solo tú las ves)</label>
      <textarea id="notes" name="notes" rows="3" placeholder="Contacto, fecha de pago, plan…"><?= e($form['notes']) ?></textarea></div>
  </section>
  </div>

  <div class="save-bar"><button class="btn block big"><?= $b ? 'Guardar cambios' : 'Crear negocio' ?></button></div>
</form>

<?php if ($b): ?>
<details class="card danger-zone" id="borrar">
  <summary>Borrar negocio</summary>
  <p>Se borrará <b><?= e($b['name']) ?></b> con todo su menú y fotos. <b>No se puede deshacer.</b> Si solo no pagó, mejor apaga “Menú activo”.</p>
  <form method="post">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="delete_business"><input type="hidden" name="id" value="<?= $id ?>">
    <div class="field"><label for="cn">Escribe el nombre para confirmar</label><input id="cn" name="confirm_name" autocomplete="off" placeholder="<?= e($b['name']) ?>"></div>
    <button class="btn danger block">Borrar para siempre</button>
  </form>
</details>
<?php endif; ?>

<?php elseif ($tab === 'menu'): /* ======================= MENÚ ======================= */
$cats = load_menu($id, false);
$hidden = fn(int $iid) => '<input type="hidden" name="id" value="' . $id . '"><input type="hidden" name="item_id" value="' . $iid . '">';
?>
<form method="post" class="card add-cat">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="add_category"><input type="hidden" name="id" value="<?= $id ?>">
  <label for="newcat">Nueva categoría</label>
  <div class="inline-form"><input id="newcat" name="name" required maxlength="100" placeholder="Ej. Tacos, Bebidas, Postres"><button class="btn">Agregar</button></div>
</form>

<?php if (!$cats): ?>
  <div class="empty-state"><p>Este menú está vacío.</p><p class="help">Primero crea una categoría (por ejemplo “Tacos”) y luego agrégale platillos.</p></div>
<?php endif; ?>

<?php foreach ($cats as $ci => $c): $cid = (int)$c['id']; ?>
<section class="card cat-card" id="cat<?= $cid ?>">
  <div class="cat-head">
    <h2><?= e($c['name']) ?> <small><?= count($c['items']) ?></small></h2>
    <div class="icon-row">
      <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="move_category"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="category_id" value="<?= $cid ?>"><input type="hidden" name="dir" value="up"><button class="icon-btn" <?= $ci === 0 ? 'disabled' : '' ?> aria-label="Subir categoría">↑</button></form>
      <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="move_category"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="category_id" value="<?= $cid ?>"><input type="hidden" name="dir" value="down"><button class="icon-btn" <?= $ci === count($cats) - 1 ? 'disabled' : '' ?> aria-label="Bajar categoría">↓</button></form>
    </div>
  </div>
  <details class="cat-edit">
    <summary>Editar categoría</summary>
    <form method="post" class="inline-form">
      <?= csrf_field() ?><input type="hidden" name="action" value="rename_category"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="category_id" value="<?= $cid ?>">
      <input name="name" required maxlength="100" value="<?= e($c['name']) ?>" aria-label="Nombre de la categoría"><button class="btn">Guardar</button>
    </form>
    <form method="post" data-confirm="¿Borrar la categoría “<?= e($c['name']) ?>” y sus <?= count($c['items']) ?> platillos?">
      <?= csrf_field() ?><input type="hidden" name="action" value="delete_category"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="category_id" value="<?= $cid ?>">
      <button class="btn danger sm">Borrar categoría</button>
    </form>
  </details>

  <ul class="items">
  <?php foreach ($c['items'] as $ii => $it): $iid = (int)$it['id']; ?>
    <li class="item-row<?= $it['available'] ? '' : ' is-hidden' ?>" id="i<?= $iid ?>">
      <a class="item-main" href="item.php?id=<?= $iid ?>">
        <?php if ($it['photo']): ?><img src="<?= e(upload_url($it['photo'], true)) ?>" alt="" width="56" height="56" loading="lazy"><?php else: ?><span class="no-photo">🍽</span><?php endif; ?>
        <span class="item-txt">
          <b><?= e($it['name']) ?></b>
          <small><?= $it['price'] !== null ? e(format_price($it['price'])) : 'Sin precio' ?>
            <?php if ($it['featured']): ?> · <span class="tag star">★ Recomendado</span><?php endif; ?>
            <?php if (!$it['available']): ?> · <span class="tag off">Oculto</span><?php endif; ?></small>
        </span>
        <span class="chev">✎</span>
      </a>
      <div class="item-actions">
        <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="toggle_available"><?= $hidden($iid) ?><button class="pill-btn <?= $it['available'] ? '' : 'active' ?>"><?= $it['available'] ? 'Se acabó: ocultar' : 'Mostrar' ?></button></form>
        <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="toggle_featured"><?= $hidden($iid) ?><button class="pill-btn <?= $it['featured'] ? 'active' : '' ?>" aria-label="Recomendado"><?= $it['featured'] ? '★' : '☆' ?></button></form>
        <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="move_item"><input type="hidden" name="dir" value="up"><?= $hidden($iid) ?><button class="icon-btn" <?= $ii === 0 ? 'disabled' : '' ?> aria-label="Subir">↑</button></form>
        <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="move_item"><input type="hidden" name="dir" value="down"><?= $hidden($iid) ?><button class="icon-btn" <?= $ii === count($c['items']) - 1 ? 'disabled' : '' ?> aria-label="Bajar">↓</button></form>
      </div>
    </li>
  <?php endforeach; ?>
  </ul>
  <a class="btn ghost block" href="item.php?b=<?= $id ?>&c=<?= $cid ?>">＋ Agregar platillo a <?= e($c['name']) ?></a>
</section>
<?php endforeach; ?>

<?php else: /* ======================= QR ======================= */
$th = ['primary' => valid_color($b['color_primary'], $tpls[$b['template']]['primary'] ?? '#5b3df5')];
?>
<?php if (!$b['active']): ?><div class="flash warn">Este negocio está <b>inactivo</b>: el QR funciona, pero el menú dirá “no disponible” hasta que lo actives.</div><?php endif; ?>
<section class="card">
  <h2>Enlace del menú</h2>
  <div class="inline-form"><input id="menuLink" value="<?= e($link) ?>" readonly aria-label="Enlace del menú"><button class="btn" type="button" data-copy="#menuLink">Copiar</button></div>
  <div class="btn-row"><a class="btn ghost" href="<?= e($link) ?>" target="_blank" rel="noopener">Abrir menú ↗</a>
  <a class="btn ghost" href="https://wa.me/?text=<?= rawurlencode('Mira nuestro menú: ' . $link) ?>" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>
  <p class="help">Este enlace y el QR <b>nunca cambian</b> aunque edites el menú (solo cambiarían si cambias la dirección del menú).</p>
</section>

<section class="card">
  <h2>Código QR</h2>
  <div id="qrBox" class="qr-box" data-url="<?= e($link) ?>" data-name="<?= e($b['name']) ?>" data-slug="<?= e($b['slug']) ?>" data-color="<?= e($th['primary']) ?>" data-on="<?= e(on_color($th['primary'])) ?>" data-brand="<?= e('Menú digital por ' . BRAND_NAME) ?>">
    <div id="qrRender" hidden></div>
    <img id="qrImg" alt="Código QR del menú" width="260" height="260">
    <p class="help" id="qrLoading">Generando QR…</p>
  </div>
  <button class="btn block" type="button" id="dlQr">⬇ Descargar QR (PNG)</button>
</section>

<section class="card">
  <h2>Tarjeta para imprimir</h2>
  <p class="help">Para pegar en las mesas. Descárgala y mándala a imprimir, o imprímela directo.</p>
  <div class="print-card" id="printCard" style="--c:<?= e($th['primary']) ?>;--on:<?= e(on_color($th['primary'])) ?>">
    <div class="pc-top"><?= e($b['name']) ?></div>
    <img class="pc-qr" id="cardQr" alt="">
    <div class="pc-cta">Escanea para ver el menú</div>
    <div class="pc-url"><?= e(preg_replace('#^https?://#', '', $link)) ?></div>
    <div class="pc-brand">Menú digital por <?= e(BRAND_NAME) ?></div>
  </div>
  <div class="btn-row">
    <button class="btn" type="button" id="dlCard">⬇ Descargar tarjeta</button>
    <button class="btn ghost" type="button" onclick="window.print()">🖨 Imprimir</button>
  </div>
</section>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js" integrity="sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==" crossorigin="anonymous" referrerpolicy="no-referrer" defer></script>
<script src="assets/qr.js?v=1" defer></script>
<?php endif; ?>
<?php admin_footer();
