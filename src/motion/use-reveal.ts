import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from './use-reduced-motion';

/** Lines (.rv) slide up and blocks (.fx) fade in when they enter the screen; the class "in" shows them.
 *  Safety (AGENTS.md motion rules): with reduced motion, without IntersectionObserver, or if nothing fired after
 *  2.5 s, everything gets "in" at once, so no content stays hidden behind an animation that did not run. */
export function useReveal(root: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = [...el.querySelectorAll<HTMLElement>('.rv, .fx')];
    const showAll = () => items.forEach((i) => i.classList.add('in'));
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      showAll();
      return;
    }
    items.forEach((i) => i.classList.remove('in'));
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          io.unobserve(e.target);
          e.target.dispatchEvent(new CustomEvent('reveal'));
        }),
      { threshold: 0.12 },
    );
    items.forEach((i) => io.observe(i));
    const safety = window.setTimeout(
      () => items.filter((i) => i.getBoundingClientRect().top < innerHeight).forEach((i) => i.classList.add('in')),
      2500,
    );
    return () => {
      io.disconnect();
      clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
