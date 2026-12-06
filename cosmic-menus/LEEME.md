# Cosmic Menús 🪐

Menús digitales con QR para los restaurantes de **Cosmic Studio**.

- **Menú público:** `https://menu.cosmicstudio.mx/nombre-del-negocio`. El comensal escanea el QR y lo abre sin descargar nada.
- **Panel (solo tú):** `https://admin.cosmicstudio.mx`. Ahí creas negocios, editas menús, eliges el diseño y descargas el QR. Lo puedes instalar en tu celular como si fuera una app.

Esta guía está pensada para hacerlo **todo desde el celular**, con Chrome (Android) o Safari (iPhone).

---

## Índice

1. [Qué necesitas](#1-qué-necesitas)
2. [Comprar el dominio cosmicstudio.mx](#2-comprar-el-dominio-cosmicstudiomx)
3. [Bajar el .zip a tu celular](#3-bajar-el-zip-a-tu-celular)
4. [Subir y descomprimir el .zip en Hostinger](#4-subir-y-descomprimir-el-zip-en-hostinger)
5. [Crear los subdominios menu y admin](#5-crear-los-subdominios-menu-y-admin)
6. [Crear la base de datos MySQL](#6-crear-la-base-de-datos-mysql)
7. [Editar app/config.php](#7-editar-appconfigphp)
8. [Revisar la versión de PHP](#8-revisar-la-versión-de-php)
9. [Activar el SSL (el candado 🔒)](#9-activar-el-ssl-el-candado-)
10. [Abrir install.php y crear tu usuario](#10-abrir-installphp-y-crear-tu-usuario)
11. [Instalar el panel como app en tu celular](#11-instalar-el-panel-como-app-en-tu-celular)
12. [Cómo se usa día a día](#12-cómo-se-usa-día-a-día)
13. [Si algo sale mal](#13-si-algo-sale-mal)
14. [Para los curiosos: cómo está hecho](#14-para-los-curiosos-cómo-está-hecho)

> **Tip para el celular:** el panel de Hostinger (hPanel) funciona en el celular, pero en algunas pantallas los botones quedan muy chiquitos. Si algo no aparece, en Chrome toca **⋮ → Sitio de escritorio**. Puedes volver a quitarlo después.

> **Nota:** Hostinger cambia de vez en cuando los nombres y el orden de sus menús. Si un botón no se llama exactamente igual que aquí, busca uno parecido. Casi siempre hay un buscador arriba en hPanel.

---

## 1. Qué necesitas

- Un plan de **hosting compartido en Hostinger** que permita subdominios y bases de datos MySQL. Los planes **Premium** y **Business** sirven; el más básico a veces no.
- Tu celular con internet.
- El archivo **`cosmic-menus-hostinger.zip`**, que viene en este proyecto.

---

## 2. Comprar el dominio cosmicstudio.mx

### Opción A: comprarlo en Hostinger (lo más fácil)

1. Entra a **hpanel.hostinger.com** e inicia sesión.
2. Toca el menú **☰** y luego **Dominios → Obtener un nuevo dominio**.
3. Escribe `cosmicstudio.mx` y toca **Buscar**.
4. Si sale disponible, agrégalo al carrito y paga.
5. Conecta el dominio a tu plan: en **Sitios web → Agregar sitio web** (o **Crear o migrar un sitio web**), elige **usar un dominio que ya tengo** y escribe `cosmicstudio.mx`. Si te ofrece instalar WordPress o un creador de sitios, **sáltate ese paso** (busca "Omitir" o "Empezar con un sitio vacío").

### Opción B: si Hostinger no vende el `.mx`

1. Cómpralo en un registrador mexicano, por ejemplo **akky.mx** (el oficial de los .mx).
2. En el panel de ese registrador, busca **Servidores DNS** o **Nameservers** y cámbialos por los de Hostinger:
   - `ns1.dns-parking.com`
   - `ns2.dns-parking.com`

   (Confírmalos en hPanel: **Dominios → tu dominio → DNS / Nameservers**.)
3. Regresa a Hostinger y haz el paso 5 de la opción A (**Agregar sitio web** con un dominio que ya tienes).

⏳ Un dominio nuevo puede tardar de unos minutos a 24 horas en empezar a funcionar. Mientras tanto puedes seguir con los pasos 3 a 8.

---

## 3. Bajar el .zip a tu celular

- Si te mandé el archivo **`cosmic-menus-hostinger.zip`** en este chat, tócalo y descárgalo. Se guarda en **Descargas** (Android) o en **Archivos** (iPhone).
- O desde GitHub: abre el repositorio en el navegador y cambia a la rama **cosmic-menus**. Entra a la carpeta `cosmic-menus`, toca `cosmic-menus-hostinger.zip` y luego el botón de descargar (**Download raw file**, ⬇).

**No lo descomprimas en el celular.** Súbelo tal cual a Hostinger.

---

## 4. Subir y descomprimir el .zip en Hostinger

1. En hPanel ve a **Sitios web → cosmicstudio.mx → Administrar** (o **Panel**).
2. Busca **Archivos → Administrador de archivos** y ábrelo.
3. Entra a la carpeta **`public_html`** (tócala dos veces).
4. Toca el botón de **subir** (una flecha hacia arriba ⬆ o "Upload") → **Archivo** y elige `cosmic-menus-hostinger.zip` de tus descargas.
5. Cuando termine de subir, **mantén presionado** el .zip (o tócalo con el botón derecho / los tres puntitos) y elige **Extraer** (Extract). Si te pregunta la carpeta, deja `public_html` o escribe un punto `.`.
6. Debe quedar así:

```
public_html/
└── cosmic-menus/
    ├── app/      ← código y configuración (bloqueada, nadie la puede abrir desde internet)
    ├── menu/     ← será menu.cosmicstudio.mx
    ├── admin/    ← será admin.cosmicstudio.mx
    └── LEEME.md
```

7. Ya puedes borrar el .zip (mantén presionado → **Eliminar**).

> 🔎 Los archivos llamados `.htaccess` son muy importantes: protegen el sistema. Empiezan con punto y a veces están ocultos. Si quieres verlos, busca en la configuración del administrador de archivos la opción **Mostrar archivos ocultos**.

---

## 5. Crear los subdominios menu y admin

1. En hPanel, dentro de tu sitio, busca **Dominios → Subdominios**.
2. Crea el primero:
   - Nombre del subdominio: `menu`
   - Marca la casilla **Carpeta personalizada** (Custom folder).
   - Carpeta: `public_html/cosmic-menus/menu`
   - Toca **Crear**.
3. Crea el segundo igual:
   - Nombre: `admin`
   - **Carpeta personalizada:** `public_html/cosmic-menus/admin`
   - Toca **Crear**.

Al final debes ver en la lista:

| Subdominio | Carpeta |
|---|---|
| menu.cosmicstudio.mx | public_html/cosmic-menus/menu |
| admin.cosmicstudio.mx | public_html/cosmic-menus/admin |

⚠️ La carpeta debe ser exacta. Si te equivocaste, borra el subdominio y vuelve a crearlo (tus archivos no se borran).

---

## 6. Crear la base de datos MySQL

1. En hPanel busca **Bases de datos → Administración** (también puede llamarse **Bases de datos MySQL**).
2. Llena el formulario **Crear nueva base de datos MySQL**:
   - **Nombre de la base de datos:** `menus`
   - **Nombre de usuario:** `cosmic`
   - **Contraseña:** toca el botón para generar una segura, o inventa una larga.
3. Toca **Crear**.
4. **Muy importante:** Hostinger le pone un prefijo a los nombres. En la lista de abajo verás algo como:
   - Base de datos: `u123456789_menus`
   - Usuario: `u123456789_cosmic`

   Copia los dos **completos** (con el `u123456789_`) y la contraseña a tus notas. Los usas en el siguiente paso.

---

## 7. Editar app/config.php

1. Vuelve al **Administrador de archivos** y entra a `public_html/cosmic-menus/app/`.
2. Mantén presionado **`config.php`** y elige **Editar** (o tócalo dos veces).
3. Cambia **solo lo que está entre comillas** en estas 3 líneas:

```php
define('DB_NAME', 'u123456789_menus');      // ← tu base de datos completa
define('DB_USER', 'u123456789_cosmic');     // ← tu usuario completo
define('DB_PASS', 'LaContraseñaQueCreaste'); // ← la contraseña de la base
```

4. Revisa que estas líneas digan esto (ya vienen así):

```php
define('DB_DRIVER', 'mysql');
define('DB_HOST', 'localhost');
define('MENU_URL',  'https://menu.cosmicstudio.mx');
define('ADMIN_URL', 'https://admin.cosmicstudio.mx');
define('BRAND_NAME', 'Cosmic Studio');
define('BRAND_URL',  'https://cosmicstudio.mx');
```

5. Toca **Guardar** (ícono de disquete 💾 o "Save").

❗ Cuida no borrar ninguna comilla `'` ni ningún punto y coma `;`. Si se te borra uno, el sitio da error. Si pasa, vuelve a abrir el archivo y revisa la línea que tocaste.

---

## 8. Revisar la versión de PHP

1. En hPanel busca **Avanzado → Configuración de PHP** (PHP Configuration).
2. Elige **PHP 8.2** o más nuevo (8.3 está bien) y guarda.
3. En la pestaña **Extensiones de PHP**, revisa que estén marcadas **gd**, **pdo_mysql**, **exif** y **mbstring**. Casi siempre ya lo están.

---

## 9. Activar el SSL (el candado 🔒)

El SSL hace que el sitio abra con `https://` y que tu contraseña viaje cifrada. **El sistema solo funciona con https**: si lo abres sin SSL, te va a dar error.

1. En hPanel busca **Seguridad → SSL**.
2. Revisa que **cosmicstudio.mx**, **menu.cosmicstudio.mx** y **admin.cosmicstudio.mx** digan **Activo**.
3. Si alguno no lo dice, tócalo y elige **Instalar SSL** (el gratuito).
4. Puede tardar desde unos minutos hasta algunas horas, sobre todo si el dominio es nuevo. Espera a que diga **Activo**.

---

## 10. Abrir install.php y crear tu usuario

1. En el celular abre: **https://admin.cosmicstudio.mx/install.php**
2. Escribe tu **usuario** (por ejemplo `cosmic`) y una **contraseña** de al menos 8 caracteres. Repítela.
3. Toca **Instalar y entrar**.

¡Listo! Las tablas quedaron creadas y ya estás dentro del panel. La página de instalación **se desactiva sola** en cuanto existe un usuario, así que nadie más puede usarla.

> Si en vez del formulario ves **"No me pude conectar a la base de datos"**, revisa el paso 7: casi siempre es el nombre de la base o del usuario sin el prefijo `u123456789_`, o una contraseña mal copiada.

---

## 11. Instalar el panel como app en tu celular

- **Android (Chrome):** abre `https://admin.cosmicstudio.mx`, toca **⋮** y luego **Agregar a la pantalla principal** o **Instalar app**.
- **iPhone (Safari):** abre `https://admin.cosmicstudio.mx`, toca el botón **Compartir** (cuadrito con flecha) y luego **Agregar a inicio**.

Te aparece el ícono del planeta 🪐 "Cosmic Menús". La sesión se mantiene abierta 30 días.

---

## 12. Cómo se usa día a día

### Crear un negocio nuevo
1. **Negocios → ＋ Nuevo negocio.**
2. Escribe el **nombre**. La **dirección del menú** se llena sola (ejemplo: `taqueria-el-kachorro`).
3. Llena la frase, la dirección del local y el horario.
4. Elige una **plantilla**: Taquería, Cafetería, Mariscos o Elegante. Al elegirla se ponen sus colores y su fuente; después puedes cambiar los 3 colores y la fuente de títulos a tu gusto. La **vista previa en vivo** cambia al momento, sin guardar.
5. Sube el **logo** y la **foto de portada** (puede ser directo de la cámara).
6. Toca **Crear negocio**.

### Armar el menú (pestaña "Menú")
1. Escribe una **categoría** (Tacos, Bebidas…) y toca **Agregar**.
2. Toca **＋ Agregar platillo**: nombre, descripción, precio (opcional) y foto (opcional). Usa **Guardar y agregar otro** para ir más rápido.
3. En cada platillo tienes estos botones:
   - **Se acabó: ocultar** lo esconde del menú. Cuando vuelva a haber, toca **Mostrar**.
   - **☆ / ★** lo marca como **Recomendado**.
   - **↑ ↓** cambian el orden.
   - **✎** abre la edición, donde también se puede **borrar**.
4. En **Editar categoría** puedes cambiarle el nombre o borrarla. Las categorías también se ordenan con ↑ ↓.

Todo se ve en el menú **en cuanto guardas**, porque el menú lee la base de datos cada vez que alguien lo abre.

### QR (pestaña "QR")
- **Copiar** el enlace o mandarlo por **WhatsApp**.
- **Descargar QR (PNG)** en alta calidad.
- **Descargar tarjeta**: una imagen con el nombre del negocio, el QR y "Escanea para ver el menú". Mándala a la imprenta, o usa **🖨 Imprimir**.

El QR **nunca cambia** aunque edites el menú. Solo cambiaría si cambias la **dirección del menú** (el panel te avisa antes).

### Si un cliente no paga
Abre el negocio y apaga **Menú activo** en **Datos y diseño**. El QR mostrará *"Este menú no está disponible por el momento"*. Cuando pague, vuelve a encenderlo y todo regresa igual. **Borrar negocio** (abajo de todo) lo elimina para siempre con sus fotos; úsalo solo si de verdad ya no vuelve.

### Cambiar tu contraseña
**Cuenta → Cambiar contraseña.** Ahí también está **Cerrar sesión**.

---

## 13. Si algo sale mal

| Qué ves | Qué hacer |
|---|---|
| **"No me pude conectar a la base de datos"** | Revisa `app/config.php` (paso 7): nombre, usuario y contraseña completos. |
| **Error 500** o página en blanco | Casi siempre se borró una comilla o un `;` en `config.php`. Revisa las líneas que editaste. También confirma que usas PHP 8.2 o más nuevo (paso 8). |
| **"Demasiadas redirecciones"** o el sitio no abre | El SSL todavía no está activo (paso 9). Espera a que diga Activo. |
| `menu.cosmicstudio.mx/negocio` dice **404** de Hostinger | El subdominio `menu` no apunta a `public_html/cosmic-menus/menu` (paso 5), o falta el archivo `menu/.htaccess` (activa "mostrar archivos ocultos" para verlo). |
| La foto no se sube | Usa JPG, PNG o WEBP. Las fotos de iPhone se convierten solas a JPG al subirlas desde Safari. Si pesa más de 15 MB, mándatela por WhatsApp a ti mismo (eso la hace ligera) y súbela de nuevo. |
| **"La página estaba abierta desde hace mucho"** | Es una protección de seguridad. Recarga la página y vuelve a guardar. |
| **Olvidé mi contraseña** | En hPanel → **Bases de datos → phpMyAdmin**, abre tu base, entra a la tabla `users` y borra tu usuario. Luego abre otra vez `https://admin.cosmicstudio.mx/install.php` y crea uno nuevo. **Tus negocios no se pierden.** |
| "Demasiados intentos" al entrar | Espera 5 minutos. |

**Respaldos:** Hostinger hace copias automáticas (**Archivos → Copias de seguridad**). Ahí puedes restaurar la base de datos y los archivos si algo se borra por error.

---

## 14. Para los curiosos: cómo está hecho

- **PHP 8 + PDO + MySQL**, sin frameworks, sin Composer y sin compilar nada: subes los archivos y funciona.
- **Carpetas:**
  - `app/` tiene el código compartido y `config.php`. Está bloqueada con `.htaccess` (`Require all denied`).
  - `menu/` es la raíz de `menu.cosmicstudio.mx`. Su `.htaccess` convierte `/negocio` en `index.php?n=negocio`, y `menu/uploads/` guarda las fotos.
  - `admin/` es la raíz de `admin.cosmicstudio.mx`: el panel, la PWA (`manifest.webmanifest` y `sw.js`) y los íconos.
- **Base de datos:** las tablas `users`, `businesses`, `categories` e `items`. Si borras un negocio, se borran también sus categorías y platillos (borrado en cascada).
- **Fotos:**
  - Se valida que sean imágenes y se enderezan según el dato EXIF (las fotos de celular).
  - Se reducen así: portada 1600 px, logo 400 px y platillos 700 px. Cada platillo lleva además una miniatura de 192 px para que el menú cargue rápido con datos móviles.
  - Se guardan en WEBP con calidad 80 y nombre aleatorio. Al reemplazar o borrar una foto, se borra la anterior.
- **Seguridad:**
  - Todas las consultas son preparadas.
  - Las contraseñas se guardan con `password_hash`.
  - Todos los formularios tienen protección CSRF.
  - La cookie de sesión es `httponly`, `samesite=Lax` y `secure` con https.
  - Hay un freno de intentos al entrar, y `menu/uploads/.htaccess` impide ejecutar código.
- **Menú público:**
  - Es una sola página con estilos incluidos, unos 20 KB más fotos.
  - Usa la fuente de títulos de Google Fonts.
  - Las animaciones son suaves y se apagan si el celular tiene activado "reducir movimiento".
- **Probarlo en una computadora (opcional):** en `app/config.php` pon `DB_DRIVER` en `'sqlite'`, `MENU_URL` en `http://localhost:8001` y `ADMIN_URL` en `http://localhost:8002`. Luego corre:
  - `php -S localhost:8002 -t admin`
  - `php -S localhost:8001 -t menu router.php`

  El archivo `router.php` imita el `.htaccess` y es un archivo de 4 líneas:

  ```php
  <?php
  $p = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
  if ($p !== '/' && is_file($_SERVER['DOCUMENT_ROOT'] . $p)) return false;
  if (preg_match('#^/([A-Za-z0-9-]+)/?$#', $p, $m)) $_GET['n'] = $m[1];
  require $_SERVER['DOCUMENT_ROOT'] . '/index.php';
  ```
