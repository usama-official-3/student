import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import {
  ClipboardCheck,
  GraduationCap,
  ListTodo,
  NotebookPen,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    id: 'gpa',
    eyebrow: '01 · Dashboard clarity',
    title: 'GPA stays server-truth',
    body: 'Semester GPA, CGPA, and what-if simulation — the same numbers students open on Overview after login. AI never invents them.',
    Icon: GraduationCap,
    stat: '3.62',
    statLabel: 'Sample semester GPA',
  },
  {
    id: 'attendance',
    eyebrow: '02 · Risk before it’s late',
    title: 'Attendance bunk budget',
    body: 'Percentages and thresholds highlight courses that need attention — pulled from the same risk story as the student dashboard.',
    Icon: ClipboardCheck,
    stat: '78%',
    statLabel: 'CS101 sample attendance',
  },
  {
    id: 'notes',
    eyebrow: '03 · Practice loop',
    title: 'Notes → quizzes → topics',
    body: 'Capture lectures, practice when verified, and feed weak topics into planner and recommendations.',
    Icon: NotebookPen,
    stat: '12',
    statLabel: 'Sample quiz items',
  },
  {
    id: 'planner',
    eyebrow: '04 · Week packed',
    title: 'Planner + coach',
    body: 'Deterministic weekly packing, then optional AI phrasing grounded in your facts — boards and PDF tools sit beside it.',
    Icon: ListTodo,
    stat: '6d',
    statLabel: 'Until sample midterm',
  },
] as const;

type Props = {
  /** Slight copy tweak for Features / How it works / Help */
  tone?: 'home' | 'features' | 'journey' | 'help';
};

function stageIndexFromProgress(progress: number): number {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  // Keep last stage for the final slice of the pin (avoid blank / empty end).
  if (p >= 0.999) return STAGES.length - 1;
  return Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
}

/**
 * Pinned scroll story: one React stage panel (never blank / never overlapped).
 * Orb scrubs with scroll; copy swaps by index only.
 */
export function AcademicScrollStory({ tone = 'home' }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  const heading =
    tone === 'features'
      ? 'Features unfold with your scroll'
      : tone === 'journey'
        ? 'How STUDENTOS moves with you'
        : tone === 'help'
          ? 'From confused to clear — one scroll'
          : 'One continuous academic journey';

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const orb = orbRef.current;
    if (!root || !pin || reduce) return;

    const ctx = gsap.context(() => {
      const applyIndex = (index: number) => {
        if (index === activeRef.current) return;
        activeRef.current = index;
        setActive(index);
      };

      applyIndex(0);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: `+=${STAGES.length * 50}%`,
          scrub: 0.35,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            document.documentElement.classList.toggle('mkt-story-active', self.isActive);
            if (self.isActive) applyIndex(stageIndexFromProgress(self.progress));
          },
          onUpdate: (self) => {
            applyIndex(stageIndexFromProgress(self.progress));
          },
          onRefresh: (self) => {
            applyIndex(stageIndexFromProgress(self.progress));
          },
        },
      });

      if (orb) {
        STAGES.forEach((_, index) => {
          tl.to(
            orb,
            {
              rotate: index * 45,
              scale: 1 + index * 0.035,
              '--orb-shift': `${index * 10}%`,
              duration: 1,
              ease: 'none',
            },
            index,
          );
        });
      } else {
        tl.to({}, { duration: STAGES.length });
      }
    }, root);

    // Lenis can settle after first paint — refresh once so pin/copy stay aligned.
    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 120);

    return () => {
      window.clearTimeout(refreshId);
      document.documentElement.classList.remove('mkt-story-active');
      ctx.revert();
    };
  }, [reduce]);

  const stage = STAGES[active] ?? STAGES[0]!;
  const Icon = stage.Icon;

  return (
    <section ref={rootRef} className="mkt-story" aria-labelledby="mkt-story-title">
      <div className="mkt-scroll-intro mkt-story-intro">
        <p className="mkt-eyebrow">Scroll story</p>
        <h2 id="mkt-story-title">{heading}</h2>
        <p>
          Built around the student role on the dashboard — GPA, attendance risk, notes, planner —
          told as one continuous rhythm, not a pile of static cards.
        </p>
      </div>

      <div ref={pinRef} className="mkt-story-pin">
        <div className="mkt-story-visual" aria-hidden="true">
          <div ref={orbRef} className="mkt-story-orb">
            <span className="mkt-story-orb-core" />
            <span className="mkt-story-orb-ring r1" />
            <span className="mkt-story-orb-ring r2" />
            <span className="mkt-story-orb-book b1" />
            <span className="mkt-story-orb-book b2" />
            <span className="mkt-story-orb-book b3" />
          </div>
        </div>
        <div className="mkt-story-copy">
          <article className="mkt-story-stage is-active" key={stage.id}>
            <p className="mkt-eyebrow">{stage.eyebrow}</p>
            <div className="mkt-story-stat">
              <Icon size={18} aria-hidden />
              <strong>{stage.stat}</strong>
              <span>{stage.statLabel}</span>
            </div>
            <h3>{stage.title}</h3>
            <p>{stage.body}</p>
          </article>
        </div>
      </div>
    </section>
  );
}
