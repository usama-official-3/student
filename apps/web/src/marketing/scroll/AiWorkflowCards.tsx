import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Brain, ClipboardCheck, GraduationCap, NotebookPen, Sparkles } from 'lucide-react';

type NodeStatus = 'queued' | 'running' | 'done';

const FLOW = [
  { id: 'gpa', label: 'GPA facts', Icon: GraduationCap },
  { id: 'attendance', label: 'Attendance', Icon: ClipboardCheck },
  { id: 'notes', label: 'Notes → quiz', Icon: NotebookPen },
  { id: 'coach', label: 'Study coach', Icon: Brain },
] as const;

/**
 * Card-style AI tool previews: neural pulse + sequential workflow connections.
 * Inspired by neural-network loaders and self-running workflow cards — simulated only.
 */
export function AiWorkflowCards() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [statuses, setStatuses] = useState<NodeStatus[]>(() => FLOW.map(() => 'queued'));

  useEffect(() => {
    if (reduce) {
      setActive(FLOW.length - 1);
      setStatuses(FLOW.map(() => 'done'));
      return;
    }

    let i = 0;
    setStatuses(FLOW.map((_, idx) => (idx === 0 ? 'running' : 'queued')));
    setActive(0);

    const id = window.setInterval(() => {
      i += 1;
      if (i >= FLOW.length) {
        i = 0;
        setStatuses(FLOW.map((_, idx) => (idx === 0 ? 'running' : 'queued')));
        setActive(0);
        return;
      }
      setActive(i);
      setStatuses((prev) =>
        prev.map((_, idx) => {
          if (idx < i) return 'done';
          if (idx === i) return 'running';
          return 'queued';
        }),
      );
    }, 1400);

    return () => window.clearInterval(id);
  }, [reduce]);

  return (
    <section className="mkt-ai-cards" aria-labelledby="mkt-ai-cards-title">
      <div className="mkt-scroll-intro">
        <p className="mkt-eyebrow">
          <Sparkles size={14} aria-hidden /> Simulated AI workspace
        </p>
        <h2 id="mkt-ai-cards-title">Watch the study loop think</h2>
        <p>
          Cards inspired by neural loaders and workflow builders — nodes light up, connections form,
          status chips flip. Illustrative only; live AI stays behind email verification after login.
        </p>
      </div>

      <div className="mkt-ai-card-grid">
        <article className="mkt-ai-card" aria-label="Neural network loading preview">
          <header className="mkt-ai-card-head">
            <h3>Coach preparing</h3>
            <span className="mkt-status is-running">Thinking</span>
          </header>
          <NeuralNetVisual />
          <p className="mkt-ai-card-foot">Pulsing nodes · flowing particles · rotating ring</p>
        </article>

        <article className="mkt-ai-card" aria-label="Workflow connection preview">
          <header className="mkt-ai-card-head">
            <h3>Recommendation pipeline</h3>
            <span className={`mkt-status is-${statuses[active] ?? 'queued'}`}>
              {(statuses[active] ?? 'queued').replace(/^\w/, (c) => c.toUpperCase())}
            </span>
          </header>
          <div className="mkt-flow" role="list">
            {FLOW.map((node, index) => {
              const status = statuses[index] ?? 'queued';
              const Icon = node.Icon;
              const showPulse = status === 'running' && index < FLOW.length - 1;
              return (
                <div key={node.id} className="mkt-flow-row" role="listitem">
                  <div className={`mkt-flow-node is-${status}`}>
                    <Icon size={16} aria-hidden />
                    <span>{node.label}</span>
                    <em>{status}</em>
                  </div>
                  {index < FLOW.length - 1 ? (
                    <div className={showPulse ? 'mkt-flow-link is-active' : 'mkt-flow-link'} aria-hidden>
                      <span className="mkt-flow-pulse" />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <p className="mkt-ai-card-foot">Same facts students see on the dashboard — GPA, risks, notes, coach</p>
        </article>
      </div>
    </section>
  );
}

function NeuralNetVisual() {
  const layers = [0, 1, 2];
  const nodes = [0, 1, 2];
  return (
    <svg className="mkt-neural" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="mkt-neural-ring" cx="50" cy="50" r="42" />
      {layers.slice(0, -1).flatMap((layer) =>
        nodes.flatMap((from) =>
          nodes.map((to) => {
            const x1 = 22 + layer * 28;
            const y1 = 25 + from * 25;
            const x2 = 22 + (layer + 1) * 28;
            const y2 = 25 + to * 25;
            return (
              <line
                key={`c-${layer}-${from}-${to}`}
                className="mkt-neural-link"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                style={{ animationDelay: `${(layer * 3 + from + to) * 0.12}s` }}
              />
            );
          }),
        ),
      )}
      {layers.flatMap((layer) =>
        nodes.map((node) => (
          <circle
            key={`n-${layer}-${node}`}
            className="mkt-neural-node"
            cx={22 + layer * 28}
            cy={25 + node * 25}
            r="3.2"
            style={{ animationDelay: `${(layer * 3 + node) * 0.18}s` }}
          />
        )),
      )}
      <circle className="mkt-neural-particle p1" cx="22" cy="50" r="1.6" />
      <circle className="mkt-neural-particle p2" cx="50" cy="25" r="1.6" />
      <circle className="mkt-neural-particle p3" cx="50" cy="75" r="1.6" />
    </svg>
  );
}
