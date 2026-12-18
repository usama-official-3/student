/** No-JS crawl check for D5 Option B output. */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '../dist');

async function assertContains(file, needles) {
  const html = await readFile(join(dist, file), 'utf8');
  for (const needle of needles) {
    if (!html.includes(needle)) {
      throw new Error(`Missing "${needle}" in ${file}`);
    }
  }
}

await assertContains('index.html', [
  'STUDENTOS',
  'Your academic life, organized.',
  'Get started',
  'name="robots" content="index,follow"',
]);
await assertContains('features/index.html', ['AI recommendations', 'Attendance risk']);
await assertContains('privacy/index.html', ['AI processing']);
await assertContains('sitemap.xml', ['<urlset', '/features']);
await readFile(join(dist, 'robots.txt'), 'utf8');

console.log('prerender verify OK');
