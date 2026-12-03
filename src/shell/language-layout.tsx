import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang, pageOf, STORAGE_KEY, swapLang } from '../i18n/languages';
import { THEME } from './theme';
import { Header } from './header';
import { Footer } from './footer';

/** /:lang/* — validates the language, keeps i18next, <html lang>, the title, the description and the saved choice
 *  in sync with the URL (sequence diagram in docs/design/architecture.md). */
export function LanguageLayout() {
  const { lang } = useParams();
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();
  const ok = isLang(lang);
  // resources are bundled, so this is synchronous: the first paint is already in the right language
  if (ok && i18n.language !== lang) void i18n.changeLanguage(lang);
  const page = pageOf(pathname);

  useEffect(() => {
    if (!ok) return;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* private mode: the choice is just not remembered */
    }
  }, [ok, lang]);

  useEffect(() => {
    if (!ok) return;
    document.title = t(`meta.${page}.title`);
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(`meta.${page}.description`));
    const th = THEME[page];
    document.documentElement.style.setProperty('--accent', th.accent);
    document.documentElement.style.setProperty('--glow', th.glow);
    document.documentElement.dataset.page = page;
  }, [ok, page, lang, t]);

  if (!ok) return <Navigate to={swapLang(pathname.replace(/^\/[^/]*/, ''), DEFAULT_LANG)} replace />;
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
