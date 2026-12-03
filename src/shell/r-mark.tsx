import type { SVGProps } from 'react';
import { useRGeom } from './r-shape';

/** The drawn R: three strokes in the branch colours (stem study-blue, bowl teach-pink, leg code-teal). Decorative. */
export function RMark({ className, ...rest }: SVGProps<SVGSVGElement>) {
  const g = useRGeom();
  return (
    <svg
      className={className ? `rmark ${className}` : 'rmark'}
      viewBox="0 0 100 140"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path className="st s3" d={g.d.s3} clipPath="url(#legClip)" />
      <path className="st s2" d={g.d.s2} />
      <path className="st s1" d={g.d.s1} />
    </svg>
  );
}

/** Shared SVG definitions, rendered once by the layout: the clip for the R leg (flat top hidden under the bowl,
 *  flat foot on the baseline). */
export function ShellDefs() {
  return (
    <svg width="0" height="0" className="defs" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="legClip" clipPathUnits="userSpaceOnUse">
          <rect x="-60" y="66" width="220" height="52" />
        </clipPath>
      </defs>
    </svg>
  );
}
