import { useEffect, useRef } from 'react';
import { onScrollFrame } from './motion-kit';
import { reducedMotion } from '../shell/env';
import './components.css';

/** Big statements whose words stay dim until they cross the reading line at 60 % of the screen (Future).
 *  At the bottom of the page every word is lit; reduced motion → all lit from the start. Lines also slide up (.rv). */
export function ReadingLines({ statements }: { statements: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const sig = statements.join('|');

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const words = [...box.querySelectorAll<HTMLElement>('.w')];
    if (reducedMotion()) {
      words.forEach((w) => w.classList.add('lit'));
      return;
    }
    box.classList.add('reading');
    const stop = onScrollFrame(() => {
      const root = document.documentElement;
      const end = window.scrollY + window.innerHeight >= root.scrollHeight - 4;
      const line = window.innerHeight * 0.6;
      words.forEach((w) => w.classList.toggle('lit', end || w.getBoundingClientRect().top < line));
    });
    return () => {
      stop();
      box.classList.remove('reading');
    };
  }, [sig]);

  return (
    <div className="statements" ref={ref}>
      {statements.map((s, i) => (
        <p className={`big rv big-${i + 1}`} key={i}>
          {s.split('\n').map((line, j) => (
            <span className="ln" key={j}>
              <span>
                {line.split(/(\s+)/).map((w, k) =>
                  /\S/.test(w) ? (
                    <span className="w" key={k}>
                      {w}
                    </span>
                  ) : (
                    w
                  ),
                )}
              </span>
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
