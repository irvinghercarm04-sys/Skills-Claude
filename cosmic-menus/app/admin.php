<?php
declare(strict_types=1);

/* Código común de todas las pantallas del panel (admin/). */
require __DIR__ . '/bootstrap.php';

header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

start_admin_session();

function start_admin_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $days = 30; // seguir con la sesión iniciada 30 días (cómodo en la app del celular)
    $dir = __DIR__ . '/sessions';
    if (is_dir($dir) && is_writable($dir)) session_save_path($dir);
    ini_set('session.gc_maxlifetime', (string)($days * 86400));
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name('cosmic_admin');
    session_set_cookie_params([
        'lifetime' => $days * 86400,
        'path'     => '/',
        'secure'   => is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

/* ---------- Usuario ---------- */
function current_user(): ?array
{
    if (empty($_SESSION['uid'])) return null;
    static $u = false;
    if ($u === false) {
        $st = db()->prepare('SELECT id, username FROM users WHERE id = ?');
        $st->execute([(int)$_SESSION['uid']]);
        $u = $st->fetch() ?: null;
    }
    return $u;
}

function require_login(): array
{
    try {
        if (!db_has_user()) redirect('install.php');
    } catch (Throwable $e) {
        db_error_page($e);
    }
    $u = current_user();
    if (!$u) redirect('login.php');
    return $u;
}

/* ---------- CSRF: protege todos los formularios ---------- */
function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

/** Llamar al inicio de cada POST. */
function check_csrf(): void
{
    $t = $_POST['csrf'] ?? '';
    if (!is_string($t) || empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $t)) {
        http_response_code(400);
        admin_header('Sesión vencida');
        echo '<div class="card"><h1>La página estaba abierta desde hace mucho</h1><p>Por seguridad no se guardó nada. Regresa, recarga la página e inténtalo de nuevo.</p>'
           . '<a class="btn" href="index.php">Volver al inicio</a></div>';
        admin_footer();
        exit;
    }
}

function is_post(): bool
{
    return ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
}

/* ---------- Mensajes de "Guardado" ---------- */
function flash(string $msg, string $type = 'ok'): void
{
    $_SESSION['flash'][] = [$type, $msg];
}

function show_flash(): void
{
    foreach ($_SESSION['flash'] ?? [] as [$type, $msg]) {
        echo '<div class="flash ' . e($type) . '" role="status">' . e($msg) . '</div>';
    }
    unset($_SESSION['flash']);
}

function db_error_page(Throwable $e): never
{
    error_log('Cosmic Menús DB: ' . $e->getMessage());
    http_response_code(500);
    admin_header('Error de conexión', false);
    echo '<div class="card"><h1>No me pude conectar a la base de datos</h1>'
       . '<p>Revisa que en <b>app/config.php</b> estén bien escritos DB_NAME, DB_USER y DB_PASS (cópialos tal cual de Hostinger → Bases de datos).</p>'
       . '<p class="help">Detalle técnico: ' . e($e->getMessage()) . '</p></div>';
    admin_footer();
    exit;
}

/* ---------- Diseño de las pantallas ---------- */
function admin_header(string $title, bool $nav = true): void
{
    $u = $nav ? current_user() : null;
    ?>
<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?> · Cosmic Menús</title>
<meta name="theme-color" content="#16142b">
<meta name="robots" content="noindex, nofollow">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icons/icon-192.png">
<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cosmic Menús">
<link rel="stylesheet" href="assets/admin.css?v=1">
<script src="assets/admin.js?v=1" defer></script>
</head>
<body>
<header class="top">
  <a class="brand" href="index.php"><img src="assets/icons/icon-192.png" alt="" width="30" height="30"><span>Cosmic <b>Menús</b></span></a>
  <?php if ($u): ?>
  <nav class="top-nav">
    <a href="index.php">Negocios</a>
    <a href="account.php">Cuenta</a>
  </nav>
  <?php endif; ?>
</header>
<main class="page">
<?php show_flash(); ?>
<?php
}

function admin_footer(): void
{
    ?>
</main>
</body>
</html>
<?php
}
