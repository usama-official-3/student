import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PUBLIC_PAGE_PATHS, publicPages } from './publicPages.js';

const here = dirname(fileURLToPath(import.meta.url));

describe('publicPages content registry', () => {
  it('covers required SEO routes with crawlable copy', () => {
    expect(publicPages.map((p) => p.path).sort()).toEqual([...PUBLIC_PAGE_PATHS].sort());
    const home = publicPages.find((p) => p.path === '/');
    expect(home?.bodyHtml).toContain('STUDENTOS');
    expect(home?.bodyHtml).toContain('Your academic life, organized.');
    expect(home?.bodyHtml).toContain('Get started');
  });

  it('prerender script includes the same public paths', () => {
    const script = readFileSync(join(here, '../../scripts/prerender.mjs'), 'utf8');
    for (const path of PUBLIC_PAGE_PATHS) {
      expect(script).toContain(`path: '${path}'`);
    }
    expect(script).toContain('Your academic life, organized.');
  });
});
