import { describe, expect, it } from 'vitest';
import {
  aggregateSessions,
  computeAttendance,
  computeAttendancePercent,
  computeBunkBudget,
  computeRecovery,
  computeRiskLevel,
  validateAttendanceCounts,
} from './compute.js';

describe('attendance validation', () => {
  it('rejects attended > held', () => {
    expect(validateAttendanceCounts(5, 6)).toMatch(/exceed/i);
  });

  it('accepts valid counts', () => {
    expect(validateAttendanceCounts(10, 8)).toBeNull();
  });
});

describe('percent and risk', () => {
  it('returns null for zero classes', () => {
    expect(computeAttendancePercent(0, 0)).toBeNull();
    expect(computeAttendance({ classesHeld: 0, classesAttended: 0 }).reason).toBe('NO_CLASSES');
  });

  it('computes percent to 1 decimal', () => {
    expect(computeAttendancePercent(3, 2)).toBe(66.7);
  });

  it('maps threshold edges', () => {
    expect(computeRiskLevel(80, 75)).toBe('safe');
    expect(computeRiskLevel(76, 75)).toBe('watch');
    expect(computeRiskLevel(74.9, 75)).toBe('critical');
    expect(computeRiskLevel(null, 75)).toBe('unknown');
  });
});

describe('bunk and recovery', () => {
  it('computes bunk budget', () => {
    // attended/0.75 - held = 9/0.75 - 10 = 12 - 10 = 2
    expect(computeBunkBudget(10, 9, 75)).toBe(2);
    expect(computeBunkBudget(10, 7, 75)).toBe(0);
  });

  it('computes recovery need', () => {
    const result = computeRecovery(10, 6, 75);
    // ceil((7.5 - 6) / 0.25) = ceil(6) = 6
    expect(result.need).toBe(6);
    expect(result.status).toBe('ok');
  });

  it('marks recovery unreachable when remaining classes too low', () => {
    const result = computeRecovery(10, 6, 75, 2);
    expect(result.status).toBe('unreachable');
  });

  it('rejects threshold >= 100', () => {
    expect(computeRecovery(10, 5, 100).status).toBe('invalid_threshold');
  });
});

describe('computeAttendance bundle', () => {
  it('includes next steps for critical risk', () => {
    const result = computeAttendance({ classesHeld: 20, classesAttended: 10, thresholdPct: 75 });
    expect(result.risk).toBe('critical');
    expect(result.nextSteps.length).toBeGreaterThan(0);
    expect(result.bunkAssumption).toMatch(/no additional classes/i);
  });
});

describe('aggregateSessions', () => {
  it('counts excused as attended by default', () => {
    const agg = aggregateSessions([
      { status: 'present' },
      { status: 'absent' },
      { status: 'excused' },
      { status: 'late' },
    ]);
    expect(agg).toEqual({ classesHeld: 4, classesAttended: 3 });
  });
});
