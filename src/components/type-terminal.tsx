import { useEffect, useRef } from 'react';
import { whenVisible } from './motion-kit';
import { reducedMotion } from '../shell/env';
import './components.css';

const PROMPT = '$ semester --now';

/** Draws the text with the "$" prompts in the accent colour, plus an optional caret (no innerHTML). */
function paint(el: HTMLElement, text: string, caret: boolean) {
  const nodes: Node[] = [];
  text.split('$').forEach((part, i) => {
    if (i > 0) {
      const k = document.createElement('span');
      k.className = 'k';
      k.textContent = '$';
      nodes.push(k);
    }
    if (part) nodes.push(document.createTextNode(part));
  });
  if (caret) {
    const c = document.createElement('span');
    c.className = 'caret';
    nodes.push(c);
  }
  el.replaceChildren(...nodes);
}

/** A terminal that types this semester's subjects when it comes onto the screen (Code: "Learning now").
 *  The typing layer is aria-hidden; screen readers get a plain list. Reduced motion → the text is just there. */
export function TypeTerminal({ lines, labelledBy }: { lines: string[]; labelledBy: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const full = [PROMPT, ...lines, '$ '].join('\n');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) {
      paint(el, full, false);
      return;
    }
    paint(el, '', true);
    let timer = 0;
    const stopIO = whenVisible(el, () => {
      let i = 0;
      const tick = () => {
        i += 2;
        paint(el, full.slice(0, i), true);
        if (i < full.length) timer = window.setTimeout(tick, 28);
      };
      timer = window.setTimeout(tick, 600);
    });
    return () => {
      stopIO();
      clearTimeout(timer);
    };
  }, [full]);

  return (
    <div className="termbox fx">
      <ul className="sr" aria-labelledby={labelledBy}>
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <div className="term" aria-hidden="true" ref={ref} />
    </div>
  );
}
