import type {
  AiQuizOutput,
  AiRecommendationsOutput,
  RecommendationFacts,
} from '@studentos/shared';

export type GenerateQuizInput = {
  noteTitle: string;
  noteContent: string;
  questionCount: number;
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
};

export type GenerateQuizResult = {
  provider: string;
  model: string;
  promptVersion: string;
  truncated: boolean;
  output: AiQuizOutput;
};

export type GenerateRecommendationsResult = {
  provider: string;
  model: string;
  promptVersion: string;
  output: AiRecommendationsOutput;
};

export type StudyChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type StudyChatInput = {
  message: string;
  history: StudyChatMessage[];
};

export type StudyChatResult = {
  provider: string;
  model: string;
  reply: string;
};

export interface AiProvider {
  readonly name: string;
  generateQuiz(input: GenerateQuizInput): Promise<GenerateQuizResult>;
  generateRecommendations(facts: RecommendationFacts): Promise<GenerateRecommendationsResult>;
  studyChat?(input: StudyChatInput): Promise<StudyChatResult>;
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly code: 'AI_UNAVAILABLE' | 'AI_INVALID_OUTPUT' | 'AI_SAFETY_BLOCKED' | 'AI_TIMEOUT',
    readonly status: number,
  ) {
    super(message);
  }
}
