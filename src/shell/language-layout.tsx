import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { DEFAULT_LANG, isLang, pageOf, STORAGE_KEY, swapLang } from '../i18n/languages';
import { THEME } from './theme';
import { Header } from './header';
import { Footer } from './footer';
import { PageTransition } from './page-transition';
import { ShellDefs } from './r-mark';
import { ensureRShape } from './r-shape';
import { reducedMotion } from './env';
import './shell.css';

/** /:lang/* — validates the language, keeps i18next, <html lang>, the title, the description and the saved choice
 *  in sync with the URL (sequence diagram in docs/design/architecture.md), and tints the accent per branch. */
export function LanguageLayout() {
  const { lang } = useParams();
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();
  const ok = isLang(lang);
  // resources are bundled, so this is synchronous: the first paint is already in the right language. On the first
  // render nothing is subscribed yet, so it can happen during render; later switches happen in a layout effect
  // (before paint), because changing the language notifies every mounted component that uses translations.
  useState(() => {
    if (isLang(lang) && i18n.language !== lang) void i18n.changeLanguage(lang);
  });
  useLayoutEffect(() => {
    if (ok && i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [ok, lang, i18n]);
  const page = pageOf(pathname);
  const tinted = useRef(false);

  useEffect(() => {
    void ensureRShape();
  }, []);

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
    document.documentElement.dataset.page = page;
  }, [ok, page, lang, t]);

  // accent and glow: set at once on the first page, tweened afterwards (under the curtain on a page change)
  useEffect(() => {
    const root = document.documentElement;
    const th = THEME[page];
    if (!tinted.current || reducedMotion()) {
      gsap.killTweensOf(root);
      root.style.setProperty('--accent', th.accent);
      root.style.setProperty('--glow', th.glow);
      tinted.current = true;
    } else {
      gsap.to(root, { '--accent': th.accent, '--glow': th.glow, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
    }
  }, [page]);

  if (!ok) return <Navigate to={swapLang(pathname.replace(/^\/[^/]*/, ''), DEFAULT_LANG)} replace />;
  return (
    <PageTransition>
      <ShellDefs />
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </PageTransition>
  );
}
