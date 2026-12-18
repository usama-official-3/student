import { useEffect, useMemo, useState } from 'react';
import {
  PALETTE_IDS,
  pickContrastingForeground,
  validateCustomTokens,
  type PaletteId,
  type ThemeCustomTokens,
  type ThemePreference,
} from '@studentos/shared';
import { Alert, Button, Input, Label } from '../components/ui';
import { setPageMeta } from '../lib/meta';
import { getPalette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeProvider';
import type { ThemeMode } from '../theme/theme';

const CUSTOM_FIELDS: { key: keyof ThemeCustomTokens; label: string }[] = [
  { key: 'primary', label: 'Primary' },
  { key: 'accent', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'border', label: 'Border' },
];

const MODE_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

function pickerFallback(
  key: keyof ThemeCustomTokens,
  base: ReturnType<typeof getPalette>['light'],
): string {
  switch (key) {
    case 'primary':
      return base.primary;
    case 'accent':
      return base.accent;
    case 'background':
      return base.background;
    case 'surface':
      return base.surface;
    case 'border':
      return base.border;
  }
}

function prefsEqual(a: ThemePreference, b: ThemePreference) {
  return (
    a.mode === b.mode &&
    a.paletteId === b.paletteId &&
    JSON.stringify(a.custom ?? {}) === JSON.stringify(b.custom ?? {})
  );
}

export function ThemeCustomizerPage() {
  const { preference, resolved, applyPreference, resetDefaults, saving } = useTheme();

  const [draft, setDraft] = useState<ThemePreference>(preference);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Theme — STUDENTOS',
      description: 'Customize STUDENTOS palettes, mode, and contrast-safe tokens.',
    });
  }, []);

  useEffect(() => {
    setDraft(preference);
  }, [preference]);

  const palette = getPalette(draft.paletteId);
  const baseTokens = palette[resolved];
  const validation = useMemo(
    () => validateCustomTokens(draft.custom ?? {}, baseTokens.foreground),
    [draft.custom, baseTokens.foreground],
  );

  const dirty = !prefsEqual(draft, preference);

  const previewPrimary = draft.custom.primary || baseTokens.primary;
  const previewPrimaryFg = draft.custom.primary
    ? pickContrastingForeground(draft.custom.primary)
    : baseTokens.primaryForeground;
  const previewBg = draft.custom.background || baseTokens.background;
  const previewFg = baseTokens.foreground;
  const previewSurface = draft.custom.surface || baseTokens.surface;
  const previewBorder = draft.custom.border || baseTokens.border;
  const previewAccent = draft.custom.accent || baseTokens.accent;

  function updateCustom(key: keyof ThemeCustomTokens, value: string) {
    setDraft((prev) => ({
      ...prev,
      custom: { ...prev.custom, [key]: value },
    }));
    setMessage(null);
    setError(null);
  }

  async function commit(next: ThemePreference, successMsg?: string) {
    setError(null);
    setMessage(null);
    const check = validateCustomTokens(next.custom ?? {}, getPalette(next.paletteId)[resolved].foreground);
    if (!check.ok) {
      setError(check.issues.map((i) => i.message).join(' · '));
      return;
    }
    try {
      await applyPreference(next);
      setDraft(next);
      if (successMsg) setMessage(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save theme');
    }
  }

  async function onSelectMode(mode: ThemeMode) {
    const next = { ...draft, mode };
    setDraft(next);
    await commit(next);
  }

  async function onSelectPalette(paletteId: PaletteId) {
    const next = { ...draft, paletteId };
    setDraft(next);
    await commit(next);
  }

  async function onSave() {
    await commit(draft, 'Theme saved.');
  }

  async function onReset() {
    setError(null);
    try {
      await resetDefaults();
      setMessage('Reset to defaults.');
      setCustomOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset theme');
    }
  }

  return (
    <div className="theme-studio">
      <header className="theme-studio-head">
        <div className="theme-studio-head-copy">
          <h1>Theme</h1>
          <p>Pick a look — changes apply instantly. Save when you customize colors.</p>
        </div>
        <div className="theme-studio-actions">
          <Button type="button" variant="ghost" onClick={() => void onReset()} disabled={saving}>
            Reset
          </Button>
          <Button
            type="button"
            onClick={() => void onSave()}
            disabled={saving || !validation.ok || !dirty}
          >
            {saving ? 'Saving…' : dirty ? 'Save' : 'Saved'}
          </Button>
        </div>
      </header>

      {error ? (
        <Alert tone="danger" title="Could not save">
          {error}
        </Alert>
      ) : null}
      {message ? (
        <Alert tone="success" title="Done" role="status">
          {message}
        </Alert>
      ) : null}
      {!validation.ok ? (
        <Alert tone="danger" title="Contrast check failed">
          <ul className="theme-studio-issues">
            {validation.issues.map((issue) => (
              <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <div className="theme-studio-grid">
        <div className="theme-studio-controls">
          <section className="theme-studio-card" aria-labelledby="theme-mode-heading">
            <div className="theme-studio-card-head">
              <h2 id="theme-mode-heading">Appearance</h2>
            </div>
            <div className="theme-mode-seg" role="radiogroup" aria-label="Theme mode">
              {MODE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={draft.mode === value}
                  className={draft.mode === value ? 'active' : undefined}
                  onClick={() => void onSelectMode(value)}
                  disabled={saving}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section className="theme-studio-card" aria-labelledby="theme-palette-heading">
            <div className="theme-studio-card-head">
              <h2 id="theme-palette-heading">Palette</h2>
              <span className="theme-studio-meta">{palette.label}</span>
            </div>
            <div className="theme-palette-grid" role="radiogroup" aria-label="Color palette">
              {PALETTE_IDS.map((id) => {
                const def = getPalette(id);
                const selected = draft.paletteId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={selected ? 'theme-palette-card selected' : 'theme-palette-card'}
                    onClick={() => void onSelectPalette(id as PaletteId)}
                    disabled={saving}
                  >
                    <span className="theme-palette-dots" aria-hidden>
                      <i style={{ background: def[resolved].primary }} />
                      <i style={{ background: def[resolved].accent }} />
                      <i style={{ background: def[resolved].surface }} />
                    </span>
                    <span className="theme-palette-name">{def.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="theme-studio-card theme-studio-custom">
            <button
              type="button"
              className="theme-studio-disclosure"
              aria-expanded={customOpen}
              onClick={() => setCustomOpen((open) => !open)}
            >
              <span>
                <strong>Custom colors</strong>
                <span className="muted">Optional overrides</span>
              </span>
              <span className="theme-studio-disclosure-chevron" aria-hidden>
                {customOpen ? '−' : '+'}
              </span>
            </button>

            {customOpen ? (
              <div className="theme-custom-grid">
                {CUSTOM_FIELDS.map(({ key, label }) => {
                  const typed = draft.custom[key];
                  const pickerValue =
                    typed && /^#[0-9a-fA-F]{6}$/.test(typed)
                      ? typed
                      : pickerFallback(key, baseTokens);
                  return (
                    <div className="form-field" key={key}>
                      <Label htmlFor={`custom-${key}`}>{label}</Label>
                      <div className="color-row">
                        <Input
                          id={`custom-${key}`}
                          type="text"
                          placeholder="#000000"
                          value={typed ?? ''}
                          onChange={(e) => updateCustom(key, e.target.value)}
                          aria-invalid={
                            !validation.ok && validation.issues.some((i) => i.field === key)
                              ? true
                              : undefined
                          }
                        />
                        <input
                          type="color"
                          aria-label={`${label} color picker`}
                          value={pickerValue}
                          onChange={(e) => updateCustom(key, e.target.value)}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="theme-custom-save">
                  <Button
                    type="button"
                    onClick={() => void onSave()}
                    disabled={saving || !validation.ok || !dirty}
                  >
                    {saving ? 'Saving…' : 'Save colors'}
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        </div>

        <aside
          className="theme-studio-preview"
          aria-labelledby="theme-preview-heading"
          style={{
            background: previewBg,
            color: previewFg,
            borderColor: previewBorder,
          }}
        >
          <div className="theme-studio-preview-top">
            <h2 id="theme-preview-heading">Preview</h2>
            <p>
              {resolved} · {palette.label}
            </p>
          </div>
          <div
            className="theme-preview-card"
            style={{
              background: previewSurface,
              borderColor: previewBorder,
              color: previewFg,
            }}
          >
            <p>Sample surface for reading comfort.</p>
            <div className="theme-preview-row">
              <button
                type="button"
                className="btn"
                style={{ background: previewPrimary, color: previewPrimaryFg, border: 0 }}
              >
                Primary
              </button>
              <span
                className="badge"
                style={{
                  background: previewAccent,
                  color: pickContrastingForeground(previewAccent),
                }}
              >
                Accent
              </span>
            </div>
          </div>
          <div className="chart-preview" aria-label="Chart color preview">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="chart-bar"
                style={{
                  background: `var(--chart-${n})`,
                  height: `${28 + n * 8}px`,
                }}
                title={`chart-${n}`}
              />
            ))}
          </div>
        </aside>
      </div>

      {dirty ? (
        <div className="theme-studio-dock" role="region" aria-label="Unsaved theme changes">
          <p>You have unsaved color changes.</p>
          <div className="theme-studio-actions">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setDraft(preference);
                setError(null);
                setMessage(null);
              }}
              disabled={saving}
            >
              Discard
            </Button>
            <Button type="button" onClick={() => void onSave()} disabled={saving || !validation.ok}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
