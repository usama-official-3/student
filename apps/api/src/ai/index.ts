import { env } from '../config.js';
import { GeminiAiProvider } from './gemini.js';
import { MockAiProvider } from './mock.js';
import type { AiProvider } from './types.js';

export type {
  AiProvider,
  GenerateQuizInput,
  GenerateQuizResult,
  GenerateRecommendationsResult,
} from './types.js';
export { AiError } from './types.js';
export { MockAiProvider } from './mock.js';

let singleton: AiProvider | null = null;
let mockSingleton: MockAiProvider | null = null;

export function getAiProvider(): AiProvider {
  if (singleton) return singleton;

  // Explicit mock always wins. NODE_ENV=test forces mock only for `auto`
  // so a leaked test env cannot override AI_PROVIDER=gemini during local runs.
  if (
    env.AI_PROVIDER === 'mock' ||
    (env.NODE_ENV === 'test' && env.AI_PROVIDER === 'auto')
  ) {
    mockSingleton = new MockAiProvider();
    singleton = mockSingleton;
    return singleton;
  }

  if (env.AI_PROVIDER === 'gemini' || (env.AI_PROVIDER === 'auto' && env.GEMINI_API_KEY)) {
    singleton = new GeminiAiProvider();
    return singleton;
  }

  // Soft degrade: mock still works for local demos without a key.
  mockSingleton = new MockAiProvider();
  singleton = mockSingleton;
  return singleton;
}

export function getMockAiProvider(): MockAiProvider | null {
  return mockSingleton;
}

export function resetAiProviderForTests(provider?: AiProvider): void {
  singleton = provider ?? null;
  mockSingleton = provider instanceof MockAiProvider ? provider : null;
}
