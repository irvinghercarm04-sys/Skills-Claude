#!/usr/bin/env python3
"""Genera imágenes con Cloudflare Workers AI (FLUX.1 schnell).

Uso:
  python3 generar.py "prompt" salida.jpg [--steps 8]

Variables:
  CLOUDFLARE_ACCOUNT_ID  (por defecto la cuenta del proyecto)
  CLOUDFLARE_API_TOKEN   token con permiso Workers AI. En los entornos de
                         Claude Code en la nube no hace falta: el proxy agrega
                         el secreto guardado para api.cloudflare.com.
Nunca escribas el token en este archivo ni lo subas al repositorio.
"""
import argparse, base64, json, os, sys, urllib.error, urllib.request

MODEL = "@cf/black-forest-labs/flux-1-schnell"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt"); ap.add_argument("salida")
    ap.add_argument("--steps", type=int, default=8)
    a = ap.parse_args()
    acct = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "2a717e2b0b7da6e958e10b1923b4d114")
    token = os.environ.get("CLOUDFLARE_API_TOKEN", "placeholder-injected-by-proxy")
    body = {"prompt": a.prompt, "steps": max(1, min(8, a.steps))}
    req = urllib.request.Request(
        f"https://api.cloudflare.com/client/v4/accounts/{acct}/ai/run/{MODEL}",
        data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            d = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    img = (d.get("result") or {}).get("image")
    if not img:
        sys.exit(f"Sin imagen: {json.dumps(d)[:300]}")
    os.makedirs(os.path.dirname(os.path.abspath(a.salida)), exist_ok=True)
    with open(a.salida, "wb") as f: f.write(base64.b64decode(img))
    print(a.salida)

if __name__ == "__main__":
    main()
