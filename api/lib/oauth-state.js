import crypto from 'crypto';

function secret() {
  return process.env.OAUTH_STATE_SECRET || process.env.APPS_SCRIPT_SECRET || '';
}

/**
 * @param {{ restaurantId: string, platform: string, exp?: number }} data
 */
export function signOAuthState(data) {
  const s = secret();
  if (!s) throw new Error('Missing OAUTH_STATE_SECRET or APPS_SCRIPT_SECRET');
  const payload = Buffer.from(
    JSON.stringify({
      restaurantId: data.restaurantId,
      platform: data.platform,
      exp: data.exp ?? Date.now() + 15 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', s).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyOAuthState(token) {
  const s = secret();
  if (!s || !token || typeof token !== 'string') return null;
  const dot = token.lastIndexOf('.');
  if (dot < 1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', s).update(payload).digest('hex');
  try {
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expected, 'utf8'))) {
      return null;
    }
  } catch {
    return null;
  }
  let obj;
  try {
    obj = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!obj.restaurantId || !obj.platform || !obj.exp) return null;
  if (Date.now() > obj.exp) return null;
  return obj;
}
