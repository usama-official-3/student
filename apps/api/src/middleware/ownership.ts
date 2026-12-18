import type { Response } from 'express';

/**
 * Assert resource ownership. Cross-user IDs return 404 (anti-enumeration).
 * Use after loading a record that includes userId.
 */
export function assertOwner(
  res: Response,
  resourceUserId: string | null | undefined,
  authUserId: string,
): boolean {
  if (!resourceUserId || resourceUserId !== authUserId) {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Resource not found' },
    });
    return false;
  }
  return true;
}
