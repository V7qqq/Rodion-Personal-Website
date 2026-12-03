import { useEffect, useRef, useState, type ReactNode } from 'react';
import './components.css';

type Props = {
  /** YouTube video id. */
  id: string;
  /** "v" = vertical Short (9:16), "h" = 16:9. */
  shape: 'v' | 'h';
  /** Visible text on the play button. */
  label: string;
  /** Accessible name of the play button. */
  playLabel: string;
  /** Title of the iframe once the player loads. */
  frameTitle: string;
  caption: ReactNode;
};

/** Nothing loads from YouTube until a click; then the privacy-enhanced player (youtube-nocookie.com) replaces the
 *  button and takes focus. */
export function VideoFacade({ id, shape, label, playLabel, frameTitle, caption }: Props) {
  const [on, setOn] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (on) frameRef.current?.focus();
  }, [on]);

  return (
    <figure className="vfig">
      <div className={`vbox ${shape}`}>
        {on ? (
          <iframe
            ref={frameRef}
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
            title={frameTitle}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button className="vid" type="button" aria-label={playLabel} onClick={() => setOn(true)}>
            <b aria-hidden="true" />
            {label}
          </button>
        )}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
