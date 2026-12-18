# STUDENTOS — Accessibility and Responsive Design

**Target:** WCAG 2.2 Level AA for default themes and core flows.  
**References:** MDN a11y; WAI patterns; Motion reduced-motion docs.

---

## 1. Accessibility requirements

| ID area | Requirement |
|---------|-------------|
| Structure | Landmarks: `header`, `nav`, `main`, `footer`; one `h1` per page |
| Keyboard | All interactive controls reachable; logical tab order; Escape closes dialogs |
| Focus | Visible `:focus-visible` ring using `--ring` |
| Forms | Visible labels; `aria-invalid`; error text linked via `aria-describedby` |
| Status | Live regions for toasts/async results (`aria-live="polite"`) |
| Images | Meaningful `alt`; decorative empty alt |
| Charts | Text summary or data table alternative for key metrics |
| Motion | `prefers-reduced-motion` honored |
| Contrast | AA for text/UI on shipped palettes; customizer blocks failing combos |
| Target size | ≥44×44 CSS px for primary mobile controls |

**Verification:** axe-core in CI on key pages; manual keyboard pass; screen reader spot-check (NVDA/VoiceOver) in Phase 16.

---

## 2. Responsive strategy

| Breakpoint | Nav | Content |
|------------|-----|---------|
| <640 | Bottom nav or hamburger Sheet | Single column; stacked cards |
| 640–1023 | Collapsible sidebar | 1–2 columns |
| ≥1024 | Persistent sidebar | Dashboard grid 2–3 cols |
| ≥1280 | Wider gutters | Optional 4-col sparse |

**Patterns:**
- Tables → card list on mobile OR horizontal scroll with sticky first column.
- Calendars → agenda list on small screens.
- Dialogs → full-screen sheets on mobile.
- Charts → min-height reserved; simplify series on narrow.
- Theme customizer → stacked controls; preview above fold.

**Touch:** avoid hover-only actions; provide tap equivalents.

---

## 3. Verification matrix

| Surface | Mobile | Tablet | Desktop | Keyboard | axe |
|---------|--------|--------|---------|----------|-----|
| Landing | ✓ | ✓ | ✓ | ✓ | ✓ |
| Auth | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| Forms CRUD | ✓ | ✓ | ✓ | ✓ | ✓ |
| Quiz take | ✓ | ✓ | ✓ | ✓ | ✓ |
| Planner | ✓ | ✓ | ✓ | ✓ | ✓ |
| Theme | ✓ | ✓ | ✓ | ✓ | ✓ |

Devices: Chrome/Firefox/Safari latest; iOS Safari; Android Chrome. Record evidence in PHASE_STATUS.
