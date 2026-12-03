import { useId } from 'react';
import { RMark } from '../shell/r-mark';

/** The round sticker: a cream disc, a line of text running round it, the four-colour R in the middle. Drawn only:
 *  the caller wraps it in a link (Home) or in a decorative box (Contact) and spins .ring with CSS. The ring fits about
 *  48 characters of Oswald at this size; textLength spreads shorter text evenly. */
export function RStickerArt({ text }: { text: string }) {
  const pathId = `stk${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <path id={pathId} d="M100 100m-76 0a76 76 0 1 1 152 0a76 76 0 1 1-152 0" />
      </defs>
      <circle className="disc" cx="100" cy="100" r="99" />
      <g className="ring">
        <text>
          <textPath href={`#${pathId}`} textLength="474" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </g>
      <RMark x="76" y="66" width="48" height="67" />
    </svg>
  );
}
