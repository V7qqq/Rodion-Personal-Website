import { useEffect, useRef } from 'react';
import { calm, clamp, watchVisible } from './motion-kit';
import './components.css';

/** A running line of words that speeds up with the scroll and leans with it (Music).
 *  The loop runs only while the line is on screen and the tab is visible; reduced motion → it stands still.
 *  The moving track is aria-hidden; screen readers get the label once. */
export function VelocityMarquee({ items, label }: { items: string[]; label: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const trRef = useRef<HTMLDivElement>(null);
  const sig = items.join('|');

  useEffect(() => {
    const box = boxRef.current;
    const tr = trRef.current;
    if (!box || !tr) return;
    if (calm()) {
      tr.style.animation = 'none';
      return;
    }
    tr.style.animation = 'none'; // the script drives it instead of the CSS fallback
    let run = false;
    let onScreen = false;
    let x = 0,
      last = 0,
      ly = window.scrollY,
      vs = 0,
      dir = 1,
      half = 0,
      id = 0;
    const loop = (now: number) => {
      if (!run) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const v = dt ? (window.scrollY - ly) / dt : 0;
      ly = window.scrollY;
      vs += (v - vs) * 0.12;
      if (Math.abs(v) > 30) dir = v > 0 ? 1 : -1;
      half = half || tr.scrollWidth / 2;
      x -= ((dir * half) / 26) * (1 + Math.min(Math.abs(vs) / 250, 7)) * dt;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      tr.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${clamp(-vs / 80, -12, 12).toFixed(2)}deg)`;
      id = requestAnimationFrame(loop);
    };
    const setRun = () => {
      const v = onScreen && !document.hidden;
      if (v === run) return;
      run = v;
      last = 0;
      ly = window.scrollY;
      if (v) id = requestAnimationFrame(loop);
      else cancelAnimationFrame(id);
    };
    const onResize = () => {
      half = 0;
    };
    const stopWatch = watchVisible(box, (v) => {
      onScreen = v;
      setRun();
    });
    document.addEventListener('visibilitychange', setRun);
    window.addEventListener('resize', onResize);
    return () => {
      run = false;
      cancelAnimationFrame(id);
      stopWatch();
      document.removeEventListener('visibilitychange', setRun);
      window.removeEventListener('resize', onResize);
      tr.style.transform = '';
      tr.style.animation = '';
    };
  }, [sig]);

  const words = [...items, ...items];
  return (
    <div className="marq" ref={boxRef}>
      <p className="sr">{label}</p>
      <div className="tr" aria-hidden="true" ref={trRef}>
        {words.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
    </div>
  );
}
