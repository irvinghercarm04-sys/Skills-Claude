# cf-imagen

Script mínimo para generar imágenes con Cloudflare Workers AI (FLUX.1 schnell).

```bash
python3 tools/cf-imagen/generar.py "a red espresso machine, white background" salida.jpg --steps 8
```

- **Token:** variable `CLOUDFLARE_API_TOKEN` (permiso *Workers AI*). En Claude Code en la nube, guárdalo como *network secret* de `api.cloudflare.com` en el entorno y no hace falta la variable: el proxy lo agrega.
- **Cuenta:** `CLOUDFLARE_ACCOUNT_ID` (tiene un valor por defecto en el script).
- **Red:** el entorno debe permitir `api.cloudflare.com`.
- Nunca escribas el token en el código ni lo subas al repositorio.
