<?php
/* =========================================================
   COSMIC MENÚS — CONFIGURACIÓN
   Solo cambia lo que está entre comillas '...'.
   ========================================================= */

// Tipo de base de datos: 'mysql' en Hostinger. ('sqlite' es solo para pruebas.)
define('DB_DRIVER', 'mysql');

// Datos de la base de datos MySQL (los copias de Hostinger > Bases de datos)
define('DB_HOST', 'localhost');
define('DB_NAME', 'u000000000_menus');      // nombre completo de la base
define('DB_USER', 'u000000000_cosmic');     // usuario completo de la base
define('DB_PASS', 'PON_AQUI_LA_CONTRASENA'); // contraseña de la base

// Direcciones (sin diagonal / al final)
define('MENU_URL',  'https://menu.cosmicstudiomx.com');
define('ADMIN_URL', 'https://admin.cosmicstudiomx.com');

// Tu marca (aparece al pie de cada menú)
define('BRAND_NAME', 'Cosmic Studio');
define('BRAND_URL',  'https://cosmicstudiomx.com');

/* ---- Normalmente no necesitas cambiar nada de aquí para abajo ---- */
define('UPLOADS_DIR', __DIR__ . '/../menu/uploads');      // dónde se guardan las fotos
define('DB_SQLITE_PATH', __DIR__ . '/data/cosmic.sqlite'); // solo si DB_DRIVER = 'sqlite'
date_default_timezone_set('America/Mexico_City');
