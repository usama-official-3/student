import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COACH_SCENARIOS, PLANNER_DEMO, QUIZ_ITEMS } from './aiDemoScripts';

const here = dirname(fileURLToPath(import.meta.url));

describe('AiDemoSection Phase 3', () => {
  it('is mounted on the marketing homepage', () => {
    const page = readFileSync(join(here, '../pages/LandingHomePage.tsx'), 'utf8');
    expect(page).toContain("import { AiDemoSection } from '../marketing/AiDemoSection'");
    expect(page).toContain('<AiDemoSection />');
  });

  it('labels the preview as simulated and never references live Gemini calls', () => {
    const section = readFileSync(join(here, 'AiDemoSection.tsx'), 'utf8');
    const scripts = readFileSync(join(here, 'aiDemoScripts.ts'), 'utf8');
    expect(section).toContain('Interactive AI Preview — Simulated');
    expect(section).toContain('does not call the live AI provider');
    expect(section).not.toMatch(/GEMINI_API_KEY|generateContent|@google\/genai/);
    expect(scripts).not.toMatch(/fetch\(|GEMINI|api\/ai|generateContent/);
    expect(scripts).toContain('never call Gemini');
  });

  it('ships three interactive modes with static sample data', () => {
    const section = readFileSync(join(here, 'AiDemoSection.tsx'), 'utf8');
    expect(section).toContain('AI Study Coach');
    expect(section).toContain('AI Study Planner');
    expect(section).toContain('Notes → Quiz');
    expect(COACH_SCENARIOS.length).toBeGreaterThanOrEqual(3);
    expect(PLANNER_DEMO.schedule.length).toBeGreaterThanOrEqual(3);
    expect(QUIZ_ITEMS.length).toBeGreaterThanOrEqual(3);
    expect(QUIZ_ITEMS.every((q) => q.options.length === 4)).toBe(true);
  });

  it('uses Motion presets and reduced-motion handling', () => {
    const section = readFileSync(join(here, 'AiDemoSection.tsx'), 'utf8');
    expect(section).toContain('useReducedMotion');
    expect(section).toContain('marketingEnterTransition');
    expect(section).toContain('marketingHoverTransition');
    expect(section).toContain('ArrowRight');
    expect(section).toContain('ArrowLeft');
  });

  it('scopes AI demo styles under marketing-shell', () => {
    const css = readFileSync(join(here, '../styles/marketing-futura.css'), 'utf8');
    expect(css).toContain('.marketing-shell .ai-demo-shell');
    expect(css).toContain('.marketing-shell .ai-demo-tab');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.marketing-shell .ai-demo-caret');
  });
});
