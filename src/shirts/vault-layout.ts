/* The two layouts of the collection (the room and the grid) in pixels, for the width of the stage. No React here:
   vault.tsx asks for them on mount and on every resize. */

export type View = 'room' | 'grid';
type Pose = { x: number; y: number; z: number; rotationY: number; rotation: number; scale: number };
const ASPECT = 4 / 3; // photo height / width; the photos are cropped to 3:4 (object-fit covers others)

/* Where the shirts hang in the room: x and y from the middle (share of the width / height), depth in px, turn. The
   list repeats deeper for larger collections. */
const SLOTS = [
  { x: -0.31, y: 0.06, z: -100, ry: 18, rz: -2.5 },
  { x: 0, y: 0.1, z: 120, ry: -4, rz: 1.5 },
  { x: 0.32, y: 0.04, z: -260, ry: -18, rz: 3 },
  { x: -0.26, y: -0.2, z: -1000, ry: 10, rz: -1 },
  { x: 0.29, y: -0.22, z: -1400, ry: -12, rz: 2 },
  { x: -0.02, y: -0.3, z: -1900, ry: 0, rz: -1 },
  { x: -0.5, y: -0.12, z: -1600, ry: 24, rz: 1 },
  { x: 0.52, y: -0.1, z: -1100, ry: -24, rz: -2 },
];

export type Geo = { w: number; roomH: number; gridH: number; cw: number; ch: number; room: Pose[]; grid: Pose[] };

export function measure(w: number, n: number): Geo {
  const vh = window.innerHeight;
  const narrow = w < 700;
  const pad = Math.min(56, Math.max(20, w * 0.04)); // the page's --pad
  const cols = Math.max(1, Math.min(n || 1, w >= 1100 ? 5 : w >= 640 ? 3 : 2));
  const gap = narrow ? 14 : 24;
  const cap = narrow ? 88 : 72; // room for the caption under a card
  // the cards stay small enough to see the whole collection at once (log 018: "zoom out, especially the T-shirts");
  // a short row is centred
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const cw = Math.min((w - pad * 2 - gap * (cols - 1)) / cols, rem * 17);
  const ch = cw * ASPECT;
  const left = (w - cols * cw - gap * (cols - 1)) / 2;
  const rows = Math.ceil(n / cols);
  const top = narrow ? 24 : 40;
  const gridH = Math.max(top + rows * (ch + cap) + (rows - 1) * gap + 96, 360);
  const grid = Array.from({ length: n }, (_, i) => ({
    x: left + (i % cols) * (cw + gap),
    y: top + Math.floor(i / cols) * (ch + cap + gap),
    z: 0,
    rotationY: 0,
    rotation: 0,
    scale: 1,
  }));

  const roomH = Math.max(420, Math.min(vh * 0.86, 920));
  const want = narrow ? Math.min(roomH * 0.27, w * 0.36 * ASPECT) : Math.min(roomH * 0.34, w * 0.17 * ASPECT);
  const scale = want / ch;
  const spread = narrow ? 1.05 : 1; // phones: a tall narrow room, so the shirts spread more up and down
  const tall = narrow ? 1.7 : 1;
  const room = Array.from({ length: n }, (_, i) => {
    const s = SLOTS[i % SLOTS.length] ?? SLOTS[0]!;
    const deeper = Math.floor(i / SLOTS.length) * 900;
    return {
      x: w / 2 + s.x * w * spread - cw / 2,
      y: roomH * 0.45 + s.y * roomH * tall - ch / 2,
      z: s.z - deeper,
      rotationY: s.ry,
      rotation: s.rz,
      scale,
    };
  });
  return { w, roomH, gridH, cw, ch, room, grid };
}

/** How dark the room's haze makes a shirt at this depth (0 near, ~0.6 far). */
export const haze = (z: number) => Math.max(0, Math.min(0.62, -z / 2600));
