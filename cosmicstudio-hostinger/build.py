#!/usr/bin/env python3
"""Convierte el HTML servido por el artifact (fuente.html) en un index.html
limpio para Hostinger: metadatos dentro de <head>, lang, fuentes propias,
logo como archivo .webp y sin el envoltorio del visor."""
import re, sys

src = open(sys.argv[1] if len(sys.argv) > 1 else 'fuente.html', encoding='utf-8').read()

# 1) Quitar el envoltorio del visor: todo lo que va antes de <body>
body = src[src.index('<body>') + len('<body>'):src.rindex('</body>')]

# 2) Separar los metadatos (de <title> hasta el primer contenido real)
cut = body.index('<svg width="0" height="0"')
head_part, rest = body[:cut], body[cut:]
head_part = re.sub(r'<meta name="claude:[^>]*>\s*', '', head_part)

# 3) Fuentes propias en lugar de Google Fonts (sin peticiones externas que bloqueen)
head_part = re.sub(r'<link rel="preconnect" href="https://fonts\.g[^>]*>\s*', '', head_part)
head_part = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>\s*', '', head_part)
import base64
def f64(n): return 'data:font/woff2;base64,' + base64.b64encode(open('fonts/' + n, 'rb').read()).decode()
# fuentes incrustadas: estan listas desde el primer instante, el texto no brinca
fonts = (
    '<style>'
    "@font-face{font-family:'Titan One';font-style:normal;font-weight:400;font-display:block;src:url(" + f64('titan-one.woff2') + ") format('woff2')}"
    + ''.join(
        "@font-face{font-family:'Fredoka';font-style:normal;font-weight:%d;font-display:block;src:url(%s) format('woff2')}" % (w, f64('fredoka-%d.woff2' % w))
        for w in (400, 500, 600))
    + 'body{margin:0}img{max-width:100%}[hidden]{display:none!important}'
    '</style>\n'
)

# 4) Logo: archivo .webp ligero en vez de imagen incrustada
rest, n = re.subn(r'src="data:image/png;base64,[A-Za-z0-9+/=]+"',
                  'src="logo.webp" fetchpriority="high"', rest, count=1)
assert n == 1, 'no encontre el logo'
rest = rest.replace('decoding="async" src="logo.webp"', 'src="logo.webp"')

out = ('<!doctype html>\n<html lang="es-MX">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
       + fonts + head_part.strip() + '\n</head>\n<body>\n' + rest.strip() + '\n</body>\n</html>\n')
open('index.html', 'w', encoding='utf-8').write(out)
print('index.html', len(out.encode()), 'bytes')
