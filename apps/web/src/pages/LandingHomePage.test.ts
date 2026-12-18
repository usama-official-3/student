import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));

describe('LandingHomePage Phase 1 wiring', () => {
  it('is routed as the marketing index in App.tsx', () => {
    const app = readFileSync(join(here, '../App.tsx'), 'utf8');
    expect(app).toContain("import { LandingHomePage } from './pages/LandingHomePage'");
    expect(app).toContain('<Route index element={<LandingHomePage />} />');
  });

  it('sets SEO meta and required CTAs', () => {
    const page = readFileSync(join(here, 'LandingHomePage.tsx'), 'utf8');
    expect(page).toContain('Your Academic Journey');
    expect(page).toContain("to=\"/register\"");
    expect(page).toContain("to=\"/features\"");
    expect(page).toContain('canonicalPath: \'/\'');
    expect(page).toContain('FloatingAcademicWidgets');
  });

  it('labels sample widgets as illustrative', () => {
    const widgets = readFileSync(join(here, '../marketing/FloatingAcademicWidgets.tsx'), 'utf8');
    expect(widgets).toContain('illustrative demo values');
    expect(widgets).toContain('Sample preview');
  });

  it('includes the Phase 3 simulated AI demonstration', () => {
    const page = readFileSync(join(here, 'LandingHomePage.tsx'), 'utf8');
    expect(page).toContain('AiDemoSection');
  });

  it('includes the Phase 2 educational hero', () => {
    const page = readFileSync(join(here, 'LandingHomePage.tsx'), 'utf8');
    expect(page).toContain('EducationalHero');
    expect(page).not.toContain('landing-orb');
  });
});

