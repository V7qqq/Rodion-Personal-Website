import { useSyncExternalStore } from 'react';

/* The drawn R (stem = study, bowl = teach, leg = code) is reshaped from Oswald SemiBold, so its stem and bar have the
   same thickness as O D I O N next to it (shapeR in the draft). The geometry is measured once, after the font has
   loaded, and shared by every R on the page; the stroke widths also go to CSS (--rws, --rwb, --rwl). */
export type RGeom = {
  ws: number; // stem width
  wb: number; // bowl width (between stem and bar)
  wl: number; // leg width
  sx: number; // x of the stem centre
  yt: number; // y of the bowl's top bar
  d: { s1: string; s2: string; s3: string };
};

function geomFrom(ws: number, wh: number): RGeom {
  const wb = (ws + wh) / 2;
  const wl = ws * 0.96; // bowl between stem and bar, leg like the stem
  const sx = 15 + ws / 2;
  const yt = 7 + wb / 2;
  const yb = 66;
  const ry = (yb - yt) / 2;
  const fx = 80 - (wl - 14) * 0.5;
  const k = 0.15;
  return {
    ws,
    wb,
    wl,
    sx,
    yt,
    d: {
      s1: `M${sx.toFixed(2)} 7V118`,
      s2: `M${sx.toFixed(2)} ${yt.toFixed(2)}H50A24 ${ry.toFixed(2)} 0 0 1 50 ${yb}H${sx.toFixed(2)}`,
      s3: `M${(fx - 34 * (1 + k)).toFixed(2)} ${(66 - 52 * k).toFixed(2)}L${(fx + 34 * k).toFixed(2)} ${(118 + 52 * k).toFixed(2)}`,
    },
  };
}

/** Stem and crossbar thickness of Oswald SemiBold "H", in R units (the R is 111 units tall: y 7..118). */
function measure(): RGeom | null {
  try {
    const S = 520;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) return null;
    x.font = '600 400px Oswald';
    x.fillText('H', 40, 470);
    const cap = x.measureText('H').actualBoundingBoxAscent;
    const d = x.getImageData(0, 0, S, S).data;
    const on = (px: number, py: number) => (d[(py * S + px) * 4 + 3] ?? 0) > 127;
    const y = Math.round(470 - cap * 0.2); // a row below the crossbar
    let a = 0;
    while (a < S && !on(a, y)) a++;
    let b = a;
    while (b < S && on(b, y)) b++;
    let e = b;
    while (e < S && !on(e, y)) e++; // start of the right stem
    const mx = Math.round((b + e) / 2);
    let top = Math.round(470 - cap);
    while (top < 470 && !on(mx, top)) top++;
    let u = top;
    while (u < 470 && on(mx, u)) u++; // crossbar thickness
    if (b > a && u > top && cap > 0) return geomFrom(((b - a) / cap) * 111, ((u - top) / cap) * 111);
  } catch {
    /* keep the defaults */
  }
  return null;
}

let geom = geomFrom(14, 14);
let started: Promise<void> | null = null;
const subs = new Set<() => void>();

function applyVars(g: RGeom) {
  const s = document.documentElement.style;
  s.setProperty('--rws', g.ws.toFixed(2));
  s.setProperty('--rwb', g.wb.toFixed(2));
  s.setProperty('--rwl', g.wl.toFixed(2));
}

/** Measures the R once Oswald SemiBold is loaded; the promise resolves when the shared geometry is final. */
export function ensureRShape(): Promise<void> {
  if (started) return started;
  const done = () => {
    const g = measure();
    if (g) geom = g;
    applyVars(geom);
    subs.forEach((f) => f());
  };
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
  started = fonts?.load ? fonts.load('600 400px Oswald', 'H').then(done, done) : Promise.resolve().then(done);
  return started;
}

export const getRGeom = () => geom;

const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
};
export const useRGeom = (): RGeom => useSyncExternalStore(subscribe, getRGeom, getRGeom);
