import { useState, useMemo, useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLang } from './LangContext.jsx';
import { sheetsAction } from './lib/sheetsClient.js';
import {
  BUSINESS_TYPES,
  posChoicesForBusiness,
  platformChoicesForBusiness,
  POS_OPTIONS,
  PLATFORM_OPTIONS,
} from './onboardingConfig.js';

const btnPrimary = {
  padding: '12px 18px',
  borderRadius: 10,
  border: 'none',
  background: 'var(--color-accent)',
  color: '#fff',
  fontWeight: 600,
  cursor: 'pointer',
  width: '100%',
};
const btnSecondary = {
  ...btnPrimary,
  background: 'var(--color-surface)',
  color: 'var(--color-text)',
  border: '0.5px solid var(--color-border)',
};
const field = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: 10,
  border: '0.5px solid var(--color-border)',
  marginBottom: 12,
};

function StepDots({ step, t }) {
  if (step > 4) return null;
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 20, justifyContent: 'center' }} aria-hidden>
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            background: n === step ? 'var(--color-accent)' : n < step ? 'var(--color-accent-soft)' : 'var(--color-border)',
          }}
          title={`${t.onboarding.step} ${n}`}
        />
      ))}
    </div>
  );
}

export default function Onboarding() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdId, setCreatedId] = useState(null);
  const [oauthConfigured, setOauthConfigured] = useState([]);

  const [businessType, setBusinessType] = useState('restaurant');
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [zip, setZip] = useState('');
  const [estado, setEstado] = useState('CA');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [prepaymentRequired, setPrepaymentRequired] = useState(null);

  const [posId, setPosId] = useState('');
  const [posConnection, setPosConnection] = useState('api');

  const [platformRows, setPlatformRows] = useState([]);
  const [platformStatus, setPlatformStatus] = useState({});

  const posChoices = useMemo(() => posChoicesForBusiness(businessType), [businessType]);
  const platformChoices = useMemo(() => platformChoicesForBusiness(businessType), [businessType]);

  useEffect(() => {
    const allowed = new Set(posChoices.map((p) => p.id));
    if (posId && !allowed.has(posId)) setPosId('');
  }, [businessType, posChoices, posId]);

  useEffect(() => {
    const allowed = new Set(platformChoices.map((p) => p.id));
    setPlatformRows((rows) => rows.filter((r) => allowed.has(r.id)));
  }, [businessType, platformChoices]);

  useEffect(() => {
    if (!createdId) return;
    fetch('/api/oauth/meta')
      .then((r) => r.json())
      .then((d) => setOauthConfigured(Array.isArray(d.configured) ? d.configured : []))
      .catch(() => setOauthConfigured([]));
  }, [createdId]);

  const label = useCallback((key) => t.onboarding[key] || key, [t]);

  function togglePlatform(id) {
    setPlatformRows((rows) => {
      const has = rows.some((r) => r.id === id);
      if (has) return rows.filter((r) => r.id !== id);
      return [...rows, { id, connection: 'oauth' }];
    });
  }

  function setPlatformConnection(id, connection) {
    setPlatformRows((rows) => rows.map((r) => (r.id === id ? { ...r, connection } : r)));
  }

  function initStep4Statuses() {
    const next = {};
    platformRows.forEach((row) => {
      next[row.id] = row.connection === 'pdf' ? 'pdf_required' : 'pending';
    });
    setPlatformStatus(next);
  }

  function setStatus(id, value) {
    setPlatformStatus((s) => ({ ...s, [id]: value }));
  }

  function validateStep1() {
    if (!nombre.trim()) return t.onboarding.errNombre;
    if (!direccion.trim() || !ciudad.trim() || !zip.trim()) return t.onboarding.errAddress;
    if (!telefono.trim()) return t.onboarding.errTelefono;
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return t.onboarding.errEmail;
    if (pin.replace(/\D/g, '').length !== 6) return t.onboarding.errPin;
    if (prepaymentRequired === null) return t.onboarding.errPrepayment;
    return null;
  }

  async function handleSubmit() {
    setSubmitError('');
    const posMeta = POS_OPTIONS.find((p) => p.id === posId);
    const posLabel = posMeta ? label(posMeta.labelKey) : posId;
    const plataformas_activas = {
      business_type: businessType,
      pos: { id: posId, connection: posConnection },
      platforms: platformRows.map((row) => {
        const def = PLATFORM_OPTIONS.find((p) => p.id === row.id);
        return {
          id: row.id,
          connection: row.connection,
          cdtfaDirectRemit: def?.cdtfaDirectRemit ?? false,
          connection_status: platformStatus[row.id] || (row.connection === 'pdf' ? 'pdf_required' : 'pending'),
        };
      }),
      onboarding_completed_at: new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      const res = await sheetsAction('createRestaurant', {
        nombre: nombre.trim(),
        direccion: direccion.trim(),
        ciudad: ciudad.trim(),
        zip: zip.trim(),
        estado: estado.trim() || 'CA',
        telefono: telefono.trim(),
        email: email.trim(),
        pin: pin.replace(/\D/g, ''),
        prepayment_required: prepaymentRequired === true,
        pos: posLabel,
        plataformas_activas,
      });
      if (!res.id || res.ok === false) {
        setSubmitError(res.error || t.onboarding.errSave);
        return;
      }
      setCreatedId(res.id);
      setStep(5);
    } catch (e) {
      setSubmitError(e?.data?.error || e?.message || t.onboarding.errSave);
    } finally {
      setSubmitting(false);
    }
  }

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: '1rem 1.25rem 2.5rem' }}>
      <div className="card" style={{ padding: '1.25rem' }}>
        <h1 className="display" style={{ marginTop: 0, fontSize: '1.35rem' }}>
          {t.onboarding.title}
        </h1>
        {step >= 1 && step <= 4 ? <StepDots step={step} t={t} /> : null}

        {step === 1 && (
          <>
            <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>{t.onboarding.step1Intro}</p>
            <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldNombre}</label>
            <input style={field} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="organization" />

            <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldBusinessType}</label>
            <select style={field} value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
              {BUSINESS_TYPES.map((b) => (
                <option key={b.id} value={b.id}>
                  {label(b.labelKey)}
                </option>
              ))}
            </select>

            <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldDireccion}</label>
            <input style={field} value={direccion} onChange={(e) => setDireccion(e.target.value)} autoComplete="street-address" />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px', gap: 10 }}>
              <div>
                <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldCiudad}</label>
                <input style={{ ...field, marginBottom: 0 }} value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldZip}</label>
                <input style={{ ...field, marginBottom: 0 }} value={zip} onChange={(e) => setZip(e.target.value)} inputMode="numeric" />
              </div>
            </div>
            <label style={{ fontSize: 14, fontWeight: 600, display: 'block', marginTop: 12 }}>{t.onboarding.fieldEstado}</label>
            <input style={field} value={estado} onChange={(e) => setEstado(e.target.value)} maxLength={2} />

            <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldTelefono}</label>
            <input style={field} value={telefono} onChange={(e) => setTelefono(e.target.value)} type="tel" autoComplete="tel" />

            <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldEmail}</label>
            <input style={field} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" />

            <label style={{ fontSize: 14, fontWeight: 600 }}>{t.onboarding.fieldPin}</label>
            <input
              style={{ ...field, letterSpacing: '0.25em' }}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              maxLength={6}
              autoComplete="new-password"
            />

            <fieldset style={{ border: '0.5px solid var(--color-border)', borderRadius: 10, padding: '12px 14px', margin: '0 0 16px' }}>
              <legend style={{ fontSize: 14, fontWeight: 600, padding: '0 6px' }}>{t.onboarding.fieldPrepayment}</legend>
              <label style={{ display: 'flex', gap: 8, marginBottom: 8, cursor: 'pointer' }}>
                <input type="radio" name="prep" checked={prepaymentRequired === true} onChange={() => setPrepaymentRequired(true)} />
                {t.onboarding.prepaymentYes}
              </label>
              <label style={{ display: 'flex', gap: 8, cursor: 'pointer' }}>
                <input type="radio" name="prep" checked={prepaymentRequired === false} onChange={() => setPrepaymentRequired(false)} />
                {t.onboarding.prepaymentNo}
              </label>
            </fieldset>

            <button
              type="button"
              style={btnPrimary}
              onClick={() => {
                const err = validateStep1();
                if (err) {
                  setSubmitError(err);
                  return;
                }
                setSubmitError('');
                setStep(2);
              }}
            >
              {t.onboarding.next}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>{t.onboarding.step2Intro}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {posChoices.map((p) => (
                <label
                  key={p.id}
                  className="card"
                  style={{
                    padding: '12px 14px',
                    cursor: 'pointer',
                    borderColor: posId === p.id ? 'var(--color-accent)' : undefined,
                    background: posId === p.id ? 'var(--color-accent-soft)' : undefined,
                  }}
                >
                  <input type="radio" name="pos" checked={posId === p.id} onChange={() => setPosId(p.id)} style={{ marginRight: 10 }} />
                  {label(p.labelKey)}
                </label>
              ))}
            </div>
            <p style={{ fontSize: 14, fontWeight: 600, marginTop: 16 }}>{t.onboarding.posConnectionLabel}</p>
            <label style={{ display: 'flex', gap: 8, marginBottom: 8, cursor: 'pointer' }}>
              <input type="radio" name="posc" checked={posConnection === 'api'} onChange={() => setPosConnection('api')} />
              {t.onboarding.connectionApi}
            </label>
            <label style={{ display: 'flex', gap: 8, marginBottom: 16, cursor: 'pointer' }}>
              <input type="radio" name="posc" checked={posConnection === 'pdf'} onChange={() => setPosConnection('pdf')} />
              {t.onboarding.connectionPdf}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" style={btnSecondary} onClick={() => setStep(1)}>
                {t.onboarding.back}
              </button>
              <button
                type="button"
                style={btnPrimary}
                onClick={() => {
                  if (!posId) {
                    setSubmitError(t.onboarding.errPos);
                    return;
                  }
                  setSubmitError('');
                  setStep(3);
                }}
              >
                {t.onboarding.next}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>{t.onboarding.step3Intro}</p>
            <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>{t.onboarding.step3RemitLegend}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {platformChoices.map((plat) => {
                const row = platformRows.find((r) => r.id === plat.id);
                const checked = !!row;
                return (
                  <div key={plat.id} className="card" style={{ padding: '12px 14px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600 }}>
                      <input type="checkbox" checked={checked} onChange={() => togglePlatform(plat.id)} />
                      {label(plat.labelKey)}
                      <span
                        style={{
                          marginLeft: 'auto',
                          fontSize: 12,
                          fontWeight: 600,
                          color: plat.cdtfaDirectRemit ? 'var(--color-accent)' : 'var(--color-alert)',
                        }}
                      >
                        {plat.cdtfaDirectRemit ? t.onboarding.remitYes : t.onboarding.remitNo}
                      </span>
                    </label>
                    {checked && (
                      <div style={{ marginTop: 12, paddingLeft: 28, fontSize: 14 }}>
                        <span style={{ display: 'block', marginBottom: 6 }}>{t.onboarding.platformConnectionLabel}</span>
                        <label style={{ display: 'flex', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
                          <input
                            type="radio"
                            checked={row.connection === 'oauth'}
                            onChange={() => setPlatformConnection(plat.id, 'oauth')}
                          />
                          {t.onboarding.connectionOAuth}
                        </label>
                        <label style={{ display: 'flex', gap: 8, cursor: 'pointer' }}>
                          <input type="radio" checked={row.connection === 'pdf'} onChange={() => setPlatformConnection(plat.id, 'pdf')} />
                          {t.onboarding.connectionPdf}
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
              <button type="button" style={btnSecondary} onClick={() => setStep(2)}>
                {t.onboarding.back}
              </button>
              <button
                type="button"
                style={btnPrimary}
                onClick={() => {
                  setSubmitError('');
                  initStep4Statuses();
                  setStep(4);
                }}
              >
                {t.onboarding.next}
              </button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>{t.onboarding.step4Intro}</p>
            {platformRows.length === 0 ? (
              <p style={{ color: 'var(--color-muted)' }}>{t.onboarding.step4NoPlatforms}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {platformRows.map((row) => {
                  const plat = PLATFORM_OPTIONS.find((p) => p.id === row.id);
                  const st = platformStatus[row.id] || 'pending';
                  return (
                    <div key={row.id} className="card" style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 600, marginBottom: 8 }}>{plat ? label(plat.labelKey) : row.id}</div>
                      <div style={{ fontSize: 13, marginBottom: 10, color: 'var(--color-muted)' }}>{t.onboarding.statusLabel}: {label(`status_${st}`)}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <button
                          type="button"
                          style={{ ...btnSecondary, width: 'auto', padding: '8px 12px', fontSize: 14 }}
                          onClick={() => setStatus(row.id, 'connected')}
                        >
                          {t.onboarding.btnConnect}
                        </button>
                        <button
                          type="button"
                          style={{ ...btnSecondary, width: 'auto', padding: '8px 12px', fontSize: 14 }}
                          onClick={() => setStatus(row.id, 'pdf_required')}
                        >
                          {t.onboarding.btnUploadPdf}
                        </button>
                        <button
                          type="button"
                          style={{ ...btnSecondary, width: 'auto', padding: '8px 12px', fontSize: 14 }}
                          onClick={() => setStatus(row.id, 'pdf_done')}
                        >
                          {t.onboarding.btnPdfDone}
                        </button>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 0, marginTop: 8 }}>{t.onboarding.oauthNote}</p>
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
              <button type="button" style={btnSecondary} onClick={() => setStep(3)}>
                {t.onboarding.back}
              </button>
              <button type="button" style={btnPrimary} onClick={() => setStep(5)} disabled={submitting}>
                {t.onboarding.review}
              </button>
            </div>
          </>
        )}

        {step === 5 && !createdId && (
          <>
            <h2 className="display" style={{ fontSize: '1.15rem', marginTop: 0 }}>{t.onboarding.reviewTitle}</h2>
            <ul style={{ paddingLeft: '1.1rem', color: 'var(--color-muted)', fontSize: 14, lineHeight: 1.6 }}>
              <li>
                <strong>{t.onboarding.fieldNombre}:</strong> {nombre}
              </li>
              <li>
                <strong>{t.onboarding.fieldBusinessType}:</strong>{' '}
                {label(BUSINESS_TYPES.find((b) => b.id === businessType)?.labelKey || 'bizOther')}
              </li>
              <li>
                {ciudad}, {estado} {zip} — {direccion}
              </li>
              <li>
                <strong>{t.onboarding.fieldEmail}:</strong> {email}
              </li>
              <li>
                <strong>{t.onboarding.fieldPrepayment}:</strong>{' '}
                {prepaymentRequired ? t.onboarding.prepaymentYes : t.onboarding.prepaymentNo}
              </li>
              <li>
                <strong>{t.onboarding.summaryPos}:</strong>{' '}
                {posId ? label(POS_OPTIONS.find((p) => p.id === posId)?.labelKey || 'posOther') : '—'} (
                {posConnection === 'api' ? t.onboarding.connectionApi : t.onboarding.connectionPdf})
              </li>
              <li>
                <strong>{t.onboarding.summaryPlatforms}:</strong>{' '}
                {platformRows.length
                  ? platformRows.map((r) => label(PLATFORM_OPTIONS.find((p) => p.id === r.id)?.labelKey || 'platOther')).join(', ')
                  : t.onboarding.nonePlatforms}
              </li>
            </ul>
            {submitError ? (
              <p style={{ color: 'var(--color-alert)', fontSize: 14 }}>{submitError}</p>
            ) : null}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
              <button type="button" style={btnSecondary} onClick={() => setStep(4)} disabled={submitting}>
                {t.onboarding.back}
              </button>
              <button type="button" style={btnPrimary} onClick={handleSubmit} disabled={submitting}>
                {submitting ? t.onboarding.saving : t.onboarding.finish}
              </button>
            </div>
          </>
        )}

        {step === 5 && createdId && (
          <>
            <h2 className="display" style={{ fontSize: '1.2rem', marginTop: 0, color: 'var(--color-accent)' }}>{t.onboarding.doneTitle}</h2>
            <p style={{ color: 'var(--color-muted)' }}>{t.onboarding.doneBody}</p>
            <h3 className="display" style={{ fontSize: '1.05rem', marginBottom: 8 }}>
              {t.onboarding.oauthAfterSaveTitle}
            </h3>
            <p style={{ color: 'var(--color-muted)', fontSize: 14, marginTop: 0 }}>{t.onboarding.oauthAfterSaveBody}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              {platformRows
                .filter((r) => r.connection === 'oauth')
                .map((r) => {
                  const plat = PLATFORM_OPTIONS.find((p) => p.id === r.id);
                  const name = plat ? label(plat.labelKey) : r.id;
                  return (
                    <div key={r.id} className="card" style={{ padding: '12px 14px' }}>
                      {oauthConfigured.includes(r.id) ? (
                        <a
                          href={`${baseUrl}/api/oauth/start?provider=${encodeURIComponent(r.id)}&restaurant_id=${encodeURIComponent(createdId)}`}
                          style={{ fontWeight: 600 }}
                        >
                          {t.onboarding.oauthConnect.replace('{name}', name)}
                        </a>
                      ) : (
                        <span style={{ color: 'var(--color-muted)', fontSize: 14 }}>{t.onboarding.oauthConnectDisabled}</span>
                      )}
                    </div>
                  );
                })}
            </div>
            <div className="card" style={{ padding: '12px 14px', marginBottom: 16, wordBreak: 'break-all', fontSize: 14 }}>
              <strong>{t.onboarding.yourLink}</strong>
              <br />
              <a href={`${baseUrl}/restaurant/${createdId}`}>{`${baseUrl}/restaurant/${createdId}`}</a>
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-alert)' }}>{t.onboarding.savePinWarning}</p>
            <button type="button" style={btnPrimary} onClick={() => navigate(`/restaurant/${createdId}`)}>
              {t.onboarding.goToDashboard}
            </button>
          </>
        )}

        <p style={{ marginTop: 20, marginBottom: 0 }}>
          <Link to="/">{t.nav.home}</Link>
        </p>
      </div>
    </main>
  );
}
