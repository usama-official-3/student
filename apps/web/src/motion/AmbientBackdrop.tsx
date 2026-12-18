import { useReducedMotion } from 'motion/react';
import { useDocumentVisibility } from './useDocumentVisibility';

/**
 * Lightweight decorative orbs for marketing + auth routes.
 * CSS-only motion; paused when the tab is hidden or reduced-motion is preferred.
 */
export function AmbientBackdrop() {
  const reduce = useReducedMotion();
  const tabVisible = useDocumentVisibility();

  if (reduce) return null;

  return (
    <div
      className={tabVisible ? 'ambient-backdrop' : 'ambient-backdrop is-paused'}
      aria-hidden="true"
    >
      <span className="ambient-orb ambient-orb-a" />
      <span className="ambient-orb ambient-orb-b" />
      <span className="ambient-orb ambient-orb-c" />
      <span className="ambient-orb ambient-orb-d" />
    </div>
  );
}
