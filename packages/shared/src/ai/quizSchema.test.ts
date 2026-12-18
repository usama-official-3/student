import { describe, expect, it } from 'vitest';
import { parseAiQuizOutput } from './quizSchema.js';

describe('aiQuizOutputSchema', () => {
  it('accepts valid structured quiz', () => {
    const out = parseAiQuizOutput({
      title: 'Cell biology',
      questions: [
        {
          topic: 'Mitosis',
          difficulty: 'easy',
          stem: 'What phase separates sister chromatids?',
          options: ['Prophase', 'Metaphase', 'Anaphase', 'Telophase'],
          correctIndex: 2,
          explanation: 'Anaphase pulls chromatids apart.',
        },
      ],
    });
    expect(out.questions).toHaveLength(1);
    expect(out.questions[0]?.correctIndex).toBe(2);
  });

  it('rejects wrong option count', () => {
    expect(() =>
      parseAiQuizOutput({
        questions: [
          {
            topic: 'X',
            difficulty: 'easy',
            stem: 'Q?',
            options: ['A', 'B', 'C'],
            correctIndex: 0,
            explanation: 'Because',
          },
        ],
      }),
    ).toThrow();
  });
});
