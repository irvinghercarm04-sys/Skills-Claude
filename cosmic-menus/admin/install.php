<?php
declare(strict_types=1);

// Instalación: crea las tablas y tu usuario. Se bloquea sola en cuanto ya existe un usuario.
require __DIR__ . '/../app/admin.php';

try {
    $done = db_has_user();
} catch (Throwable $e) {
    db_error_page($e);
}

if ($done) {
    admin_header('Instalación', false);
    echo '<div class="card narrow"><h1>Ya está instalado ✅</h1><p>Cosmic Menús ya tiene un usuario. Esta página está desactivada por seguridad.</p>'
       . '<a class="btn block" href="login.php">Ir a entrar</a></div>';
    admin_footer();
    exit;
}

$errors = [];
$username = '';
if (is_post()) {
    check_csrf();
    $username = trim((string)($_POST['username'] ?? ''));
    $pass = (string)($_POST['password'] ?? '');
    $pass2 = (string)($_POST['password2'] ?? '');
    if (!preg_match('/^[A-Za-z0-9._-]{3,60}$/', $username)) $errors[] = 'El usuario debe tener de 3 a 60 letras o números, sin espacios.';
    if (mb_strlen($pass) < 8) $errors[] = 'La contraseña debe tener al menos 8 caracteres.';
    if ($pass !== $pass2) $errors[] = 'Las dos contraseñas no son iguales.';

    if (!$errors) {
        try {
            $pdo = db();
            foreach (db_schema() as $sql) $pdo->exec($sql);
            if (!db_has_user()) { // por si dos personas instalan al mismo tiempo
                $st = $pdo->prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)');
                $st->execute([$username, password_hash($pass, PASSWORD_DEFAULT), now()]);
                session_regenerate_id(true);
                $_SESSION['uid'] = (int)$pdo->lastInsertId();
            }
            flash('¡Listo! Cosmic Menús quedó instalado. Ya puedes crear tu primer negocio.');
            redirect('index.php');
        } catch (Throwable $e) {
            db_error_page($e);
        }
    }
}

admin_header('Instalación', false);
?>
<div class="card narrow">
  <h1>Instalar Cosmic Menús</h1>
  <p>Crea tu usuario para entrar al panel. Solo se hace una vez.</p>
  <?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>
  <form method="post" autocomplete="off">
    <?= csrf_field() ?>
    <div class="field"><label for="u">Usuario</label><input id="u" name="username" required value="<?= e($username) ?>" autocapitalize="none" autocomplete="username"></div>
    <div class="field"><label for="p">Contraseña</label><input id="p" type="password" name="password" required minlength="8" autocomplete="new-password"><p class="help">Mínimo 8 caracteres. Usa una que no uses en otro lado.</p></div>
    <div class="field"><label for="p2">Repite la contraseña</label><input id="p2" type="password" name="password2" required minlength="8" autocomplete="new-password"></div>
    <button class="btn block">Instalar y entrar</button>
  </form>
</div>
<?php admin_footer();
