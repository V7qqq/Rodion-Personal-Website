import { useLayoutEffect, useRef } from 'react';
import { scramble } from '../motion/scramble';
import { reducedMotion } from './env';

const onScreen = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
};

/** Text that scrambles into its new value when it changes on screen (language switch, Menu ↔ Close), as in the draft.
 *  React never manages the span's content, so the letter-by-letter animation cannot fight with rendering. */
export function ScrambleText({ text, dur = 700, className }: { text: string; dur?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef<string | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || last.current === text) return;
    const first = last.current === null;
    last.current = text;
    if (first || reducedMotion() || !onScreen(el)) el.textContent = text;
    else scramble(el, text, dur + Math.random() * dur * 0.5);
  }, [text, dur]);
  return <span ref={ref} className={className} />;
}
