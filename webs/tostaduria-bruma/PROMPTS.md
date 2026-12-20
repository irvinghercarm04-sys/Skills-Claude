# Prompts de las imágenes

Generadas con Cloudflare Workers AI, modelo `@cf/black-forest-labs/flux-1-schnell` (8 pasos, 1024×1024), con el script `tools/cf-imagen/generar.py`. Después se les quitó el fondo y se recortaron con Python (Pillow) y se guardaron en WebP.

Sufijo común:

> clean 3D product render, soft even studio lighting from the front, isolated on a pure flat white background, high detail, no text, no logo

| Archivo | Prompt | Tratamiento |
|---|---|---|
| `img/cafetera-cuerpo.webp` | perfectly straight front orthographic view of a compact retro espresso machine body, glossy coral red enamel side panels, polished chrome top and front, one round analog pressure gauge with white dial on the upper front, chrome group head in the center with nothing attached under it, no portafilter, no cup, no drip tray, symmetrical | Fondo blanco quitado por relleno desde los bordes; sombra del piso recortada. La aguja impresa del manómetro se tapa y se dibuja una aguja animada encima. |
| `img/cafetera-maneral.webp` | espresso machine portafilter seen straight from the front at eye level, horizontal composition, a short round polished chrome brew basket collar on the right with two small spouts underneath, a long glossy black bakelite handle extending straight to the left | Solo se usa el mango y la varilla; gira desde su extremo para «trabarse». |
| `img/cafetera-vaso.webp` | front view of a small empty clear glass espresso cup with a handle on the right, straight sides, eye level | Convertido a reflejos blancos con transparencia (la oscuridad del vidrio se vuelve opacidad) para que se vea sobre fondo oscuro; el café se dibuja detrás en SVG. |
