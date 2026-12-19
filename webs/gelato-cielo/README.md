# Gelato Cielo — heladería artesanal en Puebla (demo)

Landing page de demostración para una heladería **ficticia** en el Centro Histórico de Puebla, México.

## Qué incluye

- **Héroe con cono 3D** (Three.js) que gira, sigue al cursor y cambia de sabores con bolas que caen, rodeado de ingredientes flotantes.
- **Selector de sabores en 3D**: hasta 3 bolas, en cono o vaso; precio automático (1 bola $55 · 2 bolas $85 · 3 bolas $110).
- **Menú completo en MXN** en pestañas: gelatos, especialidades y para llevar, con botón "Agregar".
- **Ingredientes naturales**, proceso del taller con línea de tiempo animada y **horario en vivo** (abierto/cerrado con la hora de Puebla; lunes cerrado).
- **Pedido por WhatsApp (modo demo)**: hoja de pedido con cantidades, total, nombre y forma de entrega. Al enviar, muestra un aviso de demostración con la vista previa del mensaje que llegaría al negocio, en vez de abrir WhatsApp.
- Fondos temáticos (talavera poblana, chispas, galleta waffle, nubes, escurridos de helado), animaciones con GSAP y scroll suave con Lenis.

## Estructura

```
gelato-cielo/
├── index.html          página
├── css/styles.css      estilos
├── js/main.js          interacción, pedido, animaciones
├── js/gelato3d.js      escena 3D (bolas, cono, vaso, partículas)
├── vendor/             three.js 0.170, RoomEnvironment, GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.18
├── img/                19 imágenes WebP generadas con IA
└── PROMPTS.md          prompts usados para cada imagen
```

No necesita compilación: son archivos estáticos.

## Verla en local

Los módulos de JavaScript no cargan desde `file://`, así que hay que servir la carpeta:

```bash
cd webs/gelato-cielo
python3 -m http.server 8000
# abre http://localhost:8000
```

Las fuentes (Fraunces y Figtree) se cargan desde Google Fonts.

## Pasarla a un negocio real

1. **Número de WhatsApp**: pon el número en `data-wa` del `<body>` en `index.html` (formato `52` + 10 dígitos, sin `+`).
2. **Envío real**: en `js/main.js`, el clic en `[data-send]` abre el aviso de demostración (`openDemo`). Cámbialo para abrir `https://wa.me/${número}?text=${encodeURIComponent(waMessage())}`.
3. **Datos inventados**: la ubicación (solo "Centro Histórico") y las descripciones de sabores e ingredientes son de muestra.
4. **Imágenes**: son generadas con IA (Cloudflare Workers AI); conviene cambiarlas por fotos reales del negocio.
