import {
  QUIZ_PROMPT_VERSION,
  REC_PROMPT_VERSION,
  type AiQuizOutput,
  type RecommendationFacts,
} from '@studentos/shared';
import {
  AiError,
  type AiProvider,
  type GenerateQuizInput,
  type GenerateQuizResult,
  type GenerateRecommendationsResult,
  type StudyChatInput,
  type StudyChatResult,
} from './types.js';

export class MockAiProvider implements AiProvider {
  readonly name = 'mock';
  private mode: 'ok' | 'invalid' | 'unavailable' = 'ok';

  setMode(mode: 'ok' | 'invalid' | 'unavailable') {
    this.mode = mode;
  }

  private guard() {
    if (this.mode === 'unavailable') {
      throw new AiError('Mock AI unavailable', 'AI_UNAVAILABLE', 503);
    }
    if (this.mode === 'invalid') {
      throw new AiError('Mock returned invalid JSON', 'AI_INVALID_OUTPUT', 422);
    }
  }

  async generateQuiz(input: GenerateQuizInput): Promise<GenerateQuizResult> {
    this.guard();

    const count = Math.min(Math.max(input.questionCount, 1), 15);
    const topic = input.noteTitle.trim().slice(0, 80) || 'General';
    const difficulty =
      input.difficulty && input.difficulty !== 'mixed' ? input.difficulty : 'medium';

    const questions: AiQuizOutput['questions'] = [];
    for (let i = 0; i < count; i += 1) {
      questions.push({
        topic,
        difficulty,
        stem: `From “${topic}”: which statement best matches the notes? (Q${i + 1})`,
        options: [
          'It restates a key definition from the notes',
          'It invents a contradictory formula',
          'It ignores the lecture entirely',
          'It only discusses unrelated history',
        ],
        correctIndex: 0,
        explanation: 'The first option aligns with extracting facts from the lecture notes.',
      });
    }

    return {
      provider: this.name,
      model: 'mock-fixture',
      promptVersion: QUIZ_PROMPT_VERSION,
      truncated: false,
      output: {
        title: `Practice: ${topic}`,
        questions,
      },
    };
  }

  async generateRecommendations(facts: RecommendationFacts): Promise<GenerateRecommendationsResult> {
    this.guard();

    const items = [];
    if (facts.attendance.critical > 0) {
      items.push({
        title: 'Stabilize attendance first',
        rationale: `Facts show ${facts.attendance.critical} critical course(s) vs ${facts.attendance.thresholdPct}% threshold.`,
        actionRoute: '/app/risks' as const,
        priority: 'high' as const,
      });
    }
    if (facts.topics.weak[0]) {
      items.push({
        title: `Drill ${facts.topics.weak[0].topic}`,
        rationale: `Mastery is ${facts.topics.weak[0].masteryPct}% — schedule a focused review.`,
        actionRoute: '/app/topics' as const,
        priority: 'high' as const,
      });
    }
    items.push({
      title: 'Open your study planner',
      rationale: facts.planner.hasPlan
        ? `You already have ${facts.planner.plannedSessions} planned session(s); refine them.`
        : 'Pack prep around upcoming deadlines using your available minutes.',
      actionRoute: '/app/planner' as const,
      priority: 'medium' as const,
    });

    return {
      provider: this.name,
      model: 'mock-fixture',
      promptVersion: REC_PROMPT_VERSION,
      output: { items: items.slice(0, 6) },
    };
  }

  async studyChat(input: StudyChatInput): Promise<StudyChatResult> {
    this.guard();
    const topic = input.message.trim().slice(0, 120) || 'your question';
    if (/weather/i.test(topic)) {
      return {
        provider: this.name,
        model: 'mock-fixture',
        reply:
          'I do not have live weather data, so I cannot tell you today’s conditions accurately. Check a weather app for the forecast. If you want, I can help you plan a study block around your free time.',
      };
    }
    return {
      provider: this.name,
      model: 'mock-fixture',
      reply: [
        `About “${topic}”:`,
        '',
        '1. Restate the idea in one sentence from memory.',
        '2. Work one practice problem or quiz item without notes.',
        '3. Check against your lecture notes, then schedule a 15-minute review tomorrow.',
        '',
        'GPA and attendance in STUDENTOS stay authoritative — I will not invent those numbers.',
      ].join('\n'),
    };
  }
}
