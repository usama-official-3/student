import {
  REC_PROMPT_VERSION,
  buildFallbackRecommendations,
  filterRecommendationItems,
  type RecommendationFacts,
  type RecommendationItem,
} from '@studentos/shared';
import { getAiProvider } from '../ai/index.js';
import { AiError } from '../ai/types.js';
import { getAttendanceInsights } from './attendanceService.js';
import { getCalendarFeed } from './calendarService.js';
import { getCumulativeGpa, getSemesterGpa } from './gpaService.js';
import { getAcademicStore } from './service.js';
import { toPublicRecommendationLog } from './types.js';

export async function buildRecommendationFacts(userId: string): Promise<RecommendationFacts> {
  const store = getAcademicStore();
  const now = Date.now();
  const from = new Date(now).toISOString();
  const to = new Date(now + 14 * 24 * 60 * 60_000).toISOString();

  const [semesters, cgpa, attendance, calendar, topics, plan, hours] = await Promise.all([
    store.listSemesters(userId),
    getCumulativeGpa(userId),
    getAttendanceInsights(userId),
    getCalendarFeed(userId, { from, to }),
    store.listTopicScores(userId),
    store.getLatestStudyPlan(userId),
    store.getStudyHoursPerDay(userId),
  ]);

  const active = semesters.find((s) => s.isActive) ?? null;
  const semesterGpa = active ? await getSemesterGpa(userId, active.id) : null;
  const sessions = plan ? await store.listStudySessions(plan.id) : [];

  const assignmentEvents = calendar.events.filter((e) => e.type === 'assignment');
  const examEvents = calendar.events.filter((e) => e.type === 'exam');

  return {
    generatedAt: new Date().toISOString(),
    activeSemesterName: active?.name ?? null,
    gpa: {
      cumulative: cgpa.cgpa,
      semester: semesterGpa?.gpa ?? null,
      credits: cgpa.credits,
    },
    attendance: {
      thresholdPct: attendance.thresholdPct,
      critical: attendance.summary.critical,
      watch: attendance.summary.watch,
      safe: attendance.summary.safe,
    },
    upcoming: {
      assignmentCount: assignmentEvents.length,
      examCount: examEvents.length,
      nextDeadlineAt: assignmentEvents[0]?.startsAt ?? null,
      nextExamAt: examEvents[0]?.startsAt ?? null,
    },
    topics: {
      weak: topics
        .filter((t) => t.masteryPct < 70)
        .slice(0, 5)
        .map((t) => ({ topic: t.topic, masteryPct: t.masteryPct })),
    },
    planner: {
      hasPlan: Boolean(plan),
      plannedSessions: sessions.filter((s) => s.status === 'planned').length,
    },
    availabilityMinutesPerDay: Math.round(hours * 60),
  };
}

export async function generateRecommendationsForUser(userId: string) {
  const facts = await buildRecommendationFacts(userId);
  let items: RecommendationItem[] = [];
  let provider = 'fallback';
  let model = 'rules_v1';
  let promptVersion = REC_PROMPT_VERSION;
  let source: 'ai' | 'fallback' = 'fallback';
  let aiError: { code: string; message: string } | null = null;

  try {
    const ai = getAiProvider();
    const generated = await ai.generateRecommendations(facts);
    items = filterRecommendationItems(generated.output.items);
    if (items.length === 0) {
      items = buildFallbackRecommendations(facts);
      provider = 'fallback';
      model = 'rules_v1';
      source = 'fallback';
      aiError = {
        code: 'AI_INVALID_OUTPUT',
        message: 'AI returned no allowed action routes; used deterministic fallback',
      };
    } else {
      provider = generated.provider;
      model = generated.model;
      promptVersion = generated.promptVersion;
      source = 'ai';
    }
  } catch (error) {
    items = buildFallbackRecommendations(facts);
    source = 'fallback';
    if (error instanceof AiError) {
      aiError = { code: error.code, message: error.message };
    } else {
      aiError = {
        code: 'AI_UNAVAILABLE',
        message: error instanceof Error ? error.message : 'AI unavailable',
      };
    }
  }

  const log = await getAcademicStore().createRecommendationLog({
    userId,
    factsJson: facts,
    outputJson: { items, source, aiError },
    provider,
    model,
    promptVersion,
  });

  return {
    recommendations: {
      id: log.id,
      createdAt: log.createdAt.toISOString(),
      provider,
      model,
      promptVersion,
      source,
      aiError,
      facts,
      items,
    },
  };
}

export async function getLatestRecommendations(userId: string) {
  const log = await getAcademicStore().getLatestRecommendationLog(userId);
  if (!log) {
    return { recommendations: null };
  }

  const output = log.outputJson as {
    items?: RecommendationItem[];
    source?: 'ai' | 'fallback';
    aiError?: { code: string; message: string } | null;
  };

  return {
    recommendations: {
      ...toPublicRecommendationLog(log),
      createdAt: log.createdAt.toISOString(),
      facts: log.factsJson as RecommendationFacts,
      items: Array.isArray(output.items) ? output.items : [],
      source: output.source ?? (log.provider === 'fallback' ? 'fallback' : 'ai'),
      aiError: output.aiError ?? null,
    },
  };
}
