import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sheetsAction, getAdminSession, clearAdminSession, setAdminSession } from './lib/sheetsClient';
import { useLang } from './LangContext.jsx';

export default function AdminView({ authed, onLogin, onSignOut }) {
  const { t } = useLang();
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authed) return;
    const s = getAdminSession();
    if (!s?.adminPassword) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await sheetsAction('listRestaurants', { adminPassword: s.adminPassword });
        if (!cancelled && data.ok) setRows(data.restaurants || []);
      } catch {
        if (!cancelled) setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authed]);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      const r = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok) {
        setErr('bad');
        return;
      }
      setAdminSession(password);
      setPassword('');
      onLogin?.();
    } catch {
      setErr('bad');
    }
  }

  if (!authed) {
    return (
      <main style={{ maxWidth: 440, margin: '0 auto', padding: '2rem 1.25rem' }}>
        <div className="card" style={{ padding: '1.5rem', borderColor: 'rgba(30, 58, 95, 0.25)' }}>
          <h1 className="display" style={{ marginTop: 0, color: 'var(--color-admin)' }}>
            {t.admin.title}
          </h1>
          <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>{t.admin.subtitle}</p>
          <form onSubmit={submit}>
            <label htmlFor="admin-pw" style={{ display: 'block', fontSize: 14, marginBottom: 6 }}>
              {t.admin.password}
            </label>
            <input
              id="admin-pw"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: 10,
                border: '0.5px solid var(--color-border)',
                marginBottom: 12,
              }}
            />
            {err ? <p style={{ color: 'var(--color-alert)', fontSize: 14 }}>{t.admin.badPassword}</p> : null}
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: 10,
                border: 'none',
                background: 'var(--color-admin)',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t.admin.enter}
            </button>
          </form>
          <p style={{ marginTop: 16, marginBottom: 0 }}>
            <Link to="/">{t.nav.home}</Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '1.25rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 className="display" style={{ margin: 0, color: 'var(--color-admin)' }}>
            {t.admin.title}
          </h1>
          <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: 14 }}>{t.admin.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            clearAdminSession();
            onSignOut();
          }}
          style={{
            border: '0.5px solid var(--color-border)',
            background: 'var(--color-surface)',
            borderRadius: 10,
            padding: '10px 14px',
            cursor: 'pointer',
          }}
        >
          {t.admin.signOut}
        </button>
      </header>
      <div className="card" style={{ padding: 0, overflow: 'auto' }}>
        {loading ? (
          <p style={{ padding: '1rem 1.25rem', color: 'var(--color-muted)' }}>{t.admin.loading}</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '0.5px solid var(--color-border)' }}>
                <th style={{ padding: '12px 14px' }}>ID</th>
                <th style={{ padding: '12px 14px' }}>Nombre</th>
                <th style={{ padding: '12px 14px' }}>Ciudad</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
                <th style={{ padding: '12px 14px' }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '0.5px solid var(--color-border)' }}>
                  <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12 }}>{r.id}</td>
                  <td style={{ padding: '10px 14px' }}>{r.nombre}</td>
                  <td style={{ padding: '10px 14px' }}>{r.ciudad}</td>
                  <td style={{ padding: '10px 14px' }}>{r.status}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <Link to={`/restaurant/${r.id}`}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
