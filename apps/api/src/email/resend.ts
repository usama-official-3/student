import { env } from '../config.js';
import type { EmailProvider, SendEmailInput } from './types.js';

export class ResendEmailProvider implements EmailProvider {
  constructor(
    private readonly apiKey = env.EMAIL_API_KEY,
    private readonly from = env.EMAIL_FROM,
  ) {}

  async send(input: SendEmailInput): Promise<void> {
    if (!this.apiKey) {
      throw new Error('EMAIL_API_KEY is required when EMAIL_PROVIDER=resend');
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Resend error ${response.status}: ${body}`);
    }
  }
}
