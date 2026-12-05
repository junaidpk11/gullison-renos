'use strict';

const http = require('node:http');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3001);
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const CONTACT_TO = process.env.CONTACT_TO || 'dennygul@gmail.com';
const CONTACT_FROM = process.env.CONTACT_FROM || 'Gullison Construction & Renovations <quotes@gullisonrenos.ca>';
const MAX_BODY_BYTES = 32 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const rateLimits = new Map();

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(payload);
}

function normalize(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLength);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function validEmail(value) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function clientIp(req) {
  const cfIp = normalize(req.headers['cf-connecting-ip'] || '', 64);
  if (cfIp) return cfIp;
  const xff = normalize(req.headers['x-forwarded-for'] || '', 256);
  if (xff) return xff.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now - entry.startedAt >= WINDOW_MS) {
    rateLimits.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS_PER_WINDOW;
}

setInterval(() => {
  const cutoff = Date.now() - WINDOW_MS;
  for (const [ip, entry] of rateLimits.entries()) {
    if (entry.startedAt < cutoff) rateLimits.delete(ip);
  }
}, WINDOW_MS).unref();

async function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readBody(req) {
  const raw = await readRawBody(req);
  const contentType = String(req.headers['content-type'] || '').toLowerCase();

  if (contentType.includes('application/json')) {
    try {
      return { body: raw ? JSON.parse(raw) : {}, formPost: false };
    } catch {
      throw Object.assign(new Error('Invalid JSON'), { status: 400 });
    }
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    return { body: Object.fromEntries(params.entries()), formPost: true };
  }

  throw Object.assign(new Error('Unsupported content type'), { status: 415 });
}

function redirect(res, location) {
  res.writeHead(303, {
    Location: location,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end();
}

async function sendLeadEmail(lead) {
  if (!RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured');
  }

  const subject = `New Gullison quote request — ${lead.name}`;
  const replyTo = lead.email || undefined;
  const rows = [
    ['Name', lead.name],
    ['Phone', lead.phone],
    ['Email', lead.email || 'Not provided'],
    ['Service', lead.service || 'Not selected'],
    ['Financing interest', lead.financing || 'Not specified'],
    ['Project details', lead.message || 'Not provided'],
  ];

  const tableRows = rows.map(([label, value]) => `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-weight:700;vertical-align:top;width:170px">${escapeHtml(label)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;white-space:pre-wrap">${escapeHtml(value)}</td>
    </tr>`).join('');

  const html = `<!doctype html>
  <html><body style="font-family:Arial,Helvetica,sans-serif;color:#111827;background:#f8fafc;padding:24px">
    <div style="max-width:680px;margin:auto;background:#fff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden">
      <div style="background:#071426;color:#fff;padding:22px 26px">
        <h1 style="margin:0;font-size:22px">New website quote request</h1>
        <p style="margin:8px 0 0;color:#cbd5e1">Gullison Construction & Renovations</p>
      </div>
      <table style="width:100%;border-collapse:collapse">${tableRows}</table>
      <div style="padding:18px 26px;color:#64748b;font-size:13px">Submitted from gullisonrenos.ca</div>
    </div>
  </body></html>`;

  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n\n') + '\n\nSubmitted from gullisonrenos.ca';

  const payload = {
    from: CONTACT_FROM,
    to: [CONTACT_TO],
    subject,
    html,
    text,
  };
  if (replyTo) payload.reply_to = replyTo;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'gullison-renos-contact/1.0',
      'Idempotency-Key': `gullison-contact-${crypto.randomUUID()}`,
    },
    body: JSON.stringify(payload),
  });

  const responseText = await response.text();
  if (!response.ok) {
    console.error('[contact-api] Resend error', response.status, responseText.slice(0, 800));
    throw new Error(`Resend returned HTTP ${response.status}`);
  }

  let data = {};
  try { data = JSON.parse(responseText); } catch {}
  return data.id || null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/healthz') {
    return json(res, 200, { status: 'ok' });
  }

  if (req.method !== 'POST' || req.url !== '/api/contact') {
    return json(res, 404, { error: 'Not found' });
  }

  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    console.warn('[contact-api] rate limited request', { ip });
    return json(res, 429, { error: 'Too many requests. Please try again in a few minutes.' });
  }

  try {
    const { body, formPost } = await readBody(req);

    // Honeypot: act successful so bots get no useful feedback.
    if (normalize(body.website_url || '', 200)) {
      console.warn('[contact-api] honeypot submission ignored', { ip });
      if (formPost) return redirect(res, '/thanks.html');
      return json(res, 200, { ok: true });
    }

    const lead = {
      name: normalize(body.name, 120),
      phone: normalize(body.phone, 80),
      email: normalize(body.email, 180),
      service: normalize(body.service, 120),
      financing: normalize(body.financing, 120),
      message: normalize(body.message, 4000),
    };

    if (!lead.name || !lead.phone) {
      return json(res, 400, { error: 'Name and phone are required.' });
    }
    if (!validEmail(lead.email)) {
      return json(res, 400, { error: 'Please enter a valid email address.' });
    }

    const resendId = await sendLeadEmail(lead);
    console.info('[contact-api] quote request sent', {
      resendId,
      hasEmail: Boolean(lead.email),
      service: lead.service || null,
    });
    if (formPost) return redirect(res, '/thanks.html');
    return json(res, 200, { ok: true, message: 'Thanks — Dennis will follow up about your project.' });
  } catch (error) {
    const status = Number(error.status) || 500;
    console.error('[contact-api] request failed', error.message);
    return json(res, status, {
      error: status === 500
        ? 'We could not send your request right now. Please call (506) 260-0068 or try again shortly.'
        : error.message,
    });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[contact-api] listening on port ${PORT}; recipient=${CONTACT_TO}; from=${CONTACT_FROM}`);
});
