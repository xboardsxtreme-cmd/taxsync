/**
 * OAuth2 providers. Square is implemented end-to-end.
 * Delivery platforms usually need partner / developer approval — add similar blocks when you have client IDs.
 */

export function appBaseUrl() {
  if (process.env.PUBLIC_APP_URL) return String(process.env.PUBLIC_APP_URL).replace(/\/$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return '';
}

/**
 * @returns {{ id: string, clientId: string, clientSecret: string, redirectUri: string, authorizationEndpoint: string, tokenEndpoint: string, scopes: string[] } | null}
 */
export function getOAuthProvider(providerId) {
  const redirectUri = `${appBaseUrl()}/api/oauth/callback`;
  if (!redirectUri.startsWith('http')) return null;

  if (providerId === 'square') {
    const sandbox = process.env.SQUARE_ENV === 'sandbox';
    const host = sandbox ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';
    const clientId = process.env.SQUARE_APPLICATION_ID;
    const clientSecret = process.env.SQUARE_APPLICATION_SECRET;
    if (!clientId || !clientSecret) return null;
    return {
      id: 'square',
      clientId,
      clientSecret,
      redirectUri,
      authorizationEndpoint: `${host}/oauth2/authorize`,
      tokenEndpoint: `${host}/oauth2/token`,
      scopes: ['MERCHANT_PROFILE_READ', 'PAYMENTS_READ', 'ORDERS_READ'],
    };
  }

  return null;
}

export function buildAuthorizeUrl(provider, state) {
  const u = new URL(provider.authorizationEndpoint);
  u.searchParams.set('client_id', provider.clientId);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('scope', provider.scopes.join(' '));
  u.searchParams.set('session', 'false');
  u.searchParams.set('state', state);
  u.searchParams.set('redirect_uri', provider.redirectUri);
  return u.toString();
}

export async function exchangeAuthorizationCode(provider, code) {
  const body = {
    client_id: provider.clientId,
    client_secret: provider.clientSecret,
    code,
    grant_type: 'authorization_code',
    redirect_uri: provider.redirectUri,
  };
  const res = await fetch(provider.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Square-Version': '2024-10-17',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `token_exchange_${res.status}`);
    err.details = data;
    throw err;
  }
  return data;
}
