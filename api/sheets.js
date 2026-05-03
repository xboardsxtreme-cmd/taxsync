/**
 * Proxies TaxSync actions to Google Apps Script web app (Code.gs).
 * Never expose APPS_SCRIPT_SECRET to the browser.
 *
 * GET /api/sheets?diag=1 — connectivity check. Prefer GET /api/gas-diag (no query) if this returns 405.
 */

import { callAppsScript } from './lib/apps-script.js';
import { diagnoseAppsScriptConnection } from './lib/apps-script-diag.js';

async function forwardToAppsScript(body) {
  const { action, payload } = body;
  const data = await callAppsScript(action, payload);
  const errStr = data && typeof data.error === 'string' ? data.error : '';
  const ok = Boolean(data && data.ok !== false && !errStr);
  return { ok, status: 200, data };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const urlStr = String(req.url || '');
  const diagFromQuery = req.query && (req.query.diag === '1' || req.query.diag === 1);
  const diagFromUrl = /[?&]diag=1(?:&|$)/.test(urlStr) || urlStr.includes('diag=1');
  if (req.method === 'GET' && (diagFromQuery || diagFromUrl)) {
    const out = await diagnoseAppsScriptConnection();
    res.status(200).json(out);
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
