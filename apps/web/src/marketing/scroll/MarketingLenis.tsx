import { useEffect, type ReactNode } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth scroll (Lenis) synced with GSAP ScrollTrigger — marketing shell only.
 * Disabled when prefers-reduced-motion.
 */
export function MarketingLenis({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;

    const lenis = new Lenis({
      duration: 0.85,
      smoothWheel: true,
      touchMultiplier: 1.35,
      autoRaf: false,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    // Keep default lag smoothing — lagSmoothing(0) forced work every frame and
    // made jank worse when the main thread was already busy.

    return () => {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      ScrollTrigger.refresh();
    };
  }, [reduce]);

  return children;
}
