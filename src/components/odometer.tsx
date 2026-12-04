import { useEffect, useRef } from 'react';
import { whenVisible } from './motion-kit';
import { reducedMotion } from '../shell/env';
import './components.css';

const DIGITS = Array.from({ length: 20 }, (_, i) => <span key={i}>{i % 10}</span>);

/** A number whose digits roll like an odometer when it comes onto the screen: each digit is a column 0-9 twice,
 *  turned once and then to its digit. Screen readers get the plain value; with reduced motion the digits just sit. */
export function Odometer({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const cols = [...el.querySelectorAll<HTMLElement>('.col')];
    cols.forEach((c) => {
      c.style.transition = 'none';
      c.style.transform = 'translateY(0)';
    });
    return whenVisible(el, () =>
      cols.forEach((c, i) => {
        c.style.transition = '';
        c.style.transitionDelay = `${i * 0.09}s`;
        c.style.transform = `translateY(-${10 + Number(c.dataset.d)}em)`;
      }),
    );
  }, [value]);

  return (
    <>
      <span className="sr">{value}</span>
      <span className="odo" aria-hidden="true" ref={ref} key={value}>
        {[...value].map((c, i) =>
          /\d/.test(c) ? (
            <span className="col" data-d={c} key={i} style={{ transform: `translateY(-${c}em)` }}>
              {DIGITS}
            </span>
          ) : (
            <span className="sep" key={i}>
              {c}
            </span>
          ),
        )}
      </span>
    </>
  );
}
