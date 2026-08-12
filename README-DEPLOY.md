# Gullison Renovations — Oracle deployment

Primary domain: `gullisonrenos.ca`
Redirect: `www.gullisonrenos.ca` -> `https://gullisonrenos.ca`
Local origin: `http://127.0.0.1:8082`

## Start

```bash
docker compose up -d --build
```

## Verify on Oracle

```bash
curl -I http://127.0.0.1:8082
curl http://127.0.0.1:8082/healthz
```

## Cloudflare Tunnel

Route both hostnames to the same local service:

- `gullisonrenos.ca` -> `http://localhost:8082`
- `www.gullisonrenos.ca` -> `http://localhost:8082`

Nginx redirects requests arriving on `www.gullisonrenos.ca` to the apex domain.

## Important

The current website quote form uses `action="#"`. It is not connected to an email/form backend yet. Hosting the site does not make that form deliver messages.
