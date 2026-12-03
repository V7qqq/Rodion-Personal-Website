import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';
const subscribe = (cb: () => void) => {
  if (typeof window.matchMedia !== 'function') return () => {};
  const m = window.matchMedia(QUERY);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
/** Also true with ?motion=reduce, so reviewers can check the reduced tier without changing OS settings. */
export const prefersReducedMotion = () =>
  (typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches) ||
  new URLSearchParams(window.location.search).get('motion') === 'reduce';

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}

/** Phones and touch screens get the lighter tier of effects (no cursor-driven motion). */
export const isSmallOrTouch = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
