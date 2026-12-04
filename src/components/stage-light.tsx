import { useEffect, useRef } from 'react';
import { reducedMotion, smallOrTouch } from '../shell/env';
import './components.css';

/** The soft circle of light that follows the mouse (first on Music; Rodion asked for it on Education, Teaching and
 *  Code too). It is tinted with the page's accent, moved with transform only and eased once per frame. onMove gets
 *  the eased position on the same frame, so a page can light its own text with it (the Music poster).
 *  Mouse only: not on touch screens and not with reduced motion. Decorative. */
export function StageLight({ onMove }: { onMove?: (x: number, y: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onMove);
  useEffect(() => {
    cb.current = onMove;
  }, [onMove]);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || smallOrTouch()) return;
    let x = window.innerWidth / 2;
    let y = window.innerHeight * 0.35;
    let tx = x;
    let ty = y;
    let id = 0;
    const paint = () => {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const loop = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      paint();
      cb.current?.(x, y);
      id = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(loop) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      el.classList.add('on');
      if (!id) id = requestAnimationFrame(loop);
    };
    paint();
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(id);
    };
  }, []);

  return <div className="stage-light" ref={ref} aria-hidden="true" />;
}
