import { useEffect, useId, useRef, type ReactNode } from 'react';
import { media } from '../media';
import { easeInOut3, easeOut2, tween, whenShown, whenVisible } from './motion-kit';
import { reducedMotion, smallOrTouch } from '../shell/env';
import './components.css';

type Props = {
  /** File name in public/media. */
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: ReactNode;
  /** 3D tilt with a soft light under the mouse (Education and Teaching photos). */
  tilt?: boolean;
  className?: string;
};

/** A photo that opens from an ink blot when it comes onto the screen: the clip circle grows while noise pushes its
 *  edge around (feDisplacementMap from strong to 0). Tiers: reduced motion → no blot, the photo is just there;
 *  touch → blot but no tilt. The photo is only clipped after the script runs, so without it nothing is hidden. */
export function InkFigure({ src, width, height, alt, caption, tilt = false, className }: Props) {
  const fid = `ink${useId().replace(/[^\w-]/g, '')}`;
  const wrapRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);

  // ink reveal
  useEffect(() => {
    const wrap = wrapRef.current;
    const img = imgRef.current;
    const disp = dispRef.current;
    if (!wrap || !img || reducedMotion()) return;
    const AT = 'at 35% 45%';
    img.style.clipPath = `circle(0% ${AT})`;
    let stopClip = () => {};
    let stopNoise = () => {};
    let stopShown = () => {};
    const start = () => {
      wrap.style.filter = `url(#${fid})`;
      stopClip = tween(
        1500,
        easeInOut3,
        (v) => (img.style.clipPath = `circle(${(v * 85).toFixed(2)}% ${AT})`),
        () => {
          img.style.clipPath = '';
          wrap.style.filter = '';
        },
        350, // its block is still fading in
      );
      stopNoise = tween(1800, easeOut2, (v) => disp?.setAttribute('scale', (90 * (1 - v)).toFixed(1)), undefined, 350);
    };
    // on the screen, and really visible: not under the page curtain, its block faded in
    const stopIO = whenVisible(img, () => {
      stopShown = whenShown(img, start);
    });
    return () => {
      stopIO();
      stopShown();
      stopClip();
      stopNoise();
      img.style.clipPath = '';
      wrap.style.filter = '';
    };
  }, [fid]);

  // tilt: the photo turns towards the mouse, eased once per frame; a light follows the cursor
  useEffect(() => {
    const tl = wrapRef.current;
    if (!tilt || !tl || reducedMotion() || smallOrTouch()) return;
    let tx = 0,
      ty = 0,
      rx = 0,
      ry = 0,
      px = 0.5,
      py = 0.5,
      id = 0;
    const loop = () => {
      rx += (tx - rx) * 0.12;
      ry += (ty - ry) * 0.12;
      tl.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      tl.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      tl.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      id = Math.abs(tx - rx) + Math.abs(ty - ry) > 0.02 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!id) id = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = tl.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width;
      py = (e.clientY - r.top) / r.height;
      ty = (px - 0.5) * 12;
      tx = (0.5 - py) * 10;
      kick();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    tl.classList.add('tilt-on');
    tl.addEventListener('pointermove', move);
    tl.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(id);
      tl.removeEventListener('pointermove', move);
      tl.removeEventListener('pointerleave', leave);
      tl.classList.remove('tilt-on');
      tl.style.transform = '';
    };
  }, [tilt]);

  return (
    <figure className={`inkfig${tilt ? ' has-tilt' : ''} ${className ?? ''}`}>
      <svg className="inkdefs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id={fid} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves={3} seed={8} result="n" />
          <feDisplacementMap
            ref={dispRef}
            in="SourceGraphic"
            in2="n"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <span className="tl" ref={wrapRef}>
        <img
          ref={imgRef}
          className="shot"
          src={media(src)}
          width={width}
          height={height}
          alt={alt}
          loading="lazy"
          decoding="async"
        />
        {tilt && <span className="glare" aria-hidden="true" />}
      </span>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
