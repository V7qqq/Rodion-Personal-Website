import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { pageOf } from '../i18n/languages';
import { NavContext } from './nav-context';
import { THEME } from './theme';
import { reducedMotion } from './env';

/* Page transition from the draft ("curtain"): five columns sweep up in the colour of the next page with its title,
   the page is swapped while the screen is covered, then the title leaves and the columns fall away.
   With reduced motion the page changes at once. Provides NavContext, so every AppLink goes through it. */
export function PageTransition({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { t } = useTranslation();
  const curtain = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const live = useRef({ path: pathname, search, t });
  const q = useRef<{ busy: boolean; pending: string | null }>({ busy: false, pending: null });
  const page = pageOf(pathname);

  useEffect(() => {
    live.current = { path: pathname, search, t };
  }, [pathname, search, t]);

  const go = useMemo(() => {
    const root = document.documentElement;
    const run = (path: string) => {
      const s = q.current;
      if (s.busy) {
        s.pending = path;
        return;
      }
      if (path === live.current.path) return;
      const cur = curtain.current;
      const ct = title.current;
      // ?motion=reduce and other review switches survive the move
      const to = path + live.current.search;
      if (!cur || !ct || reducedMotion()) {
        void navigate(to);
        return;
      }
      s.busy = true;
      const next = pageOf(path);
      const th = THEME[next];
      cur.style.setProperty('--cc', th.deep);
      ct.style.color = th.ink;
      const word = document.createElement('span');
      word.className = 'w';
      const name = next === 'notFound' ? live.current.t('notFound.title') : live.current.t(`common.nav.${next}`);
      for (const c of name) {
        const s = document.createElement('span');
        s.className = 'c';
        s.textContent = c === ' ' ? ' ' : c;
        word.append(s);
      }
      ct.replaceChildren(word);
      const cols = cur.querySelectorAll('.col');
      const chars = ct.querySelectorAll('.c');
      gsap
        .timeline({
          onComplete: () => {
            s.busy = false;
            const p = s.pending;
            s.pending = null;
            if (p) run(p);
          },
          onInterrupt: () => {
            s.busy = false;
            root.classList.remove('covering');
          },
        })
        .set(cur, { visibility: 'visible' })
        .fromTo(
          cols,
          { scaleY: 0, transformOrigin: '50% 100%' },
          { scaleY: 1, duration: 0.75, ease: 'expo.inOut', stagger: 0.055 },
        )
        .fromTo(chars, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 }, '-=.35')
        // the screen is covered: swap the page; reveals of the new page wait (html.covering) until the curtain lifts
        .add(() => {
          root.classList.add('covering');
          void navigate(to);
        })
        .to(chars, { yPercent: -110, duration: 0.5, ease: 'expo.in', stagger: 0.02 }, '+=.2')
        .to(cols, { scaleY: 0, transformOrigin: '50% 0%', duration: 0.75, ease: 'expo.inOut', stagger: 0.055 }, '-=.2')
        .add(() => root.classList.remove('covering'), '-=.55')
        .set(cur, { visibility: 'hidden' });
    };
    return run;
  }, [navigate]);

  // a new page starts at the top, and keyboard / screen reader focus moves to its content (not on a language switch)
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [page]);

  useEffect(
    () => () => {
      const cur = curtain.current;
      if (cur) gsap.killTweensOf(cur.querySelectorAll('.col'));
      document.documentElement.classList.remove('covering');
    },
    [],
  );

  return (
    <NavContext.Provider value={go}>
      {children}
      <div id="curtain" ref={curtain} aria-hidden="true">
        {[0, 20, 40, 60, 80].map((left) => (
          <div key={left} className="col" style={{ left: `${left}%` }} />
        ))}
        <div className="ct" ref={title} />
      </div>
    </NavContext.Provider>
  );
}
