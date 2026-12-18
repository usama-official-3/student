import { apiFetch } from './api';

export type StudyChatTurn = {
  role: 'user' | 'assistant';
  content: string;
};

export type StudyChatResponse = {
  provider: string;
  model: string;
  reply: string;
};

export function postStudyChat(
  accessToken: string,
  input: { message: string; history: StudyChatTurn[] },
): Promise<StudyChatResponse> {
  return apiFetch<StudyChatResponse>('/study-chat', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(input),
  });
}
