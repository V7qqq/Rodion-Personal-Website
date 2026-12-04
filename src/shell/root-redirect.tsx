import { Navigate, useLocation } from 'react-router';
import { pickLanguage, STORAGE_KEY, swapLang } from '../i18n/languages';
import { store } from './env';

/** "/" and any path without a language: saved language → browser language → English (FR-04, AC-04). */
export function RootRedirect() {
  const { pathname, search, hash } = useLocation();
  // storage blocked: store.get gives null, and the browser language decides
  const lang = pickLanguage(store.get(STORAGE_KEY), navigator.languages ?? [navigator.language]);
  return <Navigate to={swapLang(pathname, lang) + search + hash} replace />;
}
