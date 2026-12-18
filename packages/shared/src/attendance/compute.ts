import { roundHalfUp } from '../gpa/rounding.js';

export type RiskLevel = 'safe' | 'watch' | 'critical' | 'unknown';

export type AttendanceInput = {
  classesHeld: number;
  classesAttended: number;
  /** Default 75 */
  thresholdPct?: number;
  /** Optional remaining classes estimate for recovery reachability */
  remainingClasses?: number | null;
};

export type AttendanceResult = {
  percent: number | null;
  reason?: 'NO_CLASSES' | 'INVALID_INPUT';
  risk: RiskLevel;
  thresholdPct: number;
  bunkBudget: number | null;
  bunkAssumption: string;
  recoveryNeed: number | null;
  recoveryStatus: 'ok' | 'already_met' | 'unreachable' | 'invalid_threshold' | 'unknown';
  recoveryExplanation: string;
  nextSteps: string[];
};

export const DEFAULT_ATTENDANCE_THRESHOLD = 75;

export function validateAttendanceCounts(held: number, attended: number): string | null {
  if (!Number.isFinite(held) || !Number.isFinite(attended)) return 'Counts must be finite numbers';
  if (held < 0 || attended < 0) return 'Counts cannot be negative';
  if (!Number.isInteger(held) || !Number.isInteger(attended)) return 'Counts must be integers';
  if (attended > held) return 'Attended cannot exceed classes held';
  return null;
}

export function computeAttendancePercent(held: number, attended: number): number | null {
  if (held === 0) return null;
  return roundHalfUp((attended / held) * 100, 1);
}

export function computeRiskLevel(percent: number | null, thresholdPct: number): RiskLevel {
  if (percent === null) return 'unknown';
  if (percent >= thresholdPct + 5) return 'safe';
  if (percent >= thresholdPct) return 'watch';
  return 'critical';
}

/**
 * Max future absences if no additional classes are held.
 * maxMiss = floor(attended / (T/100) - held); clamp at 0.
 */
export function computeBunkBudget(
  held: number,
  attended: number,
  thresholdPct: number,
): number | null {
  if (held === 0) return null;
  if (thresholdPct <= 0) return null;
  const raw = Math.floor(attended / (thresholdPct / 100) - held);
  return Math.max(0, raw);
}

/**
 * Classes to attend in a row to reach threshold T:
 * need = ceil(((T/100)*held - attended) / (1 - T/100))
 */
export function computeRecovery(
  held: number,
  attended: number,
  thresholdPct: number,
  remainingClasses?: number | null,
): {
  need: number | null;
  status: AttendanceResult['recoveryStatus'];
  explanation: string;
} {
  if (held === 0) {
    return {
      need: null,
      status: 'unknown',
      explanation: 'No classes recorded yet — recovery is not applicable.',
    };
  }
  if (thresholdPct >= 100) {
    return {
      need: null,
      status: 'invalid_threshold',
      explanation: 'Threshold must be below 100% for recovery math.',
    };
  }
  if (thresholdPct <= 0) {
    return {
      need: null,
      status: 'invalid_threshold',
      explanation: 'Threshold must be positive.',
    };
  }

  const target = (thresholdPct / 100) * held;
  if (attended >= target) {
    return {
      need: 0,
      status: 'already_met',
      explanation: 'You already meet the attendance threshold.',
    };
  }

  const denominator = 1 - thresholdPct / 100;
  const need = Math.ceil((target - attended) / denominator);

  if (remainingClasses !== null && remainingClasses !== undefined) {
    if (remainingClasses < need) {
      return {
        need,
        status: 'unreachable',
        explanation: `Need ${need} consecutive attended classes, but only ${remainingClasses} remaining — estimate suggests unreachable under that remaining-classes assumption.`,
      };
    }
  }

  return {
    need,
    status: 'ok',
    explanation: `Attend about ${need} class${need === 1 ? '' : 'es'} in a row (estimate; not a guarantee).`,
  };
}

export function buildNextSteps(result: Omit<AttendanceResult, 'nextSteps'>): string[] {
  const steps: string[] = [];
  if (result.percent === null) {
    steps.push('Log classes held and attended to unlock attendance insights.');
    return steps;
  }
  if (result.risk === 'critical') {
    steps.push('Prioritize attending upcoming classes — you are below your threshold.');
    if (result.recoveryNeed && result.recoveryNeed > 0) {
      steps.push(`Aim to attend the next ${result.recoveryNeed} classes without absence.`);
    }
  } else if (result.risk === 'watch') {
    steps.push('You are near the threshold — avoid unnecessary absences this week.');
  } else if (result.risk === 'safe') {
    if (result.bunkBudget && result.bunkBudget > 0) {
      steps.push(
        `You can miss up to ${result.bunkBudget} more class${result.bunkBudget === 1 ? '' : 'es'} if no new classes are added (estimate).`,
      );
    } else {
      steps.push('Stay consistent — bunk budget is tight at current totals.');
    }
  }
  steps.push('Estimates assume your logged totals; update after each class.');
  return steps;
}

export function computeAttendance(input: AttendanceInput): AttendanceResult {
  const thresholdPct = input.thresholdPct ?? DEFAULT_ATTENDANCE_THRESHOLD;
  const invalid = validateAttendanceCounts(input.classesHeld, input.classesAttended);
  const bunkAssumption =
    'Bunk budget assumes no additional classes will be held beyond the current total.';

  if (invalid) {
    const base = {
      percent: null as number | null,
      reason: 'INVALID_INPUT' as const,
      risk: 'unknown' as const,
      thresholdPct,
      bunkBudget: null as number | null,
      bunkAssumption,
      recoveryNeed: null as number | null,
      recoveryStatus: 'unknown' as const,
      recoveryExplanation: invalid,
    };
    return { ...base, nextSteps: ['Fix invalid held/attended counts (attended ≤ held).'] };
  }

  if (input.classesHeld === 0) {
    const base = {
      percent: null as number | null,
      reason: 'NO_CLASSES' as const,
      risk: 'unknown' as const,
      thresholdPct,
      bunkBudget: null as number | null,
      bunkAssumption,
      recoveryNeed: null as number | null,
      recoveryStatus: 'unknown' as const,
      recoveryExplanation: 'No classes recorded yet.',
    };
    return { ...base, nextSteps: buildNextSteps(base) };
  }

  const percent = computeAttendancePercent(input.classesHeld, input.classesAttended);
  const risk = computeRiskLevel(percent, thresholdPct);
  const bunkBudget = computeBunkBudget(input.classesHeld, input.classesAttended, thresholdPct);
  const recovery = computeRecovery(
    input.classesHeld,
    input.classesAttended,
    thresholdPct,
    input.remainingClasses,
  );

  const base = {
    percent,
    risk,
    thresholdPct,
    bunkBudget,
    bunkAssumption,
    recoveryNeed: recovery.need,
    recoveryStatus: recovery.status,
    recoveryExplanation: recovery.explanation,
  };

  return { ...base, nextSteps: buildNextSteps(base) };
}

/** Aggregate session log into held/attended. Excused counts as attended by default. */
export function aggregateSessions(
  sessions: Array<{ status: string }>,
  options: { excusedCountsAsAttended?: boolean } = {},
): { classesHeld: number; classesAttended: number } {
  const excusedAsPresent = options.excusedCountsAsAttended !== false;
  let held = 0;
  let attended = 0;
  for (const session of sessions) {
    const status = session.status.toLowerCase();
    if (status === 'present' || status === 'late') {
      held += 1;
      attended += 1;
    } else if (status === 'absent') {
      held += 1;
    } else if (status === 'excused') {
      held += 1;
      if (excusedAsPresent) attended += 1;
    }
  }
  return { classesHeld: held, classesAttended: attended };
}
