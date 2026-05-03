/**
 * Vercel Cron: Mondays 15:00 UTC (~8am Pacific during PDT).
 * Set CRON_SECRET in Vercel; Vercel sends Authorization: Bearer <CRON_SECRET>.
 */

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const secret = process.env.CRON_SECRET;
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : req.query?.secret;

  if (!secret || token !== secret) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const url = process.env.APPS_SCRIPT_URL;
  const scriptSecret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !scriptSecret) {
    res.status(200).json({
      ok: true,
      skipped: true,
      reason: 'APPS_SCRIPT_URL or APPS_SCRIPT_SECRET not set',
    });
    return;
  }

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: scriptSecret,
        action: 'cronWeeklyAlerts',
        payload: { triggeredAt: new Date().toISOString() },
      }),
    });
    const text = await r.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 500) };
    }
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, data });
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
}
