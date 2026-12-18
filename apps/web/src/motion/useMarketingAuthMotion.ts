import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Soft entrance + scroll parallax for Login/Register under MarketingShell. */
export function useMarketingAuthMotion(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;

    const ctx = gsap.context(() => {
      const copy = root.querySelector('.auth-copy');
      const panel = root.querySelector('.auth-panel');

      if (copy) {
        gsap.from(copy.children, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
        });
        gsap.to(copy, {
          y: 24,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        });
      }

      if (panel) {
        gsap.from(panel, {
          y: 36,
          opacity: 0,
          duration: 0.75,
          delay: 0.12,
          ease: 'power3.out',
        });
      }
    }, root);

    return () => ctx.revert();
  }, [rootRef, enabled]);
}
