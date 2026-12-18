import { describe, expect, it } from 'vitest';
import { healthResponseSchema } from './health.js';
import { APP_NAME, API_PREFIX } from './constants.js';

describe('healthResponseSchema', () => {
  it('accepts a valid health payload', () => {
    const parsed = healthResponseSchema.parse({
      status: 'ok',
      service: 'api',
      timestamp: new Date().toISOString(),
    });
    expect(parsed.status).toBe('ok');
  });

  it('rejects invalid status', () => {
    expect(() =>
      healthResponseSchema.parse({
        status: 'down',
        service: 'api',
        timestamp: new Date().toISOString(),
      }),
    ).toThrow();
  });
});

describe('constants', () => {
  it('exports app identity constants', () => {
    expect(APP_NAME).toBe('STUDENTOS');
    expect(API_PREFIX).toBe('/api/v1');
  });
});
