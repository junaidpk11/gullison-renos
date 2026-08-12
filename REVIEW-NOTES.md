# Gullison Renovations — Full Review Notes

Review date: 2026-08-12

## Corrections included

- Restored the homepage Decks, Kitchens, and Bathrooms galleries that were unintentionally removed during the SEO patch.
- Kept the requested gallery removals: no “Bright Update” card and no “New Shower” gallery card.
- Replaced the homepage bathroom service-card photo so the removed “New Shower” image is not used as that feature card.
- Removed a duplicate contact-form status element.
- Added Basement Finishing / In-Home Apartment to the quote-form service choices.
- Added a normal HTML form fallback to the Resend contact API; successful no-JavaScript submissions redirect to `/thanks.html`.
- Added a noindex thank-you page.
- Reworked the basement section on the Home Renovations SEO page so it uses the existing responsive SEO page layout.
- Reduced duplicated homepage messaging and kept “Relax while Dennis does the work.” as the basement/in-home-apartment message.
- Replaced the unverified five-star/quotation treatment with a factual experience/one-contact trust message.
- Updated Organization structured data so it does not invent an incomplete physical street address or founder claim.
- Added basement finishing/in-home apartment work to the service catalog structured data.
- Shortened the homepage title and description.
- Simplified the sitemap to URLs + accurate lastmod values; Google ignores priority/changefreq.
- Optimized the two largest branding images to WebP for on-page use while retaining JPG/PNG originals for social/structured-data references.
- Reduced branding payload from roughly 3.3 MB to roughly 0.4 MB for the logo + hero artwork used in the page.
- Added image width/height attributes for layout stability.
- Changed image caching from 30-day immutable to 1 day so future same-filename image edits do not remain stale for weeks.
- Kept HTML no-cache behavior and preserved security headers on all routes.
- Updated Docker `.dockerignore` so the Oracle `.env` / Resend secret is never sent in the Nginx Docker build context.
- Removed/moved old backups, a stale site README, photo-classification metadata, and a legacy GitHub workflow out of the public web root.
- Updated `README-DEPLOY.md` to document the live Resend contact API rather than the old disconnected form.
- Added `scripts/audit_site.py` for future broken-link, duplicate-ID, H1, and JSON-LD checks.

## Validation completed

- Local link/image/script/style reference audit: passed.
- JSON-LD parse audit: passed.
- JavaScript syntax checks for website and contact API: passed.
- XML sitemap parse: passed.
- Nginx syntax test: passed.
- Nginx routing test: homepage query URL 200, service page 200, missing page 404.
- Security headers verified on HTML and asset responses.
- URL-encoded no-JavaScript contact fallback tested: 303 to `/thanks.html`.
- JSON contact validation tested: 400 for missing required fields.

## Still requires external setup / verification

- Google Search Console ownership and sitemap submission.
- Google Business Profile review/optimization.
- Rich Results Test / URL Inspection after production deployment.
- A real production quote-form test after deploying this reviewed version.
- Optional future Cloudflare Turnstile if form spam becomes material.
