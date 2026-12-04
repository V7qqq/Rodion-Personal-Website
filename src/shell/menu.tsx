import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { PAGES, pageOf, type Page } from '../i18n/languages';
import { media } from '../media';
import { AppLink } from './app-link';
import { THEME } from './theme';
import { useAuth } from '../auth/auth-context';
import { reducedMotion, smallOrTouch } from './env';

/* Full-screen menu. Opening (after Les Arbres Fruitiers, chosen by Rodion, DEC-44): wide bands with wavy ends in the
   four colours of the R sweep down across the screen from the corner of the Menu button, one after another, and the
   night follows them; the links rise one by one. Closing sweeps them back the same way, the night first. Hovering a
   link dims the others, draws a hand-drawn loop round it in the colour of that page and (desktop only) shows a preview
   of the page that follows the pointer, its photos tinted in the page colour and changing every 0.9 s. Esc closes;
   focus moves into the menu and stays there while it is open. Transform only (the loop is a stroke drawn on). */

const ph = (n: string, c?: string) => (c ? `linear-gradient(${c}3a,${c}3a),` : '') + `url("${media(n)}") center/cover`;
const PREV: Record<Page, string[]> = {
  home: [ph('me-classroom.webp'), ph('me-park.webp')],
  education: [ph('kbtu-building.webp', '#0D6EFD'), ph('school-76.webp', '#0D6EFD'), ph('me-laptop.webp', '#0D6EFD')],
  teaching: [ph('preply-banner.webp'), ph('platform-lesson.webp', '#ff7aac')],
  code: [ph('platform-lesson.webp', '#2bd9c8'), ph('beebo-board.webp', '#2bd9c8')],
  music: [
    'conic-gradient(from 200deg at 50% -10%,transparent 0 8deg,#ffb13b 12deg,transparent 18deg),radial-gradient(70% 60% at 50% 110%,#ff7a1e,#0A0603)',
  ],
  future: [ph('me-laptop.webp', '#6C55E8'), 'linear-gradient(160deg,#6C55E8,#05061a)'],
  contact: [ph('me-park.webp'), 'linear-gradient(160deg,#F1ECDF,#8b8597)'],
};
let warmed = false; // the photos load once, on the first open, so the cycle does not flash

/** Where a band waits: above the screen (-88), covering it (0). Same shape and size as the bands of the page
 *  transition (125 × 160 vmax, waves 12 % deep at both ends): see .mbands in shell.css. */
const BAND_OFF = 88;
const BAND_PATH = 'M0 6Q12.5 0 25 6T50 6T75 6T100 6V94Q87.5 100 75 94T50 94T25 94T0 94Z';
/** A loop drawn by hand round a word: it starts on the left, goes round and overshoots a little. */
const LOOP_PATH = 'M24 44C10 26 52 7 108 6c52-1 90 12 86 30-4 17-50 22-94 21C52 56 6 48 8 31 10 18 38 9 76 8';

type Props = {
  open: boolean;
  /** true: the next close is instant (navigation), false: animated, focus back to the button */
  instant: RefObject<boolean>;
  button: RefObject<HTMLButtonElement | null>;
  onClose: (instant?: boolean) => void;
};

export function Menu({ open, instant, button, onClose }: Props) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const current = pageOf(pathname);
  const { user } = useAuth();
  const nav = useRef<HTMLElement>(null);
  const prev = useRef<HTMLDivElement>(null);
  const was = useRef(false);
  const fx = useRef<{ enter: (p: Page) => void; leave: (now?: boolean) => void } | null>(null);

  // open / close
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el || was.current === open) return;
    was.current = open;
    const reduce = reducedMotion();
    // the night covers the screen: the five big band layers are put away and the page under the menu is not drawn
    // (`menu-cover` on <html>), so the browser has only the menu to paint while it is open (log 018)
    const settle = (on: boolean) => {
      el.classList.toggle('settled', on);
      document.documentElement.classList.toggle('menu-cover', on);
    };
    const bands = [...el.querySelectorAll<HTMLElement>('.mband')];
    const words = el.querySelectorAll<HTMLElement>('.mt > span, .macc a > span, .mwho');
    if (open) {
      gsap.killTweensOf([...bands, ...words]);
      settle(false);
      el.hidden = false;
      if (!reduce) {
        gsap.fromTo(
          bands,
          { y: 0, yPercent: -BAND_OFF },
          {
            yPercent: 0,
            duration: 0.95,
            ease: 'expo.inOut',
            stagger: 0.075,
            onComplete: () => settle(true),
          },
        );
        gsap.fromTo(
          words,
          { yPercent: 110, opacity: 1 },
          { yPercent: 0, duration: 1, stagger: 0.055, delay: 0.55, ease: 'expo.out' },
        );
      } else {
        gsap.set(bands, { y: 0, yPercent: 0 });
        gsap.set(words, { yPercent: 0, opacity: 1 });
        settle(true);
      }
      // opened from the keyboard: focus on the first link; with a mouse: on the menu itself, so no ring or loop
      // shows on a link the pointer is not on (Tab still goes to the first link)
      if (button.current?.matches(':focus-visible')) el.querySelector('a')?.focus({ preventScroll: true });
      else el.focus({ preventScroll: true });
      if (!warmed && !smallOrTouch()) {
        warmed = true;
        Object.values(PREV)
          .flat()
          .forEach((b) => {
            const m = /url\("([^"]+)"\)/.exec(b);
            if (m?.[1]) new Image().src = m[1];
          });
      }
    } else {
      fx.current?.leave(true); // the preview goes with the menu, or it lingers over the next page
      gsap.killTweensOf([...bands, ...words]);
      settle(false);
      if (instant.current || reduce) {
        el.hidden = true;
        gsap.set(bands, { y: 0, yPercent: -BAND_OFF });
      } else {
        // the words go, then the night sweeps back up, the colours after it, and the page is there again
        gsap.to(words, { opacity: 0, duration: 0.2, ease: 'power1.out' });
        gsap.to([...bands].reverse(), {
          yPercent: -BAND_OFF,
          duration: 0.8,
          ease: 'expo.inOut',
          stagger: 0.06,
          delay: 0.1,
          onComplete: () => {
            el.hidden = true;
          },
        });
        button.current?.focus();
      }
    }
    // instant and button are refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // never leave the page hidden behind a menu that is gone
  useEffect(() => () => document.documentElement.classList.remove('menu-cover'), []);

  // Esc, focus trap (Menu button + links), back/forward closes at once
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !nav.current) return;
      const items = [button.current, ...nav.current.querySelectorAll<HTMLElement>('a')].filter(
        Boolean,
      ) as HTMLElement[];
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement as HTMLElement | null;
      if (!first || !last) return;
      if (!at || !items.includes(at)) {
        // from the menu itself (opened with a mouse): Tab goes to the first link, Shift+Tab to the last
        e.preventDefault();
        (e.shiftKey ? last : (items[1] ?? first)).focus();
      } else if (e.shiftKey && at === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onPop = () => onClose(true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }, [open, onClose, button]);

  // preview of the page under the pointer (desktop with a mouse only)
  useEffect(() => {
    const el = nav.current;
    const box = prev.current;
    if (!el || !box || smallOrTouch()) return;
    const layers = [...box.querySelectorAll('i')];
    const mx = gsap.quickTo(box, 'x', { duration: 0.6, ease: 'power3' });
    const my = gsap.quickTo(box, 'y', { duration: 0.6, ease: 'power3' });
    let top = 0;
    let cyc = 0;
    const show = (bg: string) => {
      top ^= 1;
      const on = layers[top];
      const off = layers[top ^ 1];
      if (!on || !off) return;
      on.style.background = bg;
      on.classList.add('on');
      off.classList.remove('on');
    };
    const move = (e: PointerEvent) => {
      mx((e.clientX - window.innerWidth * 0.52) * 0.12);
      my(e.clientY);
    };
    el.addEventListener('pointermove', move);
    fx.current = {
      enter(p) {
        const list = PREV[p];
        let k = 0;
        clearInterval(cyc);
        if (list[0]) show(list[0]);
        if (list.length > 1 && !reducedMotion())
          cyc = window.setInterval(() => show(list[++k % list.length] ?? list[0]!), 900);
        gsap.to(box, { scale: 1, rotate: (Math.random() - 0.5) * 8, duration: 0.5, ease: 'expo.out' });
      },
      leave(now) {
        clearInterval(cyc);
        if (now) {
          // only the scale and the turn: killing every tween of the box would also kill the quickTo tweens that make
          // it follow the pointer, and the preview stayed frozen in one place on every later opening (log 018)
          gsap.killTweensOf(box, 'scale,rotate');
          gsap.set(box, { scale: 0 });
        } else gsap.to(box, { scale: 0, duration: 0.35, ease: 'power2.in' });
      },
    };
    return () => {
      el.removeEventListener('pointermove', move);
      clearInterval(cyc);
      gsap.killTweensOf(box);
      fx.current = null;
    };
  }, []);

  return (
    <>
      <nav id="menu" ref={nav} aria-label={t('common.mainNav')} tabIndex={-1} hidden>
        <div className="mbands" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`mband mb${i}`}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
                <path d={BAND_PATH} />
              </svg>
            </div>
          ))}
        </div>
        <ul>
          {PAGES.map((p) => (
            <li key={p}>
              <AppLink
                to={p}
                aria-current={p === current ? 'page' : undefined}
                style={{ '--mc': THEME[p].accent } as CSSProperties}
                onPointerEnter={() => fx.current?.enter(p)}
                onPointerLeave={() => fx.current?.leave()}
                onClick={() => onClose(p !== current)}
              >
                <span className="mt">
                  <span>{t(`common.nav.${p}`)}</span>
                </span>
                <svg
                  className="mloop"
                  viewBox="0 0 200 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d={LOOP_PATH} pathLength={1} />
                </svg>
              </AppLink>
            </li>
          ))}
        </ul>
        {/* outside the main list: the T-shirt collection (signed-in visitors only) and the account (DEC-41) */}
        <p className="macc">
          <AppLink
            to="shirts"
            aria-current={current === 'shirts' ? 'page' : undefined}
            data-locked={user ? undefined : ''}
            onClick={() => onClose(current !== 'shirts')}
          >
            <span>{t('common.shirtsLink')}</span>
          </AppLink>
          {user ? (
            <span className="mwho">{t('auth.as', { name: user.name })}</span>
          ) : (
            <AppLink
              to="login"
              aria-current={current === 'login' ? 'page' : undefined}
              onClick={() => onClose(current !== 'login')}
            >
              <span>{t('common.nav.login')}</span>
            </AppLink>
          )}
        </p>
      </nav>
      <div id="mprev" ref={prev} aria-hidden="true">
        <i />
        <i />
      </div>
    </>
  );
}
