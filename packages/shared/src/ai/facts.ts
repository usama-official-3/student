/**
 * Authoritative recommendation facts — computed server-side only.
 * AI may phrase suggestions from these; UI must not treat AI text as numeric truth.
 */
export type RecommendationFacts = {
  generatedAt: string;
  activeSemesterName: string | null;
  gpa: {
    cumulative: number | null;
    semester: number | null;
    credits: number;
  };
  attendance: {
    thresholdPct: number;
    critical: number;
    watch: number;
    safe: number;
  };
  upcoming: {
    assignmentCount: number;
    examCount: number;
    nextDeadlineAt: string | null;
    nextExamAt: string | null;
  };
  topics: {
    weak: Array<{ topic: string; masteryPct: number }>;
  };
  planner: {
    hasPlan: boolean;
    plannedSessions: number;
  };
  availabilityMinutesPerDay: number;
};

export function buildFallbackRecommendations(facts: RecommendationFacts): Array<{
  title: string;
  rationale: string;
  actionRoute: string;
  priority: 'low' | 'medium' | 'high';
}> {
  const items: Array<{
    title: string;
    rationale: string;
    actionRoute: string;
    priority: 'low' | 'medium' | 'high';
  }> = [];

  if (facts.attendance.critical > 0) {
    items.push({
      title: 'Address critical attendance risk',
      rationale: `${facts.attendance.critical} course(s) are below your ${facts.attendance.thresholdPct}% threshold.`,
      actionRoute: '/app/risks',
      priority: 'high',
    });
  } else if (facts.attendance.watch > 0) {
    items.push({
      title: 'Watch attendance closely',
      rationale: `${facts.attendance.watch} course(s) sit near your attendance threshold.`,
      actionRoute: '/app/attendance',
      priority: 'medium',
    });
  }

  if (facts.topics.weak.length > 0) {
    const top = facts.topics.weak[0]!;
    items.push({
      title: `Revise ${top.topic}`,
      rationale: `Quiz mastery is ${top.masteryPct.toFixed(0)}% — prioritize a short review block.`,
      actionRoute: '/app/topics',
      priority: 'high',
    });
  }

  if (facts.upcoming.examCount > 0) {
    items.push({
      title: 'Schedule exam prep',
      rationale: facts.upcoming.nextExamAt
        ? `Next exam around ${facts.upcoming.nextExamAt.slice(0, 10)}. Use the planner to pack prep time.`
        : 'You have upcoming exams — generate a study plan.',
      actionRoute: '/app/planner',
      priority: 'high',
    });
  }

  if (facts.upcoming.assignmentCount > 0) {
    items.push({
      title: 'Clear open assignments',
      rationale: `${facts.upcoming.assignmentCount} open assignment(s) need attention.`,
      actionRoute: '/app/assignments',
      priority: 'medium',
    });
  }

  if (facts.gpa.semester === null && facts.gpa.cumulative === null) {
    items.push({
      title: 'Log grades for GPA',
      rationale: 'No eligible grades yet — add assessments to unlock GPA insights.',
      actionRoute: '/app/grades',
      priority: 'low',
    });
  } else if (facts.gpa.semester !== null && facts.gpa.semester < 3) {
    items.push({
      title: 'Simulate grade recovery',
      rationale: `Semester GPA is ${facts.gpa.semester.toFixed(2)}. Try the simulator before finals.`,
      actionRoute: '/app/simulator',
      priority: 'medium',
    });
  }

  if (!facts.planner.hasPlan) {
    items.push({
      title: 'Generate this week’s study plan',
      rationale: `You have about ${facts.availabilityMinutesPerDay} minutes/day available — pack sessions from deadlines and weak topics.`,
      actionRoute: '/app/planner',
      priority: 'medium',
    });
  }

  if (items.length === 0) {
    items.push({
      title: 'Keep logging academic activity',
      rationale: 'Add exams, assignments, or quiz attempts so recommendations can get more specific.',
      actionRoute: '/app/notes',
      priority: 'low',
    });
  }

  return items.slice(0, 6);
}
