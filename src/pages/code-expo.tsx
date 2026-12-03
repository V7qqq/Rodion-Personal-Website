import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { media } from '../media';
import { calm, clamp, onScrollFrame, touchTier } from '../components/motion-kit';
import { fontsReady } from '../shell/env';
import './code.css';

/** The exhibits that ride through the room: the two projects of the page (decorative; the articles below the room
 *  carry the same content for screen readers). Rendered once per surface, so a piece folds over the room's edges. */
function Belt() {
  const { t } = useTranslation();
  return (
    <div className="ex-belt" aria-hidden="true">
      <figure className="ex-piece ex-img a">
        <img src={media('platform-lesson.webp')} width={1400} height={570} alt="" loading="lazy" decoding="async" />
        <figcaption>
          <b>{t('code.projectName')}</b>
          <span>{t('code.expo.stack')}</span>
        </figcaption>
      </figure>
      <div className="ex-piece ex-card b">
        <b>{t('code.projectName')}</b>
        <span>{t('code.expo.features')}</span>
      </div>
      <figure className="ex-piece ex-img c">
        <img src={media('beebo-board.webp')} width={1280} height={800} alt="" loading="lazy" decoding="async" />
        <figcaption>
          <b>{t('code.beebo.title')}</b>
          <span>{t('code.expo.license')}</span>
        </figcaption>
      </figure>
      <div className="ex-piece ex-num d">
        <b>15</b>
        <span>{t('code.expo.commits')}</span>
      </div>
    </div>
  );
}

/** Code's opening, after the reference Rodion picked (awwwards: "Expo page — Warhol Arts", a dark gallery room where
 *  the artworks ride along the ceiling, down the back wall and over the floor). Here it is plain CSS 3D, no WebGL
 *  (DEC-30): five planes of one box seen from its open front, each with a copy of the same belt of exhibits, shifted
 *  so the belt runs on unbroken from floor to wall to ceiling while the page scrolls. The room stays put (sticky).
 *  Every frame writes three transforms and nothing else. The camera leans a little towards the mouse.
 *  Tiers: reduced motion → no scroll-through, the belt rests with its middle on the back wall; touch → no lean. */
export function CodeExpo({ title }: { title: string }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const rm = room.current;
    if (!el || !rm) return;
    const belts = ['.ex-ceil', '.ex-wall', '.ex-floor'].map((s) => rm.querySelector<HTMLElement>(`${s} .ex-belt`));
    const [ceil, wall] = [rm.querySelector<HTMLElement>('.ex-ceil'), rm.querySelector<HTMLElement>('.ex-wall')];
    const still = calm();
    const hint = rm.querySelector<HTMLElement>('.ex-hint');
    let shown = true;
    // the strip unrolled: ceiling 0…D (front to back), wall D…D+H, floor D+H…2D+H (back to front)
    let D = 0;
    let H = 0;
    let L = 0;
    let top = 0;
    let span = 1;
    let from = 0;
    let to = 0;
    const place = (u: number) => {
      belts[0]?.style.setProperty('transform', `translate3d(0, ${u.toFixed(1)}px, 0)`);
      belts[1]?.style.setProperty('transform', `translate3d(0, ${(u - D).toFixed(1)}px, 0)`);
      belts[2]?.style.setProperty('transform', `translate3d(0, ${(u - D - H).toFixed(1)}px, 0)`);
    };
    const frame = () => {
      if (still) return;
      const p = clamp((window.scrollY - top) / span, 0, 1);
      place(from + (to - from) * p);
      const show = p <= 0.02; // only on a change: a style write on every frame would restyle the whole room
      if (hint && show !== shown) {
        shown = show;
        hint.style.opacity = show ? '' : '0';
      }
    };
    const measure = () => {
      D = ceil?.offsetHeight ?? 0;
      H = wall?.offsetHeight ?? 0;
      L = belts[0]?.offsetHeight ?? 0;
      // the belt comes in over the floor (its first piece already peeking in) and leaves over the ceiling's front edge
      from = 2 * D + H - D * 0.45;
      to = -L;
      if (still) {
        el.style.height = '';
        place(D + H / 2 - L / 2);
        return;
      }
      const dist = (from - to) * 0.85;
      el.style.height = `${(window.innerHeight + dist).toFixed(0)}px`;
      top = el.getBoundingClientRect().top + window.scrollY;
      span = Math.max(1, dist);
      frame();
    };
    measure();
    void fontsReady().then(measure);
    const stop = onScrollFrame(frame);
    window.addEventListener('resize', measure);

    // the camera leans towards the mouse (perspective-origin), eased once per frame
    let lean = 0;
    let ox = 0;
    let oy = 0;
    let tx = 0;
    let ty = 0;
    const step = () => {
      ox += (tx - ox) * 0.08;
      oy += (ty - oy) * 0.08;
      rm.style.perspectiveOrigin = `${(50 + ox).toFixed(2)}% ${(50 + oy).toFixed(2)}%`;
      lean = Math.abs(tx - ox) + Math.abs(ty - oy) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / window.innerWidth - 0.5) * -14;
      ty = (e.clientY / window.innerHeight - 0.5) * -10;
      if (!lean) lean = requestAnimationFrame(step);
    };
    const leanOn = !still && !touchTier();
    if (leanOn) window.addEventListener('pointermove', move, { passive: true });

    return () => {
      stop();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(lean);
      el.style.height = '';
    };
  }, []);

  return (
    <div className="expo" ref={box}>
      <div className="ex-room" ref={room}>
        <div className="ex-s ex-ceil">
          <Belt />
        </div>
        <div className="ex-s ex-left" aria-hidden="true">
          <span>( {t('code.projectName')} )</span>
        </div>
        <div className="ex-s ex-right" aria-hidden="true">
          <span>( {t('code.beebo.title')} )</span>
        </div>
        <div className="ex-s ex-floor">
          <Belt />
        </div>
        <div className="ex-s ex-wall">
          <h1 className="ex-title">
            <span aria-hidden="true">( </span>
            {title}
            <span aria-hidden="true"> )</span>
          </h1>
          <Belt />
        </div>
        <p className="ex-hint" aria-hidden="true">
          {t('code.expo.hint')}
        </p>
      </div>
    </div>
  );
}
