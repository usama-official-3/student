import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));

function read(rel: string) {
  return readFileSync(join(here, rel), 'utf8');
}

describe('marketing Futura isolation (Phase 0)', () => {
  it('imports marketing-futura after shell.css', () => {
    const css = read('../styles.css');
    const shell = css.indexOf("shell.css");
    const futura = css.indexOf('marketing-futura.css');
    expect(shell).toBeGreaterThan(-1);
    expect(futura).toBeGreaterThan(shell);
  });

  it('does not style app-layout from marketing-futura', () => {
    const futura = read('marketing-futura.css');
    const withoutComments = futura.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments).not.toMatch(/\.app-layout\b/);
    expect(withoutComments).not.toMatch(/\.app-sidebar\b/);
    expect(withoutComments).not.toMatch(/\.app-content\b/);
  });

  it('scopes landing rules under marketing-shell', () => {
    const futura = read('marketing-futura.css').replace(/\/\*[\s\S]*?\*\//g, '');
    // Every rule that mentions .landing-* must also mention .marketing-shell
    // (covers multi-line :where(.landing-…) lists under .marketing-shell).
    const unscoped: string[] = [];
    for (const match of futura.matchAll(/(^|})\s*([^{]+)\{/g)) {
      const raw = match[2];
      if (!raw) continue;
      const selectors = raw.replace(/\s+/g, ' ').trim();
      if (!selectors.includes('.landing-')) continue;
      if (!selectors.includes('.marketing-shell')) {
        unscoped.push(selectors.slice(0, 160));
      }
    }
    expect(unscoped).toEqual([]);
    expect(futura).toContain('.marketing-shell .landing-futura');
  });

  it('keeps ThemeToggle on marketing shell', () => {
    const shell = read('../components/MarketingShell.tsx');
    expect(shell).toContain('ThemeToggle');
    expect(shell).toContain('data-marketing-surface');
  });

  it('scopes Phase 2 educational hero styles under marketing-shell', () => {
    const futura = read('marketing-futura.css');
    expect(futura).toContain('.marketing-shell .landing-edu-hero');
    expect(futura).toContain('.marketing-shell .landing-edu-fallback');
    expect(futura).toContain('.marketing-shell .landing-edu-canvas');
  });

  it('does not reference Gemini or API keys in marketing CSS', () => {
    const futura = read('marketing-futura.css');
    expect(futura.toLowerCase()).not.toContain('gemini');
    expect(futura).not.toContain('API_KEY');
  });
});
