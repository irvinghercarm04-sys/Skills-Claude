<?php
declare(strict_types=1);

// Agregar o editar un platillo.
require __DIR__ . '/../app/admin.php';
require __DIR__ . '/../app/admin_menu.php';
require_login();

$itemId = (int)($_GET['id'] ?? $_POST['item_id'] ?? 0);
$item = null;
if ($itemId) {
    $st = db()->prepare('SELECT * FROM items WHERE id = ?');
    $st->execute([$itemId]);
    $item = $st->fetch() ?: null;
    if (!$item) { flash('Ese platillo ya no existe.', 'err'); redirect('index.php'); }
}
$bizId = $item ? (int)$item['business_id'] : (int)($_GET['b'] ?? $_POST['business_id'] ?? 0);
$b = find_business($bizId);
if (!$b) { flash('Ese negocio ya no existe.', 'err'); redirect('index.php'); }

$st = db()->prepare('SELECT id, name FROM categories WHERE business_id = ? ORDER BY position, id');
$st->execute([$bizId]);
$cats = $st->fetchAll();
if (!$cats) { flash('Primero crea una categoría.', 'err'); redirect('business.php?id=' . $bizId . '&tab=menu'); }
$catIds = array_map(fn($c) => (int)$c['id'], $cats);

$form = $item ?? ['name' => '', 'description' => '', 'price' => null, 'photo' => null, 'available' => 1, 'featured' => 0,
                  'category_id' => (int)($_GET['c'] ?? $catIds[0])];
$errors = [];
$menuUrl = 'business.php?id=' . $bizId . '&tab=menu';

if (is_post()) {
    check_csrf();
    $action = (string)($_POST['action'] ?? '');

    if ($item && $action === 'delete_item') {
        delete_upload($item['photo']);
        db()->prepare('DELETE FROM items WHERE id = ? AND business_id = ?')->execute([$itemId, $bizId]);
        flash('Platillo "' . $item['name'] . '" borrado.');
        redirect($menuUrl . '#cat' . $item['category_id']);
    }

    if ($action === 'save_item') {
        $priceRaw = trim((string)($_POST['price'] ?? ''));
        $form = array_merge($form, [
            'name'        => mb_substr(trim((string)($_POST['name'] ?? '')), 0, 150),
            'description' => mb_substr(trim((string)($_POST['description'] ?? '')), 0, 1000),
            'price'       => parse_price($priceRaw),
            'category_id' => (int)($_POST['category_id'] ?? 0),
            'available'   => isset($_POST['available']) ? 1 : 0,
            'featured'    => isset($_POST['featured']) ? 1 : 0,
        ]);
        if ($form['name'] === '') $errors[] = 'Escribe el nombre del platillo.';
        if ($priceRaw !== '' && $form['price'] === null) $errors[] = 'El precio no se entiende. Escribe solo el número, por ejemplo 85 o 85.50.';
        if (!in_array($form['category_id'], $catIds, true)) $errors[] = 'Elige una categoría.';

        if (!$errors) {
            $photoErr = null;
            if (has_upload('photo')) {
                try {
                    $new = process_upload('photo', 'item');
                    delete_upload($form['photo']);
                    $form['photo'] = $new;
                } catch (RuntimeException $ex) {
                    $photoErr = 'Foto: ' . $ex->getMessage();
                }
            } elseif (!empty($_POST['remove_photo'])) {
                delete_upload($form['photo']);
                $form['photo'] = null;
            }
            $desc = $form['description'] === '' ? null : $form['description'];
            if ($item) {
                $pos = (int)$item['position'];
                if ((int)$item['category_id'] !== $form['category_id']) $pos = next_position('items', 'category_id', $form['category_id']);
                db()->prepare('UPDATE items SET category_id=?, name=?, description=?, price=?, photo=?, available=?, featured=?, position=? WHERE id=?')
                    ->execute([$form['category_id'], $form['name'], $desc, $form['price'], $form['photo'], $form['available'], $form['featured'], $pos, $itemId]);
                flash('Platillo guardado.');
            } else {
                db()->prepare('INSERT INTO items (business_id, category_id, name, description, price, photo, available, featured, position) VALUES (?,?,?,?,?,?,?,?,?)')
                    ->execute([$bizId, $form['category_id'], $form['name'], $desc, $form['price'], $form['photo'], $form['available'], $form['featured'],
                               next_position('items', 'category_id', $form['category_id'])]);
                $itemId = (int)db()->lastInsertId();
                flash('Platillo agregado.');
            }
            if ($photoErr) {
                flash($photoErr, 'err');
                redirect('item.php?id=' . $itemId);
            }
            if (!empty($_POST['another'])) redirect('item.php?b=' . $bizId . '&c=' . $form['category_id']);
            redirect($menuUrl . '#i' . $itemId);
        }
    }
}

$priceVal = $form['price'] !== null ? rtrim(rtrim(number_format((float)$form['price'], 2, '.', ''), '0'), '.') : '';
if (is_post() && $errors) $priceVal = (string)($_POST['price'] ?? '');

admin_header($item ? 'Editar platillo' : 'Nuevo platillo');
?>
<div class="biz-head">
  <a class="back" href="<?= e($menuUrl) ?>" aria-label="Volver al menú">‹</a>
  <div class="biz-head-txt"><h1><?= $item ? 'Editar platillo' : 'Nuevo platillo' ?></h1><span class="small-link"><?= e($b['name']) ?></span></div>
</div>
<?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>

<form method="post" enctype="multipart/form-data" class="card">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="save_item">
  <input type="hidden" name="item_id" value="<?= $item ? $itemId : 0 ?>">
  <input type="hidden" name="business_id" value="<?= $bizId ?>">

  <div class="field"><label for="name">Nombre del platillo</label>
    <input id="name" name="name" required maxlength="150" value="<?= e($form['name']) ?>" placeholder="Tacos al pastor" <?= $item ? '' : 'autofocus' ?>></div>
  <div class="field"><label for="description">Descripción <span class="opt">(opcional)</span></label>
    <textarea id="description" name="description" rows="3" maxlength="1000" placeholder="Con piña, cebolla y cilantro. Orden de 5."><?= e($form['description']) ?></textarea></div>
  <div class="field"><label for="price">Precio <span class="opt">(opcional)</span></label>
    <div class="prefix-input"><span>$</span><input id="price" name="price" inputmode="decimal" value="<?= e($priceVal) ?>" placeholder="85"></div>
    <p class="help">Déjalo vacío si el precio varía.</p></div>
  <div class="field"><label for="category_id">Categoría</label>
    <select id="category_id" name="category_id">
      <?php foreach ($cats as $c): ?><option value="<?= (int)$c['id'] ?>" <?= (int)$form['category_id'] === (int)$c['id'] ? 'selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach; ?>
    </select></div>

  <div class="field img-field">
    <span class="label">Foto <span class="opt">(opcional)</span></span>
    <?php if ($form['photo']): ?>
      <img class="img-current item" src="<?= e(upload_url($form['photo'])) ?>" alt="">
      <label class="check"><input type="checkbox" name="remove_photo" value="1"> Quitar foto</label>
    <?php endif; ?>
    <label class="file-btn"><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"><span>📷 <?= $form['photo'] ? 'Cambiar' : 'Tomar o elegir' ?> foto</span></label>
    <p class="help">Puedes tomarla con la cámara. Se acomoda y se hace ligera sola.</p>
  </div>

  <label class="switch-row"><span><b>Disponible</b><small>Apágalo cuando se acabe: se oculta del menú.</small></span>
    <input type="checkbox" name="available" value="1" class="switch" <?= $form['available'] ? 'checked' : '' ?>></label>
  <label class="switch-row"><span><b>★ Recomendado</b><small>Muestra la insignia “Recomendado”.</small></span>
    <input type="checkbox" name="featured" value="1" class="switch" <?= $form['featured'] ? 'checked' : '' ?>></label>

  <div class="btn-col">
    <button class="btn block big">Guardar</button>
    <?php if (!$item): ?><button class="btn ghost block" name="another" value="1">Guardar y agregar otro</button><?php endif; ?>
  </div>
</form>

<?php if ($item): ?>
<form method="post" data-confirm="¿Borrar “<?= e($item['name']) ?>”?">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="delete_item"><input type="hidden" name="item_id" value="<?= $itemId ?>">
  <button class="btn danger block">Borrar platillo</button>
</form>
<?php endif; ?>
<?php admin_footer();
