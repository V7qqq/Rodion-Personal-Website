import { gsap } from 'gsap';

/* Hero sky: stars on a 2D canvas, twinkling, with a little parallax from the pointer. The loop runs only while the hero
   is on screen and the tab is visible; with reduced motion the sky is drawn once and stays still. */
type Star = { x: number; y: number; r: number; s: number; p: number; z: number };
export type Sky = { layout(): void; show(instant: boolean): void; setRun(v: boolean): void; destroy(): void };

export function createSky(cv: HTMLCanvasElement, hero: HTMLElement, o: { small: boolean; reduce: boolean }): Sky {
  const ctx = cv.getContext('2d');
  let W = 0;
  let H = 0;
  let stars: Star[] = [];
  let reveal = 0;
  let run = false;
  let want = false;
  let inView = true;
  let last = 0;
  let time = 0;
  let raf = 0;
  const par = { x: 0, y: 0 };
  const fade = { v: 0 };

  function draw(dt: number) {
    if (!ctx) return;
    time += dt;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ECE8F6';
    for (const st of stars) {
      ctx.globalAlpha = reveal * (o.reduce ? 0.45 : 0.25 + 0.3 * Math.sin(time * st.s + st.p));
      ctx.fillRect(st.x * W + par.x * st.z, st.y * H + par.y * st.z, st.r, st.r);
    }
    ctx.globalAlpha = 1;
  }
  function loop(now: number) {
    if (!run) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    draw(dt);
    raf = requestAnimationFrame(loop);
  }
  function apply() {
    const v = want && inView && !o.reduce && !document.hidden;
    if (v === run) return;
    run = v;
    last = 0;
    cancelAnimationFrame(raf);
    if (v) raf = requestAnimationFrame(loop);
  }
  function layout() {
    if (!ctx) return;
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!stars.length)
      stars = Array.from({ length: o.small ? 70 : 160 }, () => ({
        x: Math.random(),
        y: Math.random() * 0.6,
        r: Math.random() < 0.1 ? 2 : 1,
        s: 0.5 + Math.random() * 1.5,
        p: Math.random() * 6,
        z: 4 + Math.random() * 14,
      }));
    if (!run) draw(0);
  }

  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(([e]) => {
          inView = !!e?.isIntersecting;
          apply();
        })
      : null;
  io?.observe(hero);
  const onVis = () => apply();
  document.addEventListener('visibilitychange', onVis);
  const onMove = (e: PointerEvent) => {
    par.x = (e.clientX / window.innerWidth - 0.5) * -1;
    par.y = (e.clientY / window.innerHeight - 0.5) * -1;
  };
  if (!o.small && !o.reduce) hero.addEventListener('pointermove', onMove);

  return {
    layout,
    setRun(v) {
      want = v;
      apply();
    },
    show(instant) {
      gsap.killTweensOf(fade);
      if (instant || o.reduce) {
        reveal = 1;
        draw(0);
        return;
      }
      fade.v = 0;
      gsap.to(fade, {
        v: 1,
        duration: 1.6,
        ease: 'power2.out',
        onUpdate: () => {
          reveal = fade.v;
          if (!run) draw(0);
        },
      });
    },
    destroy() {
      want = false;
      apply();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      hero.removeEventListener('pointermove', onMove);
      gsap.killTweensOf(fade);
    },
  };
}
