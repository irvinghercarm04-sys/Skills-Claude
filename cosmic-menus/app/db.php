<?php
declare(strict_types=1);

/** Conexión única a la base de datos. */
function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;

    $opts = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    if (DB_DRIVER === 'sqlite') {
        $dir = dirname(DB_SQLITE_PATH);
        if (!is_dir($dir)) mkdir($dir, 0775, true);
        $pdo = new PDO('sqlite:' . DB_SQLITE_PATH, null, null, $opts);
        $pdo->exec('PRAGMA foreign_keys = ON');
    } else {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $opts);
    }
    return $pdo;
}

/** Instrucciones para crear las tablas. */
function db_schema(): array
{
    if (DB_DRIVER === 'sqlite') {
        return [
            "CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT
            )",
            "CREATE TABLE IF NOT EXISTS businesses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, tagline TEXT, address TEXT, hours TEXT,
                template TEXT NOT NULL DEFAULT 'taqueria',
                color_primary TEXT, color_bg TEXT, color_text TEXT, font TEXT,
                logo TEXT, cover TEXT, active INTEGER NOT NULL DEFAULT 1, notes TEXT,
                created_at TEXT, updated_at TEXT
            )",
            "CREATE TABLE IF NOT EXISTS categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0
            )",
            "CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
                name TEXT NOT NULL, description TEXT, price NUMERIC NULL, photo TEXT,
                available INTEGER NOT NULL DEFAULT 1, featured INTEGER NOT NULL DEFAULT 0,
                position INTEGER NOT NULL DEFAULT 0
            )",
            "CREATE INDEX IF NOT EXISTS idx_cat_business ON categories(business_id)",
            "CREATE INDEX IF NOT EXISTS idx_items_cat ON items(category_id)",
        ];
    }
    $t = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    return [
        "CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(60) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at DATETIME NULL
        ) $t",
        "CREATE TABLE IF NOT EXISTS businesses (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            slug VARCHAR(80) NOT NULL UNIQUE,
            tagline VARCHAR(200) NULL, address VARCHAR(255) NULL, hours TEXT NULL,
            template VARCHAR(20) NOT NULL DEFAULT 'taqueria',
            color_primary CHAR(7) NULL, color_bg CHAR(7) NULL, color_text CHAR(7) NULL,
            font VARCHAR(40) NULL, logo VARCHAR(80) NULL, cover VARCHAR(80) NULL,
            active TINYINT(1) NOT NULL DEFAULT 1, notes TEXT NULL,
            created_at DATETIME NULL, updated_at DATETIME NULL
        ) $t",
        "CREATE TABLE IF NOT EXISTS categories (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            business_id INT UNSIGNED NOT NULL,
            name VARCHAR(100) NOT NULL,
            position INT NOT NULL DEFAULT 0,
            INDEX (business_id),
            FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
        ) $t",
        "CREATE TABLE IF NOT EXISTS items (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            business_id INT UNSIGNED NOT NULL,
            category_id INT UNSIGNED NOT NULL,
            name VARCHAR(150) NOT NULL,
            description TEXT NULL,
            price DECIMAL(10,2) NULL,
            photo VARCHAR(80) NULL,
            available TINYINT(1) NOT NULL DEFAULT 1,
            featured TINYINT(1) NOT NULL DEFAULT 0,
            position INT NOT NULL DEFAULT 0,
            INDEX (business_id), INDEX (category_id),
            FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
        ) $t",
    ];
}

/** ¿Ya hay al menos un usuario? (si la tabla no existe, devuelve false) */
function db_has_user(): bool
{
    try {
        return (int)db()->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
    } catch (PDOException $e) {
        return false;
    }
}

function now(): string
{
    return date('Y-m-d H:i:s');
}

function find_business(int $id): ?array
{
    $st = db()->prepare('SELECT * FROM businesses WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: null;
}

/** Categorías con sus platillos. $onlyVisible = solo lo que ve el comensal. */
function load_menu(int $businessId, bool $onlyVisible): array
{
    $st = db()->prepare('SELECT * FROM categories WHERE business_id = ? ORDER BY position, id');
    $st->execute([$businessId]);
    $cats = [];
    foreach ($st as $c) { $c['items'] = []; $cats[(int)$c['id']] = $c; }

    $sql = 'SELECT * FROM items WHERE business_id = ?' . ($onlyVisible ? ' AND available = 1' : '') . ' ORDER BY position, id';
    $st = db()->prepare($sql);
    $st->execute([$businessId]);
    foreach ($st as $i) {
        if (isset($cats[(int)$i['category_id']])) $cats[(int)$i['category_id']]['items'][] = $i;
    }
    if ($onlyVisible) $cats = array_filter($cats, fn($c) => count($c['items']) > 0);
    return array_values($cats);
}
