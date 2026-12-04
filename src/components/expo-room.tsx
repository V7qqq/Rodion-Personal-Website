import { useEffect, useRef, type ReactNode } from 'react';
import { clamp, onScrollFrame } from './motion-kit';
import { reducedMotion, smallOrTouch } from '../shell/env';
import { fontsReady } from '../shell/env';
import './expo-room.css';

type Props = {
  /** The heading on the back wall (an h1 or h2 element). */
  title: ReactNode;
  /** The exhibits. Rendered three times (ceiling, wall, floor); only the wall copy is read by screen readers. */
  children: ReactNode;
  /** Words on the side walls (decorative). */
  left?: string;
  right?: string;
  /** "Scroll…" under the room until the belt starts moving (decorative). */
  hint?: string;
  className?: string;
};

/** A dark gallery room the exhibits ride through as the page scrolls, after the reference Rodion picked (awwwards:
 *  "Expo page — Warhol Arts"): over the floor, up the back wall, across the ceiling, folding over the edges.
 *  Plain CSS 3D, no WebGL (DEC-30): five planes of one box seen from its open front, each with its own copy of the
 *  belt, shifted to where that plane starts in the unrolled strip, and clipped by the plane. The room stays put
 *  (sticky) and every scroll frame writes three transforms, nothing else. The camera leans a little to the mouse.
 *  First on Code (log 008); Rodion moved it to the Teaching reviews (log 009).
 *  Tiers: reduced motion → the belt rests with its middle on the back wall; touch → no lean. */
export function ExpoRoom({ title, children, left, right, hint, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const rm = room.current;
    if (!el || !rm) return;
    const belts = ['.ex-ceil', '.ex-wall', '.ex-floor'].map((s) => rm.querySelector<HTMLElement>(`${s} .ex-belt`));
    const [ceil, wall] = [rm.querySelector<HTMLElement>('.ex-ceil'), rm.querySelector<HTMLElement>('.ex-wall')];
    const still = reducedMotion();
    const hintEl = rm.querySelector<HTMLElement>('.ex-hint');
    let shown = true;
    // the strip unrolled: ceiling 0…D (front to back), wall D…D+H, floor D+H…2D+H (back to front)
    let D = 0;
    let H = 0;
    let L = 0;
    let top = 0;
    let span = 1;
    let from = 0;
    let to = 0;
    const place = (u: number) => {
      belts[0]?.style.setProperty('transform', `translate3d(0, ${u.toFixed(1)}px, 0)`);
      belts[1]?.style.setProperty('transform', `translate3d(0, ${(u - D).toFixed(1)}px, 0)`);
      belts[2]?.style.setProperty('transform', `translate3d(0, ${(u - D - H).toFixed(1)}px, 0)`);
    };
    const frame = () => {
      if (still) return;
      const p = clamp((window.scrollY - top) / span, 0, 1);
      place(from + (to - from) * p);
      const show = p <= 0.02; // only on a change: a style write on every frame would restyle the whole room
      if (hintEl && show !== shown) {
        shown = show;
        hintEl.style.opacity = show ? '' : '0';
      }
    };
    const measure = () => {
      D = ceil?.offsetHeight ?? 0;
      H = wall?.offsetHeight ?? 0;
      L = belts[0]?.offsetHeight ?? 0;
      // the belt comes in over the floor (its first piece already peeking in) and leaves over the ceiling's front edge
      from = 2 * D + H - D * 0.45;
      to = -L;
      if (still) {
        el.style.height = '';
        place(D + H / 2 - L / 2);
        return;
      }
      const dist = (from - to) * 0.85;
      el.style.height = `${(window.innerHeight + dist).toFixed(0)}px`;
      top = el.getBoundingClientRect().top + window.scrollY;
      span = Math.max(1, dist);
      frame();
    };
    measure();
    void fontsReady().then(measure);
    const stop = onScrollFrame(frame);
    window.addEventListener('resize', measure);

    // the camera leans towards the mouse (perspective-origin), eased once per frame
    let lean = 0;
    let ox = 0;
    let oy = 0;
    let tx = 0;
    let ty = 0;
    const step = () => {
      ox += (tx - ox) * 0.08;
      oy += (ty - oy) * 0.08;
      rm.style.perspectiveOrigin = `${(50 + ox).toFixed(2)}% ${(50 + oy).toFixed(2)}%`;
      lean = Math.abs(tx - ox) + Math.abs(ty - oy) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / window.innerWidth - 0.5) * -14;
      ty = (e.clientY / window.innerHeight - 0.5) * -10;
      if (!lean) lean = requestAnimationFrame(step);
    };
    if (!still && !smallOrTouch()) window.addEventListener('pointermove', move, { passive: true });

    return () => {
      stop();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(lean);
      el.style.height = '';
    };
  }, []);

  return (
    <div className={`expo ${className ?? ''}`} ref={box}>
      <div className="ex-room" ref={room}>
        <div className="ex-s ex-ceil" aria-hidden="true">
          <div className="ex-belt">{children}</div>
        </div>
        <div className="ex-s ex-left" aria-hidden="true">
          {left && <span>( {left} )</span>}
        </div>
        <div className="ex-s ex-right" aria-hidden="true">
          {right && <span>( {right} )</span>}
        </div>
        <div className="ex-s ex-floor" aria-hidden="true">
          <div className="ex-belt">{children}</div>
        </div>
        <div className="ex-s ex-wall">
          {title}
          <div className="ex-belt">{children}</div>
        </div>
        {hint && (
          <p className="ex-hint" aria-hidden="true">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
