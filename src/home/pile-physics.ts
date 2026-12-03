/* A tiny 2D physics world for the keyword stickers on Home (log 010): round bodies that fall, bounce, roll, stack and
   right themselves like roly-poly toys, on top of static boxes (the four keys). No library: eleven circles do not
   need one (AGENTS.md: prefer no dependency). Pure functions on plain data, so it is unit-tested without a browser.
   Units: pixels and seconds; y grows downwards, like the page. */

export type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** angle in radians, clockwise */
  a: number;
  w: number;
  /** held by the mouse: moves where it is put and pushes the others, but nothing pushes it */
  held: boolean;
  /** not dropped yet: ignored */
  live: boolean;
};

export type Box = { l: number; t: number; r: number; b: number };

export type World = {
  w: number;
  h: number;
  g: number;
  bodies: Body[];
  boxes: Box[];
};

export const STEP = 1 / 120;
const BOUNCE = 0.32;
const MAX_V = 3200;

export function body(x: number, y: number, r: number): Body {
  return { x, y, vx: 0, vy: 0, r, a: 0, w: 0, held: false, live: false };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Contact with something that does not move: push out along n, bounce, and turn sliding into rolling. */
function hitStatic(p: Body, nx: number, ny: number, pen: number, dt: number) {
  p.x += nx * pen;
  p.y += ny * pen;
  const vn = p.vx * nx + p.vy * ny;
  if (vn < 0) {
    const e = vn < -60 ? BOUNCE : 0; // slow contacts do not bounce, so a resting pile does not jitter
    p.vx -= (1 + e) * vn * nx;
    p.vy -= (1 + e) * vn * ny;
  }
  // tangent (clockwise along the surface) and rolling: the spin follows the sliding speed, the sliding slows
  const tx = -ny;
  const ty = nx;
  const vt = p.vx * tx + p.vy * ty;
  if (Math.abs(vt) > 25) p.w += (vt / p.r - p.w) * 0.35; // a sticker at rest is free to stand itself up
  const k = Math.min(1, 2.6 * dt);
  p.vx -= tx * vt * k;
  p.vy -= ty * vt * k;
}

function collideBox(p: Body, q: Box, dt: number) {
  const cx = Math.min(q.r, Math.max(q.l, p.x));
  const cy = Math.min(q.b, Math.max(q.t, p.y));
  const dx = p.x - cx;
  const dy = p.y - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 >= p.r * p.r) return;
  if (d2 < 1e-6) {
    // the centre went inside (a fast throw): out through the top
    hitStatic(p, 0, -1, p.y - q.t + p.r, dt);
    return;
  }
  const d = Math.sqrt(d2);
  hitStatic(p, dx / d, dy / d, p.r - d, dt);
}

function collidePair(p: Body, q: Body) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const rr = p.r + q.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 < 1e-6) return;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  // mass grows with the area; a held sticker is a wall
  const ip = p.held ? 0 : 1 / (p.r * p.r);
  const iq = q.held ? 0 : 1 / (q.r * q.r);
  const sum = ip + iq;
  if (!sum) return;
  const pen = rr - d;
  p.x -= nx * pen * (ip / sum);
  p.y -= ny * pen * (ip / sum);
  q.x += nx * pen * (iq / sum);
  q.y += ny * pen * (iq / sum);
  const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
  if (vn >= 0) return;
  const e = vn < -60 ? BOUNCE : 0;
  const j = (-(1 + e) * vn) / sum;
  p.vx -= j * ip * nx;
  p.vy -= j * ip * ny;
  q.vx += j * iq * nx;
  q.vy += j * iq * ny;
  // rubbing makes both spin a little, in opposite directions
  const vt = (q.vx - p.vx) * -ny + (q.vy - p.vy) * nx;
  p.w += (vt / p.r) * 0.05 * (ip / sum);
  q.w -= (vt / q.r) * 0.05 * (iq / sum);
}

/** One fixed step of the world. */
export function step(world: World, dt = STEP) {
  const { bodies, boxes, w, h, g } = world;
  for (const p of bodies) {
    if (!p.live || p.held) continue;
    p.vy += g * dt;
    p.vx = Math.max(-MAX_V, Math.min(MAX_V, p.vx));
    p.vy = Math.max(-MAX_V, Math.min(MAX_V, p.vy));
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    // roly-poly: the word wants to stand upright again, the spin dies down
    // (a spring with a little wobble; damped harder once the sticker has nearly stopped, so it settles in a second)
    p.w += -wrap(p.a) * 30 * dt;
    p.w *= 1 - Math.min(1, (Math.abs(p.vx) + Math.abs(p.vy) < 40 ? 8 : 2.2) * dt);
    p.a = wrap(p.a + p.w * dt);
  }
  for (let it = 0; it < 4; it++) {
    for (let i = 0; i < bodies.length; i++) {
      const p = bodies[i];
      if (!p?.live) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const q = bodies[j];
        if (q?.live) collidePair(p, q);
      }
    }
    for (const p of bodies) {
      if (!p.live || p.held) continue;
      for (const q of boxes) collideBox(p, q, dt);
      // the walls and the floor of the stage; there is no ceiling, a high throw comes back down
      if (p.x - p.r < 0) hitStatic(p, 1, 0, p.r - p.x, dt);
      if (p.x + p.r > w) hitStatic(p, -1, 0, p.x + p.r - w, dt);
      if (p.y + p.r > h) hitStatic(p, 0, -1, p.y + p.r - h, dt);
    }
  }
}

/** True when nothing live moves any more (the loop can stop until something wakes it). */
export function resting(world: World): boolean {
  return world.bodies.every(
    (p) =>
      !p.live ||
      p.held ||
      (Math.abs(p.vx) < 6 && Math.abs(p.vy) < 6 && Math.abs(p.w) < 0.05 && Math.abs(wrap(p.a)) < 0.05),
  );
}

/** A hop: the sticker jumps about h pixels up with a little spin. */
export function hop(p: Body, g: number, h: number, spin: number) {
  p.vy = -Math.sqrt(2 * g * h);
  p.w += spin;
}
