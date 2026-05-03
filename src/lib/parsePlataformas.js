/** Parse `plataformas_activas` from Sheets (string or object). */

export function parsePlataformas(raw) {
  if (raw == null || raw === '') return { business_type: '', pos: {}, platforms: [] };
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return {
      business_type: raw.business_type || '',
      pos: raw.pos && typeof raw.pos === 'object' ? raw.pos : {},
      platforms: Array.isArray(raw.platforms) ? raw.platforms : [],
    };
  }
  try {
    const o = JSON.parse(String(raw));
    return parsePlataformas(o);
  } catch {
    return { business_type: '', pos: {}, platforms: [] };
  }
}
