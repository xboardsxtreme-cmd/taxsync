import { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { L } from './lang.js';

const LangContext = createContext(null);

const STORAGE_KEY = 'taxsync_lang';

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      return s === 'es' ? 'es' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = (next) => setLangState(next === 'es' ? 'es' : 'en');

  const value = useMemo(() => ({ lang, setLang, t: L[lang] }), [lang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang outside LangProvider');
  return ctx;
}
