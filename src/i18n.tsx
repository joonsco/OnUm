import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import english from '../electron/locales/en.json';
import japanese from '../electron/locales/ja.json';
import french from '../electron/locales/fr.json';

export const LANGUAGES = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
  fr: 'Français',
} as const;

export type Locale = keyof typeof LANGUAGES;
export type Translate = (source: string, ...values: (string | number)[]) => string;

const CATALOGS: Record<Locale, Record<string, string>> = {
  ko: {},
  en: english,
  ja: japanese,
  fr: french,
};
const LANGUAGE_KEY = 'onum_language';

export function normalizeLocale(value: string | null | undefined): Locale {
  const language = value?.toLowerCase().split('-')[0];
  return language && Object.hasOwn(LANGUAGES, language) ? language as Locale : 'ko';
}

export function makeTranslator(locale: Locale): Translate {
  return (source, ...values) => (CATALOGS[locale][source] ?? source)
    .replaceAll('&#10;', '\n')
    .replace(/\{(\d+)\}/g, (placeholder, index) => String(values[Number(index)] ?? placeholder));
}

const LanguageContext = createContext({
  locale: 'ko' as Locale,
  setLocale: (_locale: Locale) => {},
  t: makeTranslator('ko'),
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      if (saved) return normalizeLocale(saved);
    } catch {
      // Language selection still works when storage is unavailable.
    }
    return normalizeLocale(navigator.language);
  });
  const t = useMemo(() => makeTranslator(locale), [locale]);
  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_KEY, locale);
    } catch {
      // Keep the selected language in memory.
    }
    const title = t('온음 — 가볍고 편한 음악 플레이어');
    document.documentElement.lang = locale;
    document.title = title;
    const desktop = (window as Window & {
      klangdeckDesktop?: { setLocale?: (locale: Locale) => void };
    }).klangdeckDesktop;
    desktop?.setLocale?.(locale);
  }, [locale, t]);
  return <LanguageContext.Provider value={{ locale, setLocale, t }}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  return useContext(LanguageContext);
}
