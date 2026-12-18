import { z } from 'zod';
import { isHexColor, type ThemeCustomTokens } from './contrast.js';

export const PALETTE_IDS = [
  'clarity-teal',
  'ocean-blue',
  'emerald',
  'rose',
  'amber',
  'mono',
  'violet-ink',
] as const;

export type PaletteId = (typeof PALETTE_IDS)[number];

export const DEFAULT_PALETTE_ID: PaletteId = 'clarity-teal';

const hexField = z
  .string()
  .refine((v) => v === '' || isHexColor(v), { message: 'Must be a hex color' })
  .optional();

export const themeCustomSchema = z
  .object({
    primary: hexField,
    accent: hexField,
    background: hexField,
    surface: hexField,
    border: hexField,
  })
  .strict();

export const themePreferenceSchema = z.object({
  mode: z.enum(['light', 'dark', 'system']),
  paletteId: z.enum(PALETTE_IDS),
  custom: themeCustomSchema.default({}),
});

export type ThemePreference = z.infer<typeof themePreferenceSchema>;

export const DEFAULT_THEME_PREFERENCE: ThemePreference = {
  mode: 'system',
  paletteId: DEFAULT_PALETTE_ID,
  custom: {},
};

export function sanitizeCustom(custom: ThemeCustomTokens | undefined): ThemeCustomTokens {
  if (!custom) return {};
  const out: ThemeCustomTokens = {};
  for (const key of ['primary', 'accent', 'background', 'surface', 'border'] as const) {
    const value = custom[key]?.trim();
    if (value) out[key] = value;
  }
  return out;
}
