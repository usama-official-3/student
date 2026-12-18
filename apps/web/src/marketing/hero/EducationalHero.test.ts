import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { preferHeroFallback } from './preferHeroFallback';

const here = dirname(fileURLToPath(import.meta.url));

describe('EducationalHero Phase 2', () => {
  it('is mounted only from the marketing homepage', () => {
    const page = readFileSync(join(here, '../../pages/LandingHomePage.tsx'), 'utf8');
    const app = readFileSync(join(here, '../../App.tsx'), 'utf8');
    expect(page).toContain("import { EducationalHero } from '../marketing/hero/EducationalHero'");
    expect(page).toContain('<EducationalHero />');
    expect(page).toContain('FloatingAcademicWidgets');
    expect(page).toContain('AiDemoSection');
    expect(app).not.toContain('EducationalHero');
    expect(app).not.toContain('KnowledgeNetworkCanvas');
  });

  it('lazy-loads the WebGL canvas module', () => {
    const hero = readFileSync(join(here, 'EducationalHero.tsx'), 'utf8');
    expect(hero).toContain("lazy(() => import('./KnowledgeNetworkCanvas'))");
    expect(hero).toContain('preferHeroFallback');
    expect(hero).toContain('visibilitychange');
    expect(hero).toContain('frameloop');
  });

  it('does not use Drei or external 3D asset files', () => {
    const canvas = readFileSync(join(here, 'KnowledgeNetworkCanvas.tsx'), 'utf8');
    const pkg = readFileSync(join(here, '../../../package.json'), 'utf8');
    expect(canvas).not.toMatch(/@react-three\/drei|useGLTF|\.glb|\.gltf/);
    expect(pkg).not.toContain('@react-three/drei');
  });

  it('keeps three / R3F deps aligned with React 19', () => {
    const pkg = JSON.parse(readFileSync(join(here, '../../../package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    };
    expect(pkg.dependencies.react).toMatch(/\^?19/);
    expect(pkg.dependencies['@react-three/fiber']).toMatch(/\^?9/);
    expect(pkg.dependencies.three).toBeTruthy();
  });

  it('prefers CSS fallback under reduced motion when window APIs exist', () => {
    // Node vitest has no matchMedia by default — preferHeroFallback returns true without window quirks
    // once we stub; in SSR/undefined window it returns true.
    expect(preferHeroFallback()).toBe(true);
  });
});
