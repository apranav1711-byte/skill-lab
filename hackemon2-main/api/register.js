/**
 * POST /api/register
 *
 * Vercel serverless function that proxies registration submissions to
 * Google Apps Script. The Apps Script web-app URL never reaches the
 * browser — it's read from a server-side env var.
 *
 * Required env vars (set in Vercel dashboard, NOT committed to git):
 *   APPS_SCRIPT_URL   — the deployed Apps Script /exec URL
 *   APPS_SCRIPT_TOKEN — (optional but recommended) shared secret that
 *                       the Apps Script verifies before writing
 */

export const config = {
  runtime: 'edge',  // faster cold-start, works on free tier
};

export default async function handler(req) {
  // ------- CORS (handy if you ever host the front-end elsewhere) -------
  const corsHeaders = {
    'Access-Control-Allow-Origin':  '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405, corsHeaders);
  }

  // ------- Read env -------
  const scriptUrl = process.env.APPS_SCRIPT_URL;
  const token     = process.env.APPS_SCRIPT_TOKEN || '';

  if (!scriptUrl) {
    return json({ ok: false, error: 'Server misconfigured: APPS_SCRIPT_URL not set.' }, 500, corsHeaders);
  }

  // ------- Parse incoming body -------
  let payload;
  try {
    payload = await req.json();
  } catch (err) {
    return json({ ok: false, error: 'Invalid JSON body.' }, 400, corsHeaders);
  }

  // ------- Light server-side validation (defence in depth) -------
  const required = ['name', 'studentId', 'email', 'phone', 'branch', 'experience'];
  for (const k of required) {
    if (!payload[k] || String(payload[k]).trim() === '') {
      return json({ ok: false, error: 'Missing field: ' + k }, 400, corsHeaders);
    }
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(payload.email))) {
    return json({ ok: false, error: 'Invalid email.' }, 400, corsHeaders);
  }

  // ------- Stamp server-side metadata -------
  payload.submittedAt = new Date().toISOString();
  // Useful for rate-limit / abuse review later. Edge runtime exposes via headers.
  payload.clientIp  = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
  payload.userAgent = req.headers.get('user-agent') || payload.userAgent || '';

  // ------- Attach shared secret so Apps Script trusts us -------
  if (token) payload.token = token;

  // ------- Forward to Apps Script -------
  try {
    const upstream = await fetch(scriptUrl, {
      method:  'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids CORS preflight at Apps Script
      body:    JSON.stringify(payload),
      redirect:'follow',
    });

    let upstreamJson;
    try {
      upstreamJson = await upstream.json();
    } catch {
      const text = await upstream.text().catch(() => '');
      return json({ ok: false, error: 'Upstream returned non-JSON', detail: text.slice(0, 200) }, 502, corsHeaders);
    }

    if (!upstreamJson.ok) {
      return json({ ok: false, error: upstreamJson.error || 'Upstream rejected the write.' }, 502, corsHeaders);
    }

    return json({ ok: true }, 200, corsHeaders);
  } catch (err) {
    return json({ ok: false, error: 'Upstream fetch failed: ' + (err && err.message || err) }, 502, corsHeaders);
  }
}

function json(obj, status, extraHeaders) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...(extraHeaders || {}),
    },
  });
}