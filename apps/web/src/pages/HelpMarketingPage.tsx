import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME } from '@studentos/shared';
import {
  BookOpen,
  ClipboardCheck,
  FileOutput,
  GraduationCap,
  LifeBuoy,
  Lock,
  Mail,
  MessageCircle,
  PenLine,
  Search,
  Shield,
} from 'lucide-react';
import { setPageMeta } from '../lib/meta';

const TRENDING = [
  {
    id: 'verify',
    title: 'Email verification',
    body: 'Soft verification unlocks core tools first. AI quizzes and study chat need a verified email.',
  },
  {
    id: 'gpa',
    title: 'Blank GPA',
    body: 'Add course credits and at least one scored, weighted assessment — then Overview wakes up.',
  },
  {
    id: 'attendance',
    title: 'Attendance risk',
    body: 'Log sessions to see percentages and bunk budget against your threshold. Math stays server-truth.',
  },
  {
    id: 'ai-down',
    title: 'When AI is offline',
    body: 'GPA, attendance, notes, boards, PDF tools, and planner keep working without the model.',
  },
  {
    id: 'chat',
    title: 'Study coach chat',
    body: 'After verify, open chat in the lower-right. It coaches strategy — it never rewrites grades.',
  },
  {
    id: 'privacy',
    title: 'Data & privacy',
    body: 'No monetization in v1. Your courses and grades stay yours. See Privacy for details.',
  },
] as const;

const KNOWLEDGE = [
  {
    icon: GraduationCap,
    title: 'Getting started',
    body: 'Register, add a semester and course, then log a grade and attendance.',
    to: '/how-it-works',
  },
  {
    icon: ClipboardCheck,
    title: 'Grades & attendance',
    body: 'Credits, weighted assessments, GPA, bunk budget, and risk signals.',
    to: '/features',
  },
  {
    icon: BookOpen,
    title: 'Notes & quizzes',
    body: 'Capture lectures, then practice with quizzes after you verify email.',
    to: '/features',
  },
  {
    icon: PenLine,
    title: 'Study boards',
    body: 'Sketch diagrams and exam maps beside your courses and notes.',
    to: '/features',
  },
  {
    icon: FileOutput,
    title: 'Free PDF tools',
    body: 'Merge, split, annotate, and extract — on-device in the browser.',
    to: '/features',
  },
  {
    icon: Shield,
    title: 'Privacy & security',
    body: 'How we handle tokens, AI processing, export, and soft-delete.',
    to: '/privacy',
  },
] as const;

export function HelpMarketingPage() {
  const [query, setQuery] = useState('');

  useEffect(() => {
    setPageMeta({
      title: `Help & FAQ — ${APP_NAME}`,
      description: `Get answers about ${APP_NAME} verification, GPA, attendance, AI, boards, and PDF tools.`,
      robots: 'index,follow',
      canonicalPath: '/help',
    });
  }, []);

  const topics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TRENDING;
    return TRENDING.filter(
      (item) => item.title.toLowerCase().includes(q) || item.body.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="help-center">
      <section className="help-center-hero" aria-label="Help">
        <div className="help-center-hero-copy">
          <h1 className="help-center-title">We&apos;re here to help</h1>
          <p className="help-center-lede">
            Search common questions or browse topics below — short answers for real student workflows.
          </p>
          <form
            className="help-center-search"
            role="search"
            onSubmit={(event) => event.preventDefault()}
          >
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search help topics…"
              aria-label="Search help topics"
            />
          </form>
        </div>
        <div className="help-center-hero-art" aria-hidden="true">
          <div className="help-center-art-card c1">
            <LifeBuoy size={22} />
            <span>Support</span>
          </div>
          <div className="help-center-art-card c2">
            <BookOpen size={22} />
            <span>Guides</span>
          </div>
          <div className="help-center-art-card c3">
            <MessageCircle size={22} />
            <span>Coach</span>
          </div>
        </div>
      </section>

      <section className="help-center-kb" aria-labelledby="help-kb-title">
        <div className="help-center-kb-inner">
          <div className="help-center-section-head help-center-section-head--on-dark">
            <h2 id="help-kb-title">Knowledge base</h2>
            <p>Get answers fast through short, self-serve topic cards.</p>
          </div>
          <div className="help-center-kb-grid">
            {KNOWLEDGE.map(({ icon: Icon, title, body, to }) => (
              <Link key={title} className="help-center-kb-card" to={to}>
                <span className="help-center-kb-icon" aria-hidden>
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="help-center-topics" aria-labelledby="help-topics-title">
        <div className="help-center-section-head">
          <h2 id="help-topics-title">Trending topics</h2>
          <p>The questions students ask most before and after they register.</p>
        </div>
        <div className="help-center-topics-grid">
          {topics.length ? (
            topics.map((item) => (
              <article key={item.id} className="help-center-topic-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))
          ) : (
            <p className="help-center-empty">No topics match “{query.trim()}”.</p>
          )}
        </div>
      </section>

      <section className="help-center-support" aria-labelledby="help-support-title">
        <div className="help-center-section-head">
          <h2 id="help-support-title">Need a next step?</h2>
          <p>Pick a path — privacy details, product tour, or a free account.</p>
        </div>
        <div className="help-center-support-grid">
          <Link className="help-center-support-card" to="/privacy">
            <span className="help-center-support-icon" aria-hidden>
              <Lock size={20} />
            </span>
            <div>
              <h3>Privacy</h3>
              <p>How processing, tokens, and retention work.</p>
            </div>
          </Link>
          <Link className="help-center-support-card" to="/features">
            <span className="help-center-support-icon" aria-hidden>
              <Mail size={20} />
            </span>
            <div>
              <h3>Browse features</h3>
              <p>See what unlocks after login and verify.</p>
            </div>
          </Link>
          <Link className="help-center-support-card" to="/register">
            <span className="help-center-support-icon" aria-hidden>
              <MessageCircle size={20} />
            </span>
            <div>
              <h3>Create account</h3>
              <p>Start free — soft verification, no university SSO.</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
