import { gsap } from 'gsap';
import type { Route } from '../i18n/languages';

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
     way out the circles close one by one into the middle, so the colours flash past in reverse
   - pieces (Home), after nodcoding.com (log 015): a pink wave with a domed top rises from below and the night
     follows it; on the night the R of the logo snaps together from its four parts, then the night
     and the R rise away on Home (the accordion bellows of log 014 was rejected)
   - bands (Sign in, Sign up), after Oslo Innovation Week (log 017, DEC-43): wavy bands of yellow, coral and plum sweep
     up the screen at a slant; on the plum the title pops up as a tilted yellow tag, with the same word in the other
     three languages on tags round it; then the bands sweep on and away, the plum first
   - blobs (Future), after Women Rise (log 017, DEC-45): three liquid shapes with wobbly edges flood in from the
     bottom and the right, pale lilac, lilac, then the violet of Future, turning as they grow; the title rises on the
     violet; then they drain back into the edges, the violet first */
type Kind = 'columns' | 'tiles' | 'sheets' | 'crt' | 'vinyl' | 'burst' | 'pieces' | 'bands' | 'blobs';

export const KIND_OF: Partial<Record<Route | 'notFound', Kind>> = {
  home: 'pieces',
  education: 'tiles',
  teaching: 'sheets',
  code: 'crt',
  music: 'vinyl',
  contact: 'burst',
  future: 'blobs',
  login: 'bands',
  register: 'bands',
};

type Ctx = {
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

/** Paints the record of the vinyl transition into its canvas, once (again only when the size or colour changes): the
 *  same layers the CSS gradients drew before log 013, bottom to top: the colour of the page, the grooves, a sheen that
 *  shows the turn, and the label with its hole. A painted record is only scaled and turned by the compositor; the CSS
 *  gradients were rasterised again at every new size of the growing disc, which stuttered on the first visit. */
function paintDisc(cv: HTMLCanvasElement, r: number, color: string) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.min(2048, Math.ceil(2 * r * dpr));
  const key = `${px}|${color}`;
  if (cv.dataset.key === key) return;
  const g = cv.getContext('2d');
  if (!g) return;
  cv.width = px;
  cv.height = px;
  const R = px / 2;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) * (px / (2 * r));
  const TAU = Math.PI * 2;
  g.save();
  g.beginPath();
  g.arc(R, R, R, 0, TAU);
  g.clip();
  g.fillStyle = color;
  g.fillRect(0, 0, px, px);
  // grooves: a dark ring .15rem wide every 1.05rem (was repeating-radial-gradient(… 0 .9rem, … .9rem 1.05rem))
  g.strokeStyle = 'rgba(3, 4, 10, 0.16)';
  g.lineWidth = 0.15 * rem;
  for (let k = 0; (k * 1.05 + 0.9) * rem < R; k++) {
    g.beginPath();
    g.arc(R, R, (k * 1.05 + 0.975) * rem, 0, TAU);
    g.stroke();
  }
  // the sheen (was conic-gradient(from 20deg, …)); CSS turns from the top, the canvas from the right
  if (typeof g.createConicGradient === 'function') {
    const sheen = g.createConicGradient(((20 - 90) * Math.PI) / 180, R, R);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(0.12, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.48, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.58, 'rgba(255, 255, 255, 0.16)');
    sheen.addColorStop(0.7, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, px, px);
  }
  // the label (was radial-gradient(circle, …), whose 100 % is the farthest corner of the square: r·√2)
  const label = g.createRadialGradient(R, R, 0, R, R, R * Math.SQRT2);
  label.addColorStop(0, '#0b0a12');
  label.addColorStop(0.012, '#0b0a12');
  label.addColorStop(0.013, color);
  label.addColorStop(0.09, color);
  label.addColorStop(0.092, 'rgba(11, 10, 18, 0.5)');
  label.addColorStop(0.096, 'rgba(11, 10, 18, 0.5)');
  label.addColorStop(0.098, 'rgba(11, 10, 18, 0)');
  label.addColorStop(1, 'rgba(11, 10, 18, 0)');
  g.fillStyle = label;
  g.fillRect(0, 0, px, px);
  g.restore();
  cv.dataset.key = key;
}

/** Paints the record once while the browser is idle after the first load (for a click in the middle of the screen),
 *  so its first frame on the way to Music does not cost the GPU a hitch; a click elsewhere repaints it quickly. */
export function warmDisc(cur: HTMLElement, color: string) {
  const cv = cur.querySelector<HTMLCanvasElement>('canvas.disc');
  if (!cv) return;
  paintDisc(cv, Math.hypot(window.innerWidth / 2, window.innerHeight / 2), color);
  cv.getContext('2d')?.getImageData(0, 0, 1, 1); // makes the GPU really draw it now
}

/** Holds the timeline at this point until the new page has drawn its first frames. The first paint of a page (the
 *  Music poster: huge letters filled with gradients) can take a GPU a few frames the first time; the swap is placed
 *  where nothing on the curtain moves, and on a slow machine the curtain simply waits here a little longer instead
 *  of jumping. On a fast one the page is long ready and nothing changes. */
function settled(tl: gsap.core.Timeline, c: Ctx) {
  let ready = false;
  let wake: (() => void) | null = null;
  const done = () => {
    if (ready) return;
    ready = true;
    wake?.();
  };
  const swap = () => {
    c.swap();
    // ready after two smooth frames in a row once the page is in; never waits more than a second
    let last = 0;
    let smooth = 0;
    let n = 0;
    const tick = (now: number) => {
      if (ready) return;
      if (last && now - last < 34) smooth++;
      else smooth = 0;
      last = now;
      if (++n > 2 && smooth >= 2) done();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.setTimeout(done, 1000);
  };
  const gate = () => {
    if (ready) return;
    tl.pause();
    wake = () => tl.resume();
  };
  return { swap, gate };
}

function vinyl(tl: gsap.core.Timeline, c: Ctx) {
  const disc = c.cur.querySelector<HTMLCanvasElement>('canvas.disc');
  if (!disc) return columns(tl, c);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const { x, y } = c.point;
  // big enough to cover the screen from the click point
  const r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  paintDisc(disc, r, getComputedStyle(c.cur).getPropertyValue('--cc').trim() || '#FFB13B');
  const page = settled(tl, c);
  tl.set(disc, { width: r * 2, height: r * 2, left: x - r, top: y - r, x: 0, y: 0 })
    .fromTo(disc, { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 1, ease: 'expo.inOut' })
    .addLabel('full')
    .fromTo(
      c.chars,
      { yPercent: 110, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.03 },
      'full-=.4',
    )
    // the record covers the screen and stands still, the title has nearly landed: the new page comes in now
    .add(page.swap, 'full+=.15')
    .add(page.gate, '+=.15')
    .to(c.chars, { scale: 0.6, opacity: 0, duration: 0.45, ease: 'power3.in', stagger: 0.015 }, '<')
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

/** Pieces of the pieces transition: the four parts of the logo R and five loose bits (PageTransition). */
const PIECES = 9;

function pieces(tl: gsap.core.Timeline, c: Ctx) {
  const waves = q(c, '.pw');
  const bits = q(c, '.pp');
  const [pink, night] = waves;
  if (!pink || !night || bits.length < PIECES) return columns(tl, c);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const ry = H * 0.45; // the dome (border-radius 50% / 45vh) of a wave 124vw wide
  const rx = W * 0.62;
  // the dome's ends are past the screen edges: this high it covers the screen corners too
  const up = -ry * (1 - Math.sqrt(1 - (W / 2 / rx) ** 2)) - 2;
  const gone = -(H + 2 * ry) - 4; // and this high its lower dome has left the top
  // where each shape flies in from: around the R, a little further for the loose bits (fixed, so it looks the same)
  const from = (i: number) => {
    const a = i * 2.39996; // golden angle
    const d = (i < 4 ? 0.22 : 0.36) * Math.min(W, H * 1.6);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d };
  };
  const page = settled(tl, c);
  tl.set(waves, { y: H + 2 })
    .set(bits, { x: 0, y: 0, rotate: 0, scale: 0, opacity: 1 })
    .to(pink, { y: up, duration: 0.9, ease: 'expo.inOut' })
    .to(night, { y: up, duration: 0.9, ease: 'expo.inOut' }, '<.12')
    .addLabel('shut')
    // the night is still and empty: the new page comes in now, and the curtain waits until it has drawn
    .add(page.swap, 'shut+=.02')
    .set(pink, { y: H + 2 }, 'shut+=.05')
    .add(page.gate, 'shut+=.1')
    // the R snaps together: each shape springs in from around it
    .fromTo(
      bits,
      {
        x: (i: number) => from(i).x,
        y: (i: number) => from(i).y,
        rotate: (i: number) => (i % 2 ? 140 : -140),
        scale: 0,
      },
      { x: 0, y: 0, rotate: 0, scale: 1, duration: 0.75, ease: 'back.out(1.6)', stagger: 0.045 },
      'shut+=.12',
    )
    .fromTo(c.chars, { yPercent: HIDE }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 }, 'shut+=.35')
    .to(c.chars, { yPercent: -HIDE, duration: 0.4, ease: 'expo.in', stagger: 0.02 }, 'shut+=1.2')
    // everything rises away on Home: the night with its lower dome, the shapes with it, a little behind and turning
    .to(night, { y: gone, duration: 1, ease: 'expo.inOut' }, '<.2')
    .to(
      bits,
      {
        y: -H * 1.05,
        rotate: (i: number) => (i % 2 ? 70 : -70),
        duration: 0.95,
        ease: 'expo.inOut',
        stagger: { each: 0.025, from: 'end' },
      },
      '<-.08',
    )
    .add(c.uncover, '<.35');
}

/** Where a band waits: off the screen (±88 % of its height) or covering it (0). The bands of this transition and of
 *  the menu are 125 × 160 vmax with waves 12 % deep at both ends (.bands and .mbands in shell.css); this one is
 *  turned -16°. */
export const BAND_OFF = 88;
/** The outline of a band in a 100 × 100 box: straight sides, waves at both ends. */
export const BAND_PATH = 'M0 6Q12.5 0 25 6T50 6T75 6T100 6V94Q87.5 100 75 94T50 94T25 94T0 94Z';

function bands(tl: gsap.core.Timeline, c: Ctx) {
  const bs = q(c, '.bd'); // yellow, coral, plum
  const tags = q(c, '.btag');
  const word = c.title.querySelector<HTMLElement>('.w');
  if (bs.length < 3 || !word) return columns(tl, c);
  tl.set(bs, { y: 0, yPercent: BAND_OFF })
    .set([word, ...tags], { scale: 0 })
    .to(bs, { yPercent: 0, duration: 0.95, ease: 'expo.inOut', stagger: 0.11 })
    .fromTo(word, { scale: 0, rotate: -28 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2)' }, '-=.35')
    .fromTo(c.chars, { yPercent: HIDE }, { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.03 }, '<.05')
    .fromTo(
      tags,
      { scale: 0, rotate: (i: number) => (i % 2 ? 30 : -30) },
      { scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2.2)', stagger: 0.07 },
      '<.1',
    )
    .add(c.swap)
    .to([word, ...tags], { scale: 0, rotate: 18, duration: 0.35, ease: 'power3.in', stagger: 0.03 }, '+=.25')
    .to([...bs].reverse(), { yPercent: -BAND_OFF, duration: 0.95, ease: 'expo.inOut', stagger: 0.09 }, '-=.15')
    .add(c.uncover, '-=.75');
}

/** A shape with a wobbly edge for the blobs transition, in a -100…100 box: a smooth closed curve through 14 points
 *  whose distance from the middle swings between about 73 and 99 (so 73 % of the box always covers). */
export function blobPath(seed: number) {
  const n = 14;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 86 + 8 * Math.sin(3 * a + seed) + 5 * Math.sin(5 * a + seed * 2.3);
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });
  const at = (i: number) => pts[(i + n) % n] ?? [0, 0];
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(at(0)[0])} ${f(at(0)[1])}`;
  for (let i = 0; i < n; i++) {
    // Catmull-Rom through the points, as cubic Béziers
    const [x0, y0] = at(i - 1);
    const [x1, y1] = at(i);
    const [x2, y2] = at(i + 1);
    const [x3, y3] = at(i + 2);
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`;
  }
  return `${d}Z`;
}

function blobs(tl: gsap.core.Timeline, c: Ctx) {
  const bl = q(c, '.blob');
  if (bl.length < 3) return columns(tl, c);
  const W = window.innerWidth;
  const H = window.innerHeight;
  // where each one wells up: the bottom a third of the way across, the right edge, the bottom-right corner
  const centres = [
    { x: W * 0.28, y: H },
    { x: W, y: H * 0.38 },
    { x: W, y: H },
  ];
  const page = settled(tl, c);
  bl.forEach((b, i) => {
    const o = centres[i] ?? { x: W, y: H };
    // far enough for the narrowest part of the shape (73 % of its half-size) to reach the farthest corner
    const far = Math.hypot(Math.max(o.x, W - o.x), Math.max(o.y, H - o.y));
    const s = (far / 0.73) * 1.02;
    gsap.set(b, { width: s * 2, height: s * 2, left: o.x - s, top: o.y - s, x: 0, y: 0, scale: 0, rotate: -40 });
  });
  tl.to(bl, { scale: 1, rotate: 0, duration: 1.15, ease: 'power3.inOut', stagger: 0.16 })
    .addLabel('full', '-=.1')
    .fromTo(
      c.chars,
      { yPercent: HIDE, rotate: 6 },
      { yPercent: 0, rotate: 0, duration: 0.75, ease: 'expo.out', stagger: 0.03 },
      'full-=.35',
    )
    .add(page.swap, 'full+=.1')
    .add(page.gate, '+=.15')
    .to(c.chars, { yPercent: -HIDE, duration: 0.45, ease: 'expo.in', stagger: 0.02 }, '<')
    // they drain back into the edges they came from, the violet first, still turning
    .to([...bl].reverse(), { scale: 0, rotate: 45, duration: 0.95, ease: 'power3.inOut', stagger: 0.12 }, '-=.15')
    .add(c.uncover, '-=.85');
}

export const BUILD: Record<Kind, (tl: gsap.core.Timeline, c: Ctx) => void> = {
  columns,
  tiles,
  sheets,
  crt,
  vinyl,
  burst,
  pieces,
  bands,
  blobs,
};

/** Puts every curtain layer back to "off screen", so a transition interrupted halfway leaves nothing behind. */
export function resetCurtain(cur: HTMLElement) {
  const all = cur.querySelectorAll<HTMLElement>(
    '.col, .tile, .sheet, .slice, .disc, .crt, .ct, .burst i, .bring, .bd, .btag',
  );
  gsap.killTweensOf(all);
  gsap.set(cur.querySelectorAll('.col'), { scaleY: 0 });
  gsap.set(cur.querySelectorAll('.tile'), { scale: 0 });
  gsap.set(cur.querySelectorAll('.sheet'), { x: 0, y: 0, xPercent: 70, yPercent: 120, rotate: 16 });
  gsap.set(cur.querySelectorAll('.slice'), { x: 0, xPercent: 101 });
  gsap.set(cur.querySelectorAll('.disc, .burst i, .blob'), { scale: 0, x: 0, y: 0 });
  gsap.set(cur.querySelectorAll('.bring'), { opacity: 0 });
  gsap.set(cur.querySelectorAll('.bd'), { y: 0, yPercent: BAND_OFF });
  gsap.set(cur.querySelectorAll('.btag'), { scale: 0 });
  gsap.set(cur.querySelectorAll('.crt, .ct'), { clearProps: 'transform,opacity' });
}
