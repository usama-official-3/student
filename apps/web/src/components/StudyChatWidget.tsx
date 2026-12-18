import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { forceVerifyMe } from '../lib/localVerify';
import { postStudyChat, type StudyChatTurn } from '../lib/studyChat';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

const WELCOME =
  'Hi — I can help with study strategies, explaining a concept, quiz prep, or using STUDENTOS. I will never invent your grades or attendance.';

const SUGGESTIONS = [
  'How should I revise for an exam?',
  'Explain spaced repetition',
  'Make a 2-hour study plan',
] as const;

function isVerifyError(message: string): boolean {
  return /verif/i.test(message);
}

export function StudyChatWidget() {
  const { accessToken, user, refreshMe, refreshSession } = useAuth();
  const { push } = useToast();
  const reduce = useReducedMotion();
  const verified = Boolean(user?.emailVerified);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [verifyPending, setVerifyPending] = useState(false);
  const [messages, setMessages] = useState<StudyChatTurn[]>([
    { role: 'assistant', content: WELCOME },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const showSuggestions = verified && messages.length === 1 && !pending;

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, open, pending, reduce]);

  async function verifyInstantly() {
    if (!accessToken) return;
    setVerifyPending(true);
    try {
      await forceVerifyMe(accessToken);
      try {
        await refreshSession();
      } catch {
        await refreshMe();
      }
      push({
        title: 'Email verified',
        description: 'Study coach is unlocked.',
        tone: 'success',
      });
    } catch (error) {
      push({
        title: 'Could not verify',
        description: error instanceof Error ? error.message : 'Try again',
        tone: 'danger',
      });
    } finally {
      setVerifyPending(false);
    }
  }

  async function sendMessage(text: string) {
    if (!accessToken || pending) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    if (!verified) {
      push({
        title: 'Email not verified',
        description: 'Verify your email to unlock Study coach.',
        tone: 'warning',
      });
      return;
    }

    const history = messages.filter((m) => m.content !== WELCOME).slice(-10);
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setPending(true);
    try {
      const res = await postStudyChat(accessToken, { message: trimmed, history });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Study chat failed';
      const verifyBlocked = isVerifyError(message);
      push({
        title: verifyBlocked ? 'Verify your email' : 'Chat unavailable',
        description: message,
        tone: verifyBlocked ? 'warning' : 'danger',
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: verifyBlocked
            ? 'Study coach stays locked until your email is verified. Use Verify instantly below, then try again.'
            : 'I could not reach the study coach just now. Try again in a moment.',
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <div className="study-chat-root">
      <AnimatePresence>
        {open ? (
          <motion.section
            className="study-chat-panel"
            aria-label="Study coach chat"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="study-chat-header">
              <div className="study-chat-brand">
                <span className="study-chat-avatar" aria-hidden>
                  <Sparkles size={15} />
                </span>
                <div className="study-chat-titles">
                  <div className="study-chat-title-row">
                    <h2>Study coach</h2>
                    <span className="study-chat-online" title="Online" aria-label="Online" />
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="study-chat-icon-btn"
                aria-label="Close study chat"
                onClick={() => setOpen(false)}
              >
                <X size={16} aria-hidden />
              </button>
            </header>

            <div className="study-chat-body">
              {!verified ? (
                <div className="study-chat-lock" role="status">
                  <p>Verify your email to unlock Study coach. Core academic tools still work.</p>
                  <Button
                    type="button"
                    size="sm"
                    disabled={verifyPending}
                    onClick={() => void verifyInstantly()}
                  >
                    {verifyPending ? 'Verifying…' : 'Verify instantly (local)'}
                  </Button>
                </div>
              ) : null}

              <div className="study-chat-messages">
                {messages.map((msg, index) => (
                  <motion.div
                    key={`${msg.role}-${index}`}
                    className={`study-chat-row ${msg.role}`}
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduce ? 0 : 0.2 }}
                  >
                    {msg.role === 'assistant' ? (
                      <span className="study-chat-mini-avatar" aria-hidden>
                        <Sparkles size={11} />
                      </span>
                    ) : null}
                    <div className={`study-chat-bubble ${msg.role}`}>{msg.content}</div>
                  </motion.div>
                ))}
                {pending ? (
                  <div className="study-chat-row assistant" aria-live="polite">
                    <span className="study-chat-mini-avatar" aria-hidden>
                      <Sparkles size={11} />
                    </span>
                    <div className="study-chat-bubble assistant study-chat-typing">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                ) : null}
                {showSuggestions ? (
                  <div className="study-chat-suggestions">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="study-chat-chip"
                        onClick={() => void sendMessage(suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div ref={bottomRef} />
              </div>
            </div>

            <form className="study-chat-composer" onSubmit={onSubmit}>
              <div className="study-chat-composer-shell">
                <textarea
                  className="study-chat-input"
                  rows={1}
                  value={input}
                  placeholder={verified ? 'Ask a question…' : 'Verify email to chat…'}
                  disabled={pending || !verified}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <button
                  type="submit"
                  className="study-chat-send"
                  disabled={pending || !input.trim() || !verified}
                  aria-label="Send message"
                >
                  <Send size={16} aria-hidden />
                </button>
              </div>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {!open ? (
        <button
          type="button"
          className="study-chat-fab"
          aria-label="Open study coach"
          aria-expanded={false}
          onClick={() => setOpen(true)}
        >
          <MessageCircle size={22} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
