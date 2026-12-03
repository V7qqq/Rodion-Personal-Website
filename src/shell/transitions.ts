import { gsap } from 'gsap';
import type { Page } from '../i18n/languages';

/* Page transitions, one per destination (Rodion: "every page its own transition"). Each one covers the screen in
   the colour of the next page with its title, calls swap() while the screen is covered, then uncovers it.
   Transform and opacity only. The curtain markup they use is rendered by PageTransition.
   - columns: five columns sweep up and fall away (the approved draft; Home, Future, Contact, 404)
   - tiles (Education): a wave of cards flips from exercise-book paper to KBTU blue, starting where you clicked;
     the title turns over in 3D; the cards flip back to paper and shrink away from the middle out
   - sheets (Teaching): three sheets slide on at an angle, like pages of an exercise book, and slide off the other way
   - crt (Code): scan lines slide in from alternating sides, the title decodes from random code glyphs, and the screen
     switches off like an old monitor (to a line, to a dot)
   - vinyl (Music): a record grows from the point you clicked, turning, and spins away into the centre
   - burst (Contact): the four colours of the R burst out of the point you clicked one after another, then the cream
     of Contact; a ring of "write me" in the four languages spins in around the title, whose letters pop up; on the
     way out the circles close one by one into the middle, so the colours flash past in reverse */
export type Kind = 'columns' | 'tiles' | 'sheets' | 'crt' | 'vinyl' | 'burst';

export const KIND_OF: Partial<Record<Page | 'notFound', Kind>> = {
  education: 'tiles',
  teaching: 'sheets',
  code: 'crt',
  music: 'vinyl',
  contact: 'burst',
};

export type Ctx = {
  cur: HTMLElement;
  title: HTMLElement;
  chars: HTMLElement[];
  /** Swaps the page; runs while the screen is covered. */
  swap: () => void;
  /** Lets the new page's reveals play (removes html.covering). */
  uncover: () => void;
  /** Where the click was (or the middle of the screen for the keyboard). */
  point: { x: number; y: number };
};

/** How far a title letter hides below (or above) its line. The line box has .26em of room under the letters for
 *  descenders, so 110 % left the top of a capital peeking out (Rodion: "a small part of the first letter"). */
const HIDE = 150;

const q = (c: Ctx, sel: string) => [...c.cur.querySelectorAll<HTMLElement>(sel)];

function columns(tl: gsap.core.Timeline, c: Ctx) {
  const cols = q(c, '.col');
  tl.fromTo(
    cols,
    { scaleY: 0, transformOrigin: '50% 100%' },
    { scaleY: 1, duration: 0.75, ease: 'expo.inOut', stagger: 0.055 },
  )
    .fromTo(c.chars, { yPercent: HIDE }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 }, '-=.35')
    .add(c.swap)
    .to(c.chars, { yPercent: -HIDE, duration: 0.5, ease: 'expo.in', stagger: 0.02 }, '+=.2')
    .to(cols, { scaleY: 0, transformOrigin: '50% 0%', duration: 0.75, ease: 'expo.inOut', stagger: 0.055 }, '-=.2')
    .add(c.uncover, '-=.55');
}

/** Grid of the tiles transition: fewer, bigger cards on a phone. PageTransition renders TILE_MAX of them. */
export const TILE_MAX = 84;
const tileGrid = () => (window.innerWidth < 768 ? { cols: 5, rows: 8 } : { cols: 12, rows: 7 });

function tiles(tl: gsap.core.Timeline, c: Ctx) {
  const box = c.cur.querySelector<HTMLElement>('.tiles');
  if (!box) return columns(tl, c);
  const { cols, rows } = tileGrid();
  const n = cols * rows;
  box.style.setProperty('--tc', String(cols));
  box.style.setProperty('--tr', String(rows));
  const all = q(c, '.tile');
  all.forEach((t, i) => {
    t.style.display = i < n ? '' : 'none';
    t.classList.toggle('alt', ((i % cols) + Math.floor(i / cols)) % 2 === 1); // checkerboard of two blues
  });
  const ts = all.slice(0, n);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const diag = Math.hypot(W, H);
  const centre = (i: number) => ({ x: ((i % cols) + 0.5) * (W / cols), y: (Math.floor(i / cols) + 0.5) * (H / rows) });
  const fromClick = ts.map((_, i) => Math.hypot(centre(i).x - c.point.x, centre(i).y - c.point.y) / diag);
  const fromMiddle = ts.map((_, i) => Math.hypot(centre(i).x - W / 2, centre(i).y - H / 2) / diag);

  tl.set(ts, { transformPerspective: 1000, rotateY: 180, rotateX: 0, scale: 0 })
    .to(ts, {
      rotateY: 0,
      scale: 1,
      duration: 0.75,
      ease: 'power3.out',
      stagger: (i: number) => (fromClick[i] ?? 0) * 0.5,
    })
    .fromTo(
      c.chars,
      { rotateX: -100, yPercent: 30, opacity: 0, transformPerspective: 700, transformOrigin: '50% 100%' },
      { rotateX: 0, yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.035 },
      '-=.45',
    )
    .add(c.swap)
    .to(
      c.chars,
      { rotateX: 100, opacity: 0, duration: 0.45, ease: 'power3.in', stagger: 0.02, transformOrigin: '50% 0%' },
      '+=.15',
    )
    .to(
      ts,
      {
        rotateY: -180,
        rotateX: 25,
        scale: 0,
        duration: 0.7,
        ease: 'power3.in',
        stagger: (i: number) => (fromMiddle[i] ?? 0) * 0.45,
      },
      '-=.2',
    )
    .add(c.uncover, '-=.6');
}

function sheets(tl: gsap.core.Timeline, c: Ctx) {
  const sh = q(c, '.sheet');
  tl.fromTo(
    sh,
    { xPercent: 70, yPercent: 120, rotate: 16 },
    { xPercent: 0, yPercent: 0, rotate: 0, duration: 0.95, ease: 'expo.inOut', stagger: 0.09 },
  )
    .fromTo(
      c.chars,
      { yPercent: HIDE, rotate: 8 },
      { yPercent: 0, rotate: 0, duration: 0.75, ease: 'expo.out', stagger: 0.025 },
      '-=.4',
    )
    .add(c.swap)
    .to(c.chars, { yPercent: -HIDE, rotate: -6, duration: 0.5, ease: 'expo.in', stagger: 0.015 }, '+=.15')
    // the top sheet leaves first, as if the page were turned
    .to(
      [...sh].reverse(),
      { xPercent: -70, yPercent: -120, rotate: -16, duration: 0.95, ease: 'expo.inOut', stagger: 0.09 },
      '-=.25',
    )
    .add(c.uncover, '-=.75');
}

const GLYPHS = '{}[]<>/=;:_#$01';

function crt(tl: gsap.core.Timeline, c: Ctx) {
  const box = c.cur.querySelector<HTMLElement>('.crt');
  const sl = q(c, '.slice');
  const final = c.chars.map((ch) => ch.textContent ?? '');
  const dec = { p: 0 };
  const scramble = () => {
    const n = final.length;
    c.chars.forEach((ch, i) => {
      const f = final[i] ?? '';
      if (f.trim() === '') return;
      ch.textContent = i / n < dec.p ? f : (GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? f);
    });
  };
  if (box) tl.set(box, { scaleX: 1, scaleY: 1, opacity: 1 });
  tl.set(c.title, { scaleX: 1, scaleY: 1, opacity: 1 })
    .fromTo(
      sl,
      { xPercent: (i: number) => (i % 2 ? 101 : -101) },
      { xPercent: 0, duration: 0.6, ease: 'expo.out', stagger: { each: 0.035, from: 'center' } },
    )
    .fromTo(c.chars, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.02 }, '-=.35')
    .fromTo(dec, { p: 0 }, { p: 1.05, duration: 0.6, ease: 'none', onUpdate: scramble }, '<')
    .add(c.swap)
    // switch-off: the picture squeezes to a bright line, the line to a dot, and the dot goes out
    .to([box, c.title], { scaleY: 0.012, duration: 0.32, ease: 'power4.in' }, '+=.25')
    .to([box, c.title], { scaleX: 0, duration: 0.22, ease: 'power3.in' })
    .add(c.uncover, '-=.4')
    .to([box, c.title], { opacity: 0, duration: 0.1 });
}

function vinyl(tl: gsap.core.Timeline, c: Ctx) {
  const disc = c.cur.querySelector<HTMLElement>('.disc');
  if (!disc) return columns(tl, c);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const { x, y } = c.point;
  // big enough to cover the screen from the click point
  const r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  tl.set(disc, { width: r * 2, height: r * 2, left: x - r, top: y - r, x: 0, y: 0 })
    .fromTo(disc, { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 1, ease: 'expo.inOut' })
    .fromTo(
      c.chars,
      { yPercent: 110, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.03 },
      '-=.4',
    )
    .add(c.swap)
    .to(c.chars, { scale: 0.6, opacity: 0, duration: 0.45, ease: 'power3.in', stagger: 0.015 }, '+=.15')
    .to(disc, { scale: 0, rotate: 260, x: W / 2 - x, y: H / 2 - y, duration: 1, ease: 'expo.inOut' }, '-=.3')
    .add(c.uncover, '-=.7');
}

function burst(tl: gsap.core.Timeline, c: Ctx) {
  const discs = q(c, '.burst i'); // blue, teal, pink, orange, cream
  const ring = c.cur.querySelector<HTMLElement>('.bring');
  if (!discs.length || !ring) return columns(tl, c);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const { x, y } = c.point;
  const r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.02;
  tl.set(discs, { width: r * 2, height: r * 2, left: x - r, top: y - r, x: 0, y: 0, scale: 0 })
    .set(ring, { opacity: 0 })
    .to(discs, { scale: 1, duration: 1.05, ease: 'expo.inOut', stagger: 0.085 })
    .fromTo(
      ring,
      { scale: 2.4, rotate: -140, opacity: 0 },
      { scale: 1, rotate: 0, opacity: 1, duration: 1.1, ease: 'expo.out' },
      '-=.5',
    )
    .fromTo(
      c.chars,
      { yPercent: 40, scale: 0, rotate: (i: number) => (i % 2 ? 28 : -28), opacity: 0 },
      { yPercent: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.75, ease: 'back.out(2.4)', stagger: 0.04 },
      '<.1',
    )
    .add(c.swap)
    .to(ring, { rotate: 70, duration: 0.6, ease: 'none' })
    .to(
      c.chars,
      {
        scale: 0,
        rotate: (i: number) => (i % 2 ? -30 : 30),
        opacity: 0,
        duration: 0.4,
        ease: 'power3.in',
        stagger: 0.02,
      },
      '<.15',
    )
    .to(ring, { scale: 0.2, rotate: 260, opacity: 0, duration: 0.6, ease: 'power3.in' }, '<')
    // the circles close one by one into the middle, the cream first: the four colours flash past in reverse
    .to(
      [...discs].reverse(),
      { scale: 0, x: W / 2 - x, y: H / 2 - y, duration: 0.95, ease: 'expo.inOut', stagger: 0.075 },
      '-=.3',
    )
    .add(c.uncover, '-=.7');
}

export const BUILD: Record<Kind, (tl: gsap.core.Timeline, c: Ctx) => void> = {
  columns,
  tiles,
  sheets,
  crt,
  vinyl,
  burst,
};

/** Puts every curtain layer back to "off screen", so a transition interrupted halfway leaves nothing behind. */
export function resetCurtain(cur: HTMLElement) {
  const all = cur.querySelectorAll<HTMLElement>('.col, .tile, .sheet, .slice, .disc, .crt, .ct, .burst i, .bring');
  gsap.killTweensOf(all);
  gsap.set(cur.querySelectorAll('.col'), { scaleY: 0 });
  gsap.set(cur.querySelectorAll('.tile'), { scale: 0 });
  gsap.set(cur.querySelectorAll('.sheet'), { x: 0, y: 0, xPercent: 70, yPercent: 120, rotate: 16 });
  gsap.set(cur.querySelectorAll('.slice'), { x: 0, xPercent: 101 });
  gsap.set(cur.querySelectorAll('.disc, .burst i'), { scale: 0, x: 0, y: 0 });
  gsap.set(cur.querySelectorAll('.bring'), { opacity: 0 });
  gsap.set(cur.querySelectorAll('.crt, .ct'), { clearProps: 'transform,opacity' });
}
