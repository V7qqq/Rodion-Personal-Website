import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en/translation.json';
import ru from '../locales/ru/translation.json';
import kk from '../locales/kk/translation.json';
import es from '../locales/es/translation.json';
import { DEFAULT_LANG, LANGS } from './languages';

// All four languages are bundled (~20 KB of text): switching is instant and works offline. The URL decides the
// language (LanguageLayout calls changeLanguage), so there is no detector plugin.
export const resources = {
  en: { translation: en },
  ru: { translation: ru },
  kk: { translation: kk },
  es: { translation: es },
} as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANG,
  fallbackLng: DEFAULT_LANG,
  supportedLngs: [...LANGS],
  interpolation: { escapeValue: false }, // React escapes already
  returnNull: false,
});

export default i18n;
