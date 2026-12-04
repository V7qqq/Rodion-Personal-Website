import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type PointerEvent,
  type UIEvent,
} from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang } from '../i18n/languages';
import { api, ApiError, type ErrorCode, type Shirt } from '../auth/api';
import { useAuth } from '../auth/auth-context';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import { reducedMotion, smallOrTouch } from '../shell/env';
import './pages.css';
import './auth.css';
import './shirts.css';

/* "My T-shirt collection" (FR-19, DEC-41), only for signed-in visitors: the server hands out the list and every photo
   only with a valid JWT, so nothing of it is in the build or in git. The idea is a clothes rail: the shirts hang on
   hangers from one rod; on a desktop the page scroll slides the rail sideways and the shirts swing with the push
   (a small spring per hanger), a pointer brushing past sets one swinging. On phones the rail is swiped. A click opens
   the photo large. Transform only; reduced motion: nothing swings, the rail is a plain row. */

const HANGERS_WHEN_EMPTY = 5;

/** A wire hanger: the hook keeps its shape, the shoulders stretch to the width of the shirt. */
function Hanger() {
  return (
    <span className="hanger" aria-hidden="true">
      <svg className="hook" viewBox="0 0 20 30" focusable="false">
        <path d="M10 30V22c0-5 7-6 7-12a7 7 0 0 0-14 0" />
      </svg>
      <svg className="shoulders" viewBox="0 0 120 34" preserveAspectRatio="none" focusable="false">
        <path d="M60 2 7 27q-5 3 0 5h106q5-2 0-5Z" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

type Swinger = { a: number; v: number; el: HTMLElement };

/** The rail: pinned and moved by the page scroll on desktops, swiped on phones. */
function Rail({ items, onOpen }: { items: Shirt[]; onOpen: (i: number) => void }) {
  const { t, i18n } = useTranslation();
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [pinned, setPinned] = useState(false);
  const springs = useRef<Swinger[]>([]);
  const kick = useRef<(i: number, f: number) => void>(() => {});
  const empty = items.length === 0;
  const total = items.length;

  // the springs: angle in degrees, one loop for all hangers, asleep when they hang still
  useEffect(() => {
    const t = track.current;
    if (!t || reducedMotion()) return;
    springs.current = [...t.querySelectorAll<HTMLElement>('.swing')].map((el) => ({ a: 0, v: 0, el }));
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let moving = false;
      for (const s of springs.current) {
        s.v += (-38 * s.a - 3.4 * s.v) * dt;
        s.a = Math.max(-16, Math.min(16, s.a + s.v * dt));
        if (Math.abs(s.a) > 0.03 || Math.abs(s.v) > 0.05) moving = true;
        else s.a = s.v = 0;
        s.el.style.transform = s.a ? `rotate(${s.a.toFixed(2)}deg)` : '';
      }
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    kick.current = (i, f) => {
      const list = springs.current;
      if (i < 0) list.forEach((s, k) => (s.v += f * (0.75 + 0.5 * ((k * 0.618) % 1))));
      else if (list[i]) list[i].v += f;
      wake();
    };
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
    };
  }, [items]);

  // desktop: the rail is pinned while the page scrolls past it, and the scroll moves it sideways
  useEffect(() => {
    const w = wrap.current;
    const tr = track.current;
    if (!w || !tr || empty || smallOrTouch() || reducedMotion()) {
      setPinned(false);
      return;
    }
    let span = 0;
    let x = 0;
    let raf = 0;
    const measure = () => {
      span = Math.max(0, tr.scrollWidth - window.innerWidth);
      setPinned(span > 0);
      w.style.height = span > 0 ? `${span + window.innerHeight}px` : '';
      update();
    };
    const update = () => {
      raf = 0;
      if (!span) {
        tr.style.transform = '';
        return;
      }
      const top = w.getBoundingClientRect().top;
      const p = Math.max(0, Math.min(1, -top / span));
      const nx = -p * span;
      const dx = nx - x;
      x = nx;
      tr.style.transform = `translate3d(${nx.toFixed(1)}px,0,0)`;
      if (Math.abs(dx) > 0.5) kick.current(-1, Math.max(-60, Math.min(60, dx * 1.6)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // keyboard: a focused shirt is scrolled into the middle of the screen
    const onFocus = (e: FocusEvent) => {
      const li = (e.target as HTMLElement).closest('li');
      if (!li || !span) return;
      const c = li.offsetLeft + li.offsetWidth / 2 - window.innerWidth / 2;
      const p = Math.max(0, Math.min(1, c / span));
      const railTop = w.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: railTop + p * span });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(tr);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    tr.addEventListener('focusin', onFocus);
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      tr.removeEventListener('focusin', onFocus);
      cancelAnimationFrame(raf);
      w.style.height = '';
      tr.style.transform = '';
    };
  }, [empty, items]);

  // phones: swiping the rail pushes the shirts too
  const lastLeft = useRef(0);
  const onNativeScroll = (e: UIEvent<HTMLDivElement>) => {
    const l = e.currentTarget.scrollLeft;
    const dx = lastLeft.current - l;
    lastLeft.current = l;
    if (Math.abs(dx) > 0.5) kick.current(-1, Math.max(-50, Math.min(50, dx * 1.2)));
  };

  const brush = (i: number) => (e: PointerEvent) => {
    if (e.pointerType === 'mouse') kick.current(i, Math.max(-40, Math.min(40, e.movementX * 2.2)));
  };

  const lang = i18n.language;
  const label = (s: Shirt, i: number) => s.title?.[lang] ?? s.title?.en ?? t('shirts.item', { n: i + 1, total });

  return (
    <div className={`rail${pinned ? ' pinned' : ''}`} ref={wrap}>
      <div className="rail-stick" onScroll={pinned ? undefined : onNativeScroll}>
        <ul className="rail-track" ref={track} aria-label={t('shirts.railLabel')}>
          {empty
            ? Array.from({ length: HANGERS_WHEN_EMPTY }, (_, i) => (
                <li key={i} className="hang empty" aria-hidden="true">
                  <span className="swing">
                    <Hanger />
                  </span>
                </li>
              ))
            : items.map((s, i) => {
                const ratio = s.w && s.h ? Math.min(1.25, Math.max(0.6, s.w / s.h)) : 0.75;
                return (
                  <li key={s.src} className="hang" style={{ '--ar': ratio } as CSSProperties}>
                    <button
                      type="button"
                      className="hang-btn"
                      onClick={() => onOpen(i)}
                      onPointerMove={brush(i)}
                      aria-label={t('shirts.open', { name: label(s, i) })}
                    >
                      <span className="swing">
                        <Hanger />
                        <span className="tee">
                          <img
                            src={s.src}
                            alt=""
                            width={s.w ?? undefined}
                            height={s.h ?? undefined}
                            loading={i < 4 ? 'eager' : 'lazy'}
                            decoding="async"
                            draggable={false}
                          />
                        </span>
                      </span>
                    </button>
                    <p className="hang-cap" aria-hidden="true">
                      <b>{String(i + 1).padStart(2, '0')}</b>
                      <span>{s.title?.[lang] ?? s.title?.en ?? ''}</span>
                    </p>
                  </li>
                );
              })}
        </ul>
      </div>
    </div>
  );
}

/** The photo large, in a modal dialog: arrows go through the rail, Esc closes, focus comes back to the shirt. */
function Viewer({
  items,
  index,
  onIndex,
}: {
  items: Shirt[];
  index: number | null;
  onIndex: (i: number | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = index !== null;
  const s = open ? items[index] : undefined;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement as HTMLElement | null;
      d.showModal?.();
    } else if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    onIndex(null);
    opener.current?.focus({ preventScroll: true });
  };
  const move = (k: number) => index !== null && onIndex((index + k + items.length) % items.length);
  const name =
    s && index !== null
      ? (s.title?.[i18n.language] ?? s.title?.en ?? t('shirts.item', { n: index + 1, total: items.length }))
      : '';

  return (
    <dialog
      ref={dlg}
      className="viewer"
      aria-label={name}
      onClose={() => open && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(1);
        if (e.key === 'ArrowLeft') move(-1);
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      {s && index !== null && (
        <>
          <figure>
            <img src={s.src} alt={name} width={s.w ?? undefined} height={s.h ?? undefined} />
            <figcaption>
              <b>{`${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`}</b> {name}
            </figcaption>
          </figure>
          <div className="viewer-nav">
            {items.length > 1 && (
              <>
                <button type="button" onClick={() => move(-1)}>
                  {t('shirts.prev')}
                </button>
                <button type="button" onClick={() => move(1)}>
                  {t('shirts.next')}
                </button>
              </>
            )}
            <button type="button" onClick={close} autoFocus>
              {t('common.close')}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

/** Signed in as…, sign out, delete the account (with the password, so a borrowed screen cannot do it). */
function Account() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const navigate = useNavigate();
  const { user, logout, signedOut } = useAuth();
  const id = useId();
  const [pass, setPass] = useState('');
  const [err, setErr] = useState<ErrorCode | null>(null);
  const [busy, setBusy] = useState(false);

  const out = async () => {
    await logout();
    void navigate(`/${l}/login`, { replace: true });
  };
  const remove = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await api.deleteAccount(pass);
      signedOut();
      void navigate(`/${l}/register?deleted=1`, { replace: true });
    } catch (x) {
      setErr(x instanceof ApiError ? x.code : 'network');
      setBusy(false);
    }
  };

  return (
    <div className="inner shirts-acc">
      <p className="acc-who">{user ? t('shirts.signedAs', { name: user.name }) : ''}</p>
      <button type="button" className="alink" onClick={() => void out()}>
        {t('auth.logout')}
      </button>
      <details className="acc-del">
        <summary>{t('shirts.delete.summary')}</summary>
        <form onSubmit={(e) => void remove(e)} noValidate>
          <p className="fhint">{t('shirts.delete.text')}</p>
          <div className="afield">
            <label htmlFor={`${id}-pw`}>{t('auth.password')}</label>
            <input
              id={`${id}-pw`}
              type="password"
              autoComplete="current-password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              aria-invalid={!!err}
              aria-describedby={err ? `${id}-err` : undefined}
            />
          </div>
          <p className="ferr" id={`${id}-err`} role="alert">
            {err ? t(`auth.errors.${err}`, { minutes: 15 }) : ''}
          </p>
          <button type="submit" className="abtn danger" disabled={busy || !pass}>
            {t('shirts.delete.submit')}
          </button>
        </form>
      </details>
    </div>
  );
}

type Load = { state: 'loading' } | { state: 'ready'; items: Shirt[] } | { state: 'error'; code: ErrorCode };

export function ShirtsPage() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signedIn, signedOut } = useAuth();
  const root = useRef<HTMLElement>(null);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [open, setOpen] = useState<number | null>(null);
  useReveal(root, [load.state]);

  const fetchAll = useCallback(() => {
    let live = true;
    api
      .shirts()
      .then(async (items) => {
        if (!live) return;
        setLoad({ state: 'ready', items });
        if (!user) {
          const u = await api.me().catch(() => null);
          if (live && u) signedIn(u);
        }
      })
      .catch((e: unknown) => {
        if (!live) return;
        const code = e instanceof ApiError ? e.code : 'network';
        if (code === 'unauthorized') {
          signedOut();
          void navigate(`/${l}/login?next=${encodeURIComponent(pathname)}`, { replace: true });
        } else setLoad({ state: 'error', code });
      });
    return () => {
      live = false;
    };
    // the list is asked for once per visit; the user only fills in the name shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(fetchAll, [fetchAll]);

  const items = load.state === 'ready' ? load.items : [];

  return (
    <section className="page shirts" data-page="shirts" ref={root}>
      <div className="inner shirts-head">
        <RevealTitle text={t('shirts.title')} />
        <p className="lede fx">{t('shirts.lede')}</p>
      </div>

      {load.state === 'loading' && (
        <p className="inner shirts-status" role="status">
          {t('shirts.loading')}
        </p>
      )}
      {load.state === 'error' && (
        <p className="inner shirts-status aerr" role="alert">
          {t(`auth.errors.${load.code}`, { minutes: 15 })}
        </p>
      )}
      {load.state === 'ready' && (
        <>
          <Rail items={items} onOpen={setOpen} />
          {items.length === 0 && <p className="inner shirts-status">{t('shirts.empty')}</p>}
          <Viewer items={items} index={open} onIndex={setOpen} />
          <Account />
        </>
      )}
    </section>
  );
}
