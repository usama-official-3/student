import type { EmailProvider, SendEmailInput } from './types.js';

export class ConsoleEmailProvider implements EmailProvider {
  async send(input: SendEmailInput): Promise<void> {
    console.info('[email:console]', {
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
  }
}
