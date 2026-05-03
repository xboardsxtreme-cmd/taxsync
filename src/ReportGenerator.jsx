import { Link, useParams } from 'react-router-dom';
import { useLang } from './LangContext.jsx';

export default function ReportGenerator() {
  const { id } = useParams();
  const { t } = useLang();
  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '1.25rem' }}>
      <div className="card" style={{ padding: '1.25rem' }}>
        <h1 className="display" style={{ marginTop: 0 }}>
          {t.reportGenerator.title}
        </h1>
        <p style={{ color: 'var(--color-muted)' }}>{t.reportGenerator.stub}</p>
        <Link to={`/restaurant/${id}`}>{t.restaurant.dashboard}</Link>
      </div>
    </main>
  );
}
