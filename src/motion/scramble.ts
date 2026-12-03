import { prefersReducedMotion } from './use-reduced-motion';

/* Letter scramble from the draft: each unresolved letter is replaced by a random letter of the same alphabet and
   case, so the line keeps its width; spaces and punctuation stay put; letters change ~16 times a second and settle
   left to right; a block keeps the taller of its old and new height while it runs, so nothing below it jumps. */
const GLY = {
  a: 'abcdefghijklmnopqrstuvwxyz',
  A: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  я: 'абвгдежзиклмнопрстуфхцчшщыэюяәғқңөұүі',
  Я: 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЫЭЮЯӘҒҚҢӨҰҮІ',
  d: '0123456789',
};
export const glyphSet = (c: string): string | null =>
  /[a-zà-ÿñ]/.test(c)
    ? GLY.a
    : /[A-ZÀ-ÝÑ]/.test(c)
      ? GLY.A
      : /[а-яёәғқңөұүһі]/.test(c)
        ? GLY.я
        : /[А-ЯЁӘҒҚҢӨҰҮҺІ]/.test(c)
          ? GLY.Я
          : /[0-9]/.test(c)
            ? GLY.d
            : null;

const running = new WeakMap<HTMLElement, number>();

export function scramble(el: HTMLElement | null, to: string, dur = 700): void {
  if (!el) return;
  const prev = running.get(el);
  if (prev) cancelAnimationFrame(prev);
  if (prefersReducedMotion()) {
    el.textContent = to;
    return;
  }
  const block = getComputedStyle(el).display !== 'inline';
  if (block) {
    const h0 = el.offsetHeight;
    el.textContent = to;
    el.style.minHeight = `${Math.max(h0, el.offsetHeight)}px`;
  }
  const chars = [...to];
  const sets = chars.map(glyphSet);
  const t0 = performance.now();
  let swap = 0;
  let noise: string[] = [];
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / dur);
    if (now - swap > 60) {
      swap = now;
      noise = sets.map((g) => (g ? g[(Math.random() * g.length) | 0]! : ''));
    }
    el.textContent = chars.map((c, i) => (!sets[i] || p >= 0.2 + 0.8 * (i / chars.length) ? c : noise[i])).join('');
    if (p < 1) running.set(el, requestAnimationFrame(step));
    else {
      el.textContent = to;
      if (block) el.style.minHeight = '';
      running.delete(el);
    }
  };
  running.set(el, requestAnimationFrame(step));
}
