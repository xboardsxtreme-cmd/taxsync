import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from './LangContext.jsx';
import { parsePlataformas } from './lib/parsePlataformas.js';
import { PLATFORM_OPTIONS, POS_OPTIONS } from './onboardingConfig.js';
import { sheetsAction, getSession, setSession } from './lib/sheetsClient.js';

function oauthStartUrl(providerId, restaurantId) {
  const q = new URLSearchParams({ provider: providerId, restaurant_id: restaurantId });
  return `/api/oauth/start?${q.toString()}`;
}

export default function Dashboard({ restaurantId, restaurant, onSignOut }) {
  const { t } = useLang();
  const [searchParams, setSearchParams] = useSearchParams();
  const [oauthBanner, setOauthBanner] = useState(null);
  const [configuredProviders, setConfiguredProviders] = useState([]);

  const pa = useMemo(() => parsePlataformas(restaurant?.plataformas_activas), [restaurant?.plataformas_activas]);

  useEffect(() => {
    const err = searchParams.get('oauth_error');
    const ok = searchParams.get('oauth_connected');
    if (err) {
      setOauthBanner({ type: 'error', msg: `${t.dashboard.oauthFailed}: ${err}` });
      setSearchParams({}, { replace: true });
    } else if (ok) {
      const label =
        ok === 'square'
          ? t.onboarding.posSquare
          : ok === 'spoton'
            ? t.onboarding.posSpotOn
            : t.onboarding[PLATFORM_OPTIONS.find((p) => p.id === ok)?.labelKey] || ok;
      setOauthBanner({ type: 'ok', msg: t.dashboard.oauthSuccess.replace('{platform}', label) });
      setSearchParams({}, { replace: true });
      (async () => {
        try {
          const data = await sheetsAction('getRestaurant', { id: restaurantId });
          if (data.ok && data.restaurant) {
            const s = getSession();
            if (s && s.id === restaurantId) {
              setSession({ ...s, restaurant: data.restaurant, at: Date.now() });
            }
          }
        } catch {
          /* ignore */
        }
      })();
    }
  }, [searchParams, setSearchParams, t, restaurantId]);

  useEffect(() => {
    fetch('/api/oauth/meta')
      .then((r) => r.json())
      .then((d) => setConfiguredProviders(Array.isArray(d.configured) ? d.configured : []))
      .catch(() => setConfiguredProviders([]));
  }, []);

  const posLabel = (id) => {
    const key = POS_OPTIONS.find((p) => p.id === id)?.labelKey;
    if (key) return t.onboarding[key];
    if (id === 'square') return t.onboarding.posSquare;
    return id;
  };
  const platLabel = (id) => t.onboarding[PLATFORM_OPTIONS.find((p) => p.id === id)?.labelKey] || id;

  const showSquareOAuth = pa.pos?.id === 'square' && pa.pos?.connection === 'api';

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '1.25rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 className="display" style={{ margin: 0, fontSize: '1.5rem' }}>
            {restaurant?.nombre || t.dashboard.title}
          </h1>
          <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: 14 }}>{restaurantId}</p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          style={{
            border: '0.5px solid var(--color-border)',
            background: 'var(--color-surface)',
            borderRadius: 10,
            padding: '10px 14px',
            cursor: 'pointer',
          }}
        >
          {t.restaurant.signOut}
        </button>
      </header>

      {oauthBanner ? (
        <div
          className="card"
          style={{
            padding: '12px 14px',
            marginBottom: 16,
            borderColor: oauthBanner.type === 'error' ? 'var(--color-alert)' : 'var(--color-accent)',
            background: oauthBanner.type === 'error' ? 'var(--color-alert-soft)' : 'var(--color-accent-soft)',
          }}
        >
          <p style={{ margin: 0, fontSize: 14 }}>{oauthBanner.msg}</p>
        </div>
      ) : null}

      <div className="card" style={{ padding: '1.25rem', marginBottom: 16 }}>
        <h2 className="display" style={{ marginTop: 0, fontSize: '1.1rem' }}>
          {t.dashboard.oauthTitle}
        </h2>
        <p style={{ color: 'var(--color-muted)', marginTop: 0, fontSize: 14 }}>{t.dashboard.oauthIntro}</p>

        {showSquareOAuth ? (
          <div style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '0.5px solid var(--color-border)' }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{posLabel('square')}</div>
            {pa.pos.oauth_connected || pa.pos.connection_status === 'connected' ? (
              <span style={{ color: 'var(--color-accent)', fontSize: 14 }}>{t.dashboard.oauthConnected}</span>
            ) : configuredProviders.includes('square') ? (
              <a href={oauthStartUrl('square', restaurantId)} style={{ fontWeight: 600 }}>
                {t.dashboard.connectSquare}
              </a>
            ) : (
              <span style={{ color: 'var(--color-muted)', fontSize: 14 }}>{t.dashboard.oauthSquareDisabled}</span>
            )}
          </div>
        ) : null}

        {pa.platforms.length ? (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {pa.platforms.map((row) => {
              const id = row.id;
              const oauth = row.connection === 'oauth';
              const connected = row.oauth_connected || row.connection_status === 'connected';
              return (
                <li
                  key={id}
                  style={{
                    padding: '10px 0',
                    borderBottom: '0.5px solid var(--color-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{platLabel(id)}</span>
                  {!oauth ? (
                    <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>{t.dashboard.oauthPdfPath}</span>
                  ) : connected ? (
                    <span style={{ color: 'var(--color-accent)', fontSize: 14 }}>{t.dashboard.oauthConnected}</span>
                  ) : configuredProviders.includes(id) ? (
                    <a href={oauthStartUrl(id, restaurantId)} style={{ fontWeight: 600, fontSize: 14 }}>
                      {t.dashboard.connectProvider.replace('{name}', platLabel(id))}
                    </a>
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>{t.dashboard.oauthProviderDisabled}</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>{t.dashboard.oauthNoPlatforms}</p>
        )}
      </div>

      <div className="card" style={{ padding: '1.25rem' }}>
        <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>{t.dashboard.stub}</p>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link to={`/restaurant/${restaurantId}/rates`}>{t.rateVerifier.title}</Link>
          <Link to={`/restaurant/${restaurantId}/reconcile`}>{t.reconciler.title}</Link>
          <Link to={`/restaurant/${restaurantId}/reports`}>{t.reportGenerator.title}</Link>
          <Link to={`/restaurant/${restaurantId}/weekly`}>{t.weeklyAlert.title}</Link>
        </nav>
      </div>
    </main>
  );
}
