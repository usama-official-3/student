import type { EmailProvider, SendEmailInput } from './types.js';

export class MemoryEmailProvider implements EmailProvider {
  readonly messages: SendEmailInput[] = [];

  async send(input: SendEmailInput): Promise<void> {
    this.messages.push(input);
  }

  clear(): void {
    this.messages.length = 0;
  }
}
