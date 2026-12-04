import type { PointerEvent } from 'react';
import { scramble } from '../motion/scramble';
import { reducedMotion } from '../shell/env';
import './components.css';

/** A big name whose letters scramble when the pointer passes over them (Code: "Russian with Rodion").
 *  Words stay whole and wrap on narrow screens; screen readers read the plain name. */
export function ScrambleName({ name, as: Tag = 'h2', id }: { name: string; as?: 'h2' | 'p'; id?: string }) {
  const onEnter = (e: PointerEvent<HTMLSpanElement>) => {
    const el = e.currentTarget;
    const c = el.dataset.c;
    if (c && !reducedMotion()) scramble(el, c, 380);
  };
  const words = name.split(' ');
  return (
    <Tag className="proj fx" id={id}>
      <span className="sr">{name}</span>
      <span aria-hidden="true" key={name}>
        {words.map((w, i) => (
          <span key={i}>
            <span className="word">
              {[...w].map((c, j) => (
                <span className="ch" data-c={c} key={j} onPointerEnter={onEnter}>
                  {c}
                </span>
              ))}
            </span>
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </Tag>
  );
}
