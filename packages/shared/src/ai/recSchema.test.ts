import { describe, expect, it } from 'vitest';
import {
  filterRecommendationItems,
  parseAiRecommendationsOutput,
} from './recSchema.js';

describe('aiRecommendationsOutputSchema', () => {
  it('parses valid items', () => {
    const out = parseAiRecommendationsOutput({
      items: [
        {
          title: 'Review trees',
          rationale: 'Mastery is low on Trees.',
          actionRoute: '/app/topics',
          priority: 'high',
        },
      ],
    });
    expect(out.items).toHaveLength(1);
  });

  it('filters unknown routes', () => {
    const filtered = filterRecommendationItems([
      {
        title: 'Ok',
        rationale: 'Go to GPA',
        actionRoute: '/app/gpa',
        priority: 'medium',
      },
      {
        title: 'Bad',
        rationale: 'External',
        actionRoute: 'https://evil.example',
        priority: 'low',
      },
    ]);
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.actionRoute).toBe('/app/gpa');
  });
});
