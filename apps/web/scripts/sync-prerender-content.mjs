import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pub = readFileSync(join(here, '../src/content/publicPages.ts'), 'utf8');
const prerPath = join(here, 'prerender.mjs');
let out = readFileSync(prerPath, 'utf8');

const paths = ['/', '/features', '/how-it-works', '/privacy', '/terms', '/help'];

for (const p of paths) {
  const escaped = p.replace('/', '\\/');
  const srcRe = new RegExp(`path: '${escaped}'[\\s\\S]*?bodyHtml: \`([\\s\\S]*?)\`,`);
  const srcMatch = pub.match(srcRe);
  if (!srcMatch) {
    console.error('missing source body for', p);
    process.exit(1);
  }
  const destRe = new RegExp(`(path: '${escaped}',[\\s\\S]*?bodyHtml: \`)([\\s\\S]*?)(\`,)`);
  if (!destRe.test(out)) {
    console.error('missing prerender body for', p);
    process.exit(1);
  }
  out = out.replace(destRe, `$1${srcMatch[1]}$3`);
}

out = out.replace(
  'Four distinctive STUDENTOS capabilities for academic management and adaptive learning.',
  'Distinctive STUDENTOS capabilities for academic management and adaptive learning.',
);

writeFileSync(prerPath, out);
console.log('prerender synced from publicPages.ts');
