import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { LANGS, pageOf } from '../i18n/languages';
import { NavContext } from './nav-context';
import { THEME } from './theme';
import { reducedMotion } from './env';
import { blobPath, BUILD, KIND_OF, resetCurtain, TILE_MAX, warmDisc } from './transitions';

const BLOBS = [1.3, 4.1, 2.6].map(blobPath);
import { useRGeom } from './r-shape';

/* Page transitions ("curtain"): the screen is covered in the colour of the next page with its title, the page is
   swapped while it is covered, then it is uncovered. Each destination has its own way of doing it (transitions.ts):
   columns from the draft, flipping cards for Education, sheets for Teaching, a switched-off monitor for Code, a record
   for Music, a burst of the R's four colours for Contact, wavy bands and tags for Sign in / Sign up, liquid shapes for
   Future.
   With reduced motion the page changes at once. Provides NavContext, so every AppLink goes through it. */
/** Milliseconds since a performance.now() time (called from the navigation handler, not during render). */
const msSince = (t: number) => performance.now() - t;

export function PageTransition({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { t, i18n } = useTranslation();
  // the ring of the Contact transition: "write me" in all four languages of the site
  const ring = `${LANGS.map((l) => i18n.getFixedT(l)('contact.writeMe')).join(' ✦ ')} ✦ `.repeat(2);
  // the logo R for the Home transition; the stem is split where its colour changes (as in ShellDefs)
  const r = useRGeom();
  const stemCut = 66 + r.wb / 2;
  const curtain = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const live = useRef({ path: pathname, search, t });
  const q = useRef<{ busy: boolean; pending: string | null }>({ busy: false, pending: null });
  const page = pageOf(pathname);
  // the last click, so the record of the Music transition grows from where you clicked (keyboard: the middle)
  const press = useRef({ x: 0, y: 0, at: -1e9 });

  useEffect(() => {
    live.current = { path: pathname, search, t };
  }, [pathname, search, t]);

  useEffect(() => {
    const down = (e: PointerEvent) => (press.current = { x: e.clientX, y: e.clientY, at: performance.now() });
    window.addEventListener('pointerdown', down, { capture: true, passive: true });
    return () => window.removeEventListener('pointerdown', down, { capture: true });
  }, []);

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
      // the review switches (?motion=, ?intro=) survive the move, nothing else: ?next= or ?deleted= of the sign-in
      // page must not follow you round the site (log 018)
      const keep = new URLSearchParams();
      new URLSearchParams(live.current.search).forEach((v, k) => {
        if (k === 'motion' || k === 'intro') keep.set(k, v);
      });
      const q2 = keep.toString();
      const to = path.includes('?') || !q2 ? path : `${path}?${q2}`;
      if (!cur || !ct || reducedMotion()) {
        void navigate(to);
        return;
      }
      s.busy = true;
      const next = pageOf(path);
      const th = THEME[next];
      cur.style.setProperty('--cc', th.deep);
      cur.style.setProperty('--cg', th.glow);
      ct.style.color = th.ink;
      const kind = KIND_OF[next] ?? 'columns';
      cur.dataset.kind = kind;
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
      // the tags of the bands transition: the same word in the other three languages
      if (kind === 'bands' && next !== 'notFound') {
        const others = LANGS.filter((x) => x !== i18n.language);
        cur.querySelectorAll<HTMLElement>('.btag').forEach((el, i) => {
          const lang = others[i] ?? 'en';
          el.lang = lang;
          el.textContent = i18n.getFixedT(lang)(`common.nav.${next}`);
        });
      }
      resetCurtain(cur);
      const p = press.current;
      const fresh = msSince(p.at) < 1500;
      const tl = gsap.timeline({
        onComplete: () => {
          s.busy = false;
          gsap.set(cur, { visibility: 'hidden' });
          const n = s.pending;
          s.pending = null;
          if (n) run(n);
        },
        onInterrupt: () => {
          s.busy = false;
          root.classList.remove('covering');
        },
      });
      tl.set(cur, { visibility: 'visible' });
      BUILD[kind](tl, {
        cur,
        title: ct,
        chars: [...ct.querySelectorAll<HTMLElement>('.c')],
        // the screen is covered: swap the page; reveals of the new page wait (html.covering) until it is uncovered
        swap: () => {
          root.classList.add('covering');
          void navigate(to);
        },
        uncover: () => root.classList.remove('covering'),
        point: fresh ? { x: p.x, y: p.y } : { x: window.innerWidth / 2, y: window.innerHeight / 2 },
      });
    };
    return run;
  }, [navigate, i18n]);

  // a new page starts at the top, and keyboard / screen reader focus moves to its content (not on a language switch)
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [page]);

  // the record of the Music transition is painted ahead, while nothing happens (log 013)
  useEffect(() => {
    const cur = curtain.current;
    if (!cur || reducedMotion()) return;
    const warm = () => warmDisc(cur, THEME.music.deep);
    // not in old Safari
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(warm, 2500);
    return () => clearTimeout(id);
  }, []);

  useEffect(
    () => () => {
      const cur = curtain.current;
      if (cur) resetCurtain(cur);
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
        <div className="tiles">
          {Array.from({ length: TILE_MAX }, (_, i) => (
            <div key={i} className="tile">
              <i />
              <b />
            </div>
          ))}
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`sheet s${i}`} />
        ))}
        <div className="crt">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="slice" style={{ top: `${(i * 100) / 12}%` }} />
          ))}
        </div>
        <canvas className="disc" />
        <div className="burst">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className={`b${i}`} />
          ))}
        </div>
        <svg className="bring" viewBox="0 0 200 200" focusable="false">
          <defs>
            <path id="bring-path" d="M100 100m-88 0a88 88 0 1 1 176 0a88 88 0 1 1-176 0" />
          </defs>
          <text>
            <textPath href="#bring-path" textLength="550" lengthAdjust="spacing">
              {ring}
            </textPath>
          </text>
        </svg>
        <div className="pieces">
          <i className="pw pw0" />
          <i className="pw pw1" />
          <div className="pr">
            {/* the R of the logo (RMark) in four parts that fly in and snap together, stacked as in RMark (leg, bowl,
                stem on top), then loose bits round it */}
            <svg className="rmark pp pa pa3" viewBox="0 0 100 140" focusable="false">
              <path className="st s3" d={r.d.s3} clipPath="url(#legClip)" />
            </svg>
            <svg className="rmark pp pa pa2" viewBox="0 0 100 140" focusable="false">
              <path className="st s2" d={r.d.s2} />
            </svg>
            <svg className="rmark pp pa pa0" viewBox="0 0 100 140" focusable="false">
              <path className="st s1t" d={`M${r.sx.toFixed(2)} 7V${stemCut.toFixed(2)}`} />
            </svg>
            <svg className="rmark pp pa pa1" viewBox="0 0 100 140" focusable="false">
              <path className="st s1b" d={`M${r.sx.toFixed(2)} ${stemCut.toFixed(2)}V118`} />
            </svg>
            {[5, 6, 7, 8, 9].map((i) => (
              <i key={i} className={`pp pp${i}`} />
            ))}
          </div>
        </div>
        <div className="blobs">
          {BLOBS.map((d, i) => (
            <div key={i} className={`blob bl${i}`}>
              <svg viewBox="-100 -100 200 200" focusable="false">
                <path d={d} />
              </svg>
            </div>
          ))}
        </div>
        <div className="bands">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`bd bd${i}`}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
                <path d="M0 6Q12.5 0 25 6T50 6T75 6T100 6V94Q87.5 100 75 94T50 94T25 94T0 94Z" />
              </svg>
            </div>
          ))}
          <div className="btags">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`btag g${i}`} />
            ))}
          </div>
        </div>
        <div className="ct" ref={title} />
      </div>
    </NavContext.Provider>
  );
}
