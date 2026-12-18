# STUDENTOS — Motion System

**Library:** `motion` (`import { motion, AnimatePresence, useReducedMotion } from "motion/react"`).  
**No second animation library** without approval.

---

## 1. Principles

1. Motion explains change (enter/exit, hierarchy)—not decoration.
2. Marketing can be expressive; **app shell prioritizes speed**.
3. Prefer `transform` + `opacity`; avoid animating layout width/height unless `layout` prop justified.
4. Never block clicks waiting for animation.
5. Honor `prefers-reduced-motion: reduce` → instant opacity or no motion.

---

## 2. Patterns

| Pattern | Where | Implementation |
|---------|-------|----------------|
| Scroll reveal | Landing sections | `whileInView` once; `viewport={{ once: true, amount: 0.3 }}` |
| Stagger cards | Marketing feature grids | `staggerChildren` ≤ 0.08s |
| Route/page | App content swap | Soft fade 150–200ms; skip if reduced motion |
| Dialog | Modals | AnimatePresence + fade/scale small |
| Dropdown | Menus | Height/opacity short |
| Button | Feedback | `whileTap={{ scale: 0.98 }}` |
| Skeleton | Loading | CSS shimmer only |
| Progress | GPA/attendance | Value tween on mount |
| Sidebar | Collapse | layout transition careful on mobile |
| Toast | Feedback | slide + fade |
| Drag | Planner reorder | `drag` with constraints; clear drop affordance |
| Theme | Mode switch | CSS variable transition ≤ 200ms on color |

---

## 3. Forbidden

- Infinite looping hero background animations
- Parallax that hurts scroll performance or a11y
- Autoplay large videos
- Animating every dashboard widget on every poll

---

## 4. Performance safeguards

- Use viewport triggers, not scroll listeners per node.
- Limit simultaneous animations.
- Lazy-load heavy marketing graphics.
- Measure INP; motion must not degrade beyond PERF budget.

---

## 5. Reduced motion API

```ts
const reduce = useReducedMotion();
const fade = reduce ? { opacity: 1 } : { opacity: 0 };
```

Also CSS:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```
(Use carefully so necessary opacity state changes still apply.)
