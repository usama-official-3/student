import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useId,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { Brain, CheckCircle2, ListTodo, NotebookPen, Sparkles, XCircle } from 'lucide-react';
import { marketingEnterTransition, marketingHoverTransition } from '../motion/presets';
import {
  COACH_SCENARIOS,
  PLANNER_DEMO,
  QUIZ_ITEMS,
  type CoachScenario,
  type QuizItem,
} from './aiDemoScripts';

type TabId = 'coach' | 'planner' | 'quiz';

const TABS: { id: TabId; label: string; icon: typeof Brain }[] = [
  { id: 'coach', label: 'AI Study Coach', icon: Brain },
  { id: 'planner', label: 'AI Study Planner', icon: ListTodo },
  { id: 'quiz', label: 'Notes → Quiz', icon: NotebookPen },
];

function useTypedText(full: string, active: boolean, reduce: boolean | null, restartKey = 0) {
  const [text, setText] = useState(reduce || !active ? full : '');

  useEffect(() => {
    if (!active) {
      setText('');
      return;
    }
    if (reduce) {
      setText(full);
      return;
    }
    setText('');
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setText(full.slice(0, i));
      if (i >= full.length) window.clearInterval(id);
    }, 12);
    return () => window.clearInterval(id);
  }, [full, active, reduce, restartKey]);

  return text;
}

function CoachPanel({ reduce }: { reduce: boolean | null }) {
  const [scenarioId, setScenarioId] = useState(COACH_SCENARIOS[0]!.id);
  const scenario = COACH_SCENARIOS.find((s) => s.id === scenarioId) ?? COACH_SCENARIOS[0]!;
  const [replyKey, setReplyKey] = useState(0);
  const typed = useTypedText(scenario.answer, true, reduce, replyKey);

  function pickScenario(next: CoachScenario) {
    setScenarioId(next.id);
    setReplyKey((k) => k + 1);
  }

  return (
    <div className="ai-demo-panel">
      <div className="ai-demo-chip-row" role="group" aria-label="Example student questions">
        {COACH_SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === scenario.id}
            className={item.id === scenario.id ? 'ai-demo-chip is-active' : 'ai-demo-chip'}
            onClick={() => pickScenario(item)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="ai-demo-chat">
        <div className="ai-demo-bubble ai-demo-bubble-user">
          <span className="ai-demo-bubble-label">Sample student</span>
          <p>{scenario.question}</p>
        </div>
        <div className="ai-demo-bubble ai-demo-bubble-ai" key={replyKey}>
          <span className="ai-demo-bubble-label">
            <Sparkles size={12} aria-hidden /> Simulated study coach
          </span>
          <p>
            {typed}
            {!reduce && typed.length < scenario.answer.length ? (
              <span className="ai-demo-caret" aria-hidden="true" />
            ) : null}
          </p>
        </div>
      </div>

      <div className="ai-demo-followups">
        <p className="ai-demo-subtle">Suggested follow-ups</p>
        <div className="ai-demo-chip-row">
          {scenario.followUps.map((q, followIndex) => (
            <button
              key={q}
              type="button"
              className="ai-demo-chip"
              onClick={() => {
                const next =
                  COACH_SCENARIOS[(followIndex + 1) % COACH_SCENARIOS.length] ?? scenario;
                pickScenario(next);
              }}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PlannerPanel({ reduce }: { reduce: boolean | null }) {
  const [progress, setProgress] = useState(reduce ? 100 : 0);
  const [ready, setReady] = useState(!!reduce);

  const regenerate = useCallback(() => {
    if (reduce) {
      setProgress(100);
      setReady(true);
      return;
    }
    setReady(false);
    setProgress(0);
  }, [reduce]);

  useEffect(() => {
    if (reduce || ready) return;
    if (progress >= 100) {
      setReady(true);
      return;
    }
    const id = window.setTimeout(() => setProgress((p) => Math.min(100, p + 8)), 70);
    return () => window.clearTimeout(id);
  }, [progress, ready, reduce]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  return (
    <div className="ai-demo-panel">
      <div className="ai-demo-planner-meta">
        <div>
          <p className="ai-demo-subtle">Upcoming (sample)</p>
          <strong>{PLANNER_DEMO.exam}</strong>
        </div>
        <button type="button" className="ai-demo-chip is-active" onClick={regenerate}>
          Regenerate sample plan
        </button>
      </div>

      <div className="ai-demo-priority-row">
        {PLANNER_DEMO.priorities.map((p) => (
          <span key={p} className="ai-demo-tag">
            {p}
          </span>
        ))}
      </div>

      <div
        className="ai-demo-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label="Sample plan generation progress"
      >
        <motion.div
          className="ai-demo-progress-bar"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.12, ease: 'easeOut' }}
        />
      </div>
      <p className="ai-demo-subtle">
        {ready
          ? 'Sample weekly pack ready — illustrative only'
          : 'Simulating planner packing from sample facts…'}
      </p>

      <AnimatePresence mode="wait">
        {ready ? (
          <motion.ul
            key="schedule"
            className="ai-demo-schedule"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={reduce ? { duration: 0 } : marketingEnterTransition}
          >
            {PLANNER_DEMO.schedule.map((row) => (
              <li key={row.day}>
                <em>{row.day}</em>
                <div>
                  {row.blocks.map((b) => (
                    <span key={b}>{b}</span>
                  ))}
                </div>
              </li>
            ))}
          </motion.ul>
        ) : (
          <motion.div
            key="loading"
            className="ai-demo-schedule-skeleton"
            initial={reduce ? false : { opacity: 0.4 }}
            animate={{ opacity: [0.35, 0.7, 0.35] }}
            transition={reduce ? { duration: 0 } : { duration: 1.2, repeat: Infinity }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function QuizPanel({ reduce }: { reduce: boolean | null }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const item: QuizItem = QUIZ_ITEMS[index] ?? QUIZ_ITEMS[0]!;
  const answered = selected !== null;
  const correct = answered && selected === item.correctIndex;

  function choose(optionIndex: number) {
    if (answered) return;
    setSelected(optionIndex);
  }

  function nextQuestion() {
    setSelected(null);
    setIndex((i) => (i + 1) % QUIZ_ITEMS.length);
  }

  return (
    <div className="ai-demo-panel">
      <p className="ai-demo-subtle">
        Sample note topic: <strong>{item.topic}</strong> · simulated quiz item
      </p>
      <h3 className="ai-demo-quiz-stem">{item.stem}</h3>
      <div className="ai-demo-options" role="group" aria-label="Answer choices">
        {item.options.map((option, optionIndex) => {
          let state = '';
          if (answered) {
            if (optionIndex === item.correctIndex) state = 'is-correct';
            else if (optionIndex === selected) state = 'is-wrong';
          }
          return (
            <motion.button
              key={option}
              type="button"
              className={state ? `ai-demo-option ${state}` : 'ai-demo-option'}
              onClick={() => choose(optionIndex)}
              disabled={answered}
              whileHover={reduce || answered ? undefined : { scale: 1.01 }}
              transition={marketingHoverTransition}
            >
              <span className="ai-demo-option-key" aria-hidden="true">
                {String.fromCharCode(65 + optionIndex)}
              </span>
              <span>{option}</span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {answered ? (
          <motion.div
            className={correct ? 'ai-demo-feedback is-correct' : 'ai-demo-feedback is-wrong'}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={reduce ? { duration: 0 } : marketingEnterTransition}
            role="status"
          >
            <p>
              {correct ? (
                <>
                  <CheckCircle2 size={16} aria-hidden /> Correct
                </>
              ) : (
                <>
                  <XCircle size={16} aria-hidden /> Not quite
                </>
              )}
            </p>
            <p>{item.explanation}</p>
            <button type="button" className="ai-demo-chip is-active" onClick={nextQuestion}>
              Try another question
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function AiDemoSection() {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<TabId>('coach');
  const baseId = useId();

  function onTabKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const order: TabId[] = ['coach', 'planner', 'quiz'];
    const i = order.indexOf(tab);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setTab(order[(i + 1) % order.length]!);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setTab(order[(i - 1 + order.length) % order.length]!);
    }
  }

  return (
    <section className="landing-section ai-demo" aria-labelledby={`${baseId}-title`}>
      <div className="landing-section-intro">
        <p className="landing-pill ai-demo-banner">
          <Sparkles size={14} aria-hidden />
          Interactive AI Preview — Simulated
        </p>
        <h2 id={`${baseId}-title`}>Meet Your AI Study Companion</h2>
        <p>
          Explore how STUDENTOS can help you understand difficult topics, prepare for exams, and
          improve your study routine.
        </p>
        <p className="ai-demo-disclaimer">
          This preview runs entirely in your browser. It does not call the live AI provider and does
          not use your account data. Sign in and verify email to use real quiz generation, recommendations,
          and study coach chat.
        </p>
      </div>

      <div className="ai-demo-shell">
        <div
          className="ai-demo-tabs"
          role="tablist"
          aria-label="AI demonstration modes"
          onKeyDown={onTabKeyDown}
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`${baseId}-tab-${id}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${id}`}
                tabIndex={selected ? 0 : -1}
                className={selected ? 'ai-demo-tab is-active' : 'ai-demo-tab'}
                onClick={() => setTab(id)}
              >
                <Icon size={16} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>

        <div
          className="ai-demo-stage"
          role="tabpanel"
          id={`${baseId}-panel-${tab}`}
          aria-labelledby={`${baseId}-tab-${tab}`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={reduce ? { duration: 0 } : marketingEnterTransition}
            >
              {tab === 'coach' ? <CoachPanel reduce={reduce} /> : null}
              {tab === 'planner' ? <PlannerPanel reduce={reduce} /> : null}
              {tab === 'quiz' ? <QuizPanel reduce={reduce} /> : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
