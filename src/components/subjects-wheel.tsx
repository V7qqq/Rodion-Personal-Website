import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RevealTitle } from './reveal-title';
import { clamp, onScrollFrame } from './motion-kit';
import { reducedMotion, store } from '../shell/env';
import './components.css';

export type Semester = { id: string; label: string; now: boolean; subjects: { id: string; name: string }[] };
type Mode = 'wheel' | 'grid';
const KEY = 'subjects-view';

type Props = {
  title: string;
  semesters: Semester[];
  labels: { view: string; wheel: string; grid: string; now: string };
};

/** Subjects as a wheel that turns with the scroll, or as a plain grid by semester (the choice is remembered).
 *  Every subject sits on a big circle whose centre is far to the left; the frame is sticky and pulled 40vh up, so
 *  there is no gap under the heading (pointer-events off, so the Wheel / Grid buttons under it still work).
 *  The wheel is decorative (aria-hidden): the grid stays in the DOM for screen readers when the wheel shows.
 *  With reduced motion the grid is the default. */
export function SubjectsWheel({ title, semesters, labels }: Props) {
  const [mode, setMode] = useState<Mode>(() => {
    const saved = store.get(KEY);
    if (saved === 'wheel' || saved === 'grid') return saved;
    return reducedMotion() ? 'grid' : 'wheel';
  });
  const wrapRef = useRef<HTMLDivElement>(null);
  const items = semesters.flatMap((s) =>
    s.subjects.map((sub) => ({
      key: `${s.id}-${sub.id}`,
      name: sub.name,
      chip: s.now ? `${s.label} · ${labels.now}` : s.label,
    })),
  );

  const sig = items.map((it) => it.name).join('|');

  const choose = (m: Mode) => {
    setMode(m);
    store.set(KEY, m);
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    if (mode !== 'wheel' || !wrap) return;
    const lis = [...wrap.querySelectorAll<HTMLLIElement>('li')];
    if (!lis.length) return;
    let R = 800;
    let step = 5;
    let alive = true;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1; // fluid root (DEC-32)
      R = clamp(window.innerHeight * 1.05, 520 * rem, 1100 * rem);
      wrap.style.setProperty('--r', `${R}px`);
      const fs = parseFloat(getComputedStyle(lis[0]!).fontSize) || 30;
      // a line and a bit apart (room for the semester chip); a long name that wraps pushes its neighbours away
      const tallest = Math.max(
        ...lis.map((li) => (li.firstElementChild as HTMLElement | null)?.offsetHeight ?? fs * 1.2),
      );
      // the gap leaves room for the semester chip above the subject in focus (bigger relative to the text on phones)
      const chip = (lis[0]!.querySelector('i')?.offsetHeight ?? 0) + fs * 0.35;
      step = (((tallest + Math.max(fs * 0.5, chip)) / R) * 180) / Math.PI;
    };
    const update = () => {
      const r = wrap.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
      const f = p * (lis.length - 1);
      lis.forEach((li, i) => {
        const d = i - f;
        const a = d * step;
        if (Math.abs(a) > 75) {
          li.style.opacity = '0';
          return;
        }
        li.style.transform = `rotate(${a.toFixed(2)}deg)`;
        li.style.opacity = Math.max(0.06, 1 - Math.abs(d) * 0.1).toFixed(3);
        li.classList.toggle('on', Math.abs(d) < 0.5);
      });
    };
    const onResize = () => measure();
    measure();
    window.addEventListener('resize', onResize);
    const stop = onScrollFrame(update);
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!alive) return;
      measure();
      update();
    });
    return () => {
      alive = false;
      stop();
      window.removeEventListener('resize', onResize);
    };
  }, [mode, sig]);

  return (
    <div className="subjects">
      <div className="subhead">
        <RevealTitle as="h2" size="sub" text={title} id="subjects-title" />
        <div className="view" role="group" aria-label={labels.view}>
          <button type="button" aria-pressed={mode === 'wheel'} onClick={() => choose('wheel')}>
            {labels.wheel}
          </button>
          <button type="button" aria-pressed={mode === 'grid'} onClick={() => choose('grid')}>
            {labels.grid}
          </button>
        </div>
      </div>
      {mode === 'wheel' && (
        <div className="wheel" aria-hidden="true" ref={wrapRef} style={{ '--n': items.length } as CSSProperties}>
          <div className="stick">
            <ul>
              {items.map((it) => (
                <li key={it.key}>
                  <span className="t">{it.name}</span>
                  <i>{it.chip}</i>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div className="fx">
        <div className={mode === 'wheel' ? 'sem sr' : 'sem'}>
          {semesters.map((s) => (
            <section key={s.id} className={s.now ? 'now' : undefined} aria-labelledby={`sem-${s.id}`}>
              <h3 id={`sem-${s.id}`}>
                {s.label}
                {s.now && <span className="nowtag"> ({labels.now})</span>}
              </h3>
              <ul>
                {s.subjects.map((sub) => (
                  <li key={sub.id}>{sub.name}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
