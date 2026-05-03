/**
 * Proxies TaxSync actions to Google Apps Script web app (Code.gs).
 * Never expose APPS_SCRIPT_SECRET to the browser.
 */

async function forwardToAppsScript(body) {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) {
    throw new Error('Missing APPS_SCRIPT_URL or APPS_SCRIPT_SECRET');
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, secret }),
  });
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: { raw: text } };
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { action, payload = {} } = body;
    if (!action) {
      res.status(400).json({ error: 'Missing action' });
      return;
    }

    let forwardPayload = payload;
    if (action === 'listRestaurants') {
      const admin = process.env.ADMIN_PASSWORD;
      if (!admin || payload.adminPassword !== admin) {
        res.status(403).json({ ok: false, error: 'admin_unauthorized' });
        return;
      }
      forwardPayload = { ...payload, adminPassword: admin };
    }

    const { ok, status, data } = await forwardToAppsScript({ action, payload: forwardPayload });
    const httpStatus = ok ? 200 : status >= 400 ? status : 500;
    res.status(httpStatus).json(data);
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
}
