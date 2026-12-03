import { useEffect, useImperativeHandle, useRef, type CSSProperties, type MouseEvent, type Ref } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, isLang, slugOf, type Page } from '../i18n/languages';
import { AppLink } from '../shell/app-link';
import { useNavGo } from '../shell/nav-context';
import { ScrambleText } from '../shell/scramble-text';
import { reducedMotion, smallOrTouch } from '../shell/env';

/* Code lanes: four full-width bars, the branch in the middle. On hover (or focus) a bar shrinks to the left into a thin
   line, a caret blinks as if waiting for input, then the function types out. A click (Enter, a tap on a phone)
   finishes the code quickly and only then opens the page. The code is decorative (aria-hidden): the link's name is
   the branch. */
const LANES: { key: 'study' | 'teach' | 'code' | 'play'; to: Page; color: string; code: string }[] = [
  {
    key: 'study',
    to: 'education',
    color: 'var(--c-study)',
    code: 'rodion.study("KBTU", "Information Systems", { year: 3 });',
  },
  {
    key: 'teach',
    to: 'teaching',
    color: 'var(--c-teach)',
    code: 'rodion.teach("Russian", { lessons: 452, rating: 4.9 });',
  },
  { key: 'code', to: 'code', color: 'var(--c-code)', code: 'rodion.code("a website for my students");' },
  {
    key: 'play',
    to: 'music',
    color: 'var(--c-play)',
    code: 'rodion.play("guitar", ["rock", "grunge", "Pink Floyd"]);',
  },
];

const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hl = (x: string) =>
  esc(x).replace(
    /("[^"]*"?)|(\b\d+(?:\.\d+)?\b)|^(rodion)\.(\w*)/g,
    (_m, str?: string, num?: string, obj?: string, meth?: string) =>
      str
        ? `<span class="s">${str}</span>`
        : num
          ? `<span class="n">${num}</span>`
          : `<span class="o">${obj}</span>.<span class="m">${meth}</span>`,
  );

type Ctl = {
  open(i: number): void;
  close(i: number): void;
  finish(i: number, then: () => void): void;
  reset(): void;
  fit(): void;
  busy(): boolean;
};
export type LanesHandle = { reset(): void; fit(): void };

function createLanes(lane: HTMLElement[], els: HTMLElement[], reduce: boolean): Ctl & { destroy(): void } {
  const run = lane.map(() => 0);
  const T: number[][] = lane.map(() => []);
  let going = -1; // the lane whose click is finishing; leaving it must not erase it
  const code = (i: number) => LANES[i]?.code ?? '';
  const paint = (i: number, n: number, caret = true) => {
    const el = els[i];
    if (el) el.innerHTML = hl(code(i).slice(0, n)) + (caret ? '<span class="caret"></span>' : '');
  };
  const later = (i: number, f: () => void, ms: number) => T[i]?.push(window.setTimeout(f, ms));
  const stop = (i: number) => {
    run[i] = (run[i] ?? 0) + 1;
    T[i]?.forEach(clearTimeout);
    T[i] = [];
  };
  const typed = (i: number) => els[i]?.textContent?.length ?? 0;
  const ctl = {
    open(i: number) {
      stop(i);
      const id = run[i];
      lane[i]?.classList.add('open');
      if (reduce) {
        paint(i, code(i).length, false);
        return;
      }
      const el = els[i];
      if (el) el.innerHTML = '';
      later(i, () => paint(i, 0), 450); // the caret appears and blinks: waiting for input
      let n = 0;
      const step = () => {
        if (id !== run[i]) return;
        n += 1 + (Math.random() < 0.25 ? 1 : 0);
        paint(i, Math.min(n, code(i).length));
        if (n < code(i).length) later(i, step, 18 + Math.random() * 30);
      };
      later(i, step, 1350);
    },
    close(i: number) {
      if (i === going) return;
      stop(i);
      const id = run[i];
      let n = typed(i);
      const step = () => {
        if (id !== run[i]) return;
        n = Math.max(0, n - 4);
        paint(i, n, n > 0);
        if (n > 0) later(i, step, 14);
        else {
          const el = els[i];
          if (el) el.innerHTML = '';
          lane[i]?.classList.remove('open');
        }
      };
      step();
    },
    finish(i: number, then: () => void) {
      if (going >= 0) return;
      going = i;
      stop(i);
      const id = run[i];
      const L = code(i).length;
      const wasOpen = !!lane[i]?.classList.contains('open');
      lane[i]?.classList.add('open');
      const end = () => {
        going = -1;
        then();
      };
      if (reduce) {
        paint(i, L, false);
        end();
        return;
      }
      let n = Math.min(typed(i), L);
      const per = Math.max(2, Math.ceil((L - n) / 10)); // the rest of the line in about 10 frames
      const step = () => {
        if (id !== run[i]) return;
        n = Math.min(L, n + per);
        paint(i, n);
        if (n < L) later(i, step, 16);
        else later(i, end, 260);
      };
      later(i, step, wasOpen ? 0 : 300); // a fresh click lets the bar shrink first
    },
    reset() {
      going = -1;
      lane.forEach((l, i) => {
        stop(i);
        const el = els[i];
        if (el) el.innerHTML = '';
        l.classList.remove('open');
      });
    },
    fit() {
      lane.forEach((l) => l.style.setProperty('--k', (5 / Math.max(1, l.offsetWidth)).toFixed(5)));
    },
    busy: () => going >= 0,
    destroy() {
      lane.forEach((_, i) => stop(i));
    },
  };
  return ctl;
}

export function Lanes({ ref }: { ref?: Ref<LanesHandle> }) {
  const { t } = useTranslation();
  const { lang } = useParams();
  const l = isLang(lang) ? lang : DEFAULT_LANG;
  const go = useNavGo();
  const navigate = useNavigate();
  const box = useRef<HTMLElement>(null);
  const ctl = useRef<Ctl | null>(null);
  const hover = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const c = createLanes(
      [...el.querySelectorAll<HTMLElement>('.lane')],
      [...el.querySelectorAll<HTMLElement>('.cline')],
      reducedMotion(),
    );
    ctl.current = c;
    hover.current = !smallOrTouch();
    c.fit();
    return () => {
      c.destroy();
      ctl.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({ reset: () => ctl.current?.reset(), fit: () => ctl.current?.fit() }), []);

  const click = (i: number, to: Page) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab: plain link
    e.preventDefault(); // AppLink then leaves the navigation to us
    const c = ctl.current;
    const path = `/${l}/${slugOf(to)}`;
    const open = () => (go ? go(path) : void navigate(path));
    if (!c) return open();
    if (c.busy()) return;
    c.finish(i, open);
  };

  return (
    <nav className="lanes" ref={box} aria-label={t('home.branchesLabel')}>
      {LANES.map((ln, i) => (
        <AppLink
          key={ln.key}
          to={ln.to}
          className="lane"
          style={{ '--sc': ln.color } as CSSProperties}
          onPointerEnter={() => hover.current && ctl.current?.open(i)}
          onPointerLeave={() => hover.current && ctl.current?.close(i)}
          onFocus={() => hover.current && ctl.current?.open(i)}
          onBlur={() => hover.current && ctl.current?.close(i)}
          onClick={click(i, ln.to)}
        >
          <span className="tab">
            <b>
              <ScrambleText text={t(`home.branches.${ln.key}`)} />
            </b>
          </span>
          <code className="cline" aria-hidden="true" />
        </AppLink>
      ))}
    </nav>
  );
}
