import { env } from '../config.js';
import { ConsoleEmailProvider } from './console.js';
import { MemoryEmailProvider } from './memory.js';
import { ResendEmailProvider } from './resend.js';
import type { EmailProvider } from './types.js';

export type { EmailProvider, SendEmailInput } from './types.js';
export { MemoryEmailProvider } from './memory.js';

let singleton: EmailProvider | null = null;
let memorySingleton: MemoryEmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (singleton) {
    return singleton;
  }

  switch (env.EMAIL_PROVIDER) {
    case 'resend':
      singleton = new ResendEmailProvider();
      break;
    case 'memory':
      memorySingleton = new MemoryEmailProvider();
      singleton = memorySingleton;
      break;
    case 'console':
    default:
      singleton = new ConsoleEmailProvider();
      break;
  }

  return singleton;
}

export function getMemoryEmailProvider(): MemoryEmailProvider | null {
  return memorySingleton;
}

export function resetEmailProviderForTests(provider?: EmailProvider): void {
  singleton = provider ?? null;
  memorySingleton = provider instanceof MemoryEmailProvider ? provider : null;
}
