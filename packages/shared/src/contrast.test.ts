import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  meetsContrastAa,
  normalizeHex,
  pickContrastingForeground,
  validateCustomTokens,
} from './contrast.js';

describe('contrast', () => {
  it('normalizes 3-digit hex', () => {
    expect(normalizeHex('#abc')).toBe('#aabbcc');
  });

  it('computes known black/white ratio', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });

  it('passes AA for teal on light paper', () => {
    expect(meetsContrastAa('#14212b', '#f2efe8')).toBe(true);
  });

  it('fails AA for light gray on white', () => {
    expect(meetsContrastAa('#cccccc', '#ffffff')).toBe(false);
  });

  it('picks light foreground on dark primary', () => {
    expect(pickContrastingForeground('#0f766e')).toBe('#fafafa');
  });

  it('rejects unreadable custom background', () => {
    const result = validateCustomTokens({ background: '#e8eef2' }, '#9aafbd');
    expect(result.ok).toBe(false);
  });

  it('accepts readable custom primary', () => {
    const result = validateCustomTokens({ primary: '#0f766e' }, '#14212b');
    expect(result.ok).toBe(true);
  });
});
