<?php
declare(strict_types=1);

// Vista previa del menú dentro del panel (funciona aunque el negocio esté desactivado o sea nuevo).
require __DIR__ . '/../app/admin.php';
require __DIR__ . '/../app/menu_render.php';
require_login();
header('Cache-Control: no-store');

$b = find_business((int)($_GET['id'] ?? 0));
if ($b) {
    $cats = load_menu((int)$b['id'], true);
    if (!$cats) $cats = demo_menu();
} else {
    $t = templates()['taqueria'];
    $b = ['id' => 0, 'name' => 'Nombre del negocio', 'slug' => '', 'tagline' => 'Tu frase aquí', 'address' => 'Calle 5 de Mayo 10, Centro, Puebla',
          'hours' => "Lunes a domingo: 1 pm – 11 pm", 'template' => 'taqueria', 'color_primary' => $t['primary'], 'color_bg' => $t['bg'],
          'color_text' => $t['text'], 'font' => $t['font'], 'logo' => null, 'cover' => null, 'active' => 1];
    $cats = demo_menu();
}
render_menu($b, $cats, true);

/** Platillos de ejemplo para ver el diseño cuando el menú aún está vacío. */
function demo_menu(): array
{
    $i = fn($id, $n, $d, $p, $f = 0) => ['id' => $id, 'name' => $n, 'description' => $d, 'price' => $p, 'photo' => null, 'featured' => $f];
    return [
        ['id' => 901, 'name' => 'Ejemplo: Tacos', 'items' => [$i(1, 'Taco al pastor', 'Con piña, cebolla y cilantro.', '25', 1), $i(2, 'Gringa', 'Tortilla de harina, queso y pastor.', '65')]],
        ['id' => 902, 'name' => 'Ejemplo: Bebidas', 'items' => [$i(3, 'Agua de horchata', 'Vaso de 500 ml.', '30'), $i(4, 'Refresco', null, '28')]],
    ];
}
