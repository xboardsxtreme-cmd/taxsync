/**
 * Server-to-server Google Apps Script (Code.gs) calls.
 */

export async function callAppsScript(action, payload = {}) {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) {
    throw new Error('Missing APPS_SCRIPT_URL or APPS_SCRIPT_SECRET');
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload, secret }),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    const snippet = String(text).replace(/\s+/g, ' ').trim().slice(0, 280);
    const looksHtml = /<\s*html/i.test(text) || /<!doctype/i.test(text);
    return {
      ok: false,
      error: 'invalid_response',
      hint: looksHtml
        ? 'Apps Script returned HTML (often wrong URL, expired deployment, or auth page) instead of JSON.'
        : 'Response was not valid JSON. Check APPS_SCRIPT_URL and redeploy the web app.',
      raw: snippet,
    };
  }
}
