import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { marketingHoverTransition } from './presets';

type HoverLiftProps = {
  children: ReactNode;
  className?: string;
  /** Pixels to lift on hover; keep small for marketing polish. */
  lift?: number;
};

/**
 * Lightweight hover lift for marketing cards/CTAs.
 * No-ops under prefers-reduced-motion. Safe outside marketing too (visual only).
 */
export function HoverLift({ children, className, lift = 3 }: HoverLiftProps) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      whileHover={{ y: -lift }}
      transition={marketingHoverTransition}
    >
      {children}
    </motion.div>
  );
}
