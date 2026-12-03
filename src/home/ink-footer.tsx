import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { AppLink } from '../shell/app-link';
import { RMark } from '../shell/r-mark';
import { fontsReady, reducedMotion, smallOrTouch } from '../shell/env';

/* Ink footer: a giant RODION that leads to Contact. A letter under the cursor changes its ink (another typeface and
   colour) with a wobble of noise that calms down; idle letters change by themselves every 1.5 s, but never while the
   page scrolls. Every letter's width and the word's height are measured once in the plain font and locked, so the
   page never changes height when a letter changes typeface (bug Rodion reported in the draft). Above the word: an
   orange Telegram sticker with rotating text that leans towards the cursor. */
const WORD = ['R', 'O', 'D', 'I', 'O', 'N'];
const STY = ['ital', 'out', 'lit'];
const TELEGRAM = 'https://t.me/V7qq1';

export function InkFooter() {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLAnchorElement>(null);
  const sticker = useRef<HTMLAnchorElement>(null);
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const pathId = `stk${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    const el = box.current;
    const w = word.current;
    const st = sticker.current;
    const dm = disp.current;
    if (!el || !w || !st) return;
    const letters = [...w.querySelectorAll<HTMLElement>('.g')];
    const reduce = reducedMotion();
    const small = smallOrTouch();
    const timers = new Map<HTMLElement, number>();
    let dead = false;
    void document.fonts?.load('italic 400 100px "Instrument Serif"', 'RODION'); // ready before the first hover

    const fit = () => {
      const cs = letters.map((g) => g.className);
      w.style.height = '';
      letters.forEach((g) => {
        g.style.width = '';
        g.className = 'g';
      });
      letters.forEach((g) => {
        g.style.width = `${g.getBoundingClientRect().width}px`;
      });
      w.style.height = `${w.getBoundingClientRect().height}px`;
      letters.forEach((g, i) => {
        g.className = cs[i] ?? 'g';
      });
    };
    fit();
    void fontsReady().then(() => !dead && fit());
    let rz = 0;
    const onResize = () => {
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(fit);
    };
    window.addEventListener('resize', onResize);

    const morph = (g: HTMLElement) => {
      clearTimeout(timers.get(g));
      const next = STY[(STY.indexOf(g.dataset.s ?? '') + 1) % STY.length] ?? 'ital';
      g.dataset.s = next;
      g.className = `g ${next}`;
      const d = dm;
      if (!reduce && d) {
        // the ink wobble: noise pushes the letter around, then calms down
        letters.forEach((l) => l !== g && l.classList.remove('wob'));
        g.classList.add('wob');
        gsap.fromTo(
          d,
          { attr: { scale: 48 } },
          {
            attr: { scale: 0 },
            duration: 0.9,
            ease: 'power2.out',
            overwrite: true,
            onComplete: () => g.classList.remove('wob'),
          },
        );
      }
      timers.set(
        g,
        window.setTimeout(() => {
          g.dataset.s = '';
          g.className = 'g';
        }, 2600),
      );
    };
    const enter = (e: Event) => morph(e.currentTarget as HTMLElement);
    letters.forEach((g) => g.addEventListener('pointerenter', enter));

    // idle letters change by themselves while the word is on screen, not while the page scrolls
    let vis = false;
    let scrolled = 0;
    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([e]) => {
            vis = !!e?.isIntersecting;
          })
        : null;
    io?.observe(el);
    const onScroll = () => {
      scrolled = performance.now();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const idle = reduce
      ? 0
      : window.setInterval(() => {
          const g = letters[(Math.random() * letters.length) | 0];
          if (g && vis && !document.hidden && performance.now() - scrolled > 500) morph(g);
        }, 1500);

    // the sticker leans towards the cursor, like a magnet (desktop, full motion)
    let onMove: ((e: PointerEvent) => void) | null = null;
    let onLeave: (() => void) | null = null;
    let raf = 0;
    if (!small && !reduce) {
      const qx = gsap.quickTo(st, 'x', { duration: 0.8, ease: 'power3' });
      const qy = gsap.quickTo(st, 'y', { duration: 0.8, ease: 'power3' });
      let ev: PointerEvent | null = null; // one measure per frame, not per pointer event
      onMove = (e) => {
        if (!ev)
          raf = requestAnimationFrame(() => {
            if (!ev) return;
            const r = st.getBoundingClientRect();
            const x0 = r.left + r.width / 2 - Number(gsap.getProperty(st, 'x'));
            const y0 = r.top + r.height / 2 - Number(gsap.getProperty(st, 'y'));
            qx(Math.max(-90, Math.min(90, (ev.clientX - x0) * 0.2)));
            qy(Math.max(-60, Math.min(60, (ev.clientY - y0) * 0.2)));
            ev = null;
          });
        ev = e;
      };
      onLeave = () => {
        qx(0);
        qy(0);
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
    }

    return () => {
      dead = true;
      cancelAnimationFrame(rz);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      letters.forEach((g) => g.removeEventListener('pointerenter', enter));
      timers.forEach((id) => clearTimeout(id));
      clearInterval(idle);
      io?.disconnect();
      if (onMove) el.removeEventListener('pointermove', onMove);
      if (onLeave) el.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf(dm ? [st, dm] : st);
    };
  }, []);

  return (
    <div className="ink" ref={box}>
      <svg className="defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="inkF" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves={2} seed={3} result="n" />
          <feDisplacementMap
            ref={disp}
            in="SourceGraphic"
            in2="n"
            scale={0}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <AppLink to="contact" className="ink-word" ref={word} aria-label={t('home.inkLabel')}>
        {WORD.map((c, i) => (
          <span key={i} className="g" aria-hidden="true">
            {c}
          </span>
        ))}
      </AppLink>
      <a
        className="sticker"
        ref={sticker}
        href={TELEGRAM}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('home.stickerLabel')}
      >
        <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
          <defs>
            <path id={pathId} d="M100 100m-76 0a76 76 0 1 1 152 0a76 76 0 1 1-152 0" />
          </defs>
          <circle className="disc" cx="100" cy="100" r="99" />
          <g className="ring">
            <text>
              <textPath href={`#${pathId}`} textLength="474" lengthAdjust="spacing">
                {t('home.sticker')}
              </textPath>
            </text>
          </g>
          <RMark x="76" y="66" width="48" height="67" />
        </svg>
      </a>
    </div>
  );
}
