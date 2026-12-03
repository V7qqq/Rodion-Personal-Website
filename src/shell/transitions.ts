import { gsap } from 'gsap';
import type { Page } from '../i18n/languages';

/* Page transitions, one per destination (Rodion: "every page its own transition"). Each one covers the screen in
   the colour of the next page with its title, calls swap() while the screen is covered, then uncovers it.
   Transform and opacity only. The curtain markup they use is rendered by PageTransition.
   - columns: five columns sweep up and fall away (the approved draft; Home, Education, Future, Contact, 404)
   - sheets (Teaching): three sheets slide on at an angle, like pages of an exercise book, and slide off the other way
   - crt (Code): scan lines slide in from alternating sides, the title decodes from random code glyphs, and the screen
     switches off like an old monitor (to a line, to a dot)
   - vinyl (Music): a record grows from the point you clicked, turning, and spins away into the centre */
export type Kind = 'columns' | 'sheets' | 'crt' | 'vinyl';

export const KIND_OF: Partial<Record<Page | 'notFound', Kind>> = {
  teaching: 'sheets',
  code: 'crt',
  music: 'vinyl',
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

const q = (c: Ctx, sel: string) => [...c.cur.querySelectorAll<HTMLElement>(sel)];

function columns(tl: gsap.core.Timeline, c: Ctx) {
  const cols = q(c, '.col');
  tl.fromTo(
    cols,
    { scaleY: 0, transformOrigin: '50% 100%' },
    { scaleY: 1, duration: 0.75, ease: 'expo.inOut', stagger: 0.055 },
  )
    .fromTo(c.chars, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 }, '-=.35')
    .add(c.swap)
    .to(c.chars, { yPercent: -110, duration: 0.5, ease: 'expo.in', stagger: 0.02 }, '+=.2')
    .to(cols, { scaleY: 0, transformOrigin: '50% 0%', duration: 0.75, ease: 'expo.inOut', stagger: 0.055 }, '-=.2')
    .add(c.uncover, '-=.55');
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
      { yPercent: 120, rotate: 8 },
      { yPercent: 0, rotate: 0, duration: 0.75, ease: 'expo.out', stagger: 0.025 },
      '-=.4',
    )
    .add(c.swap)
    .to(c.chars, { yPercent: -120, rotate: -6, duration: 0.5, ease: 'expo.in', stagger: 0.015 }, '+=.15')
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

export const BUILD: Record<Kind, (tl: gsap.core.Timeline, c: Ctx) => void> = { columns, sheets, crt, vinyl };

/** Puts every curtain layer back to "off screen", so a transition interrupted halfway leaves nothing behind. */
export function resetCurtain(cur: HTMLElement) {
  const all = cur.querySelectorAll<HTMLElement>('.col, .sheet, .slice, .disc, .crt, .ct');
  gsap.killTweensOf(all);
  gsap.set(cur.querySelectorAll('.col'), { scaleY: 0 });
  gsap.set(cur.querySelectorAll('.sheet'), { x: 0, y: 0, xPercent: 70, yPercent: 120, rotate: 16 });
  gsap.set(cur.querySelectorAll('.slice'), { x: 0, xPercent: 101 });
  gsap.set(cur.querySelectorAll('.disc'), { scale: 0, x: 0, y: 0 });
  gsap.set(cur.querySelectorAll('.crt, .ct'), { clearProps: 'transform,opacity' });
}
