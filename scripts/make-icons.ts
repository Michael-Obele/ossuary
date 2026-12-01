// Renders each app's PNG icons from its icon.svg. Run once after editing an SVG, then commit the PNGs.
import sharp from 'sharp';

const apps = ['visits', 'tally'];
const outputs = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'icon-maskable-192.png', size: 192 },
  { name: 'icon-maskable-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'favicon-32.png', size: 32 }
];

for (const app of apps) {
  const dir = new URL(`../apps/${app}/static/`, import.meta.url);
  const svg = await Bun.file(new URL('icon.svg', dir)).arrayBuffer();
  for (const { name, size } of outputs) {
    // The mark sits in the central 80 percent, so maskable files use the same artwork.
    await sharp(Buffer.from(svg), { density: 384 })
      .resize(size, size)
      .png()
      .toFile(new URL(name, dir).pathname);
  }
}
