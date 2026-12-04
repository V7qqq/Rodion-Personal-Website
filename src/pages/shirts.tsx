import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { DEFAULT_LANG, isLang } from '../i18n/languages';
import { api, ApiError, type ErrorCode, type Shirt } from '../auth/api';
import { useAuth } from '../auth/auth-context';
import { useReveal } from '../motion/use-reveal';
import { RevealTitle } from '../components/reveal-title';
import { reducedMotion, smallOrTouch } from '../shell/env';
import './pages.css';
import './auth.css';
import './shirts.css';

/* "My T-shirt collection" (FR-19, DEC-41, DEC-42), only for signed-in visitors: the server hands out the list and
   every photo only with a valid JWT, so nothing of it is in the build or in git.
   Two ways to look at it (after Gucci Vault's room-to-grid switch, chosen by Rodion):
   - the room: the shirts hang in the air at different depths over a lit grid floor; the room turns a little after
     the cursor and the shirts drift; the nearest one comes forward under the pointer or keyboard focus;
   - the grid: the same shirts fly into a tidy row with their names under them.
   The switch at the bottom flies every shirt from one place to the other (one GSAP timeline; transform and opacity
   only). Both layouts are computed here in pixels, so a resize simply puts everything where it belongs. Reduced
   motion: no drift, no turning, the switch is instant. The shirts are buttons in the same order in both views. */

type View = 'room' | 'grid';
type Pose = { x: number; y: number; z: number; rotationY: number; rotation: number; scale: number };
const VIEW_KEY = 'rt_shirts_view';
const ASPECT = 4 / 3; // photo height / width; the photos are cropped to 3:4 (object-fit covers others)

/* Where the shirts hang in the room: x and y from the middle (share of the width / height), depth in px, turn. The
   list repeats deeper for larger collections. */
const SLOTS = [
  { x: -0.31, y: 0.06, z: -100, ry: 18, rz: -2.5 },
  { x: 0, y: 0.1, z: 120, ry: -4, rz: 1.5 },
  { x: 0.32, y: 0.04, z: -260, ry: -18, rz: 3 },
  { x: -0.26, y: -0.2, z: -1000, ry: 10, rz: -1 },
  { x: 0.29, y: -0.22, z: -1400, ry: -12, rz: 2 },
  { x: -0.02, y: -0.3, z: -1900, ry: 0, rz: -1 },
  { x: -0.5, y: -0.12, z: -1600, ry: 24, rz: 1 },
  { x: 0.52, y: -0.1, z: -1100, ry: -24, rz: -2 },
];

type Geo = { w: number; roomH: number; gridH: number; cw: number; ch: number; room: Pose[]; grid: Pose[] };

function measure(w: number, n: number): Geo {
  const vh = window.innerHeight;
  const narrow = w < 700;
  const pad = Math.min(56, Math.max(20, w * 0.04)); // the page's --pad
  const cols = Math.max(1, Math.min(n || 1, w >= 1100 ? 5 : w >= 640 ? 3 : 2));
  const gap = narrow ? 14 : 24;
  const cap = narrow ? 88 : 72; // room for the caption under a card
  // the cards stay small enough to see the whole collection at once (log 018: "zoom out, especially the T-shirts");
  // a short row is centred
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const cw = Math.min((w - pad * 2 - gap * (cols - 1)) / cols, rem * 17);
  const ch = cw * ASPECT;
  const left = (w - cols * cw - gap * (cols - 1)) / 2;
  const rows = Math.ceil(n / cols);
  const top = narrow ? 24 : 40;
  const gridH = Math.max(top + rows * (ch + cap) + (rows - 1) * gap + 96, 360);
  const grid = Array.from({ length: n }, (_, i) => ({
    x: left + (i % cols) * (cw + gap),
    y: top + Math.floor(i / cols) * (ch + cap + gap),
    z: 0,
    rotationY: 0,
    rotation: 0,
    scale: 1,
  }));

  const roomH = Math.max(420, Math.min(vh * 0.86, 920));
  const want = narrow ? Math.min(roomH * 0.27, w * 0.36 * ASPECT) : Math.min(roomH * 0.34, w * 0.17 * ASPECT);
  const scale = want / ch;
  const spread = narrow ? 1.05 : 1; // phones: a tall narrow room, so the shirts spread more up and down
  const tall = narrow ? 1.7 : 1;
  const room = Array.from({ length: n }, (_, i) => {
    const s = SLOTS[i % SLOTS.length] ?? SLOTS[0]!;
    const deeper = Math.floor(i / SLOTS.length) * 900;
    return {
      x: w / 2 + s.x * w * spread - cw / 2,
      y: roomH * 0.45 + s.y * roomH * tall - ch / 2,
      z: s.z - deeper,
      rotationY: s.ry,
      rotation: s.rz,
      scale,
    };
  });
  return { w, roomH, gridH, cw, ch, room, grid };
}

/** How dark the room's haze makes a shirt at this depth (0 near, ~0.6 far). */
const haze = (z: number) => Math.max(0, Math.min(0.62, -z / 2600));

function Vault({ items, onOpen }: { items: Shirt[]; onOpen: (i: number) => void }) {
  const { t, i18n } = useTranslation();
  const stage = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const geo = useRef<Geo | null>(null);
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'room';
    } catch {
      return 'room';
    }
  });
  const shown = useRef<View>(view); // the layout the shirts are in now (or flying to)
  const entered = useRef(false);
  const n = items.length;

  const cards = () => [...(stage.current?.querySelectorAll<HTMLElement>('.vcard') ?? [])];

  /** Put everything where `v` wants it, at once. */
  const place = useCallback((v: View) => {
    const s = stage.current;
    const g = geo.current;
    if (!s || !g) return;
    s.style.height = `${v === 'room' ? g.roomH : g.gridH}px`;
    s.style.setProperty('--cw', `${g.cw}px`);
    s.style.setProperty('--ch', `${g.ch}px`);
    s.style.setProperty('--rh', `${g.roomH}px`);
    s.style.perspectiveOrigin = `50% ${g.roomH * 0.42}px`;
    cards().forEach((c, i) => {
      const p = (v === 'room' ? g.room : g.grid)[i];
      if (!p) return;
      gsap.set(c, p);
      gsap.set(c.querySelector('.vhaze'), { opacity: v === 'room' ? haze(p.z) : 0 });
      gsap.set(c.querySelector('.vcap'), { opacity: v === 'room' ? 0 : 1, y: 0 });
    });
    gsap.set(floor.current, { opacity: v === 'room' ? 1 : 0 });
    if (v === 'grid') gsap.set(cam.current, { rotationY: 0, rotationX: 0 });
  }, []);

  // layout: now and on every resize
  useLayoutEffect(() => {
    const s = stage.current;
    if (!s) return;
    const fit = () => {
      geo.current = measure(s.clientWidth, n);
      place(shown.current);
    };
    fit();
    const ro = new ResizeObserver(() => {
      if (geo.current && Math.abs(geo.current.w - s.clientWidth) < 1) return;
      fit();
    });
    ro.observe(s);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [n, place]);

  // the first look: the shirts come out of the depth of the room, one after another
  useEffect(() => {
    const g = geo.current;
    if (entered.current || !g || !n || reducedMotion()) return;
    entered.current = true;
    const list = cards();
    const poses = shown.current === 'room' ? g.room : g.grid;
    const tl = gsap.timeline({ delay: 0.25 });
    list.forEach((c, i) => {
      const p = poses[i];
      if (!p) return;
      tl.from(
        c,
        { z: p.z - 2200, y: p.y - 60, rotationY: p.rotationY * 3, opacity: 0, duration: 1.6, ease: 'expo.out' },
        i * 0.11,
      );
    });
    tl.from(floor.current, { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0);
    return () => {
      tl.progress(1).kill();
    };
  }, [n]);

  // the room turns a little after the cursor (desktops, room view)
  useEffect(() => {
    const s = stage.current;
    const c = cam.current;
    if (!s || !c || view !== 'room' || smallOrTouch() || reducedMotion()) return;
    const ry = gsap.quickTo(c, 'rotationY', { duration: 1.4, ease: 'power3.out' });
    const rx = gsap.quickTo(c, 'rotationX', { duration: 1.4, ease: 'power3.out' });
    const move = (e: globalThis.PointerEvent) => {
      const r = s.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 9);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
    };
    const leave = () => {
      ry(0);
      rx(0);
    };
    s.addEventListener('pointermove', move);
    s.addEventListener('pointerleave', leave);
    return () => {
      s.removeEventListener('pointermove', move);
      s.removeEventListener('pointerleave', leave);
    };
  }, [view]);

  /** Room ⇄ grid: every shirt flies from one layout to the other. */
  const switchTo = (v: View) => {
    if (v === view) return;
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* private mode: the choice is just not remembered */
    }
    const s = stage.current;
    const g = geo.current;
    shown.current = v;
    if (!s || !g || reducedMotion()) {
      place(v);
      return;
    }
    gsap.killTweensOf([...cards(), floor.current, cam.current]);
    const list = cards();
    const toGrid = v === 'grid';
    const to = toGrid ? g.grid : g.room;
    const height = toGrid ? g.gridH : g.roomH;
    const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
    // a taller stage first, a shorter one after the flight, so nothing jumps under the flying shirts
    if (height > s.offsetHeight) s.style.height = `${height}px`;
    tl.to(cam.current, { rotationY: 0, rotationX: 0, duration: 0.9, ease: 'power3.inOut' }, 0);
    tl.to(
      floor.current,
      { opacity: toGrid ? 0 : 1, duration: toGrid ? 0.6 : 1.1, ease: 'power2.inOut' },
      toGrid ? 0 : 0.3,
    );
    list.forEach((c, i) => {
      const p = to[i];
      if (!p) return;
      const k = toGrid ? i : n - 1 - i;
      const at = 0.05 + k * 0.06;
      tl.to(c.querySelector('.vcap'), { opacity: 0, duration: 0.25, ease: 'power1.out' }, 0);
      tl.to(c, { ...p, duration: 1.25 }, at);
      // half way the shirt turns its back a little, like a card being dealt
      tl.to(c.querySelector('.vimg'), { rotationX: toGrid ? -14 : 14, duration: 0.62, ease: 'sine.in' }, at);
      tl.to(c.querySelector('.vimg'), { rotationX: 0, duration: 0.62, ease: 'sine.out' }, at + 0.62);
      tl.to(c.querySelector('.vhaze'), { opacity: toGrid ? 0 : haze(p.z), duration: 1.1 }, at);
      if (toGrid)
        tl.fromTo(
          c.querySelector('.vcap'),
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' },
          at + 1.05,
        );
    });
    tl.add(() => {
      s.style.height = `${height}px`;
    });
  };

  const lang = i18n.language;
  const name = (s: Shirt, i: number) => s.title?.[lang] ?? s.title?.en ?? t('shirts.item', { n: i + 1, total: n });

  return (
    <div className={`vault is-${view}`}>
      <div className="vstage" ref={stage}>
        <div className="vcam" ref={cam}>
          <div className="vfloor" ref={floor} aria-hidden="true" />
          <ul className="vlist" aria-label={t('shirts.listLabel')}>
            {items.map((s, i) => (
              <li key={s.src} className="vcard" style={{ zIndex: n - i }}>
                <button
                  type="button"
                  className="vbtn"
                  onClick={() => onOpen(i)}
                  aria-label={t('shirts.open', { name: name(s, i) })}
                >
                  <span className="vbob" style={{ animationDelay: `${-i * 1.7}s` }}>
                    <span className="vlift">
                      <span className="vimg">
                        <img
                          src={s.src}
                          alt=""
                          width={s.w ?? undefined}
                          height={s.h ?? undefined}
                          loading={i < 6 ? 'eager' : 'lazy'}
                          decoding="async"
                          draggable={false}
                        />
                        <span className="vhaze" />
                      </span>
                      <span className="vcap" aria-hidden="true">
                        <b>{String(i + 1).padStart(2, '0')}</b>
                        <span>{s.title?.[lang] ?? s.title?.en ?? ''}</span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {n > 0 && (
        <div className="vswitch" role="group" aria-label={t('shirts.view.label')}>
          <button type="button" aria-pressed={view === 'room'} onClick={() => switchTo('room')}>
            {t('shirts.view.room')}
          </button>
          <span className="vdot" aria-hidden="true" />
          <button type="button" aria-pressed={view === 'grid'} onClick={() => switchTo('grid')}>
            {t('shirts.view.grid')}
          </button>
        </div>
      )}
    </div>
  );
}

/** The photo large, in a modal dialog: arrows go through the collection, Esc closes, focus comes back to the shirt. */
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
          <Vault items={items} onOpen={setOpen} />
          {items.length === 0 && <p className="inner shirts-status">{t('shirts.empty')}</p>}
          <Viewer items={items} index={open} onIndex={setOpen} />
          <Account />
        </>
      )}
    </section>
  );
}
