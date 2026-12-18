/**
 * Rasterize public/icons/icon.svg into required PWA PNG sizes.
 * Requires sharp (dev): npm install -D sharp -w @studentos/web
 * Run: npm run generate:icons -w @studentos/web
 */
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(here, '..', 'public', 'icons');
const svgPath = join(iconsDir, 'icon.svg');

const SIZES = [48, 72, 96, 128, 144, 152, 180, 192, 256, 384, 512];

async function main() {
  await mkdir(iconsDir, { recursive: true });
  const input = await readFile(svgPath);
  console.log('Generating icons from icon.svg');

  const base = sharp(input).ensureAlpha();
  for (const size of SIZES) {
    const out = join(iconsDir, `icon-${size}.png`);
    await base
      .clone()
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .png({ compressionLevel: 9 })
      .toFile(out);
    console.log(`  wrote icon-${size}.png`);
  }

  // Maskable: same full-bleed artwork (safe zone already in SVG)
  for (const size of [192, 512]) {
    const out = join(iconsDir, `maskable-${size}.png`);
    await base
      .clone()
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .png({ compressionLevel: 9 })
      .toFile(out);
    console.log(`  wrote maskable-${size}.png`);
  }

  // Apple touch icon (180×180 is the standard)
  await copyFile(join(iconsDir, 'icon-180.png'), join(iconsDir, 'apple-touch-icon.png'));
  console.log('  wrote apple-touch-icon.png');

  // Favicon 32 & 16
  for (const size of [16, 32]) {
    const out = join(iconsDir, `favicon-${size}.png`);
    await base
      .clone()
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .png({ compressionLevel: 9 })
      .toFile(out);
    console.log(`  wrote favicon-${size}.png`);
  }

  // Also write a square master PNG for docs / future use
  await base
    .clone()
    .resize(1024, 1024, { fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9 })
    .toFile(join(iconsDir, 'icon-1024.png'));
  console.log('  wrote icon-1024.png');

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
