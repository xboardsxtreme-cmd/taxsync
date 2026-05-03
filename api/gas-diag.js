/**
 * GET /api/gas-diag — Vercel → Apps Script check (no query string; avoids req.url quirks).
 */

import { diagnoseAppsScriptConnection } from './lib/apps-script-diag.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const out = await diagnoseAppsScriptConnection();
  res.status(200).json(out);
}
