import { useState } from 'react';
import { Routes, Route, Link, Outlet } from 'react-router-dom';
import { LangProvider, useLang } from './LangContext.jsx';
import { getAdminSession, clearAdminSession } from './lib/sheetsClient';
import Onboarding from './Onboarding.jsx';
import RestaurantLayout from './RestaurantLayout.jsx';
import RestaurantDashboardOutlet from './RestaurantDashboardOutlet.jsx';
import RateVerifier from './RateVerifier.jsx';
import Reconciler from './Reconciler.jsx';
import ReportGenerator from './ReportGenerator.jsx';
import WeeklyAlert from './WeeklyAlert.jsx';
import AdminView from './AdminView.jsx';

function Shell() {
  const { lang, setLang, t } = useLang();
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 1.25rem',
          borderBottom: '0.5px solid var(--color-border)',
          background: 'var(--color-surface)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <span className="display" style={{ fontSize: '1.15rem', color: 'var(--color-accent)' }}>
            {t.brand}
          </span>
        </Link>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Link to="/onboarding">{t.nav.onboarding}</Link>
          <Link to="/admin" style={{ color: 'var(--color-admin)', fontWeight: 600 }}>
            {t.nav.admin}
          </Link>
          <span style={{ color: 'var(--color-border)', userSelect: 'none' }} aria-hidden>
            |
          </span>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--color-muted)' }}>
            <span className="visually-hidden">{t.nav.lang}</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              style={{
                border: '0.5px solid var(--color-border)',
                borderRadius: 8,
                padding: '6px 8px',
                background: 'var(--color-bg)',
              }}
            >
              <option value="en">EN</option>
              <option value="es">ES</option>
            </select>
          </label>
        </nav>
      </header>
      <div style={{ flex: 1 }}>
        <Outlet />
      </div>
      <footer style={{ padding: '1rem 1.25rem', fontSize: 13, color: 'var(--color-muted)', borderTop: '0.5px solid var(--color-border)' }}>
        {t.footer}
      </footer>
    </div>
  );
}

function Home() {
  const { t } = useLang();
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '1.5rem 1.25rem 2rem' }}>
      <p style={{ color: 'var(--color-accent)', fontWeight: 600, marginTop: 0, fontSize: 15 }}>{t.tagline}</p>
      <h1 className="display" style={{ fontSize: 'clamp(1.6rem, 5vw, 2rem)', lineHeight: 1.2, marginBottom: 12 }}>
        {t.home.title}
      </h1>
      <p style={{ color: 'var(--color-muted)', fontSize: '1.02rem', marginBottom: 16 }}>{t.home.body}</p>
      {t.home.bodyCadence ? (
        <p style={{ color: 'var(--color-muted)', fontSize: '1.02rem', marginBottom: 24 }}>{t.home.bodyCadence}</p>
      ) : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 320 }}>
        <Link
          to="/onboarding"
          className="card"
          style={{
            padding: '14px 18px',
            textAlign: 'center',
            fontWeight: 600,
            background: 'var(--color-accent)',
            color: '#fff',
            textDecoration: 'none',
            borderColor: 'transparent',
          }}
        >
          {t.home.ctaOnboard}
        </Link>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--color-muted)' }}>
          <strong>{t.home.ctaLogin}.</strong> {t.home.ctaLoginHint}
        </p>
      </div>
    </main>
  );
}

function AdminPage() {
  const [rev, setRev] = useState(0);
  const authed = !!getAdminSession()?.adminPassword;
  return (
    <AdminView
      key={rev}
      authed={authed}
      onLogin={() => setRev((n) => n + 1)}
      onSignOut={() => {
        clearAdminSession();
        setRev((n) => n + 1);
      }}
    />
  );
}

export default function App() {
  return (
    <LangProvider>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/restaurant/:id" element={<RestaurantLayout />}>
            <Route index element={<RestaurantDashboardOutlet />} />
            <Route path="rates" element={<RateVerifier />} />
            <Route path="reconcile" element={<Reconciler />} />
            <Route path="reports" element={<ReportGenerator />} />
            <Route path="weekly" element={<WeeklyAlert />} />
          </Route>
        </Route>
      </Routes>
    </LangProvider>
  );
}
