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

/* Full-screen menu from the draft: opens as a circle from the Menu button, the links rise one by one; hovering a link
   dims the others and (desktop only) shows a preview of that page that follows the pointer, its photos tinted in the
   page colour and changing every 0.9 s. Esc closes; focus moves into the menu and stays there while it is open. */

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

  const circle = (r: number) => {
    const b = button.current?.getBoundingClientRect();
    const x = b ? b.left + b.width / 2 : window.innerWidth;
    const y = b ? b.top + b.height / 2 : 0;
    return `circle(${r}px at ${x}px ${y}px)`;
  };

  // open / close
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el || was.current === open) return;
    was.current = open;
    const reduce = reducedMotion();
    if (open) {
      gsap.killTweensOf(el);
      el.hidden = false;
      if (!reduce) {
        gsap.fromTo(
          el,
          { clipPath: circle(0) },
          { clipPath: circle(Math.hypot(window.innerWidth, window.innerHeight)), duration: 1, ease: 'expo.inOut' },
        );
        gsap.fromTo(
          el.querySelectorAll('a > span'),
          { yPercent: 110 },
          { yPercent: 0, duration: 1, stagger: 0.055, delay: 0.28, ease: 'expo.out' },
        );
      }
      el.querySelector('a')?.focus({ preventScroll: true });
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
      if (instant.current || reduce) {
        gsap.killTweensOf(el);
        el.hidden = true;
        gsap.set(el, { clearProps: 'clipPath' });
      } else {
        gsap.to(el, {
          clipPath: circle(0),
          duration: 0.75,
          ease: 'expo.inOut',
          onComplete: () => {
            el.hidden = true;
          },
        });
        button.current?.focus();
      }
    }
    // circle() reads the button's position at the moment of the animation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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
        e.preventDefault();
        first.focus();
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
          gsap.killTweensOf(box);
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
      <nav id="menu" ref={nav} aria-label={t('common.mainNav')} hidden>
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
                <span>{t(`common.nav.${p}`)}</span>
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
