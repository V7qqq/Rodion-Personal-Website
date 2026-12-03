import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { Page } from '../i18n/languages';
import { AppLink } from '../shell/app-link';
import { reducedMotion, smallOrTouch } from '../shell/env';
import { body, hop, resting, step, STEP, type World } from './pile-physics';

type Branch = 'study' | 'teach' | 'code' | 'play';

/** Rodion in keywords (log 010: "the home page describes me briefly, in keywords"). Every word is a fact already on
 *  the site; s is the sticker's size. */
type Kw = 'kbtu' | 'is' | 'unt' | 'tutor' | 'rating' | 'lessons' | 'react' | 'oss' | 'guitar' | 'piano' | 'voice';
const KW: { k: Kw; c: Branch; s: number }[] = [
  { k: 'kbtu', c: 'study', s: 1.08 },
  { k: 'is', c: 'study', s: 0.98 },
  { k: 'unt', c: 'study', s: 0.86 },
  { k: 'tutor', c: 'teach', s: 1.0 },
  { k: 'rating', c: 'teach', s: 0.8 },
  { k: 'lessons', c: 'teach', s: 0.94 },
  { k: 'react', c: 'code', s: 1.04 },
  { k: 'oss', c: 'code', s: 0.92 },
  { k: 'guitar', c: 'play', s: 0.96 },
  { k: 'piano', c: 'play', s: 0.88 },
  { k: 'voice', c: 'play', s: 0.82 },
];

const KEYS: { key: Branch; to: Page }[] = [
  { key: 'study', to: 'education' },
  { key: 'teach', to: 'teaching' },
  { key: 'code', to: 'code' },
  { key: 'play', to: 'music' },
];

/** The word's size as a share of the sticker: it has to fit inside the coloured ring on at most two lines. */
function wordScale(word: string): number {
  const parts = word.split(' ');
  let line = word.length;
  if (parts.length > 1 && word.length > 8) {
    // the best place to break it in two
    line = Math.min(
      ...parts.slice(1).map((_, i) => {
        const a = parts.slice(0, i + 1).join(' ').length;
        return Math.max(a, word.length - a - 1);
      }),
    );
  }
  return Math.min(0.3, 1.18 / Math.max(line, 3));
}

/** A cream round sticker like the R sticker of the footer: the word in the middle, its note running round the edge,
 *  a ring in the colour of the branch. */
function Sticker({ word, note }: { word: string; note: string }) {
  const id = `pn${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const unit = `${note} ✦ `;
  const ring = unit.repeat(Math.max(1, Math.round(78 / unit.length)));
  return (
    <span className="stk-in">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs>
          <path id={id} d="M100 100m-80 0a80 80 0 1 1 160 0a80 80 0 1 1-160 0" />
        </defs>
        <circle className="stk-disc" cx="100" cy="100" r="99" />
        <circle className="stk-line" cx="100" cy="100" r="66" />
        <text>
          <textPath href={`#${id}`} textLength="500" lengthAdjust="spacing">
            {ring}
          </textPath>
        </text>
      </svg>
      <span className="stk-w" style={{ '--k': wordScale(word) } as CSSProperties}>
        <b>{word}</b>
        <span className="sr">{note}</span>
      </span>
    </span>
  );
}

/** Rodion in eleven words, and the four ways in (log 010: "the buttons appear when you scroll down, and they must be
 *  very beautiful"). When the block scrolls into view, four big keys in the colours of the R rise from the bottom
 *  and eleven round stickers rain down on them, each over the key of its branch; they bounce, roll, pile up and
 *  stand upright again like roly-poly toys. With a mouse you can grab a sticker and throw it; hovering a key makes
 *  its stickers hop. The stickers are a plain list for screen readers and the keys a plain nav of four links.
 *  Reduced motion: no physics, the stickers stand in a row over the keys. */
export function KeywordPile() {
  const { t } = useTranslation();
  const box = useRef<HTMLElement>(null);
  const [still] = useState(reducedMotion);

  useEffect(() => {
    const el = box.current;
    if (!el || still) return;
    const stage = el.querySelector<HTMLElement>('.pile-stage');
    const items = [...el.querySelectorAll<HTMLElement>('.stk')];
    const keys = [...el.querySelectorAll<HTMLElement>('.key')];
    if (!stage || !items.length) return;
    const touch = smallOrTouch();
    const world: World = { w: 1, h: 1, g: 2400, bodies: items.map(() => body(0, 0, 40)), boxes: [] };
    const colOf = items.map((it) =>
      Math.max(
        0,
        KEYS.findIndex((k) => k.key === it.dataset.c),
      ),
    );
    let raf = 0;
    let last = 0;
    let acc = 0;
    let calmFor = 0;
    let onScreen = false;
    let dropped = false;
    const timers: number[] = [];

    const draw = () => {
      world.bodies.forEach((p, i) => {
        const it = items[i];
        if (!it || !p.live) return;
        it.style.transform = `translate3d(${(p.x - p.r).toFixed(1)}px, ${(p.y - p.r).toFixed(1)}px, 0) rotate(${p.a.toFixed(3)}rad)`;
      });
    };
    const tick = (now: number) => {
      raf = 0;
      acc += Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      while (acc >= STEP) {
        step(world);
        acc -= STEP;
      }
      draw();
      calmFor = resting(world) ? calmFor + 1 : 0;
      // sleep once everything has stood still for half a second, and while the block is off screen
      if (onScreen && calmFor < 30) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      calmFor = 0;
      if (!raf && onScreen) raf = requestAnimationFrame(tick);
    };

    // the keys are the floor: their tops are where the stickers land
    const measure = () => {
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      const fx = sw / world.w;
      const fy = sh / world.h;
      // from the layout, not from the screen: before the drop the keys are still moved down out of sight
      world.boxes = keys.map((k) => {
        const nav = k.offsetParent as HTMLElement | null;
        const l = k.offsetLeft + (nav && nav !== stage ? nav.offsetLeft : 0);
        const tp = k.offsetTop + (nav && nav !== stage ? nav.offsetTop : 0);
        return { l, t: tp, r: l + k.offsetWidth, b: tp + k.offsetHeight };
      });
      const top = Math.min(...world.boxes.map((b) => b.t));
      const base = Math.min(sw * (touch ? 0.12 : 0.078), sh * 0.105, top * 0.3);
      world.bodies.forEach((p, i) => {
        p.r = base * (KW[i]?.s ?? 1);
        if (dropped) {
          p.x *= fx;
          p.y *= fy;
        }
        const it = items[i];
        if (it) it.style.setProperty('--d', `${(p.r * 2).toFixed(1)}px`);
      });
      world.w = sw;
      world.h = sh;
      world.g = window.innerHeight * 3;
      draw();
      wake();
    };

    // the drop: the keys rise first (CSS, .on), then the stickers fall one by one over their own key
    const drop = () => {
      dropped = true;
      el.classList.add('on');
      const order = items.map((_, i) => i).sort((a, b) => ((a * 7) % 11) - ((b * 7) % 11));
      order.forEach((i, n) => {
        timers.push(
          window.setTimeout(
            () => {
              const p = world.bodies[i];
              const k = world.boxes[colOf[i] ?? 0];
              const it = items[i];
              if (!p || !k || !it) return;
              const span = Math.max(0, k.r - k.l - 2 * p.r);
              p.x = k.l + p.r + span * (0.15 + 0.7 * ((n * 0.618) % 1));
              p.y = -p.r * 1.3;
              p.vx = (Math.random() - 0.5) * 160;
              p.vy = 200;
              p.a = (Math.random() - 0.5) * 1.6;
              p.w = (Math.random() - 0.5) * 6;
              p.live = true;
              it.classList.add('live');
              wake();
            },
            520 + n * 120,
          ),
        );
      });
    };

    // without IntersectionObserver (old browsers, jsdom) the stickers simply drop at once
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        ([e]) => {
          onScreen = !!e?.isIntersecting;
          if (onScreen && !dropped && (e?.intersectionRatio ?? 0) >= 0.3) drop();
          if (onScreen) wake();
        },
        { threshold: [0, 0.3] },
      );
      io.observe(el);
    } else {
      onScreen = true;
      drop();
    }
    measure();
    window.addEventListener('resize', measure);

    // grab and throw (mouse and pen; on touch the page must keep scrolling, so a tap makes a sticker hop instead)
    const offs = items.map((it, i) => {
      const p = world.bodies[i];
      if (!p) return () => {};
      let px = 0;
      let py = 0;
      let pt = 0;
      let dx = 0;
      let dy = 0;
      let moved = 0;
      const sr = () => stage.getBoundingClientRect();
      const down = (e: PointerEvent) => {
        if (!p.live) return;
        if (e.pointerType === 'touch') {
          hop(p, world.g, p.r * 1.6, (Math.random() - 0.5) * 8);
          wake();
          return;
        }
        e.preventDefault();
        it.setPointerCapture(e.pointerId);
        const r = sr();
        dx = p.x - (e.clientX - r.left);
        dy = p.y - (e.clientY - r.top);
        px = e.clientX;
        py = e.clientY;
        pt = e.timeStamp;
        moved = 0;
        p.held = true;
        p.vx = p.vy = 0;
        it.classList.add('held');
        wake();
      };
      const move = (e: PointerEvent) => {
        if (!p.held) return;
        const r = sr();
        p.x = Math.max(p.r, Math.min(world.w - p.r, e.clientX - r.left + dx));
        p.y = Math.min(world.h - p.r, e.clientY - r.top + dy);
        const ms = Math.max(1, e.timeStamp - pt);
        // the throw speed is what the mouse did lately, smoothed
        p.vx = p.vx * 0.5 + ((e.clientX - px) / ms) * 1000 * 0.5;
        p.vy = p.vy * 0.5 + ((e.clientY - py) / ms) * 1000 * 0.5;
        p.w = p.vx / p.r / 3;
        moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
        px = e.clientX;
        py = e.clientY;
        pt = e.timeStamp;
        wake();
      };
      const up = () => {
        if (!p.held) return;
        p.held = false;
        it.classList.remove('held');
        if (moved < 4) hop(p, world.g, p.r * 1.4, (Math.random() - 0.5) * 8); // a click without a drag: a hop
        wake();
      };
      it.addEventListener('pointerdown', down);
      it.addEventListener('pointermove', move);
      it.addEventListener('pointerup', up);
      it.addEventListener('pointercancel', up);
      return () => {
        it.removeEventListener('pointerdown', down);
        it.removeEventListener('pointermove', move);
        it.removeEventListener('pointerup', up);
        it.removeEventListener('pointercancel', up);
      };
    });

    // a key under the mouse (or in focus) makes the stickers lying on it hop
    const hopOn = (ki: number) => {
      const k = world.boxes[ki];
      if (!k) return;
      world.bodies.forEach((p) => {
        if (p.live && !p.held && p.x > k.l - p.r * 0.3 && p.x < k.r + p.r * 0.3 && p.y > k.t - p.r * 4.5)
          hop(p, world.g, p.r * (0.5 + Math.random() * 0.5), (Math.random() - 0.5) * 5);
      });
      wake();
    };
    const keyOffs = keys.map((k, i) => {
      const on = (e: Event) => {
        if (e instanceof PointerEvent && e.pointerType === 'touch') return;
        hopOn(i);
      };
      k.addEventListener('pointerenter', on);
      k.addEventListener('focus', on);
      return () => {
        k.removeEventListener('pointerenter', on);
        k.removeEventListener('focus', on);
      };
    });

    return () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', measure);
      offs.forEach((f) => f());
      keyOffs.forEach((f) => f());
      el.classList.remove('on');
      items.forEach((it) => {
        it.style.transform = '';
        it.classList.remove('live', 'held');
      });
    };
  }, [still]);

  return (
    <section className={`pile${still ? ' still' : ''}`} ref={box} aria-labelledby="pile-t">
      <div className="pile-stage">
        <header className="pile-head">
          <h2 className="pile-t" id="pile-t">
            {t('home.kwTitle')}
          </h2>
          {!still && (
            <p className="pile-hint" aria-hidden="true">
              {t('home.pileHint')}
            </p>
          )}
        </header>
        <ul className="pile-kw">
          {KW.map(({ k, c }) => (
            <li key={k} className="stk" data-c={c} style={{ '--sc': `var(--c-${c})` } as CSSProperties}>
              <Sticker word={t(`home.kw.${k}.word`)} note={t(`home.kw.${k}.note`)} />
            </li>
          ))}
        </ul>
        <nav className="keys" aria-label={t('home.branchesLabel')}>
          {KEYS.map(({ key, to }, i) => (
            <AppLink key={key} to={to} className="key" style={{ '--kc': `var(--c-${key})`, '--i': i } as CSSProperties}>
              <span className="key-face">
                <span className="key-s">{t(`home.doors.${key}`)}</span>
                <b className="key-l">{t(`home.branches.${key}`)}</b>
              </span>
            </AppLink>
          ))}
        </nav>
      </div>
    </section>
  );
}
