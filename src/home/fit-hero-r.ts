/** Fits the drawn R to Oswald's cap height and puts its foot (y = 118 of 140) on the text baseline of O D I O N.
 *  The baseline comes from the font's own metrics: with line-height .82 the glyphs sit below the letter box, so a probe
 *  element inside the box reported a baseline about 4 % of the size too high (draft, fitHeroR). */
export function fitHeroR(name: HTMLElement, r: SVGSVGElement): void {
  const c = document.createElement('canvas').getContext('2d');
  const cl = name.querySelector<HTMLElement>('.cl');
  const l = name.querySelector<HTMLElement>('.l');
  if (!c || !cl || !l) return;
  c.font = '600 100px Oswald';
  const m = c.measureText('H');
  const cap = (m.actualBoundingBoxAscent || 78) / 100; // cap height in em
  const fs = parseFloat(getComputedStyle(name).fontSize);
  const h = (cap * fs * 140) / 111; // the R occupies y 7..118 of 140
  r.style.height = `${h}px`;
  r.style.marginBottom = '0px';
  const A = (m.fontBoundingBoxAscent / 100) * fs;
  const D = (m.fontBoundingBoxDescent / 100) * fs;
  const lh = parseFloat(getComputedStyle(l).lineHeight);
  if (!A || !Number.isFinite(lh)) return;
  const base = cl.getBoundingClientRect().top + parseFloat(getComputedStyle(cl).paddingTop) + (lh - A - D) / 2 + A; // .cl is never transformed
  const bottom = r.getBoundingClientRect().bottom;
  r.style.marginBottom = `${bottom - (base + (22 * h) / 140)}px`;
}
