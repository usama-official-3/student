import { z } from 'zod';

export const QUIZ_PROMPT_VERSION = 'quiz_v1';
export const MAX_NOTE_CHARS_FOR_AI = 20_000;
export const MAX_QUIZ_QUESTIONS = 15;

export const aiQuizQuestionSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  stem: z.string().trim().min(1).max(2000),
  options: z.array(z.string().trim().min(1).max(500)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(1).max(4000),
});

export const aiQuizOutputSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  questions: z.array(aiQuizQuestionSchema).min(1).max(MAX_QUIZ_QUESTIONS),
});

export type AiQuizQuestion = z.infer<typeof aiQuizQuestionSchema>;
export type AiQuizOutput = z.infer<typeof aiQuizOutputSchema>;

export function parseAiQuizOutput(raw: unknown): AiQuizOutput {
  return aiQuizOutputSchema.parse(raw);
}
