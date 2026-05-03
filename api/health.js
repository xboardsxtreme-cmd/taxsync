/**
 * GET /api/health — checks Vercel → Google Apps Script (uses server env only).
 * Open in the browser after deploy to see why onboarding save fails.
 */

import { callAppsScript } from './lib/apps-script.js';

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

  const url = (process.env.APPS_SCRIPT_URL || '').trim();
  const secret = (process.env.APPS_SCRIPT_SECRET || '').trim();
  if (!url || !secret) {
    res.status(200).json({
      ok: false,
      step: 'vercel_env',
      message: 'Missing APPS_SCRIPT_URL or APPS_SCRIPT_SECRET in Vercel. Add both, then Redeploy.',
    });
    return;
  }

  try {
    const data = await callAppsScript('ping', {});
    if (data && data.pong === true && data.ok === true) {
      res.status(200).json({
        ok: true,
        step: 'apps_script_ok',
        message: 'Vercel can talk to your Apps Script. If onboarding still fails, try a hard refresh or check the browser Network tab for /api/sheets.',
      });
      return;
    }
    if (data && data.error === 'unauthorized') {
      res.status(200).json({
        ok: false,
        step: 'secret_mismatch',
        message:
          'Apps Script rejected the secret. In Google: Project settings → Script properties → API_SECRET must be exactly the same string as Vercel APPS_SCRIPT_SECRET (no extra spaces).',
      });
      return;
    }
    if (data && data.error === 'invalid_response') {
      res.status(200).json({
        ok: false,
        step: 'html_not_json',
        message: 'Google returned a web page instead of JSON. Matching secrets alone does not fix this — the server request is not reaching your script as JSON.',
        hint: data.hint || '',
        httpStatus: data.httpStatus,
        contentType: data.contentType,
        finalHost: data.finalHost,
        tryThis: [
          'In Vercel → Settings → Environment variables: confirm APPS_SCRIPT_URL is the Deploy dialog "Web app" URL (https://script.google.com/macros/s/.../exec). Do not paste the googleusercontent.com/.../echo?... address from the browser address bar.',
          'Same screen: variables must exist for Environment = Production (if you use taxsync-phi.vercel.app).',
          'Apps Script → Deploy → Web app → Who has access = Anyone. New version → Deploy.',
          'If your Google account is a company Workspace, an admin may block "Anyone" web apps — try a personal Google Sheet + script to confirm.',
        ],
      });
      return;
    }
    res.status(200).json({
      ok: false,
      step: 'unexpected_response',
      message: 'Apps Script answered but not with a normal ping. Check Code.gs is deployed.',
      received: data,
    });
  } catch (e) {
    res.status(200).json({
      ok: false,
      step: 'vercel_or_url',
      message: String(e?.message || e),
      tryThis: [
        'APPS_SCRIPT_URL must end with /exec (Deploy → Web app → copy that URL).',
        'Redeploy Vercel after changing environment variables.',
      ],
    });
  }
}
