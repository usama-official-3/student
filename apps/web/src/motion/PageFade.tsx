import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

export function PageFade({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduce ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
