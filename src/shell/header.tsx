import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { LANGS, swapLang } from '../i18n/languages';
import { AppLink } from './app-link';
import { RMark } from './r-mark';
import { Menu } from './menu';
import { ScrambleText } from './scramble-text';
import { reducedMotion, smallOrTouch } from './env';

/** Header from the draft: the drawn R + "Rodion" (home), the language switcher (keeps the page, FR-03) and the Menu
 *  button that opens the full-screen menu. A dark backdrop fades in once the page is scrolled. */
export function Header() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const instant = useRef(false);
  const hdr = useRef<HTMLElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  const close = useCallback((now?: boolean) => {
    instant.current = !!now;
    setOpen(false);
  }, []);
  const toggle = () => {
    instant.current = false;
    setOpen((o) => !o);
  };

  // header backdrop when scrolled, at most one update per frame
  useEffect(() => {
    const el = hdr.current;
    if (!el) return;
    let hb = -1;
    let raf = 0;
    const update = () => {
      raf = 0;
      const v = window.scrollY > 40 ? 1 : 0;
      if (v !== hb) {
        hb = v;
        el.style.setProperty('--hb', String(v));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // the Menu button leans towards the cursor (desktop, full motion only)
  useEffect(() => {
    const el = btn.current;
    if (!el || smallOrTouch() || reducedMotion()) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - r.left - r.width / 2) * 0.35,
        y: (e.clientY - r.top - r.height / 2) * 0.45,
        duration: 0.4,
      });
    };
    const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,.4)' });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      gsap.killTweensOf(el);
    };
  }, []);

  return (
    <>
      <header id="hdr" ref={hdr}>
        <a className="skip" href="#main">
          {t('common.skip')}
        </a>
        <AppLink to="home" className="brand" aria-label={t('common.homeLink')}>
          <RMark />
          <span aria-hidden="true">Rodion</span>
        </AppLink>
        <div className="tools">
          <div className="langs" role="group" aria-label={t('common.language')}>
            {LANGS.map((l) => {
              const full = t(`common.languages.${l}`);
              return (
                <button
                  key={l}
                  type="button"
                  lang={l}
                  aria-label={full}
                  aria-pressed={lang === l}
                  onClick={() => {
                    if (lang !== l) void navigate(swapLang(pathname, l) + search + hash);
                  }}
                >
                  {full.slice(0, 3)}
                </button>
              );
            })}
          </div>
          <button id="menuBtn" ref={btn} type="button" aria-expanded={open} aria-controls="menu" onClick={toggle}>
            <ScrambleText text={open ? t('common.close') : t('common.menu')} dur={420} />
            <i aria-hidden="true" />
          </button>
        </div>
      </header>
      <Menu open={open} instant={instant} button={btn} onClose={close} />
    </>
  );
}
