import type { PaletteId } from '@studentos/shared';

/** Semantic color token set applied as CSS variables. */
export type PaletteTokens = {
  background: string;
  foreground: string;
  surface: string;
  surfaceElevated: string;
  card: string;
  cardForeground: string;
  border: string;
  input: string;
  ring: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  muted: string;
  mutedForeground: string;
  success: string;
  successForeground: string;
  warning: string;
  warningForeground: string;
  danger: string;
  dangerForeground: string;
  info: string;
  infoForeground: string;
  sidebar: string;
  sidebarForeground: string;
  sidebarAccent: string;
  chart1: string;
  chart2: string;
  chart3: string;
  chart4: string;
  chart5: string;
};

export type PaletteDefinition = {
  id: PaletteId;
  label: string;
  description: string;
  light: PaletteTokens;
  dark: PaletteTokens;
};

const sharedStatusLight = {
  success: '#15803d',
  successForeground: '#f0fdf4',
  warning: '#b45309',
  warningForeground: '#fffbeb',
  danger: '#b91c1c',
  dangerForeground: '#fef2f2',
  info: '#0369a1',
  infoForeground: '#f0f9ff',
} as const;

const sharedStatusDark = {
  success: '#4ade80',
  successForeground: '#052e16',
  warning: '#fbbf24',
  warningForeground: '#422006',
  danger: '#f87171',
  dangerForeground: '#450a0a',
  info: '#38bdf8',
  infoForeground: '#082f49',
} as const;

function lightBase(
  primary: string,
  primaryForeground: string,
  accent: string,
  accentForeground: string,
  charts: [string, string, string, string, string],
): PaletteTokens {
  return {
    background: '#eef2f7',
    foreground: '#0f1b2d',
    surface: '#f7f9fc',
    surfaceElevated: '#ffffff',
    card: '#ffffff',
    cardForeground: '#0f1b2d',
    border: '#d7e0ea',
    input: '#d7e0ea',
    ring: primary,
    primary,
    primaryForeground,
    secondary: '#1e293b',
    secondaryForeground: '#f8fafc',
    accent,
    accentForeground,
    muted: '#e8eef5',
    mutedForeground: '#5b6b7c',
    ...sharedStatusLight,
    sidebar: '#f4f7fb',
    sidebarForeground: '#0f1b2d',
    sidebarAccent: accent,
    chart1: charts[0],
    chart2: charts[1],
    chart3: charts[2],
    chart4: charts[3],
    chart5: charts[4],
  };
}

function darkBase(
  primary: string,
  primaryForeground: string,
  accent: string,
  accentForeground: string,
  charts: [string, string, string, string, string],
): PaletteTokens {
  return {
    background: '#07111f',
    foreground: '#e8eef8',
    surface: '#0c1829',
    surfaceElevated: '#122033',
    card: '#0f1c30',
    cardForeground: '#e8eef8',
    border: '#24344a',
    input: '#24344a',
    ring: primary,
    primary,
    primaryForeground,
    secondary: '#1e293b',
    secondaryForeground: '#f8fafc',
    accent,
    accentForeground,
    muted: '#132033',
    mutedForeground: '#93a4b8',
    ...sharedStatusDark,
    sidebar: '#0a1524',
    sidebarForeground: '#e8eef8',
    sidebarAccent: accent,
    chart1: charts[0],
    chart2: charts[1],
    chart3: charts[2],
    chart4: charts[3],
    chart5: charts[4],
  };
}

export const PALETTES: PaletteDefinition[] = [
  {
    id: 'clarity-teal',
    label: 'Clarity Teal',
    description: 'Default ink + teal',
    light: lightBase('#0d9488', '#f4fffc', '#ccfbf1', '#0f766e', [
      '#14b8a6',
      '#0ea5e9',
      '#2563eb',
      '#f59e0b',
      '#f43f5e',
    ]),
    dark: darkBase('#2dd4bf', '#042f2e', '#134e4a', '#99f6e4', [
      '#2dd4bf',
      '#38bdf8',
      '#3b82f6',
      '#fbbf24',
      '#fb7185',
    ]),
  },
  {
    id: 'ocean-blue',
    label: 'Ocean Blue',
    description: 'Blue primary',
    light: lightBase('#1d4ed8', '#eff6ff', '#dbeafe', '#1e3a8a', [
      '#1d4ed8',
      '#0e7490',
      '#b45309',
      '#7c3aed',
      '#be123c',
    ]),
    dark: darkBase('#60a5fa', '#0c1a33', '#1e3a8a', '#bfdbfe', [
      '#60a5fa',
      '#22d3ee',
      '#fbbf24',
      '#a78bfa',
      '#fb7185',
    ]),
  },
  {
    id: 'emerald',
    label: 'Emerald',
    description: 'Green primary',
    light: lightBase('#047857', '#ecfdf5', '#d1fae5', '#064e3b', [
      '#047857',
      '#0369a1',
      '#b45309',
      '#7c3aed',
      '#be123c',
    ]),
    dark: darkBase('#34d399', '#022c22', '#064e3b', '#a7f3d0', [
      '#34d399',
      '#38bdf8',
      '#fbbf24',
      '#a78bfa',
      '#fb7185',
    ]),
  },
  {
    id: 'rose',
    label: 'Rose',
    description: 'Rose primary',
    light: lightBase('#be123c', '#fff1f2', '#ffe4e6', '#881337', [
      '#be123c',
      '#0369a1',
      '#b45309',
      '#7c3aed',
      '#0f766e',
    ]),
    dark: darkBase('#fb7185', '#4c0519', '#881337', '#fecdd3', [
      '#fb7185',
      '#f472b6',
      '#e11d48',
      '#38bdf8',
      '#fbbf24',
    ]),
  },
  {
    id: 'amber',
    label: 'Amber',
    description: 'Warm amber',
    light: lightBase('#b45309', '#fffbeb', '#fef3c7', '#78350f', [
      '#b45309',
      '#0369a1',
      '#0f766e',
      '#7c3aed',
      '#be123c',
    ]),
    dark: darkBase('#fbbf24', '#422006', '#78350f', '#fde68a', [
      '#fbbf24',
      '#38bdf8',
      '#2dd4bf',
      '#a78bfa',
      '#fb7185',
    ]),
  },
  {
    id: 'mono',
    label: 'Mono',
    description: 'Neutral monochrome',
    light: lightBase('#334155', '#f8fafc', '#e2e8f0', '#0f172a', [
      '#334155',
      '#64748b',
      '#94a3b8',
      '#475569',
      '#1e293b',
    ]),
    dark: darkBase('#cbd5e1', '#0f172a', '#334155', '#e2e8f0', [
      '#cbd5e1',
      '#94a3b8',
      '#64748b',
      '#e2e8f0',
      '#475569',
    ]),
  },
  {
    id: 'violet-ink',
    label: 'Violet Ink',
    description: 'Restrained violet',
    light: lightBase('#5b21b6', '#f5f3ff', '#ede9fe', '#4c1d95', [
      '#5b21b6',
      '#0369a1',
      '#b45309',
      '#0f766e',
      '#be123c',
    ]),
    dark: darkBase('#a78bfa', '#2e1065', '#4c1d95', '#ddd6fe', [
      '#a78bfa',
      '#38bdf8',
      '#fbbf24',
      '#2dd4bf',
      '#fb7185',
    ]),
  },
];

export function getPalette(id: PaletteId): PaletteDefinition {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0]!;
}

export function tokensToCssVars(tokens: PaletteTokens): Record<string, string> {
  const mid = tokens.chart2;
  const end = tokens.chart3;
  return {
    '--background': tokens.background,
    '--foreground': tokens.foreground,
    '--surface': tokens.surface,
    '--surface-elevated': tokens.surfaceElevated,
    '--card': tokens.card,
    '--card-foreground': tokens.cardForeground,
    '--border': tokens.border,
    '--input': tokens.input,
    '--ring': tokens.ring,
    '--primary': tokens.primary,
    '--primary-mid': mid,
    '--primary-end': end,
    '--primary-foreground': tokens.primaryForeground,
    '--gradient-primary': `linear-gradient(135deg, ${tokens.primary} 0%, ${mid} 52%, ${end} 100%)`,
    '--primary-gradient': `linear-gradient(135deg, ${tokens.primary} 0%, ${mid} 52%, ${end} 100%)`,
    '--gradient-soft': `linear-gradient(135deg, color-mix(in srgb, ${tokens.primary} 18%, transparent), color-mix(in srgb, ${end} 14%, transparent))`,
    '--shadow-glow': `0 10px 28px -8px color-mix(in srgb, ${tokens.primary} 55%, transparent)`,
    '--secondary': tokens.secondary,
    '--secondary-foreground': tokens.secondaryForeground,
    '--accent': tokens.accent,
    '--accent-foreground': tokens.accentForeground,
    '--muted': tokens.muted,
    '--muted-foreground': tokens.mutedForeground,
    '--success': tokens.success,
    '--success-foreground': tokens.successForeground,
    '--warning': tokens.warning,
    '--warning-foreground': tokens.warningForeground,
    '--danger': tokens.danger,
    '--danger-foreground': tokens.dangerForeground,
    '--info': tokens.info,
    '--info-foreground': tokens.infoForeground,
    '--sidebar': tokens.sidebar,
    '--sidebar-foreground': tokens.sidebarForeground,
    '--sidebar-accent': tokens.sidebarAccent,
    '--chart-1': tokens.chart1,
    '--chart-2': tokens.chart2,
    '--chart-3': tokens.chart3,
    '--chart-4': tokens.chart4,
    '--chart-5': tokens.chart5,
  };
}
