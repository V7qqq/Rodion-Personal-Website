import { pageOf } from '../i18n/languages';
import { reducedMotion } from '../shell/env';

/* The intro plays once per page load, and only when the visit starts on Home (not when you come back to Home later).
   "Replay intro" in the footer plays it again on request. ?intro=0 skips it (reviewers, tests). */
const startedOnHome = typeof window !== 'undefined' && pageOf(window.location.pathname) === 'home';
let played = false;
let mark = 0;

export function introWanted(replay: boolean): boolean {
  if (reducedMotion()) return false;
  if (replay) return true;
  return !played && startedOnHome && new URLSearchParams(window.location.search).get('intro') !== '0';
}

export const markIntroPlayed = () => {
  played = true;
};

/** Home unmounted: the intro counts as seen. Deferred, so React StrictMode's test remount (dev only) can cancel it. */
export const markIntroPlayedSoon = () => {
  mark = window.setTimeout(markIntroPlayed, 0);
};
export const cancelIntroMark = () => clearTimeout(mark);
