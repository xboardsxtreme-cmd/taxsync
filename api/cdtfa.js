/**
 * Server-side proxy for CDTFA public tax rate API (no API key).
 * https://services.maps.cdtfa.ca.gov/api/taxrate/GetRateByAddress
 */

function buildCdtfaUrl(query) {
  const base = 'https://services.maps.cdtfa.ca.gov/api/taxrate/GetRateByAddress';
  const params = new URLSearchParams();
  if (query.address) params.set('address', query.address);
  if (query.city) params.set('city', query.city);
  if (query.zip) params.set('zip', query.zip);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { address = '', city = '', zip = '' } = req.query || {};
  if (!zip && !city) {
    res.status(400).json({ error: 'Provide at least city or zip' });
    return;
  }

  try {
    const url = buildCdtfaUrl({ address, city, zip });
    const upstream = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    const text = await upstream.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      res.status(502).json({ error: 'Invalid JSON from CDTFA', body: text.slice(0, 500) });
      return;
    }
    res.status(upstream.status).json(json);
  } catch (e) {
    res.status(502).json({ error: 'CDTFA request failed', message: String(e?.message || e) });
  }
}
