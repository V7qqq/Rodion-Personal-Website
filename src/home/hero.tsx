import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { media } from '../media';
import { scramble } from '../motion/scramble';
import { RMark } from '../shell/r-mark';
import { ensureRShape } from '../shell/r-shape';
import { fontsReady, reducedMotion, smallOrTouch } from '../shell/env';
import { createSky, type Sky } from './sky';
import { fitHeroR } from './fit-hero-r';
import { Lanes, type LanesHandle } from './lanes';

/* Home hero: my photo out of focus behind a sky of stars, the name with the drawn R as its first letter, the tagline
   and the four code lanes. The intro hides it and then brings it on (HeroHandle). */
export type HeroHandle = {
  /** before the intro: letters down, lanes and photo hidden, R hidden (the intro's R lands on it) */
  hide(): void;
  /** after the intro (or at once without one) */
  show(instant: boolean): void;
  /** the R of the name: where the intro's R shrinks to */
  target(): SVGSVGElement | null;
};

const LETTERS = ['O', 'D', 'I', 'O', 'N'];

export function Hero({ ref }: { ref?: Ref<HeroHandle> }) {
  const { t } = useTranslation();
  const tagline = t('home.tagline');
  const hero = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const name = useRef<HTMLHeadingElement>(null);
  const r = useRef<SVGSVGElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const lanes = useRef<LanesHandle>(null);
  const sky = useRef<Sky | null>(null);
  const text = useRef(tagline);
  const tagShown = useRef(false);
  const timer = useRef(0);

  // sky, photo parallax, fitting the R; again on resize and when the fonts arrive
  useEffect(() => {
    const h = hero.current;
    const c = cv.current;
    if (!h || !c) return;
    const small = smallOrTouch();
    const reduce = reducedMotion();
    const s = createSky(c, h, { small, reduce });
    sky.current = s;
    const fit = () => {
      if (name.current && r.current) fitHeroR(name.current, r.current);
      s.layout();
      lanes.current?.fit();
    };
    fit();
    let dead = false;
    void Promise.all([fontsReady(), ensureRShape()]).then(() => !dead && fit());
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    window.addEventListener('resize', onResize);
    const photo = me.current;
    let onMove: ((e: PointerEvent) => void) | null = null;
    if (photo && !small && !reduce) {
      const qx = gsap.quickTo(photo, 'x', { duration: 1.4, ease: 'power3' });
      const qy = gsap.quickTo(photo, 'y', { duration: 1.4, ease: 'power3' });
      onMove = (e) => {
        qx((e.clientX / window.innerWidth - 0.5) * -30);
        qy((e.clientY / window.innerHeight - 0.5) * -18);
      };
      h.addEventListener('pointermove', onMove);
    }
    return () => {
      dead = true;
      s.destroy();
      sky.current = null;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      if (onMove) h.removeEventListener('pointermove', onMove);
      clearTimeout(timer.current);
      gsap.killTweensOf([photo, ...h.querySelectorAll('.name .l, .lane')]);
    };
  }, []);

  // the tagline follows the language (scrambling, like the draft) once it is on screen
  useEffect(() => {
    if (text.current === tagline) return;
    text.current = tagline;
    const el = tag.current;
    if (!tagShown.current || !el) return;
    if (reducedMotion()) el.textContent = tagline;
    else scramble(el, tagline, 800);
  }, [tagline]);

  useImperativeHandle(
    ref,
    () => ({
      target: () => r.current,
      hide() {
        const h = hero.current;
        if (!h) return;
        clearTimeout(timer.current);
        gsap.killTweensOf(h.querySelectorAll('.name .l, .lane'));
        gsap.set(h.querySelectorAll('.name .l'), { yPercent: 130 });
        gsap.set(h.querySelectorAll('.lane'), { opacity: 0, x: -24 });
        if (me.current) {
          gsap.killTweensOf(me.current);
          gsap.set(me.current, { opacity: 0 });
        }
        if (r.current) r.current.style.visibility = 'hidden';
        tagShown.current = false;
        if (tag.current) tag.current.textContent = '';
        lanes.current?.reset();
      },
      show(instant) {
        const h = hero.current;
        if (!h) return;
        if (r.current) r.current.style.visibility = 'visible';
        const letters = h.querySelectorAll('.name .l');
        const ln = h.querySelectorAll('.lane');
        const photo = me.current;
        const s = sky.current;
        tagShown.current = true;
        if (instant) {
          gsap.set([...letters, ...ln], { clearProps: 'transform,opacity' });
          if (photo) gsap.set(photo, { opacity: 0.42 });
          if (tag.current) tag.current.textContent = text.current;
          s?.show(true);
          s?.setRun(true);
          return;
        }
        gsap.to(letters, { yPercent: 0, duration: 1.1, stagger: 0.06, ease: 'expo.out' });
        gsap.to(ln, { opacity: 1, x: 0, duration: 0.9, stagger: 0.08, delay: 0.55, ease: 'expo.out' });
        if (photo)
          gsap.fromTo(
            photo,
            { opacity: 0, filter: 'blur(42px) saturate(.7)', scale: 1.1 },
            {
              opacity: 0.42,
              filter: 'blur(12px) saturate(.7)',
              scale: 1,
              duration: 2.6,
              ease: 'power2.out',
              delay: 0.3,
            },
          );
        timer.current = window.setTimeout(() => tag.current && scramble(tag.current, text.current, 1000), 350);
        s?.show(false);
        s?.setRun(true);
      },
    }),
    [],
  );

  return (
    <div className="hero" ref={hero}>
      <div
        className="me"
        ref={me}
        aria-hidden="true"
        style={{ backgroundImage: `url("${media('me-classroom.webp')}")` }}
      />
      <canvas className="sky" ref={cv} aria-hidden="true" />
      <div className="hero-copy">
        <h1 className="name" ref={name} aria-label={t('home.name')}>
          <RMark className="hero-r" ref={r} />
          {LETTERS.map((c, i) => (
            <span key={i} className="cl" aria-hidden="true">
              <span className="l">{c}</span>
            </span>
          ))}
        </h1>
        <p className="tag" ref={tag} />
      </div>
      <Lanes ref={lanes} />
    </div>
  );
}
