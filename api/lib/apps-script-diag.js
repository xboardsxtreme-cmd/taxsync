/**
 * Shared Vercel → Apps Script connectivity check (used by GET /api/sheets?diag=1 and /api/health).
 */

import { callAppsScript } from './apps-script.js';

export async function diagnoseAppsScriptConnection() {
  const url = (process.env.APPS_SCRIPT_URL || '').trim();
  const secret = (process.env.APPS_SCRIPT_SECRET || '').trim();
  if (!url || !secret) {
    return {
      ok: false,
      step: 'vercel_env',
      message: 'Missing APPS_SCRIPT_URL or APPS_SCRIPT_SECRET in Vercel. Add both, then Redeploy.',
    };
  }

  try {
    const data = await callAppsScript('ping', {});
    if (data && data.pong === true && data.ok === true) {
      return {
        ok: true,
        step: 'apps_script_ok',
        message:
          'Vercel can talk to your Apps Script. If onboarding still fails, hard-refresh the app or check the Network tab for POST /api/sheets.',
      };
    }
    if (data && data.error === 'unauthorized') {
      return {
        ok: false,
        step: 'secret_mismatch',
        message:
          'Apps Script rejected the secret. In Google: Project settings → Script properties → API_SECRET must be exactly the same string as Vercel APPS_SCRIPT_SECRET (no extra spaces).',
      };
    }
    if (data && data.error === 'invalid_response') {
      return {
        ok: false,
        step: 'html_not_json',
        message:
          'Google returned a web page instead of JSON. Matching secrets alone does not fix this — the server POST is not getting JSON back.',
        hint: data.hint || '',
        httpStatus: data.httpStatus,
        contentType: data.contentType,
        finalHost: data.finalHost,
        tryThis: [
          'Vercel → APPS_SCRIPT_URL = Deploy dialog “Web app” URL (https://script.google.com/macros/s/.../exec). Not the googleusercontent.com/.../echo?... browser bar URL.',
          'Env vars must be set for Production if you use your production .vercel.app domain.',
          'Apps Script → Web app → Who has access = Anyone → new version → Deploy.',
          'Company Google Workspace may block anonymous web apps — test with a personal Google account if needed.',
        ],
      };
    }
    return {
      ok: false,
      step: 'unexpected_response',
      message: 'Apps Script answered but not with a normal ping. Check Code.gs is deployed.',
      received: data,
    };
  } catch (e) {
    return {
      ok: false,
      step: 'vercel_or_url',
      message: String(e?.message || e),
      tryThis: [
        'APPS_SCRIPT_URL must end with /exec (Deploy → Web app → copy that URL).',
        'Redeploy Vercel after changing environment variables.',
      ],
    };
  }
}
