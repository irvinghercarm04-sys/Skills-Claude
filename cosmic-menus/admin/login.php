<?php
declare(strict_types=1);

require __DIR__ . '/../app/admin.php';

try {
    if (!db_has_user()) redirect('install.php');
} catch (Throwable $e) {
    db_error_page($e);
}
if (current_user()) redirect('index.php');

$error = '';
$username = '';
if (is_post()) {
    check_csrf();
    $username = trim((string)($_POST['username'] ?? ''));
    $pass = (string)($_POST['password'] ?? '');

    // Freno contra quien intente adivinar la contraseña
    $_SESSION['fails'] = (int)($_SESSION['fails'] ?? 0);
    if ($_SESSION['fails'] >= 5 && (time() - (int)($_SESSION['fail_time'] ?? 0)) < 300) {
        $error = 'Demasiados intentos. Espera 5 minutos e inténtalo otra vez.';
    } else {
        $st = db()->prepare('SELECT id, password_hash FROM users WHERE username = ?');
        $st->execute([$username]);
        $u = $st->fetch();
        if ($u && password_verify($pass, $u['password_hash'])) {
            if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) {
                db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $u['id']]);
            }
            session_regenerate_id(true);
            $_SESSION = ['uid' => (int)$u['id']];
            redirect('index.php');
        }
        usleep(random_int(400000, 900000));
        $_SESSION['fails']++;
        $_SESSION['fail_time'] = time();
        $error = 'Usuario o contraseña incorrectos.';
    }
}

admin_header('Entrar', false);
?>
<div class="card narrow login">
  <img class="login-logo" src="assets/icons/icon-192.png" alt="" width="72" height="72">
  <h1>Cosmic Menús</h1>
  <p class="help center">Panel de <?= e(BRAND_NAME) ?></p>
  <?php if ($error): ?><div class="flash err"><?= e($error) ?></div><?php endif; ?>
  <form method="post">
    <?= csrf_field() ?>
    <div class="field"><label for="u">Usuario</label><input id="u" name="username" required value="<?= e($username) ?>" autocapitalize="none" autocomplete="username"></div>
    <div class="field"><label for="p">Contraseña</label><input id="p" type="password" name="password" required autocomplete="current-password"></div>
    <button class="btn block">Entrar</button>
  </form>
</div>
<?php admin_footer();
