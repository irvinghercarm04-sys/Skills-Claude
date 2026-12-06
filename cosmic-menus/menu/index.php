<?php
declare(strict_types=1);

// Menú público: menu.cosmicstudio.mx/<negocio>
require __DIR__ . '/../app/bootstrap.php';
require __DIR__ . '/../app/menu_render.php';

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache, must-revalidate'); // siempre muestra lo último que guardaste
header('X-Content-Type-Options: nosniff');

$slug = strtolower(trim((string)($_GET['n'] ?? '')));

// Sin negocio en la dirección: lleva a la página de la agencia.
if ($slug === '') redirect(BRAND_URL);

if (!preg_match('/^[a-z0-9-]{1,80}$/', $slug)) {
    http_response_code(404);
    render_not_found();
    exit;
}

try {
    $st = db()->prepare('SELECT * FROM businesses WHERE slug = ?');
    $st->execute([$slug]);
    $b = $st->fetch();
} catch (Throwable $e) {
    error_log('Cosmic Menús: ' . $e->getMessage());
    http_response_code(503);
    echo '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Menú</title>'
       . '<p style="font:16px system-ui;text-align:center;padding:40px">El menú no está disponible en este momento. Intenta de nuevo en unos minutos.</p>';
    exit;
}

if (!$b) {
    http_response_code(404);
    render_not_found();
    exit;
}

if (!(int)$b['active']) {
    render_unavailable($b);
    exit;
}

render_menu($b, load_menu((int)$b['id'], true));
