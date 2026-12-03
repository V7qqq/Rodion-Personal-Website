import type { CSSProperties } from 'react';
import './components.css';

type Props = {
  /** Text; "\n" starts a new revealed line. */
  text: string;
  as?: 'h1' | 'h2';
  /** "sub" = the smaller section title (Subjects, Learning now). */
  size?: 'page' | 'sub';
  id?: string;
  className?: string;
};

/** Page or section title whose lines slide up when they enter the screen (.rv .ln, driven by useReveal).
 *  The font shrinks for long words (--chars = longest word), so a long Russian or Kazakh word never runs off a phone. */
export function RevealTitle({ text, as: Tag = 'h1', size = 'page', id, className }: Props) {
  const lines = text.split('\n');
  const longest = Math.max(...text.split(/\s+/).map((w) => [...w].length), 4);
  const style = { '--chars': longest } as CSSProperties;
  return (
    <Tag id={id} className={`ptitle rv fit-${size} ${className ?? ''}`} style={style}>
      {lines.map((l, i) => (
        <span className="ln" key={i}>
          <span>{l}</span>
        </span>
      ))}
    </Tag>
  );
}
