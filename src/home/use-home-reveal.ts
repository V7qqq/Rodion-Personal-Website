import { useEffect, type RefObject } from 'react';
import { reducedMotion } from '../shell/env';

/** The teaser lines rise when they reach the screen (.rv → .in, styles in base.css). Same contract as
 *  motion/use-reveal, but guarded for environments without matchMedia / IntersectionObserver: then they show at once. */
export function useHomeReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = [...el.querySelectorAll<HTMLElement>('.rv, .fx')];
    if (reducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach((i) => i.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          io.unobserve(e.target);
        }),
      { rootMargin: '0px 0px -12% 0px' },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}
