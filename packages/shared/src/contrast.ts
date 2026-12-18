/** WCAG relative luminance / contrast helpers for theme validation. */

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isHexColor(value: string): boolean {
  return HEX_RE.test(value.trim());
}

export function normalizeHex(value: string): string {
  const raw = value.trim();
  if (!isHexColor(raw)) {
    throw new Error(`Invalid hex color: ${value}`);
  }
  const hex = raw.slice(1);
  if (hex.length === 3) {
    return `#${hex
      .split('')
      .map((c) => c + c)
      .join('')
      .toLowerCase()}`;
  }
  return `#${hex.toLowerCase()}`;
}

function channelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex).slice(1);
  const r = channelToLinear(parseInt(normalized.slice(0, 2), 16));
  const g = channelToLinear(parseInt(normalized.slice(2, 4), 16));
  const b = channelToLinear(parseInt(normalized.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** WCAG 2.x AA: 4.5:1 normal text, 3:1 large text / UI. */
export function meetsContrastAa(
  foreground: string,
  background: string,
  options: { largeText?: boolean } = {},
): boolean {
  const min = options.largeText ? 3 : 4.5;
  return contrastRatio(foreground, background) >= min;
}

export function pickContrastingForeground(background: string): '#0a0a0a' | '#fafafa' {
  const dark = '#0a0a0a';
  const light = '#fafafa';
  return contrastRatio(light, background) >= contrastRatio(dark, background) ? light : dark;
}

export type ThemeCustomTokens = {
  primary?: string;
  accent?: string;
  background?: string;
  surface?: string;
  border?: string;
};

export type ContrastIssue = {
  field: keyof ThemeCustomTokens | 'primaryForeground' | 'foreground';
  message: string;
  ratio: number;
};

/**
 * Validates custom theme colors against AA contrast for body text and primary button text.
 * `baseForeground` is the palette foreground for the resolved mode.
 */
export function validateCustomTokens(
  custom: ThemeCustomTokens,
  baseForeground: string,
): { ok: true } | { ok: false; issues: ContrastIssue[] } {
  const issues: ContrastIssue[] = [];

  const checkHex = (field: keyof ThemeCustomTokens, value: string | undefined) => {
    if (value === undefined || value === '') return null;
    if (!isHexColor(value)) {
      issues.push({ field, message: `${field} must be a valid hex color`, ratio: 0 });
      return null;
    }
    return normalizeHex(value);
  };

  const background = checkHex('background', custom.background);
  const surface = checkHex('surface', custom.surface);
  const primary = checkHex('primary', custom.primary);
  checkHex('accent', custom.accent);
  checkHex('border', custom.border);

  if (background) {
    const ratio = contrastRatio(baseForeground, background);
    if (ratio < 4.5) {
      issues.push({
        field: 'background',
        message: `Foreground on background needs ≥4.5:1 (got ${ratio.toFixed(2)}:1)`,
        ratio,
      });
    }
  }

  if (surface) {
    const ratio = contrastRatio(baseForeground, surface);
    if (ratio < 4.5) {
      issues.push({
        field: 'surface',
        message: `Foreground on surface needs ≥4.5:1 (got ${ratio.toFixed(2)}:1)`,
        ratio,
      });
    }
  }

  if (primary) {
    const fg = pickContrastingForeground(primary);
    const ratio = contrastRatio(fg, primary);
    if (ratio < 4.5) {
      issues.push({
        field: 'primary',
        message: `Primary button text needs ≥4.5:1 (got ${ratio.toFixed(2)}:1)`,
        ratio,
      });
    }
  }

  if (issues.length) return { ok: false, issues };
  return { ok: true };
}
