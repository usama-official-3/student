/**
 * Shared Motion/CSS timing for marketing surfaces.
 * Hover stays near-instant; enter/page can stay a bit longer.
 */

export const MOTION_HOVER_MS = 40;
export const MOTION_ENTER_MS = 180;
export const MOTION_PAGE_MS = 120;

export const marketingHoverTransition = {
  duration: MOTION_HOVER_MS / 1000,
  ease: 'easeOut' as const,
};

export const marketingEnterTransition = {
  duration: MOTION_ENTER_MS / 1000,
  ease: 'easeOut' as const,
};

export const marketingPageTransition = {
  duration: MOTION_PAGE_MS / 1000,
  ease: 'easeOut' as const,
};

/** CSS custom-property helpers for marketing-futura / shell. */
export const marketingMotionCssVars = {
  '--mkt-hover-ms': `${MOTION_HOVER_MS}ms`,
  '--mkt-enter-ms': `${MOTION_ENTER_MS}ms`,
} as const;
