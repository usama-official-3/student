import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME } from '@studentos/shared';
import {
  BookOpen,
  ClipboardCheck,
  FileOutput,
  GraduationCap,
  NotebookPen,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { AiDemoSection } from '../marketing/AiDemoSection';
import { EducationalHero } from '../marketing/hero/EducationalHero';
import { FloatingAcademicWidgets } from '../marketing/FloatingAcademicWidgets';
import { PublicScrollExtras } from '../marketing/scroll/PublicScrollExtras';
import { setPageMeta } from '../lib/meta';
import { Reveal } from '../motion/Reveal';
import { motion, useReducedMotion } from 'motion/react';
import { marketingEnterTransition, marketingHoverTransition } from '../motion/presets';

const HOME_TITLE = `${APP_NAME} — Your Academic Journey, Smarter`;
const HOME_DESCRIPTION =
  'Organize courses, track GPA and attendance, plan study sessions, and get AI-powered guidance in one free student academic OS.';

const capabilities = [
  {
    icon: BookOpen,
    title: 'Courses & semesters',
    body: 'Keep every course under an active semester with credits and a clear academic timeline.',
  },
  {
    icon: GraduationCap,
    title: 'Grades & GPA',
    body: 'Weighted assessments feed semester GPA, CGPA, and what-if simulation before you commit.',
  },
  {
    icon: ClipboardCheck,
    title: 'Attendance risk',
    body: 'See percentages and bunk budget so you act before a course slips under threshold.',
  },
  {
    icon: NotebookPen,
    title: 'Notes → practice',
    body: 'Capture lectures, then practice with quizzes and topic mastery when you verify email.',
  },
  {
    icon: PenLine,
    title: 'Study boards',
    body: 'Sketch diagrams and exam maps on infinite boards beside your courses and notes.',
  },
  {
    icon: FileOutput,
    title: 'Free PDF tools',
    body: 'Merge, split, annotate, and extract — on-device in the browser, without paid converters.',
  },
] as const;

const helpPoints = [
  {
    title: 'Academic clarity first',
    body: 'GPA and attendance stay deterministic and server-truth. Optional AI never invents your numbers.',
  },
  {
    title: 'One workspace after login',
    body: 'Dashboard, courses, grades, attendance, notes, boards, PDF tools, planner, and recommendations together.',
  },
  {
    title: 'Start free, verify when ready',
    body: 'Soft email verification unlocks core tracking immediately. AI quizzes and study coach unlock after you confirm.',
  },
] as const;

export function LandingHomePage() {
  const reduce = useReducedMotion();

  useEffect(() => {
    setPageMeta({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      robots: 'index,follow',
      canonicalPath: '/',
    });
  }, []);

  return (
    <div className="landing-futura">
      <section className="landing-hero" aria-label="Hero">
        <div className="landing-hero-copy">
          <motion.p
            className="landing-pill"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { ...marketingEnterTransition, delay: 0.02 }}
          >
            <Sparkles size={14} aria-hidden />
            {APP_NAME} · Free student academic OS
          </motion.p>
          <motion.h1
            className="landing-title"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { ...marketingEnterTransition, delay: 0.08 }}
          >
            Your Academic Journey,{' '}
            <span className="landing-title-accent">Smarter.</span>
          </motion.h1>
          <motion.p
            className="landing-lede"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { ...marketingEnterTransition, delay: 0.14 }}
          >
            Organize your courses, understand your academic progress, prepare for exams, and get
            AI-powered study guidance — all in one place.
          </motion.p>
          <motion.div
            className="landing-cta-row"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { ...marketingEnterTransition, delay: 0.2 }}
          >
            <motion.div whileHover={reduce ? undefined : { scale: 1.02 }} transition={marketingHoverTransition}>
              <Link className="btn landing-btn-primary" to="/register">
                Get Started
              </Link>
            </motion.div>
            <motion.div whileHover={reduce ? undefined : { scale: 1.02 }} transition={marketingHoverTransition}>
              <Link className="btn landing-btn-ghost" to="/features">
                Explore Features
              </Link>
            </motion.div>
          </motion.div>
          <motion.p
            className="landing-hero-note"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduce ? { duration: 0 } : { ...marketingEnterTransition, delay: 0.28 }}
          >
            Free for personal student use · No university SSO required
          </motion.p>
        </div>

        <motion.div
          className="landing-hero-visual"
          initial={reduce ? false : { opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduce ? { duration: 0 } : { ...marketingEnterTransition, delay: 0.12 }}
        >
          <EducationalHero />
          <FloatingAcademicWidgets />
        </motion.div>
      </section>

      <Reveal>
        <section className="landing-section" aria-labelledby="landing-manage-title">
          <div className="landing-section-intro">
            <h2 id="landing-manage-title">Academic management, without the spreadsheet chaos</h2>
            <p>
              {APP_NAME} keeps semesters, courses, grades, and attendance in one overview so you always
              know what needs attention next.
            </p>
          </div>
          <div className="landing-manage-grid">
            <article className="landing-manage-card">
              <h3>Track what institutions measure</h3>
              <p>
                Credits, weighted assessments, GPA, and attendance thresholds stay deterministic —
                grounded in what you enter, not invented by AI.
              </p>
            </article>
            <article className="landing-manage-card">
              <h3>Plan the week you actually have</h3>
              <p>
                Pack exam prep, assignments, and weak topics into free minutes with a study planner
                built for real student schedules.
              </p>
            </article>
            <article className="landing-manage-card">
              <h3>Study tools beside the numbers</h3>
              <p>
                Notes, boards, and free PDF tools live next to grades and attendance — so revision
                and record-keeping stay in the same workspace.
              </p>
            </article>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-section" aria-labelledby="landing-capabilities-title">
          <div className="landing-section-intro">
            <h2 id="landing-capabilities-title">Core capabilities at a glance</h2>
            <p>A short preview of what you unlock after you create a free account.</p>
          </div>
          <div className="landing-feature-grid">
            {capabilities.map(({ icon: Icon, title, body }) => (
              <article key={title} className="landing-feature-card">
                <div className="landing-feature-icon">
                  <Icon size={22} aria-hidden />
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <AiDemoSection />
      </Reveal>

      <PublicScrollExtras tone="home" />

      <Reveal>
        <section className="landing-section" aria-labelledby="landing-helps-title">
          <div className="landing-section-intro">
            <h2 id="landing-helps-title">How {APP_NAME} helps students</h2>
            <p>Clarity first, then adaptive study help — designed for real academic pressure.</p>
          </div>
          <div className="landing-helps-grid">
            {helpPoints.map((point, index) => (
              <article key={point.title} className="landing-helps-card">
                <span className="landing-helps-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-final-cta" aria-labelledby="landing-final-title">
          <h2 id="landing-final-title">Ready to organize your semester?</h2>
          <p>
            Create a free account, add a semester and a course, then watch your dashboard fill from
            what you enter. Unlock AI guidance after you verify email.
          </p>
          <div className="landing-cta-row landing-cta-row-center">
            <Link className="btn landing-btn-primary" to="/register">
              Create free account
            </Link>
            <Link className="btn landing-btn-ghost" to="/how-it-works">
              See how it works
            </Link>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
