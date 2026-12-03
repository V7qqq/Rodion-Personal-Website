import { Navigate, useLocation } from 'react-router';
import { pickLanguage, STORAGE_KEY, swapLang } from '../i18n/languages';

/** "/" and any path without a language: saved language → browser language → English (FR-04, AC-04). */
export function RootRedirect() {
  const { pathname, search, hash } = useLocation();
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* storage blocked: fall back to the browser language */
  }
  const lang = pickLanguage(saved, navigator.languages ?? [navigator.language]);
  return <Navigate to={swapLang(pathname, lang) + search + hash} replace />;
}
