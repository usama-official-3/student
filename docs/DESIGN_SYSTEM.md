# STUDENTOS — Design System

**Identity name:** Academic Clarity  
**Related:** [THEME_SYSTEM.md](./THEME_SYSTEM.md) · [MOTION_SYSTEM.md](./MOTION_SYSTEM.md) · [DESIGN_REFERENCES.md](./DESIGN_REFERENCES.md)

---

## 1. Brand principles

1. **Clarity over decoration** — academic data must be readable in seconds.
2. **Action-oriented** — every major surface answers “what next?”
3. **Distinctive, not generic** — avoid purple-AI cliché, Inter-default, cream-terracotta AI tropes.
4. **Calm productivity in-app; expressive marketing on landing.**

**Wordmark:** STUDENTOS (single word, tracking slightly open).  
**Voice:** Direct, encouraging, never grade-guarantee claims.

---

## 2. Visual direction

| Attribute | Choice |
|-----------|--------|
| Light base | Warm neutral paper (`--bg` ~ soft stone, not pure #fff) |
| Dark base | Cool ink navy-charcoal |
| Accent | Luminous teal / cyan-green (`--primary`) |
| Secondary | Deep ink indigo for text emphasis |
| Status | Semantic green/amber/red (tokenized) |
| Charts | Primary + 4 categorical tokens |

**Typography**
- Display: distinctive serif or geometric display (e.g. “Fraunces” or “Newsreader”) for marketing/brand moments.
- UI/body: highly readable humanist sans (e.g. “Source Sans 3” or “IBM Plex Sans”) — **not Inter/Roboto/Arial as brand**.
- Mono: for codes/GPA numbers where helpful (IBM Plex Mono).

**Spacing scale:** 4-based (4, 8, 12, 16, 24, 32, 48, 64).  
**Radius:** sm 6 · md 10 · lg 16 · full pills only for true chips.  
**Elevation:** 0–2 soft shadows; no stacked neon glows.  
**Icons:** Lucide (consistent stroke).

---

## 3. Layout

- **Marketing:** full-bleed hero; brand-first; one headline + one supporting line + CTA; no card soup in first viewport.
- **App shell:** left sidebar (collapses to bottom nav / drawer on mobile); top bar with semester switcher + theme + profile.
- **Content width:** readable max 1120–1280px for dashboards; forms max ~640px.

Breakpoints: `sm 640` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`.

---

## 4. Component inventory (owned)

Primitives (shadcn patterns, owned code): Button, Input, Label, Select, Checkbox, Switch, Textarea, Dialog, DropdownMenu, Tabs, Toast, Tooltip, Skeleton, Badge, Card (interaction containers only), Table, Pagination, Progress, Alert, Sheet (mobile nav), Form field error.

Feature composites: StatTile, RiskBanner, DeadlineList, CourseChip, GpaRing, AttendanceMeter, StudySessionRow, QuizOption, EmptyState, ErrorState, OnboardingStepper.

**Card rule:** Prefer flat sections; cards only when they group an interactive unit.

---

## 5. States (every data view)

| State | Spec |
|-------|------|
| Initial load | Skeleton matching layout |
| Refresh | Soft opacity / inline spinner; keep previous data |
| Empty | Illustration + one CTA |
| Validation | Inline field errors + summary |
| Server/network | Alert + Retry |
| AI failure | Specific copy; continue without AI |
| Success | Toast or inline confirmation |
| Destructive | Confirm dialog |

No fake stats while loading. Demo data must be labeled.

---

## 6. Charts

Use a single chart library (e.g. Recharts) themed via CSS variables. Prefer sparse charts: GPA trend, attendance bars, topic mastery.

---

## 7. Quality bar (testable)

- Contrast ≥ WCAG AA for text on default palettes.
- Touch targets ≥ 44×44 CSS px on mobile.
- Focus visible rings using `--ring`.
- No layout shift from skeletons (reserved min-heights).
