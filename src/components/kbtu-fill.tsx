import { useEffect, useRef } from 'react';
import { clamp, onScrollFrame } from './motion-kit';
import { reducedMotion } from '../shell/env';
import './components.css';

/** The big KBTU outline that fills with blue as you scroll past it (decorative, aria-hidden).
 *  Reduced motion: shown already filled. */
export function KbtuFill({ word }: { word: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = ref.current;
    const fill = fillRef.current;
    if (!box || !fill) return;
    if (reducedMotion()) {
      fill.style.clipPath = 'none';
      return;
    }
    const stop = onScrollFrame(() => {
      const p = clamp((window.innerHeight - box.getBoundingClientRect().top) / (window.innerHeight * 0.9), 0, 1);
      // negative top/bottom: the glyphs reach outside the .8 line box
      fill.style.clipPath = `inset(-10% ${(100 - p * 100).toFixed(1)}% -30% 0)`;
    });
    return () => {
      stop();
      fill.style.clipPath = '';
    };
  }, []);

  return (
    <div className="kbtu" aria-hidden="true" ref={ref}>
      <span className="o">{word}</span>
      <span className="f" ref={fillRef}>
        {word}
      </span>
    </div>
  );
}
