import { z } from 'zod';

export const REC_PROMPT_VERSION = 'rec_v1';

/** Whitelisted in-app routes AI may suggest (drop unknown). */
export const ALLOWED_ACTION_ROUTES = [
  '/app',
  '/app/gpa',
  '/app/simulator',
  '/app/attendance',
  '/app/risks',
  '/app/assignments',
  '/app/exams',
  '/app/calendar',
  '/app/planner',
  '/app/notes',
  '/app/quizzes',
  '/app/topics',
  '/app/courses',
  '/app/semesters',
  '/app/grades',
] as const;

export type AllowedActionRoute = (typeof ALLOWED_ACTION_ROUTES)[number];

export const recommendationItemSchema = z.object({
  title: z.string().trim().min(1).max(160),
  rationale: z.string().trim().min(1).max(800),
  actionRoute: z.string().trim().min(1).max(120),
  priority: z.enum(['low', 'medium', 'high']),
});

export const aiRecommendationsOutputSchema = z.object({
  items: z.array(recommendationItemSchema).min(1).max(8),
});

export type RecommendationItem = z.infer<typeof recommendationItemSchema>;
export type AiRecommendationsOutput = z.infer<typeof aiRecommendationsOutputSchema>;

export function isAllowedActionRoute(route: string): route is AllowedActionRoute {
  return (ALLOWED_ACTION_ROUTES as readonly string[]).includes(route);
}

export function parseAiRecommendationsOutput(raw: unknown): AiRecommendationsOutput {
  return aiRecommendationsOutputSchema.parse(raw);
}

/** Drop items with unknown routes; keep order. */
export function filterRecommendationItems(items: RecommendationItem[]): RecommendationItem[] {
  return items.filter((item) => isAllowedActionRoute(item.actionRoute));
}
