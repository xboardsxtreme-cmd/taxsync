import { useState, useEffect } from 'react';
import { sheetsAction, setSession } from './lib/sheetsClient';
import { useLang } from './LangContext.jsx';

export default function PinRestaurant({ restaurantId, onAuthed }) {
  const { t } = useLang();
  const [nombre, setNombre] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await sheetsAction('getRestaurantPublic', { id: restaurantId });
        if (!cancelled && data.ok) setNombre(data.nombre || '');
      } catch {
        if (!cancelled) setErr('notFound');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [restaurantId]);

  async function onSubmit(e) {
    e.preventDefault();
    setErr('');
    if (pin.replace(/\D/g, '').length !== 6) return;
    try {
      const data = await sheetsAction('verifyPin', { id: restaurantId, pin: pin.replace(/\D/g, '') });
      if (!data.ok) {
        setErr('wrongPin');
        return;
      }
      setSession({ id: restaurantId, restaurant: data.restaurant, at: Date.now() });
      onAuthed?.(data.restaurant);
    } catch {
      setErr('wrongPin');
    }
  }

  if (loading) {
    return (
      <main style={{ maxWidth: 420, margin: '0 auto', padding: '2rem 1.25rem' }}>
        <p style={{ color: 'var(--color-muted)' }}>{t.restaurant.loading}</p>
      </main>
    );
  }

  if (err === 'notFound') {
    return (
      <main style={{ maxWidth: 420, margin: '0 auto', padding: '2rem 1.25rem' }}>
        <div className="card" style={{ padding: '1.25rem', borderColor: 'var(--color-alert)' }}>
          <p style={{ margin: 0, color: 'var(--color-alert)' }}>{t.restaurant.notFound}</p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 420, margin: '0 auto', padding: '2rem 1.25rem' }}>
      <div className="card" style={{ padding: '1.5rem' }}>
        {nombre ? (
          <h1 className="display" style={{ marginTop: 0, fontSize: '1.35rem' }}>
            {nombre}
          </h1>
        ) : null}
        <h2 className="display" style={{ marginTop: nombre ? 8 : 0, fontSize: '1.15rem', fontWeight: 600 }}>
          {t.restaurant.pinTitle}
        </h2>
        <p style={{ color: 'var(--color-muted)', fontSize: 14, marginTop: 0 }}>{t.restaurant.pinHint}</p>
        <form onSubmit={onSubmit}>
          <label className="visually-hidden" htmlFor="pin">
            PIN
          </label>
          <input
            id="pin"
            name="pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="••••••"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            style={{
              width: '100%',
              letterSpacing: '0.35em',
              fontSize: '1.35rem',
              padding: '14px 16px',
              borderRadius: 10,
              border: '0.5px solid var(--color-border)',
              marginBottom: 12,
            }}
          />
          {err === 'wrongPin' ? (
            <p style={{ color: 'var(--color-alert)', fontSize: 14, marginTop: 0 }}>{t.restaurant.wrongPin}</p>
          ) : null}
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: 10,
              border: 'none',
              background: 'var(--color-accent)',
              color: '#fff',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t.restaurant.submit}
          </button>
        </form>
      </div>
    </main>
  );
}
