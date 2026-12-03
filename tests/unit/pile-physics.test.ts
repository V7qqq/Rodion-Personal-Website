import { describe, expect, it } from 'vitest';
import { body, hop, resting, step, type World } from '../../src/home/pile-physics';

/* The keyword stickers on Home (log 010): they must land on the keys, never sink into them or into each other, and
   come to rest standing upright, so the words can be read. */
function world(): World {
  const bodies = [0, 1, 2, 3, 4].map((i) => {
    const p = body(120 + i * 40, -60 - i * 90, 40);
    p.live = true;
    p.a = (i - 2) * 0.6;
    p.w = (i - 2) * 3;
    return p;
  });
  return { w: 800, h: 600, g: 2400, bodies, boxes: [{ l: 0, t: 400, r: 800, b: 600 }] };
}

const run = (w: World, seconds: number) => {
  for (let i = 0; i < seconds * 120; i++) step(w);
};

describe('sticker physics', () => {
  it('drops the stickers onto the key and lets them come to rest upright', () => {
    const w = world();
    run(w, 6);
    expect(resting(w)).toBe(true);
    for (const p of w.bodies) {
      expect(p.y + p.r).toBeLessThanOrEqual(400 + 1); // on the key, not in it
      expect(Math.abs(p.a)).toBeLessThan(0.05);
    }
  });

  it('never leaves two stickers inside each other', () => {
    const w = world();
    run(w, 6);
    for (const [i, p] of w.bodies.entries())
      for (const q of w.bodies.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(p.r + q.r - 2);
  });

  it('keeps them inside the stage and lets a hop wake them up', () => {
    const w = world();
    const p = w.bodies[0];
    if (!p) throw new Error('no body');
    p.vx = -5000;
    run(w, 6);
    expect(p.x - p.r).toBeGreaterThanOrEqual(-1);
    hop(p, w.g, 80, 2);
    expect(resting(w)).toBe(false);
    run(w, 6);
    expect(resting(w)).toBe(true);
  });
});
