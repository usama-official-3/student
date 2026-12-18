# STUDENTOS — Theme System

---

## 1. Modes

- `light` · `dark` · `system` (follows `prefers-color-scheme`)
- Resolved theme applied as `class="light|dark"` on `<html>` and CSS variables on `:root` / `.dark`.

---

## 2. Semantic tokens (CSS variables)

```
--background --foreground
--surface --surface-elevated
--card --card-foreground
--border --input --ring
--primary --primary-foreground
--secondary --secondary-foreground
--accent --accent-foreground
--muted --muted-foreground
--success --warning --danger --info
--sidebar --sidebar-foreground --sidebar-accent
--chart-1..--chart-5
```

Components consume **only** semantic tokens—never raw hex in feature code.

---

## 3. Preset palettes

| Palette ID | Direction |
|------------|-----------|
| `clarity-teal` | Default — ink + teal |
| `ocean-blue` | Blue primary |
| `emerald` | Green primary |
| `rose` | Rose primary |
| `amber` | Warm amber |
| `mono` | Neutral monochrome |
| `violet-ink` | Restrained violet (not neon purple glow) |

Each palette defines light + dark token sets with AA contrast for body text.

---

## 4. Theme Customizer (`/app/theme`)

**Controls:** mode · palette select · optional custom primary/accent/background/surface/border (validated hex) · chart preview · live preview pane · Apply · Reset defaults.

**Validation:** reject colors that fail minimum contrast for `--foreground` on `--background` and primary button text (tooling: relative luminance check).

**Persistence:**
- Guest/pre-auth: `localStorage` key `studentos.theme`
- Authenticated: `PATCH /me/theme` + local cache

---

## 5. FOUC prevention

Inline boot script in `index.html` (and prerendered public HTML) reads localStorage + system preference **before** paint and sets `html` class + critical CSS variables.

Theme changes update variables in place—**no full reload**.

---

## 6. Scope

All routes, charts, dialogs, toasts, skeletons, and marketing pages must respect tokens. Syntax-highlighted code blocks may use fixed themes derived from mode.
