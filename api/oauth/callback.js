import { verifyOAuthState } from '../lib/oauth-state.js';
import { getOAuthProvider, exchangeAuthorizationCode, appBaseUrl } from '../lib/oauth-providers.js';
import { callAppsScript } from '../lib/apps-script.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).end();
    return;
  }

  const base = appBaseUrl() || '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const stateRaw = typeof req.query.state === 'string' ? req.query.state : '';
  const oauthErr = req.query.error ? String(req.query.error) : '';

  const go = (path) => {
    res.redirect(302, base ? `${base}${path}` : '/');
  };

  if (oauthErr) {
    go(`/?oauth_error=${encodeURIComponent(oauthErr)}`);
    return;
  }

  const st = verifyOAuthState(stateRaw);
  if (!st || !code) {
    go('/?oauth_error=invalid_state');
    return;
  }

  const provider = getOAuthProvider(st.platform);
  if (!provider) {
    go(`/restaurant/${encodeURIComponent(st.restaurantId)}?oauth_error=provider`);
    return;
  }

  try {
    const token = await exchangeAuthorizationCode(provider, code);
    const expiresAt =
      token.expires_at ||
      (typeof token.expires_in === 'number'
        ? new Date(Date.now() + token.expires_in * 1000).toISOString()
        : '');
    const saved = await callAppsScript('upsertOAuthToken', {
      restaurant_id: st.restaurantId,
      platform_id: st.platform,
      access_token: token.access_token || '',
      refresh_token: token.refresh_token || '',
      expires_at: expiresAt,
      merchant_id: token.merchant_id || '',
    });
    if (saved && saved.ok === false) {
      go(
        `/restaurant/${encodeURIComponent(st.restaurantId)}?oauth_error=${encodeURIComponent(saved.error || 'save_failed')}`
      );
      return;
    }
  } catch (e) {
    go(
      `/restaurant/${encodeURIComponent(st.restaurantId)}?oauth_error=${encodeURIComponent(String(e?.message || e))}`
    );
    return;
  }

  go(`/restaurant/${encodeURIComponent(st.restaurantId)}?oauth_connected=${encodeURIComponent(st.platform)}`);
}
