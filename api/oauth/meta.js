import { getOAuthProvider } from '../lib/oauth-providers.js';

/** Which OAuth providers are configured (no secrets exposed). */
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const ids = ['square', 'ubereats', 'doordash', 'grubhub', 'slice', 'paytronix'];
  const configured = ids.filter((id) => !!getOAuthProvider(id));
  res.status(200).json({ configured });
}
