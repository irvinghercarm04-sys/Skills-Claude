# Tostaduría Bruma — café de especialidad en Puebla (demo)

Landing page de demostración para una cafetería **ficticia** en el Centro Histórico de Puebla, México.

## Qué incluye

- **Héroe con cafetera animada armada por piezas** generadas con IA (cuerpo, maneral y vaso, ver `PROMPTS.md`) más capas SVG animadas con GSAP: el maneral entra girando y se traba, la máquina vibra al extraer, el manómetro sube a 9 bar, los dos chorros caen, el café llena el vaso de vidrio con salpicaduras y ondas, gotean las últimas gotas sale vapor del vaso y una bocanada de la lanceta. «Servir otro» (o tocar la cafetera) retira el vaso y trae uno nuevo. La niebla y el volcán reaccionan al cursor y al scroll.
- **Arma tu café**: 12 ingredientes (espresso, cold brew, matcha, agua caliente, leche, espuma, azúcar, hielo, vainilla, caramelo salado, canela, naranja). Cada líquido se vierte con chorro y salpicaduras; los jarabes se van al fondo, la espuma flota, el hielo cae rebotando y flota, la canela cae espolvoreada, el caramelo escurre por las paredes, el azúcar cae en cubitos y se disuelve y la naranja se clava en el borde. Los colores de los líquidos se funden según cuánto tiñe cada uno, y hay bloqueos con explicación para combinaciones tontas (más de 6 ingredientes, canela o azúcar sin líquido, naranja con leche, etc.). Sale vapor si la bebida es caliente y condensación si es fría. Reconoce 7 bebidas del menú (el Tonic espresso sigue en el menú, pero ya no se arma porque se quitó la tónica) y cobra su precio; si no coincide, calcula «Creación de la casa» y sugiere qué falta. Deshacer, vaciar (el vaso se voltea) y 4 recetas rápidas.
- **Menú completo en MXN** en pestañas (calientes, frías, panadería y comida) con vista previa ilustrada que sigue al cursor.
- **Historia corta** con un grano que se tuesta al hacer scroll (de verde a tueste medio, con temperatura).
- **Galería de productos** deslizable con inclinación 3D al pasar el cursor.
- **Horario en vivo** con la hora de Puebla y **mapa de referencia** ilustrado (calles del Centro, Zócalo, Catedral, ruta y pin animados) con enlace a Google Maps.
- **Pedido por WhatsApp (modo demo)**: grano que vuela al botón, hoja de pedido con cantidades, total, nombre y entrega. Al enviar muestra **el mismo aviso de demostración de Gelato Cielo** con la vista previa del mensaje, en vez de abrir WhatsApp.

## Estructura

```
tostaduria-bruma/
├── index.html          página e ilustraciones SVG
├── css/styles.css      estilos
├── js/main.js          animaciones, constructor de café, menú, pedido
├── img/                piezas de la cafetera (WebP, generadas con IA)
├── PROMPTS.md          prompts de cada pieza
└── vendor/             GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.18
```

No necesita compilación. Las fuentes (Young Serif y Outfit) vienen de Google Fonts.

## Verla en local

```bash
cd webs/tostaduria-bruma
python3 -m http.server 8000
# abre http://localhost:8000
```

## Pasarla a un negocio real

1. **Número de WhatsApp**: pon el número en `data-wa` del `<body>` (formato `52` + 10 dígitos, sin `+`).
2. **Envío real**: en `js/main.js`, el clic en `[data-send]` abre el aviso (`openDemo`). Cámbialo para abrir `https://wa.me/${número}?text=${encodeURIComponent(waMessage())}`.
3. **Datos inventados**: dirección (Av. 5 Oriente), historia, descripciones y orígenes del café son de muestra.
4. **Imágenes**: la cafetera del héroe está hecha con piezas generadas con IA (Cloudflare Workers AI); el resto son ilustraciones SVG. Conviene sustituirlas por fotos reales del negocio.

## En vivo (portafolio de Cosmic Studio MX)

https://cosmicstudiomx.com/portafolio/tostaduria-bruma/

La copia del portafolio es esta misma carpeta con cuatro cambios, porque la web de Cosmic Studio no deja cargar recursos de otros dominios:

- Fuentes Young Serif y Outfit guardadas en `fonts/` (en vez de Google Fonts).
- `noindex` y `canonical` en el `<head>`, para que Google no la muestre como un negocio real.
- Botón fijo «Proyecto demo hecho por Cosmic Studio MX» que regresa a `/#portafolio` (se oculta mientras se arma el café en el celular).
- Sin el script de vista previa de Claude.
