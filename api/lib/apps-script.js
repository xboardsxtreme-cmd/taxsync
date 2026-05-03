/**
 * Server-to-server Google Apps Script (Code.gs) calls.
 */

/** Trim env; strip wrapping quotes; ensure Web App URL ends with /exec (not Library, not editor). */
export function normalizeAppsScriptWebAppUrl(raw) {
  let u = String(raw || '').trim();
  if ((u.startsWith('"') && u.endsWith('"')) || (u.startsWith("'") && u.endsWith("'"))) {
    u = u.slice(1, -1).trim();
  }
  u = u.replace(/^\uFEFF/, '');
  if (!u) return u;
  u = u.replace(/\/+$/, '');
  if (/\/macros\/library\//i.test(u)) {
    return u;
  }
  if (/\/macros\/s\/[^/]+\//i.test(u) && !/\/exec$/i.test(u)) {
    u = `${u}/exec`;
  }
  return u;
}

export async function callAppsScript(action, payload = {}) {
  const url = normalizeAppsScriptWebAppUrl(process.env.APPS_SCRIPT_URL);
  let secret = String(process.env.APPS_SCRIPT_SECRET || '').trim();
  secret = secret.replace(/^\uFEFF/, '').replace(/\r\n/g, '').replace(/\n/g, '');
  if (!url || !secret) {
    throw new Error('Missing APPS_SCRIPT_URL or APPS_SCRIPT_SECRET');
  }
  if (!/\/exec$/i.test(url)) {
    throw new Error(
      'APPS_SCRIPT_URL must be the Web app URL ending in /exec (Deploy → Web app → copy URL). Not the Library link or script editor.'
    );
  }
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'TaxSync-Server/1.0',
    },
    body: JSON.stringify({ action, payload, secret }),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    const snippet = String(text).replace(/\s+/g, ' ').trim().slice(0, 280);
    const looksHtml = /<\s*html/i.test(text) || /<!doctype/i.test(text);
    let finalHost = '';
    let finalPath = '';
    try {
      const u = new URL(res.url);
      finalHost = u.hostname;
      finalPath = u.pathname.slice(0, 80);
    } catch {
      /* ignore */
    }
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
    const tech = ` [HTTP ${res.status}; type=${ct || '?'}; host=${finalHost || '?'}; path~=${finalPath || '?'}]`;
    const loginHint =
      /accounts\.google\.com/i.test(finalHost) || /ServiceLogin|signin/i.test(text)
        ? ' Google redirected to login — set Web app “Who has access” to Anyone and deploy a new version.'
        : '';
    const statusHint =
      res.status >= 300 && res.status < 400
        ? ` HTTP ${res.status} redirect — use the Web app URL from Deploy (ends with /exec).`
        : res.status >= 400
          ? ` HTTP ${res.status}.`
          : '';
    return {
      ok: false,
      error: 'invalid_response',
      httpStatus: res.status,
      contentType: ct || null,
      finalHost: finalHost || null,
      hint: looksHtml
        ? `Apps Script returned HTML instead of JSON.${statusHint}${loginHint} Fix: (1) Deploy type = Web app, Execute as = Me, Who has access = Anyone. (2) Copy the URL under "Web app" (ends with /exec on script.google.com), not the googleusercontent echo link. (3) Vercel env must be for Production if you use the production domain. (4) Redeploy Vercel after changing env.${tech}`
        : `Response was not valid JSON.${statusHint} Check APPS_SCRIPT_URL and redeploy the web app.${tech}`,
      raw: snippet,
    };
  }
}
