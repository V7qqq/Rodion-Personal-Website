import { isSmallOrTouch, prefersReducedMotion } from '../motion/use-reduced-motion';

/* Small helpers shared by the inner-page effects (ported from docs/design/prototype/draft-1.html).
   Every check is guarded: without matchMedia (old browsers, jsdom in unit tests) the calm tier is used,
   so nothing crashes and no content waits for an animation that cannot run. */
const canMatch = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/** Reduced motion (OS setting or ?motion=reduce), or no way to ask. */
export const calm = (): boolean => !canMatch() || prefersReducedMotion();

/** Phones and touch screens: no cursor-driven effects (tilt, spotlight). */
export const touchTier = (): boolean => !canMatch() || isSmallOrTouch();

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Calls fn at most once per frame while the page scrolls or resizes, and once at the start. Returns the cleanup. */
export function onScrollFrame(fn: () => void): () => void {
  let id = 0;
  const queue = () => {
    if (!id)
      id = requestAnimationFrame(() => {
        id = 0;
        fn();
      });
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  queue();
  return () => {
    window.removeEventListener('scroll', queue);
    window.removeEventListener('resize', queue);
    cancelAnimationFrame(id);
  };
}

/** Runs fn once, when el's top passes 88 % of the screen height. Checked once per scroll frame rather than with an
 *  IntersectionObserver, so an element that was jumped over (End key, fast fling, anchor) still fires instead of
 *  staying hidden forever. Returns the cleanup. */
export function whenVisible(el: Element, fn: () => void, line = 0.88): () => void {
  let done = false;
  let stop = () => {};
  stop = onScrollFrame(() => {
    if (done) return;
    const r = el.getBoundingClientRect();
    if ((r.width || r.height) && r.top < window.innerHeight * line) {
      done = true;
      stop();
      fn();
    }
  });
  return () => {
    done = true;
    stop();
  };
}

/** Runs fn once the element can really be seen: the page is not under the transition curtain (html.covering) and
 *  its .fx block, if any, has faded in. Without this, a photo already on the first screen (the KBTU one on Education)
 *  played its reveal under the curtain and simply appeared afterwards (Rodion, log 009). Returns the cleanup. */
export function whenShown(el: Element, fn: () => void): () => void {
  const root = document.documentElement;
  const block = el.closest('.fx');
  let done = false;
  let mo: MutationObserver | null = null;
  const check = () => {
    if (done || root.classList.contains('covering') || (block && !block.classList.contains('in'))) return;
    done = true;
    mo?.disconnect();
    block?.removeEventListener('reveal', check);
    fn();
  };
  if ('MutationObserver' in window) {
    mo = new MutationObserver(check);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    if (block) mo.observe(block, { attributes: true, attributeFilter: ['class'] });
  }
  block?.addEventListener('reveal', check);
  check();
  return () => {
    done = true;
    mo?.disconnect();
    block?.removeEventListener('reveal', check);
  };
}

/** Calls fn(true/false) whenever el enters or leaves the screen. Returns the cleanup. */
export function watchVisible(el: Element, fn: (visible: boolean) => void): () => void {
  if (!('IntersectionObserver' in window)) {
    fn(true);
    return () => {};
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => fn(e.isIntersecting)));
  io.observe(el);
  return () => io.disconnect();
}

export type Ease = (t: number) => number;
export const easeOut2: Ease = (t) => 1 - (1 - t) ** 2;
export const easeInOut3: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A tiny tween on requestAnimationFrame (no animation library needed). Returns a cancel function. */
export function tween(ms: number, ease: Ease, update: (v: number) => void, done?: () => void, delay = 0): () => void {
  const t0 = performance.now() + delay;
  let id = 0;
  const step = (now: number) => {
    const p = clamp((now - t0) / ms, 0, 1);
    update(ease(p));
    if (p < 1) id = requestAnimationFrame(step);
    else done?.();
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

/** localStorage that never throws (private mode, blocked storage). */
export const store = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* the choice is just not remembered */
    }
  },
};
