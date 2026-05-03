import { getOAuthProvider, buildAuthorizeUrl, appBaseUrl } from '../lib/oauth-providers.js';
import { signOAuthState } from '../lib/oauth-state.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).end();
    return;
  }

  const base = appBaseUrl() || '';
  const restaurantId = typeof req.query.restaurant_id === 'string' ? req.query.restaurant_id : '';
  const providerId = typeof req.query.provider === 'string' ? req.query.provider : '';

  const fail = (path) => {
    const target = base ? `${base}${path}` : '/';
    res.redirect(302, target);
  };

  if (!restaurantId || !providerId) {
    fail('/?oauth_error=missing_params');
    return;
  }

  const provider = getOAuthProvider(providerId);
  if (!provider) {
    fail(`/restaurant/${encodeURIComponent(restaurantId)}?oauth_error=not_configured&platform=${encodeURIComponent(providerId)}`);
    return;
  }

  let state;
  try {
    state = signOAuthState({ restaurantId, platform: providerId });
  } catch {
    fail(`/restaurant/${encodeURIComponent(restaurantId)}?oauth_error=server_misconfigured`);
    return;
  }

  const url = buildAuthorizeUrl(provider, state);
  res.redirect(302, url);
}
