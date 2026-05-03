import { Link } from 'react-router-dom';
import { useLang } from './LangContext.jsx';

export default function Dashboard({ restaurantId, restaurant, onSignOut }) {
  const { t } = useLang();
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
