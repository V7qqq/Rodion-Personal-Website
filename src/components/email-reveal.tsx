import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { scramble } from '../motion/scramble';
import { reducedMotion } from '../shell/env';
import './components.css';

/* Contact email (DEC-21): never plain text in the HTML or the repo; it is put together in the browser on click.
   MAIL = the address in base64, reversed. Encode: [...btoa('name@example.com')].reverse().join('') */
const MAIL = 't92YuwWah12ZAF3N29GdpRnLu9Wak9mc';
const decode = () => atob([...MAIL].reverse().join(''));

/** Text React does not manage, so the letter scramble cannot fight with rendering. Scrambles into each new value. */
function Scrambled({ text, from, dur }: { text: string; from?: string; dur: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef<string | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || last.current === text) return;
    const first = last.current === null;
    last.current = text;
    if (reducedMotion() || (first && from === undefined)) {
      el.textContent = text;
      return;
    }
    if (first && from !== undefined) el.textContent = from;
    scramble(el, text, dur);
  }, [text, from, dur]);
  return <span ref={ref} />;
}

type Props = {
  show: string;
  copy: string;
  copied: string;
  /** Accessible name of the show button when its visible text is short (it starts with that text). */
  label?: string;
  /** 'span' to sit inside a sentence (Contact, log 012). */
  as?: 'p' | 'span';
};

/** "Show email" button → mailto link that scrambles into the address, plus a Copy button. */
export function EmailReveal({ show, copy, copied, label, as: Tag = 'p' }: Props) {
  const [addr, setAddr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const canCopy = typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function';

  useEffect(() => {
    if (addr) linkRef.current?.focus();
  }, [addr]);

  const doCopy = () => {
    if (!addr) return;
    navigator.clipboard.writeText(addr).then(
      () => setDone(true),
      () => setDone(false),
    );
  };

  return (
    <Tag className="mailrow">
      {addr ? (
        <a className="reveal" href={`mailto:${addr}`} ref={linkRef} aria-label={addr}>
          <Scrambled text={addr} from={show} dur={900} />
        </a>
      ) : (
        <button className="reveal" type="button" aria-label={label} onClick={() => setAddr(decode())}>
          {show}
        </button>
      )}
      {addr && canCopy && (
        <button className="copy" type="button" onClick={doCopy}>
          <Scrambled text={done ? copied : copy} dur={400} />
        </button>
      )}
      <span className="sr" aria-live="polite">
        {done ? copied : ''}
      </span>
    </Tag>
  );
}
