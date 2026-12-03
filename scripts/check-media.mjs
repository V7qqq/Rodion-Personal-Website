// AC-15 / NFR-04: no published image may carry GPS or camera metadata; every file must be under InfinityFree's 10 MB.
// Usage: node scripts/check-media.mjs [dir]   (default: public/media; CI runs it on dist/)
import { readdir, stat, readFile } from 'node:fs/promises';
import path from 'node:path';
import exifr from 'exifr';

const dir = path.resolve(process.argv[2] ?? 'public/media');
const LIMIT = 10 * 1024 * 1024;
const files = [];
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) await walk(p);
    else files.push(p);
  }
}
await walk(dir);
let bad = 0;
for (const f of files) {
  const { size } = await stat(f);
  if (size > LIMIT) {
    console.error(`TOO BIG  ${f} ${(size / 1048576).toFixed(1)} MB`);
    bad++;
  }
  if (!/\.(jpe?g|png|webp|avif|heic|tiff?)$/i.test(f)) continue;
  const meta = await exifr.parse(await readFile(f), { gps: true, tiff: true, exif: true }).catch(() => null);
  const leaks = meta ? ['latitude', 'longitude', 'GPSLatitude', 'Make', 'Model', 'SerialNumber'].filter((k) => k in meta) : [];
  if (leaks.length) {
    console.error(`METADATA ${f}: ${leaks.join(', ')}`);
    bad++;
  }
}
console.log(`${files.length} files checked in ${path.relative(process.cwd(), dir) || '.'}, ${bad} problems`);
process.exit(bad ? 1 : 0);
