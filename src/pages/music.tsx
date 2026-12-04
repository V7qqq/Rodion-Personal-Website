import { useEffect, useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../motion/use-reveal';
import { ExternalLink } from '../shell/external-link';
import { VideoFacade } from '../components/video-facade';
import { StageLight } from '../components/stage-light';
import { onScrollFrame } from '../components/motion-kit';
import { reducedMotion } from '../shell/env';
import { VIDEOS } from '../components/links';
import { fontsReady } from '../shell/env';
import './pages.css';
import './music.css';

type Disc = 'vinyl' | 'rosette' | 'keys';
/** Which poster line carries a round ornament, and on which side (after the reference Rodion chose:
 *  tomomi-shibakusa.com, a poster of huge lines with round badges set into them). */
const DISCS: Record<number, { kind: Disc; end?: boolean }> = {
  0: { kind: 'vinyl' },
  2: { kind: 'rosette', end: true },
  4: { kind: 'keys' },
};

/** Round ornaments drawn here: a record (it turns), the rosette around a guitar's sound hole, piano keys. */
function Ornament({ kind }: { kind: Disc }) {
  return (
    <svg className={`mu-disc ${kind}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {kind === 'vinyl' && (
        <g>
          <circle cx="50" cy="50" r="49" fill="#0b0a12" />
          {[44, 39, 34, 29, 24].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.13)" strokeWidth=".8" />
          ))}
          <circle cx="50" cy="50" r="17" fill="var(--c-play)" />
          <path d="M50 36a14 14 0 0 1 14 14" fill="none" stroke="#0b0a12" strokeWidth="2.4" />
          <circle cx="50" cy="50" r="2.6" fill="#0b0a12" />
        </g>
      )}
      {kind === 'rosette' && (
        <g>
          <circle cx="50" cy="50" r="49" fill="var(--c-play)" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="#0b0a12" strokeWidth="3" />
          <circle cx="50" cy="50" r="35" fill="none" stroke="#0b0a12" strokeWidth="1.2" strokeDasharray="2 3" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#0b0a12" strokeWidth="3" />
          <circle cx="50" cy="50" r="24" fill="#0b0a12" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x="49"
              y="26"
              width="2"
              height="48"
              fill="#3a2a14"
              transform={`rotate(${i * 4 - 10} 50 50)`}
            />
          ))}
        </g>
      )}
      {kind === 'keys' && (
        <g>
          <clipPath id="mu-keys">
            <circle cx="50" cy="50" r="49" />
          </clipPath>
          <g clipPath="url(#mu-keys)">
            <rect width="100" height="100" fill="#f6efe2" />
            {[14, 28, 42, 56, 70, 84].map((x) => (
              <rect key={x} x={x - 0.6} y="0" width="1.2" height="100" fill="#0b0a12" />
            ))}
            {[9, 23, 51, 65, 79].map((x) => (
              <rect key={x} x={x} y="0" width="9" height="58" rx="1" fill="#0b0a12" />
            ))}
          </g>
          <circle cx="50" cy="50" r="48" fill="none" stroke="var(--c-play)" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

/** Music (FR-09 adapted, AC-08/09), redesigned after Rodion's reference: a poster of huge lines lit by the stage
 *  light under the mouse, round ornaments set into it, lines that drift apart as you scroll; then his own words
 *  and one YouTube clip that loads only after a click. The poster repeats the story in big type, so it is hidden from
 *  screen readers and the story below carries the content. The songs he covers are never named (DEC-24). */
export function MusicPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const title = t('common.nav.music');
  const lines = t('music.poster').split('\n');

  // Performance (Rodion: "optimise it a little"): sizes are measured once (mount, fonts, resize) and every scroll frame
  // only writes: odd lines drift left, even lines right (transform, composited), and the light under the mouse is
  // passed only to the lines it actually touches, so just those one or two lines repaint.
  const lightAt = useRef<((x: number, y: number) => void) | null>(null);
  useEffect(() => {
    const p = root.current;
    if (!p) return;
    const rows = [...p.querySelectorAll<HTMLElement>('.mu-row')];
    const drift = !reducedMotion();
    type Box = { el: HTMLElement; row: number; x: number; y: number; w: number; h: number; lit: boolean };
    let rowY: number[] = [];
    let rowH: number[] = [];
    let inks: Box[] = [];
    const dx = rows.map(() => 0);
    let mouse: { x: number; y: number } | null = null;
    let rad = 400;

    const light = () => {
      const sy = window.scrollY;
      for (const b of inks) {
        const left = b.x + (dx[b.row] ?? 0);
        const top = b.y - sy;
        const on =
          !!mouse &&
          mouse.x > left - rad &&
          mouse.x < left + b.w + rad &&
          mouse.y > top - rad &&
          mouse.y < top + b.h + rad;
        if (on && mouse) {
          b.el.style.setProperty('--gx', `${(mouse.x - left).toFixed(0)}px`);
          b.el.style.setProperty('--gy', `${(mouse.y - top).toFixed(0)}px`);
          b.lit = true;
        } else if (b.lit) {
          b.el.style.removeProperty('--gx');
          b.el.style.removeProperty('--gy');
          b.lit = false;
        }
      }
    };
    const frame = () => {
      if (drift) {
        const sy = window.scrollY;
        const vh = window.innerHeight;
        const vw = document.documentElement.clientWidth;
        rows.forEach((r, i) => {
          if (i === 0) return; // the title stays put
          const k = ((rowY[i] ?? 0) - sy + (rowH[i] ?? 0) / 2 - vh / 2) / vh; // -1 … 1 around the screen's middle
          dx[i] = (k * (i % 2 ? -5 : 5) * vw) / 100;
          r.style.transform = `translate3d(${dx[i].toFixed(1)}px, 0, 0)`;
        });
      }
      if (mouse) light();
    };
    // fit (a line wider than the screen minus room for the drift gets a smaller font, in any language), then measure
    const measure = () => {
      const room = document.documentElement.clientWidth * 0.86;
      const sy = window.scrollY;
      rows.forEach((r) => {
        r.style.transform = '';
        r.style.fontSize = '';
        const w = r.querySelector('.mu-line')?.getBoundingClientRect().width ?? 0;
        if (w > room) r.style.fontSize = `${(parseFloat(getComputedStyle(r).fontSize) * room) / w}px`;
      });
      const boxes = rows.map((r) => r.getBoundingClientRect());
      rowY = boxes.map((b) => b.top + sy);
      rowH = boxes.map((b) => b.height);
      // the line box (.ln) is never transformed, so it gives the right top even before the line has slid in
      inks = [...p.querySelectorAll<HTMLElement>('.mu-ink')].map((el) => {
        const b = el.getBoundingClientRect();
        const ln = (el.closest('.ln') ?? el).getBoundingClientRect();
        const row = rows.indexOf(el.closest<HTMLElement>('.mu-row') ?? rows[0]!);
        return { el, row, x: b.left, y: ln.top + sy, w: b.width, h: ln.height, lit: false };
      });
      rad = parseFloat(getComputedStyle(document.documentElement).fontSize) * 26;
      frame();
    };
    lightAt.current = (x, y) => {
      mouse = { x, y };
      light();
    };
    measure();
    void fontsReady().then(measure);
    const stop = onScrollFrame(frame);
    window.addEventListener('resize', measure);
    return () => {
      stop();
      lightAt.current = null;
      window.removeEventListener('resize', measure);
      rows.forEach((r) => {
        r.style.transform = '';
        r.style.fontSize = '';
      });
    };
  }, [lines.length]);

  return (
    <section className="page mu" data-page="music" ref={root}>
      <StageLight onMove={(x, y) => lightAt.current?.(x, y)} />
      <div className="inner">
        <h1 className="mu-row rv" style={{ '--chars': [...title].length } as CSSProperties}>
          <span className="mu-echo" aria-hidden="true">
            {title}
          </span>
          <span className="ln">
            <span className="mu-line">
              <span className="mu-ink">{title}</span>
            </span>
          </span>
          <span className="mu-echo" aria-hidden="true">
            {title}
          </span>
        </h1>
        <div className="mu-poster" aria-hidden="true">
          {lines.map((l, i) => {
            const disc = DISCS[i];
            const style = { '--chars': [...l].length + (disc ? 1.4 : 0) } as CSSProperties;
            return (
              <div className="mu-row rv" key={i} style={style}>
                <span className="mu-echo">{l}</span>
                <span className="ln">
                  <span className="mu-line">
                    {disc && !disc.end && <Ornament kind={disc.kind} />}
                    <span className="mu-ink">{l}</span>
                    {disc?.end && <Ornament kind={disc.kind} />}
                  </span>
                </span>
                <span className="mu-echo">{l}</span>
              </div>
            );
          })}
        </div>

        <div className="mu-body">
          <p className="mu-story fx">{t('music.story')}</p>
          <section className="mu-clip fx" aria-labelledby="m-videos">
            <h2 className="sr" id="m-videos">
              {t('music.videos.title')}
            </h2>
            <VideoFacade
              id={VIDEOS.short.id}
              shape="v"
              label={t('music.videos.short')}
              playLabel={t('music.videos.playShort')}
              frameTitle={t('music.videos.frameShort')}
              caption={
                <>
                  {t('music.videos.cover')} ·{' '}
                  <ExternalLink href={VIDEOS.short.url}>{t('music.videos.open')}</ExternalLink>
                </>
              }
            />
            <p className="note">{t('music.videos.note')}</p>
          </section>
        </div>
      </div>
    </section>
  );
}
