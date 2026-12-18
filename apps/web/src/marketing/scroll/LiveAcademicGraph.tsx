import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);

/** Sample semester GPA path — illustrative, mirrors dashboard GPA + attendance story. */
const GPA_POINTS = [
  { x: 40, y: 130 },
  { x: 100, y: 118 },
  { x: 160, y: 102 },
  { x: 220, y: 88 },
  { x: 280, y: 74 },
  { x: 340, y: 62 },
];

const ATTENDANCE = [
  { code: 'CS101', pct: 78 },
  { code: 'MATH', pct: 92 },
  { code: 'PHY', pct: 85 },
  { code: 'ENG', pct: 96 },
];

function linePath(points: { x: number; y: number }[]) {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

/**
 * Scroll-scrubbed live graph: GPA curve draws + attendance bars rise.
 * Public marketing only — sample numbers, not live student data.
 */
export function LiveAcademicGraph() {
  const rootRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (reduce) {
      root.querySelectorAll<SVGPathElement>('.mkt-graph-line').forEach((el) => {
        el.style.strokeDashoffset = '0';
      });
      root.querySelectorAll<HTMLElement>('.mkt-bar-fill').forEach((el) => {
        el.style.transform = 'scaleY(1)';
      });
      return;
    }

    const ctx = gsap.context(() => {
      const line = root.querySelector('.mkt-graph-line');
      if (line instanceof SVGPathElement) {
        const length = line.getTotalLength();
        gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(line, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top 75%',
            end: 'center 45%',
            scrub: 0.6,
          },
        });
      }

      gsap.fromTo(
        root.querySelectorAll('.mkt-bar-fill'),
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          stagger: 0.08,
          scrollTrigger: {
            trigger: root,
            start: 'top 70%',
            end: 'center 40%',
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        root.querySelectorAll('.mkt-graph-dot'),
        { opacity: 0, scale: 0.4 },
        {
          opacity: 1,
          scale: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top 65%',
            end: 'center 42%',
            scrub: 0.45,
          },
        },
      );
    }, root);

    return () => ctx.revert();
  }, [reduce]);

  return (
    <section ref={rootRef} className="mkt-graph-section" aria-labelledby="mkt-graph-title">
      <div className="mkt-scroll-intro">
        <p className="mkt-eyebrow">Live sample graph</p>
        <h2 id="mkt-graph-title">Your semester, drawn as you scroll</h2>
        <p>
          A preview of the clarity students get after login — GPA trend climbing, attendance bars
          against threshold. Sample data only; your dashboard fills from what you enter.
        </p>
      </div>

      <div className="mkt-graph-stage">
        <div className="mkt-graph-panel">
          <div className="mkt-graph-meta">
            <span>Semester GPA</span>
            <strong>3.62</strong>
            <em>sample</em>
          </div>
          <svg className="mkt-graph-svg" viewBox="0 0 380 160" role="img" aria-label="Sample GPA trend">
            <defs>
              <linearGradient id="mktGpaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d={`${linePath(GPA_POINTS)} L 340 150 L 40 150 Z`}
              fill="url(#mktGpaFill)"
              opacity="0.85"
            />
            <path className="mkt-graph-line" d={linePath(GPA_POINTS)} fill="none" />
            {GPA_POINTS.map((p) => (
              <circle key={`${p.x}-${p.y}`} className="mkt-graph-dot" cx={p.x} cy={p.y} r="4" />
            ))}
          </svg>
        </div>

        <div className="mkt-graph-panel">
          <div className="mkt-graph-meta">
            <span>Attendance vs 75%</span>
            <strong>4 courses</strong>
            <em>sample</em>
          </div>
          <div className="mkt-bars" role="img" aria-label="Sample attendance bars">
            {ATTENDANCE.map((row) => (
              <div key={row.code} className="mkt-bar">
                <div className="mkt-bar-track">
                  <div
                    className="mkt-bar-fill"
                    style={{ height: `${row.pct}%`, transformOrigin: 'bottom' }}
                  />
                  <span className="mkt-bar-threshold" style={{ bottom: '75%' }} />
                </div>
                <span className="mkt-bar-label">{row.code}</span>
                <span className="mkt-bar-pct">{row.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
