<?php
declare(strict_types=1);

/* Funciones del panel para ordenar y borrar con fotos. */
require_once __DIR__ . '/images.php';

/** Sube o baja una fila (categoría o platillo) dentro de su grupo. */
function move_row(string $table, int $id, string $dir, string $scopeCol, int $scopeVal): void
{
    if (!in_array($table, ['categories', 'items'], true) || !in_array($scopeCol, ['business_id', 'category_id'], true)) return;
    $pdo = db();
    $st = $pdo->prepare("SELECT id FROM $table WHERE $scopeCol = ? ORDER BY position, id");
    $st->execute([$scopeVal]);
    $ids = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
    $i = array_search($id, $ids, true);
    if ($i === false) return;
    $j = $dir === 'up' ? $i - 1 : $i + 1;
    if ($j < 0 || $j >= count($ids)) return;
    [$ids[$i], $ids[$j]] = [$ids[$j], $ids[$i]];
    $pdo->beginTransaction();
    $up = $pdo->prepare("UPDATE $table SET position = ? WHERE id = ?");
    foreach ($ids as $pos => $rid) $up->execute([$pos, $rid]);
    $pdo->commit();
}

function next_position(string $table, string $scopeCol, int $scopeVal): int
{
    if (!in_array($table, ['categories', 'items'], true) || !in_array($scopeCol, ['business_id', 'category_id'], true)) return 0;
    $st = db()->prepare("SELECT COALESCE(MAX(position), -1) + 1 FROM $table WHERE $scopeCol = ?");
    $st->execute([$scopeVal]);
    return (int)$st->fetchColumn();
}

/** Borra un negocio con todas sus fotos (la base borra en cascada categorías y platillos). */
function delete_business_full(array $b): void
{
    $st = db()->prepare('SELECT photo FROM items WHERE business_id = ? AND photo IS NOT NULL');
    $st->execute([$b['id']]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $p) delete_upload($p);
    delete_upload($b['logo']);
    delete_upload($b['cover']);
    db()->prepare('DELETE FROM businesses WHERE id = ?')->execute([$b['id']]);
}

function delete_category_full(int $catId, int $businessId): void
{
    $st = db()->prepare('SELECT photo FROM items WHERE category_id = ? AND business_id = ? AND photo IS NOT NULL');
    $st->execute([$catId, $businessId]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $p) delete_upload($p);
    db()->prepare('DELETE FROM items WHERE category_id = ? AND business_id = ?')->execute([$catId, $businessId]);
    db()->prepare('DELETE FROM categories WHERE id = ? AND business_id = ?')->execute([$catId, $businessId]);
}
