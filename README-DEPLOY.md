# Gullison Construction & Renovations — Oracle deployment

Primary domain: `https://gullisonrenos.ca`
Redirect: `https://www.gullisonrenos.ca` -> `https://gullisonrenos.ca`
Local website origin: `http://127.0.0.1:8082`

## Runtime

Docker Compose runs two services:

- `gullison-renos` — Nginx static website, bound to `127.0.0.1:8082`
- `contact-api` — private Node.js contact service on the Compose network

The contact API sends quote-request email through Resend. The real `.env` belongs only on Oracle and must never be committed.

Required Oracle `.env` values:

```text
RESEND_API_KEY=<secret Resend sending key>
CONTACT_TO=dennygul@gmail.com
CONTACT_FROM=Gullison Construction & Renovations <quotes@gullisonrenos.ca>
```

## Deploy

```bash
cd /opt/gullison-renos
/usr/bin/git pull origin main
docker compose up -d --build --force-recreate
```

## Verify on Oracle

```bash
curl -I http://127.0.0.1:8082
curl http://127.0.0.1:8082/healthz
docker compose ps
```

## Verify public routes

```bash
curl -I https://gullisonrenos.ca
curl -I https://www.gullisonrenos.ca
curl -I https://gullisonrenos.ca/services/decks.html
curl -I https://gullisonrenos.ca/sitemap.xml
```

## Cloudflare Tunnel

A dedicated `gullison-renos` Cloudflare tunnel routes both hostnames to `http://localhost:8082`. The separate `cloudflared-gullison.service` should remain enabled on Oracle. Nginx redirects `www` to the apex domain.

## Contact form

Browser JavaScript submits JSON to `/api/contact`. The API also accepts standard URL-encoded form posts as a no-JavaScript fallback and redirects successful fallback submissions to `/thanks.html`.
