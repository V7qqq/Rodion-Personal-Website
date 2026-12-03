// Asset pipeline (B-06, NFR-04/05): originals stay outside the repo in ../ (Desktop/software website/);
// published copies are resized WebP files in public/media/ with all metadata removed (sharp drops EXIF/GPS
// unless asked to keep it). Only items classified "public" in docs/content-inventory.md are listed here.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdir, stat } from 'node:fs/promises';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '../..'); // Desktop/software website/
const OUT = path.resolve(here, '../public/media');

const LIST = [
  // [original, published name, max width, inventory id]
  ['main-photo-candidate (park selfie).webp', 'me-park.webp', 1020, 'M-01'],
  ['me-classroom.jpg', 'me-classroom.webp', 1600, 'M-02'],
  ['education-photo (laptop).jpg', 'me-laptop.webp', 1400, 'M-02'],
  ['kbtu-building.jpg', 'kbtu-building.webp', 1200, 'Education'],
  ['school-76.jpg', 'school-76.webp', 1000, 'Education'],
  ['preply 2.jpg', 'preply-banner.webp', 1400, 'M-08'],
  ['platform-lesson.jpg', 'platform-lesson.webp', 1400, 'M-09'],
  ['beebo-board.jpg', 'beebo-board.webp', 1280, 'M-11'],
];

await mkdir(OUT, { recursive: true });
for (const [src, out, w] of LIST) {
  const from = path.join(SRC, src);
  const to = path.join(OUT, out);
  // .rotate() bakes the EXIF orientation into the pixels before the metadata is dropped
  const info = await sharp(from).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(to);
  const { size } = await stat(to);
  console.log(`${out.padEnd(22)} ${info.width}×${info.height}  ${(size / 1024).toFixed(0)} KB`);
}
