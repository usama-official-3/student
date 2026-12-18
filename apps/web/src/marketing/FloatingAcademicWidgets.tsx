import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import {
  AlertTriangle,
  Brain,
  ClipboardCheck,
  GraduationCap,
  ListTodo,
} from 'lucide-react';
import { marketingEnterTransition, marketingHoverTransition } from '../motion/presets';
import { usePointerParallax } from './usePointerParallax';

const SAMPLE = {
  gpa: '3.62',
  cgpa: '3.48',
  attendance: '87%',
  bunk: '3 sessions',
  plan: [
    { label: 'Mon', focus: 'CS101 review' },
    { label: 'Wed', focus: 'Quiz: Week 4' },
    { label: 'Fri', focus: 'Weak topics' },
  ],
  rec: 'Focus attendance on CS101 — bunk budget is thin against your 75% threshold.',
} as const;

type WidgetProps = {
  delay: number;
  depth: number;
  offset: { x: number; y: number };
  reduce: boolean | null;
  children: ReactNode;
  className: string;
  floatDelay?: string;
};

function FloatWidget({
  delay,
  depth,
  offset,
  reduce,
  children,
  className,
  floatDelay = '0s',
}: WidgetProps) {
  const floatStyle = reduce ? undefined : ({ ['--float-delay']: floatDelay } as CSSProperties);
  return (
    <motion.article
      className={className}
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{
        opacity: 1,
        y: 0,
        x: reduce ? 0 : offset.x * depth,
      }}
      transition={
        reduce
          ? { duration: 0 }
          : {
              opacity: { ...marketingEnterTransition, delay },
              y: { ...marketingEnterTransition, delay },
              x: { duration: 0.28, ease: 'easeOut' },
            }
      }
      whileHover={reduce ? undefined : { scale: 1.015, transition: marketingHoverTransition }}
    >
      <div
        className={reduce ? undefined : 'landing-widget-float'}
        style={floatStyle}
      >
        {children}
      </div>
    </motion.article>
  );
}

/**
 * Illustrative floating academic widgets for the marketing homepage.
 * Values are static demo samples — never presented as live user data.
 */
export function FloatingAcademicWidgets() {
  const reduce = useReducedMotion();
  const { offset, onPointerMove, onPointerLeave } = usePointerParallax(10);

  return (
    <div
      className="landing-widgets"
      aria-label="Sample academic dashboard preview"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <p className="landing-sample-banner">Sample preview — illustrative demo values, not your data</p>

      <FloatWidget
        className="landing-widget landing-widget-gpa"
        delay={0.08}
        depth={0.55}
        offset={offset}
        reduce={reduce}
        floatDelay="0s"
      >
        <div className="landing-widget-head">
          <GraduationCap size={16} aria-hidden />
          <span>GPA overview</span>
        </div>
        <p className="landing-widget-kicker">Sample semester</p>
        <div className="landing-widget-metrics">
          <div>
            <strong>{SAMPLE.gpa}</strong>
            <span>GPA</span>
          </div>
          <div>
            <strong>{SAMPLE.cgpa}</strong>
            <span>CGPA</span>
          </div>
        </div>
      </FloatWidget>

      <FloatWidget
        className="landing-widget landing-widget-attendance"
        delay={0.16}
        depth={0.85}
        offset={offset}
        reduce={reduce}
        floatDelay="-1.4s"
      >
        <div className="landing-widget-head">
          <ClipboardCheck size={16} aria-hidden />
          <span>Attendance</span>
        </div>
        <p className="landing-widget-kicker">Sample course · CS101</p>
        <div className="landing-widget-attendance-row">
          <strong>{SAMPLE.attendance}</strong>
          <span className="landing-widget-risk">
            <AlertTriangle size={12} aria-hidden />
            Bunk budget {SAMPLE.bunk}
          </span>
        </div>
      </FloatWidget>

      <FloatWidget
        className="landing-widget landing-widget-planner"
        delay={0.24}
        depth={0.4}
        offset={offset}
        reduce={reduce}
        floatDelay="-2.6s"
      >
        <div className="landing-widget-head">
          <ListTodo size={16} aria-hidden />
          <span>Weekly planner</span>
        </div>
        <p className="landing-widget-kicker">Sample week pack</p>
        <ul className="landing-widget-plan">
          {SAMPLE.plan.map((row) => (
            <li key={row.label}>
              <em>{row.label}</em>
              <span>{row.focus}</span>
            </li>
          ))}
        </ul>
      </FloatWidget>

      <FloatWidget
        className="landing-widget landing-widget-ai"
        delay={0.32}
        depth={1}
        offset={offset}
        reduce={reduce}
        floatDelay="-0.8s"
      >
        <div className="landing-widget-head">
          <Brain size={16} aria-hidden />
          <span>AI recommendation</span>
        </div>
        <p className="landing-widget-kicker">Sample insight</p>
        <p className="landing-widget-rec">{SAMPLE.rec}</p>
      </FloatWidget>
    </div>
  );
}
