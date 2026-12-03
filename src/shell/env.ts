import { isSmallOrTouch, prefersReducedMotion } from '../motion/use-reduced-motion';

/* Guarded versions of the motion checks: without matchMedia (old browsers, jsdom in unit tests) the site falls back
   to the calm tier, so nothing crashes and no content waits for an animation. */
const canMatch = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/** Reduced motion (OS setting or ?motion=reduce), or no way to ask: no intro, no curtain, no idle motion. */
export const reducedMotion = () => !canMatch() || prefersReducedMotion();

/** Phones and touch screens: no cursor-driven effects. */
export const smallOrTouch = () => canMatch() && isSmallOrTouch();

/** Resolves when the web fonts in use are loaded (at once where the Font Loading API is missing). */
export const fontsReady = (): Promise<unknown> =>
  typeof document !== 'undefined' && document.fonts ? document.fonts.ready : Promise.resolve();
