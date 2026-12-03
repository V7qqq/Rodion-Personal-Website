import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { media } from '../media';
import { ensureRShape, getRGeom, useRGeom } from '../shell/r-shape';
import { fontsReady, smallOrTouch } from '../shell/env';

/* Intro from the draft. A preloader counts the real loading of the fonts and the two photos (0 → 100, never less than
   ~1.1 s, never more than 4 s) and lifts like a curtain. Then a field of roles in four languages slides together
   (a teacher's line hides in the crowd), the R is drawn stroke by stroke (study, teach, code), opens as a window onto
   my photo, widens, closes, and shrinks into the R of the name while the site comes on. Decorative (aria-hidden),
   except the Skip intro button. */
const ROLES = [
  'programmer',
  'teacher',
  'guitarist',
  'программист',
  'преподаватель',
  'гитарист',
  'бағдарламашы',
  'мұғалім',
  'гитарист',
  'programador',
  'profesor',
  'guitarrista',
];
const EGG = ['student', 'please', 'close', 'your', 'laptops'];
const PARK = media('me-park.webp');
const CLASSROOM = media('me-classroom.webp');

export type IntroHandle = {
  /** plays the intro; returns a stop function. onDone runs when the site should come on. */
  play(o: { preloader: boolean; target: () => Element | null; onDone: () => void }): () => void;
};

function buildWords(box: HTMLElement): HTMLElement[] {
  // enough lines of roles to fill the screen
  const lh = parseFloat(getComputedStyle(box).fontSize) * 1.12 || 40;
  const N = Math.ceil(window.innerHeight / lh) + 1;
  const eggLine = Math.max(0, N - 3);
  const lines: HTMLElement[] = [];
  for (let k = 0; k < N; k++) {
    const fl = document.createElement('div');
    fl.className = 'fl';
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('span');
      s.textContent = k === eggLine && i >= 1 && i <= 5 ? EGG[i - 1]! : ROLES[(i * 5 + k * 7) % ROLES.length]!;
      fl.append(s);
    }
    lines.push(fl);
  }
  box.replaceChildren(...lines);
  return lines;
}

const loadImg = (src: string) =>
  new Promise<void>((r) => {
    const i = new Image();
    i.onload = i.onerror = () => r();
    i.src = src;
  });

export function Intro({ ref, shown }: { ref?: Ref<IntroHandle>; shown: boolean }) {
  const { t } = useTranslation();
  const g = useRGeom();
  const ov = useRef<HTMLDivElement>(null);
  const pre = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const fast = useRef(false);

  useEffect(
    () => () => {
      tl.current?.kill();
    },
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      play({ preloader, target, onDone }) {
        const overlay = ov.current;
        const R = svg.current;
        const box = words.current;
        const back = bg.current;
        const pr = pre.current;
        if (!overlay || !R || !box || !back || !pr) {
          onDone();
          return () => {};
        }
        let dead = false;
        let raf = 0;
        let maxT = 0;
        let preTl: gsap.core.Timeline | null = null;
        fast.current = false;
        overlay.hidden = false;
        gsap.set(R, { clearProps: 'transform' });
        gsap.set(back, { opacity: 1 });
        const photo = R.querySelector<SVGImageElement>('.ph');
        const mp = [R.querySelector('.m3'), R.querySelector('.m2'), R.querySelector('.m1')] as SVGPathElement[];
        const stem = R.querySelector<SVGPathElement>('.s1.dr');
        const bowl = R.querySelector<SVGPathElement>('.s2.dr');
        const leg = R.querySelector<SVGPathElement>('.s3.dr');
        if (photo) gsap.set(photo, { opacity: 0 });
        // until the strokes are set up for drawing, nothing of the R shows
        gsap.set(R, { opacity: 0 });

        const start = () => {
          if (dead) return;
          const small = smallOrTouch();
          const sp = small ? 0.6 : 1;
          const G = getRGeom();
          const widths = [G.wl, G.wb, G.ws];
          mp.forEach((p, i) => p?.setAttribute('stroke-width', (widths[i] ?? 14).toFixed(2)));
          [stem, bowl, leg].forEach((p) => {
            if (!p) return;
            const L = p.getTotalLength();
            p.style.strokeDasharray = `${L}`;
            p.style.strokeDashoffset = `${L}`;
          });
          gsap.set(R, { opacity: 1 });
          const wide = small ? 34 : 58; // stroke width of the photo window at its widest
          // ex.k: 0 = the window is the R itself, 1 = widest; the stem also grows up so the top-left corner is filled
          const ex = { k: 0 };
          const setEx = () => {
            mp.forEach((p, i) => {
              const w = widths[i] ?? 14;
              p?.setAttribute('stroke-width', (w + (wide - w) * ex.k).toFixed(2));
            });
            mp[2]?.setAttribute('d', `M${G.sx.toFixed(2)} ${(7 + (G.yt - wide / 2 - 7) * ex.k).toFixed(2)}V118`);
          };
          setEx();
          const lines = buildWords(box);
          const W = window.innerWidth;
          // the R shrinks into the name: measured when the move starts, so it is right after a resize or a skip
          let m: { x: number; y: number; s: number } | null = null;
          const measure = () => {
            if (!m) {
              const a = R.getBoundingClientRect();
              const b = target()?.getBoundingClientRect();
              m =
                b && a.height ? { x: b.left - a.left, y: b.top - a.top, s: b.height / a.height } : { x: 0, y: 0, s: 1 };
            }
            return m;
          };
          const tline = gsap
            .timeline({
              defaults: { ease: 'power3.inOut' },
              delay: 0.25,
              onComplete: () => {
                overlay.hidden = true;
                onDone();
              },
            })
            // the words slide in from both sides and lock together into one field
            .fromTo(
              lines,
              { opacity: 0, x: (i: number) => (i % 2 ? 1 : -1) * W * 0.6 - ((i * 53) % 160) },
              {
                opacity: 0.16,
                x: (i: number) => (i % 2 ? -1 : 1) * 24 - ((i * 53) % 160),
                duration: 1.5 * sp,
                ease: 'power3.out',
                stagger: { each: 0.03, from: 'center' },
              },
              0,
            )
            // once the field has stopped, the R is drawn stroke by stroke: stem (study), bowl (teach), leg (code)
            .to(stem, { strokeDashoffset: 0, duration: 0.65 * sp }, '>')
            .to(bowl, { strokeDashoffset: 0, duration: 0.75 * sp }, '-=.28')
            .to(leg, { strokeDashoffset: 0, duration: 0.5 * sp, ease: 'power2.out' }, '-=.22')
            // the R opens as a window onto the photo
            .to(lines, { opacity: 0.07, duration: 0.6, ease: 'power2.out' }, '+=.15')
            .to(photo, { opacity: 1, duration: 0.45 }, '<')
            .fromTo(
              photo,
              { scale: 1.25, transformOrigin: '50% 50%' },
              { scale: 1, duration: 1.5, ease: 'power2.out' },
              '<',
            )
            .to(ex, { k: 1, duration: 0.9, ease: 'expo.inOut', onUpdate: setEx }, '<')
            .to(ex, { k: 0, duration: 0.6, ease: 'expo.inOut', onUpdate: setEx }, '+=.35')
            .to(photo, { opacity: 0, duration: 0.45 }, '<.15')
            // the field falls away, the R shrinks into the name and the site comes on
            .to(
              lines,
              {
                opacity: 0,
                y: () => 40 + Math.random() * 140,
                duration: 0.9,
                ease: 'power3.in',
                stagger: { each: 0.025, from: 'random' },
              },
              '-=.1',
            )
            .to(
              R,
              {
                x: () => measure().x,
                y: () => measure().y,
                scale: () => measure().s,
                transformOrigin: '0 0',
                duration: small ? 0.85 : 1.15,
                ease: 'expo.inOut',
              },
              '<.25',
            )
            .to(back, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, '<.3');
          tline.timeScale(fast.current ? 8 : 1.25); // Rodion: 1.25× faster
          tl.current = tline;
        };

        const ready = Promise.all([fontsReady(), ensureRShape()]);
        if (!preloader) {
          void ready.then(start);
        } else {
          // preloader: counts the real loading, then lifts; the intro starts under the lifting curtain
          const num = pr.querySelector<HTMLElement>('.num span');
          const bar = pr.querySelector<HTMLElement>('.bar');
          pr.hidden = false;
          gsap.set(pr, { clearProps: 'transform' });
          if (num) gsap.set(num, { clearProps: 'transform' });
          const jobs = [fontsReady(), loadImg(PARK), loadImg(CLASSROOM)];
          let target100 = 0;
          let n = 0;
          let shown = 0;
          let ended = false;
          let isReady = false;
          jobs.forEach((j) =>
            j.then(() => {
              target100 = (++n / jobs.length) * 100;
            }),
          );
          maxT = window.setTimeout(() => {
            target100 = 100;
          }, 4000);
          const leave = () => {
            preTl = gsap
              .timeline({
                onComplete: () => {
                  pr.hidden = true;
                  gsap.set(pr, { clearProps: 'transform' });
                },
              })
              .to(num, { yPercent: -110, duration: 0.45, ease: 'expo.in' })
              .add(start)
              .to(pr, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '<.05');
          };
          void ready.then(() => {
            isReady = true;
            if (ended && !dead) leave();
          });
          const t0 = performance.now();
          const tick = (now: number) => {
            if (dead) return;
            const cap = Math.min(100, ((now - t0) / 1100) * 100);
            shown += (Math.min(cap, target100) - shown) * 0.2;
            if (target100 >= 100 && cap >= 100 && shown > 99.4) shown = 100;
            if (num) num.textContent = String(Math.round(shown));
            if (bar) bar.style.transform = `scaleX(${(shown / 100).toFixed(3)})`;
            if (shown < 100) raf = requestAnimationFrame(tick);
            else {
              ended = true;
              if (isReady) leave();
            }
          };
          raf = requestAnimationFrame(tick);
        }

        return () => {
          dead = true;
          cancelAnimationFrame(raf);
          clearTimeout(maxT);
          preTl?.kill();
          tl.current?.kill();
          tl.current = null;
          overlay.hidden = true;
          pr.hidden = true;
          gsap.set([R, pr, back], { clearProps: 'transform,opacity' });
        };
      },
    }),
    [],
  );

  return (
    <>
      <div id="pre" ref={pre} hidden aria-hidden="true">
        <div className="num">
          <span>0</span>
        </div>
        <div className="bar" />
      </div>
      <div id="intro" ref={ov} hidden={!shown}>
        <div className="intro-bg" ref={bg} aria-hidden="true" />
        <div className="intro-words" ref={words} aria-hidden="true" />
        <svg className="rmark intro-r" ref={svg} viewBox="0 0 100 140" aria-hidden="true" focusable="false">
          <defs>
            <mask id="rmask" maskUnits="userSpaceOnUse" x="-40" y="-40" width="180" height="220">
              <g fill="none" stroke="#fff" strokeWidth="14">
                <path className="m3" d={g.d.s3} clipPath="url(#legClip)" />
                <path className="m2" d={g.d.s2} />
                <path className="m1" d={g.d.s1} />
              </g>
            </mask>
          </defs>
          <path className="st s3 dr" d={g.d.s3} clipPath="url(#legClip)" />
          <path className="st s2 dr" d={g.d.s2} />
          <path className="st s1 dr" d={g.d.s1} />
          <image
            className="ph"
            href={PARK}
            x="-30"
            y="-10"
            width="160"
            height="150"
            preserveAspectRatio="xMidYMid slice"
            mask="url(#rmask)"
          />
        </svg>
        <button
          type="button"
          className="skip-intro"
          onClick={() => {
            fast.current = true;
            tl.current?.timeScale(8);
          }}
        >
          {t('home.skipIntro')}
        </button>
      </div>
    </>
  );
}
