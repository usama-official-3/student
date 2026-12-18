import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';

type ParallaxOffset = { x: number; y: number };

const ZERO: ParallaxOffset = { x: 0, y: 0 };

/**
 * Restrained desktop pointer depth for marketing hero visuals.
 * Disabled on reduced-motion, coarse pointers, and narrow viewports.
 */
export function usePointerParallax(strength = 8) {
  const reduce = useReducedMotion();
  const [offset, setOffset] = useState<ParallaxOffset>(ZERO);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reduce) {
      setEnabled(false);
      return;
    }
    const mqFine = window.matchMedia('(pointer: fine)');
    const mqWide = window.matchMedia('(min-width: 980px)');
    const sync = () => setEnabled(mqFine.matches && mqWide.matches);
    sync();
    mqFine.addEventListener('change', sync);
    mqWide.addEventListener('change', sync);
    return () => {
      mqFine.removeEventListener('change', sync);
      mqWide.removeEventListener('change', sync);
    };
  }, [reduce]);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      setOffset({ x: nx * strength, y: ny * strength });
    },
    [enabled, strength],
  );

  const onPointerLeave = useCallback(() => {
    setOffset(ZERO);
  }, []);

  return { enabled, offset, onPointerMove, onPointerLeave };
}
