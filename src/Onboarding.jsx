import { Link } from 'react-router-dom';
import { useLang } from './LangContext.jsx';

export default function Onboarding() {
  const { t } = useLang();
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '1.25rem' }}>
      <div className="card" style={{ padding: '1.25rem' }}>
        <h1 className="display" style={{ marginTop: 0 }}>
          {t.onboarding.title}
        </h1>
        <p style={{ color: 'var(--color-muted)' }}>{t.onboarding.stub}</p>
        <Link to="/">{t.nav.home}</Link>
      </div>
    </main>
  );
}
