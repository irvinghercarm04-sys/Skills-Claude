<?php
declare(strict_types=1);

require __DIR__ . '/../app/admin.php';
$user = require_login();

$errors = [];
if (is_post()) {
    check_csrf();
    $cur = (string)($_POST['current'] ?? '');
    $new = (string)($_POST['new'] ?? '');
    $new2 = (string)($_POST['new2'] ?? '');
    $st = db()->prepare('SELECT password_hash FROM users WHERE id = ?');
    $st->execute([$user['id']]);
    if (!password_verify($cur, (string)$st->fetchColumn())) $errors[] = 'La contraseña actual no es correcta.';
    if (mb_strlen($new) < 8) $errors[] = 'La nueva contraseña debe tener al menos 8 caracteres.';
    if ($new !== $new2) $errors[] = 'Las dos contraseñas nuevas no son iguales.';
    if (!$errors) {
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $user['id']]);
        session_regenerate_id(true);
        flash('Contraseña cambiada.');
        redirect('account.php');
    }
}

admin_header('Cuenta');
?>
<h1>Mi cuenta</h1>
<div class="card">
  <h2>Cambiar contraseña</h2>
  <p class="help">Usuario: <b><?= e($user['username']) ?></b></p>
  <?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>
  <form method="post">
    <?= csrf_field() ?>
    <div class="field"><label for="c">Contraseña actual</label><input id="c" type="password" name="current" required autocomplete="current-password"></div>
    <div class="field"><label for="n">Nueva contraseña</label><input id="n" type="password" name="new" required minlength="8" autocomplete="new-password"></div>
    <div class="field"><label for="n2">Repite la nueva contraseña</label><input id="n2" type="password" name="new2" required minlength="8" autocomplete="new-password"></div>
    <button class="btn block">Guardar contraseña</button>
  </form>
</div>
<div class="card">
  <h2>Instalar como app</h2>
  <p class="help">En Chrome (Android): menú ⋮ → <b>Agregar a la pantalla principal</b>. En iPhone (Safari): botón Compartir → <b>Agregar a inicio</b>.</p>
  <button class="btn ghost block" type="button" id="installBtn" hidden>📲 Instalar app</button>
</div>
<form method="post" action="logout.php">
  <?= csrf_field() ?>
  <button class="btn ghost block">Cerrar sesión</button>
</form>
<?php admin_footer();
