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
    return { ok: false, error: 'invalid_response', raw: String(text).slice(0, 200) };
  }
}
