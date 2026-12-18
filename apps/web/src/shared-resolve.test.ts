import { describe, expect, it } from 'vitest';
import { APP_NAME, API_PREFIX } from '@studentos/shared';

describe('web → shared resolution', () => {
  it('imports workspace package constants', () => {
    expect(APP_NAME).toBe('STUDENTOS');
    expect(API_PREFIX).toBe('/api/v1');
  });
});
