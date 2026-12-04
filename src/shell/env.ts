/* What the browser can do and what the visitor asked for, in one place (log 019: before, three modules each had
   their own copy). Every check is guarded: without matchMedia (old browsers) the site takes the calm tier, so nothing
   crashes and no content waits for an animation that cannot run. */
const canMatch = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/** Reduced motion: the OS setting, ?motion=reduce (so reviewers can check this tier without changing the OS), or no
 *  way to ask. No intro, no curtain, no idle motion. */
export const reducedMotion = () =>
  !canMatch() ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(window.location.search).get('motion') === 'reduce';

/** Phones and touch screens (or no way to ask): no cursor-driven effects. */
export const smallOrTouch = () => !canMatch() || window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;

/** Resolves when the web fonts in use are loaded (at once where the Font Loading API is missing). */
export const fontsReady = (): Promise<unknown> =>
  typeof document !== 'undefined' && document.fonts ? document.fonts.ready : Promise.resolve();

/** Runs fn when the browser is idle (or after `ms` where requestIdleCallback is missing, as in old Safari).
 *  Returns the cleanup. */
export function whenIdle(fn: () => void, ms = 2500): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: ms + 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, ms);
  return () => clearTimeout(id);
}

/** localStorage that never throws (private mode, blocked storage): the choice is then just not remembered. */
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
      /* not remembered */
    }
  },
  remove(key: string) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* nothing to forget */
    }
  },
};
