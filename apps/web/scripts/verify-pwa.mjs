import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

function fail(message) {
  console.error(`PWA verify failed: ${message}`);
  process.exit(1);
}

if (!existsSync(dist)) fail('dist/ missing — run web build first');

const required = [
  'offline.html',
  'push-handlers.js',
  'sw.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-192.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
];

for (const rel of required) {
  if (!existsSync(join(dist, rel))) fail(`missing ${rel}`);
}

const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
if (manifest.name !== 'StudentOS') fail('manifest name');
if (manifest.display !== 'standalone') fail('manifest display');
if (manifest.theme_color !== '#0d9488') fail('manifest theme_color');

const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
for (const needle of ['push-handlers', 'SKIP_WAITING', 'NetworkOnly']) {
  if (!sw.includes(needle)) fail(`sw.js missing ${needle}`);
}

console.log('PWA verify ok');
