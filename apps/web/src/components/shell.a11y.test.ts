import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));

function read(rel: string) {
  return readFileSync(join(here, rel), 'utf8');
}

describe('shell a11y smoke', () => {
  it('marketing shell exposes labeled primary nav', () => {
    const source = read('MarketingShell.tsx');
    expect(source).toContain('aria-label="Primary"');
    expect(source).toContain('ThemeToggle');
  });

  it('app layout supports keyboard dismiss and labeled nav regions', () => {
    const source = read('AppLayout.tsx');
    expect(source).toContain("event.key === 'Escape'");
    expect(source).toContain('aria-label="App"');
    expect(source).toContain('aria-label="Mobile app"');
    expect(source).toContain('aria-expanded');
    const css = read('../styles/shell.css');
    expect(css).toContain('min-height: 44px');
  });

  it('theme toggle has accessible name', () => {
    const source = read('ThemeToggle.tsx');
    expect(source).toContain('aria-label');
    expect(source).toContain('cycle theme');
  });

  it('FOUC boot script sets html theme class before paint', () => {
    const html = readFileSync(join(here, '../../index.html'), 'utf8');
    expect(html).toContain('studentos.theme');
    expect(html).toContain("classList.add(resolved)");
    expect(html).toContain('dataset.palette');
  });
});
