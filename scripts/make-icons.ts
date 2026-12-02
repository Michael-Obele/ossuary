// Renders PNG icons for every apps/*/static/icon.svg that exists. Run after editing an SVG, then
// commit the PNGs. Each icon.svg is a 512 grid: a full-bleed background rect first, then the mark.
//
// Maskable safe zone: the web manifest spec (and maskable.app) keeps the mark inside a circle
// centred on the image with a radius of 40 percent of its width, an 80 percent diameter. The 66
// percent in docs/ux-brief.md is the Android adaptive icon figure (66 of 108 dp), which only
// applies to launcher icons, not to the PWA manifest. The 80 percent circle is the correct one
// here. The script measures how far the mark reaches from the centre and shrinks the whole
// artwork only as much as needed, so a small mark is not shrunk. The "any" files stay full size.
import { Glob } from 'bun';
import sharp from 'sharp';

const SAFE_RADIUS = 0.4;
const GRID = 512;

const outputs = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-maskable-192.png', size: 192, maskable: true },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
  { name: 'favicon-32.png', size: 32, maskable: false }
];

const root = new URL('../', import.meta.url);
const BACKGROUND_RE = /<rect\b[^>]*\bwidth="512"[^>]*\/>/;

/** The first rect is the full-bleed background. Returns it and the SVG without it. */
function splitBackground(svg: string): { color: string; markOnly: string } {
  const rect = BACKGROUND_RE.exec(svg)?.[0];
  const color = rect && /\bfill="(#[0-9a-fA-F]{3,8})"/.exec(rect)?.[1];
  if (!rect || !color)
    throw new Error('icon.svg needs a full-bleed <rect width="512" fill="#...">');
  return { color, markOnly: svg.replace(rect, '') };
}

/** Distance, in grid units, from the centre to the farthest painted pixel of the mark. */
async function markReach(markOnly: string): Promise<number> {
  const { data, info } = await sharp(Buffer.from(markOnly), { density: 72 * 2 })
    .resize(GRID, GRID)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let far = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * info.channels + 3] < 8) continue;
      far = Math.max(far, Math.hypot(x + 0.5 - GRID / 2, y + 0.5 - GRID / 2));
    }
  }
  return far + 1; // one pixel of slack for anti-aliasing
}

// An even inner size keeps the artwork exactly centred in the even-sized canvas.
const files = [...new Glob('apps/*/static/icon.svg').scanSync({ cwd: root.pathname })].sort();
if (files.length === 0) throw new Error('No apps/*/static/icon.svg found');

for (const file of files) {
  const svgPath = new URL(file, root);
  const svg = await Bun.file(svgPath).text();
  const dir = new URL('./', svgPath);
  const { color, markOnly } = splitBackground(svg);
  const scale = Math.min(1, (SAFE_RADIUS * GRID) / (await markReach(markOnly)));

  for (const { name, size, maskable } of outputs) {
    const inner = maskable ? 2 * Math.floor((size * scale) / 2) : size;
    const art = await sharp(Buffer.from(svg), { density: 384 })
      .resize(inner, inner)
      .png()
      .toBuffer();
    const image = maskable
      ? sharp({ create: { width: size, height: size, channels: 3, background: color } }).composite([
          { input: art, gravity: 'centre' }
        ])
      : sharp(art);
    await image.png({ compressionLevel: 9 }).toFile(new URL(name, dir).pathname);
  }
  console.log(`${file}: maskable scale ${scale.toFixed(3)}`);
}
