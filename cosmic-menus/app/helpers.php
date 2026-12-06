<?php
declare(strict_types=1);

/** Escapa texto para mostrarlo en HTML. */
function e(mixed $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Las 4 plantillas con sus colores y fuente sugeridos. */
function templates(): array
{
    return [
        'taqueria'  => ['label' => 'Taquería',  'desc' => 'Alegre, papel picado, títulos grandes',  'primary' => '#D62828', 'bg' => '#FFF4E0', 'text' => '#2B1B17', 'font' => 'Bebas Neue'],
        'cafe'      => ['label' => 'Cafetería', 'desc' => 'Suave, redondeada, tonos crema',          'primary' => '#6F4E37', 'bg' => '#F6EFE6', 'text' => '#3B2A20', 'font' => 'Lora'],
        'mariscos'  => ['label' => 'Mariscos',  'desc' => 'Fresca, azul, con ola',                   'primary' => '#0077B6', 'bg' => '#F1F8FC', 'text' => '#0B2545', 'font' => 'Poppins'],
        'elegante'  => ['label' => 'Elegante',  'desc' => 'Oscura, dorada, tarjetas de cristal',     'primary' => '#C9A54C', 'bg' => '#0F0F12', 'text' => '#F3EDE0', 'font' => 'Playfair Display'],
    ];
}

/** Fuentes de títulos disponibles (Google Fonts). */
function fonts(): array
{
    return [
        'Bebas Neue'       => ['q' => 'Bebas+Neue',                    'fallback' => 'Impact, sans-serif',        'weight' => 400],
        'Lora'             => ['q' => 'Lora:wght@600;700',             'fallback' => 'Georgia, serif',            'weight' => 700],
        'Poppins'          => ['q' => 'Poppins:wght@600;700',          'fallback' => 'system-ui, sans-serif',     'weight' => 700],
        'Playfair Display' => ['q' => 'Playfair+Display:wght@600;700', 'fallback' => 'Georgia, serif',            'weight' => 600],
        'Montserrat'       => ['q' => 'Montserrat:wght@700;800',       'fallback' => 'system-ui, sans-serif',     'weight' => 800],
        'Oswald'           => ['q' => 'Oswald:wght@500;600',           'fallback' => 'Impact, sans-serif',        'weight' => 600],
        'Pacifico'         => ['q' => 'Pacifico',                      'fallback' => 'cursive',                   'weight' => 400],
        'Fredoka'          => ['q' => 'Fredoka:wght@600;700',          'fallback' => 'system-ui, sans-serif',     'weight' => 600],
    ];
}

function font_info(string $font): array
{
    $f = fonts();
    $name = isset($f[$font]) ? $font : 'Poppins';
    $i = $f[$name];
    return [
        'name'   => $name,
        'url'    => 'https://fonts.googleapis.com/css2?family=' . $i['q'] . '&display=swap',
        'family' => "'" . $name . "', " . $i['fallback'],
        'weight' => $i['weight'],
    ];
}

/** Devuelve blanco o negro según cuál se lea mejor sobre $hex. */
function on_color(string $hex): string
{
    $hex = ltrim($hex, '#');
    if (strlen($hex) !== 6) return '#ffffff';
    $lum = function (int $c): float {
        $c /= 255;
        return $c <= 0.03928 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
    };
    $L = 0.2126 * $lum(hexdec(substr($hex, 0, 2))) + 0.7152 * $lum(hexdec(substr($hex, 2, 2))) + 0.0722 * $lum(hexdec(substr($hex, 4, 2)));
    $contrastWhite = 1.05 / ($L + 0.05);
    $contrastBlack = ($L + 0.05) / 0.05;
    return $contrastWhite >= $contrastBlack ? '#ffffff' : '#111111';
}

function valid_color(?string $c, string $default): string
{
    return (is_string($c) && preg_match('/^#[0-9a-fA-F]{6}$/', $c)) ? strtolower($c) : $default;
}

/** "Taquería El Kachorro" -> "taqueria-el-kachorro" */
function slugify(string $s): string
{
    $s = mb_strtolower(trim($s));
    $s = strtr($s, ['á'=>'a','à'=>'a','ä'=>'a','â'=>'a','é'=>'e','è'=>'e','ë'=>'e','ê'=>'e','í'=>'i','ì'=>'i','ï'=>'i','î'=>'i',
                    'ó'=>'o','ò'=>'o','ö'=>'o','ô'=>'o','ú'=>'u','ù'=>'u','ü'=>'u','û'=>'u','ñ'=>'n','ç'=>'c','&'=>' y ']);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    return substr(trim($s, '-'), 0, 60);
}

function reserved_slugs(): array
{
    return ['uploads', 'assets', 'index', 'admin', 'api', 'static', 'favicon', 'robots'];
}

/** URL pública de una foto guardada. $thumb = versión pequeña (solo platillos). */
function upload_url(?string $file, bool $thumb = false): string
{
    if (!$file) return '';
    if ($thumb) $file = preg_replace('/\.webp$/', '-t.webp', $file);
    return MENU_URL . '/uploads/' . rawurlencode($file);
}

function menu_link(string $slug): string
{
    return MENU_URL . '/' . $slug;
}

/** 85 -> "$85" ; 85.5 -> "$85.50" */
function format_price(mixed $p): string
{
    if ($p === null || $p === '') return '';
    $n = (float)$p;
    return '$' . (fmod($n, 1.0) == 0.0 ? number_format($n, 0, '.', ',') : number_format($n, 2, '.', ','));
}

/** Convierte lo que se escribe en el campo precio ("85", "$85.50", "85,50") a número o null. */
function parse_price(?string $s): ?string
{
    $s = trim((string)$s);
    if ($s === '') return null;
    $s = str_replace(['$', ' ', 'MXN', 'mxn'], '', $s);
    if (preg_match('/^\d{1,3}(,\d{3})+(\.\d+)?$/', $s)) $s = str_replace(',', '', $s); // 1,250.00
    else $s = str_replace(',', '.', $s);                                                   // 85,50
    if (!is_numeric($s) || (float)$s < 0) return null;
    return number_format((float)$s, 2, '.', '');
}

function redirect(string $url): never
{
    header('Location: ' . $url);
    exit;
}

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['SERVER_PORT'] ?? '') == 443);
}
