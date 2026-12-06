<?php
declare(strict_types=1);

/*
 * Fotos: valida, endereza (EXIF), reduce y guarda en WEBP calidad 80 con nombre aleatorio.
 *   cover -> máximo 1600 px de ancho
 *   logo  -> cuadrado de 400 px (se recorta al centro)
 *   item  -> máximo 700 px + miniatura cuadrada de 192 px ("-t.webp") para que el menú cargue rápido
 */

const IMG_MAX_BYTES = 15 * 1024 * 1024; // 15 MB

/** ¿Se eligió un archivo en este campo? */
function has_upload(string $field): bool
{
    return isset($_FILES[$field]) && ($_FILES[$field]['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
}

/** Procesa $_FILES[$field]. Devuelve el nombre del archivo guardado. Lanza RuntimeException con mensaje en español. */
function process_upload(string $field, string $kind): string
{
    $f = $_FILES[$field];
    if (is_array($f['error'])) throw new RuntimeException('Sube una sola foto a la vez.');
    if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE) {
        throw new RuntimeException('La foto pesa demasiado para el servidor. Prueba con una más ligera.');
    }
    if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
        throw new RuntimeException('No se pudo subir la foto. Intenta de nuevo.');
    }
    if ($f['size'] > IMG_MAX_BYTES) throw new RuntimeException('La foto pesa más de 15 MB.');

    $info = @getimagesize($f['tmp_name']);
    $allowed = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_GIF];
    if (!$info || !in_array($info[2], $allowed, true)) {
        throw new RuntimeException('Ese archivo no es una foto compatible. Usa JPG, PNG o WEBP.');
    }
    if ($info[0] * $info[1] > 50_000_000) throw new RuntimeException('La foto es demasiado grande (más de 50 megapíxeles).');

    @ini_set('memory_limit', '512M');
    $img = @imagecreatefromstring((string)file_get_contents($f['tmp_name']));
    if (!$img) throw new RuntimeException('No se pudo leer la foto. Prueba con otra.');

    if ($info[2] === IMAGETYPE_JPEG) $img = fix_orientation($img, $f['tmp_name']);
    if (!imageistruecolor($img)) imagepalettetotruecolor($img);

    if (!is_dir(UPLOADS_DIR)) mkdir(UPLOADS_DIR, 0755, true);
    $name = bin2hex(random_bytes(12)) . '.webp';
    $path = UPLOADS_DIR . '/' . $name;

    $ok = match ($kind) {
        'cover' => save_webp(resize_max($img, 1600, 1600), $path),
        'logo'  => save_webp(crop_square($img, 400), $path),
        'item'  => save_webp(resize_max($img, 700, 700), $path)
                   && save_webp(crop_square($img, 192), UPLOADS_DIR . '/' . str_replace('.webp', '-t.webp', $name)),
        default => false,
    };
    imagedestroy($img);
    if (!$ok) throw new RuntimeException('No se pudo guardar la foto. Revisa que la carpeta menu/uploads exista.');
    return $name;
}

/** Borra una foto (y su miniatura) del disco. */
function delete_upload(?string $file): void
{
    if (!$file || !preg_match('/^[a-f0-9]{24}\.webp$/', $file)) return;
    foreach ([$file, str_replace('.webp', '-t.webp', $file)] as $f) {
        $p = UPLOADS_DIR . '/' . $f;
        if (is_file($p)) @unlink($p);
    }
}

/** Las fotos de celular vienen "acostadas"; el dato EXIF dice cómo girarlas. */
function fix_orientation(GdImage $img, string $file): GdImage
{
    if (!function_exists('exif_read_data')) return $img;
    $exif = @exif_read_data($file);
    $o = (int)($exif['Orientation'] ?? 1);
    switch ($o) {
        case 2: imageflip($img, IMG_FLIP_HORIZONTAL); break;
        case 3: $img = imagerotate($img, 180, 0); break;
        case 4: imageflip($img, IMG_FLIP_VERTICAL); break;
        case 5: $img = imagerotate($img, -90, 0); imageflip($img, IMG_FLIP_HORIZONTAL); break;
        case 6: $img = imagerotate($img, -90, 0); break;
        case 7: $img = imagerotate($img, 90, 0); imageflip($img, IMG_FLIP_HORIZONTAL); break;
        case 8: $img = imagerotate($img, 90, 0); break;
    }
    return $img;
}

function blank_canvas(int $w, int $h): GdImage
{
    $c = imagecreatetruecolor($w, $h);
    imagealphablending($c, false);
    imagesavealpha($c, true);
    imagefill($c, 0, 0, imagecolorallocatealpha($c, 0, 0, 0, 127));
    return $c;
}

/** Reduce (nunca agranda) para caber en $maxW x $maxH. */
function resize_max(GdImage $img, int $maxW, int $maxH): GdImage
{
    $w = imagesx($img); $h = imagesy($img);
    $r = min($maxW / $w, $maxH / $h, 1);
    $nw = max(1, (int)round($w * $r)); $nh = max(1, (int)round($h * $r));
    $out = blank_canvas($nw, $nh);
    imagecopyresampled($out, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
    return $out;
}

/** Recorta al centro en cuadrado de $size px. */
function crop_square(GdImage $img, int $size): GdImage
{
    $w = imagesx($img); $h = imagesy($img);
    $s = min($w, $h);
    $size = min($size, $s);
    $out = blank_canvas($size, $size);
    imagecopyresampled($out, $img, 0, 0, (int)(($w - $s) / 2), (int)(($h - $s) / 2), $size, $size, $s, $s);
    return $out;
}

function save_webp(GdImage $img, string $path): bool
{
    $ok = imagewebp($img, $path, 80);
    imagedestroy($img);
    return $ok;
}
