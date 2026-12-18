import { APP_NAME } from '@studentos/shared';

export type PublicPageContent = {
  path: string;
  title: string;
  description: string;
  robots?: string;
  /** Crawlable body HTML (no React). Injected at prerender; mirrored in React pages. */
  bodyHtml: string;
};

const brand = APP_NAME;

/** Additive motion for appended public sections only — scoped new classes; does not alter existing rules. */
const mktMotionStyle = `
<style data-mkt-public-motion>
.mkt-add .coach-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem 0.85rem;
  margin: 0;
  max-width: 46rem;
  color: var(--muted-foreground);
  font-size: 0.98rem;
  line-height: 1.45;
}
.mkt-add .typing-dots {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  flex-shrink: 0;
}
.mkt-add .typing-dots span {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--primary) 70%, var(--muted-foreground));
  animation: mkt-dot 1s ease-in-out infinite;
}
.mkt-add .typing-dots span:nth-child(2) { animation-delay: 0.15s; }
.mkt-add .typing-dots span:nth-child(3) { animation-delay: 0.3s; }
@keyframes mkt-dot {
  0%, 80%, 100% { opacity: 0.35; transform: translateY(0); }
  40% { opacity: 1; transform: translateY(-3px); }
}
.mkt-add .mkt-animate {
  animation: mkt-rise 0.5s ease-out both;
}
.mkt-add .marketing-grid .mkt-animate:nth-child(1),
.mkt-add .steps-grid .mkt-animate:nth-child(1) { animation-delay: 0.04s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(2),
.mkt-add .steps-grid .mkt-animate:nth-child(2) { animation-delay: 0.1s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(3),
.mkt-add .steps-grid .mkt-animate:nth-child(3) { animation-delay: 0.16s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(4),
.mkt-add .steps-grid .mkt-animate:nth-child(4) { animation-delay: 0.22s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(5) { animation-delay: 0.28s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(6) { animation-delay: 0.34s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(7) { animation-delay: 0.4s; }
.mkt-add .marketing-grid .mkt-animate:nth-child(8) { animation-delay: 0.46s; }
@keyframes mkt-rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
.mkt-add.cta-band--pulse,
.cta-band.cta-band--pulse.mkt-add {
  animation: mkt-pulse 3.2s ease-in-out infinite;
}
@keyframes mkt-pulse {
  0%, 100% { box-shadow: var(--shadow-1); }
  50% {
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary) 28%, var(--border)),
      0 10px 28px color-mix(in srgb, var(--primary) 14%, transparent);
  }
}
.mkt-add .mkt-cta-actions { margin-top: 1rem; }
.mkt-add .help-cards-grid {
  display: grid;
  gap: var(--space-3);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  margin-top: var(--space-3);
  align-items: stretch;
}
@media (max-width: 640px) {
  .mkt-add .help-cards-grid {
    grid-template-columns: 1fr;
  }
}
.mkt-add .help-cards-grid .feature-card.mkt-animate {
  min-height: 0;
  height: 100%;
}
.mkt-add .help-expand,
.help-expand.mkt-add {
  margin: 0.65rem 0 0;
  color: var(--muted-foreground);
}
@media (prefers-reduced-motion: reduce) {
  .mkt-add .typing-dots span,
  .mkt-add .mkt-animate,
  .mkt-add.cta-band--pulse,
  .cta-band.cta-band--pulse.mkt-add {
    animation: none !important;
  }
}
</style>
`;

export const PUBLIC_PAGE_PATHS = [
  '/',
  '/features',
  '/how-it-works',
  '/privacy',
  '/terms',
  '/help',
] as const;

export const publicPages: PublicPageContent[] = [
  {
    path: '/',
    title: `${brand} — Academic OS for students`,
    description:
      'Organize courses, grades, attendance, and adaptive study plans in one free student-owned platform.',
    bodyHtml: `
<section class="hero-plane" aria-label="Hero">
  <p class="brand-hero">${brand}</p>
  <h1>Your academic life, organized.</h1>
  <p class="lede">A free, university-agnostic platform for grades, attendance risk, quizzes, and study planning — built for clarity, not clutter.</p>
  <div class="hero-actions">
    <a class="btn btn-primary" href="/register">Get started</a>
    <a class="btn btn-ghost" href="/features">View features</a>
  </div>
</section>

<section class="section-stack" aria-labelledby="home-clarity">
  <div class="section-intro">
    <h2 id="home-clarity">Academic clarity first</h2>
    <p class="muted">GPA and attendance stay deterministic and server-truth. Optional AI helps you study — it never invents your numbers.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card">
      <div class="feature-icon" aria-hidden="true">01</div>
      <h3>Courses &amp; grades</h3>
      <p>Semesters, credits, assessments, and weighted scores in one academic timeline.</p>
    </article>
    <article class="feature-card">
      <div class="feature-icon" aria-hidden="true">02</div>
      <h3>Attendance risk</h3>
      <p>See percentages, bunk budget, and which courses need attention before it is too late.</p>
    </article>
    <article class="feature-card">
      <div class="feature-icon" aria-hidden="true">03</div>
      <h3>Notes → quizzes</h3>
      <p>Capture lectures, generate practice questions when verified, and track weak topics.</p>
    </article>
    <article class="feature-card">
      <div class="feature-icon" aria-hidden="true">04</div>
      <h3>Planner &amp; coach</h3>
      <p>Pack your week deterministically, then ask the study coach for focused help.</p>
    </article>
  </div>
</section>

<section class="section-stack" aria-labelledby="home-flow">
  <div class="section-intro">
    <h2 id="home-flow">From setup to exam week</h2>
    <p class="muted">A short path from empty account to a living academic dashboard.</p>
  </div>
  <div class="steps-grid">
    <article class="step-card">
      <h3>Create a semester</h3>
      <p>Name dates, activate it, and keep every course under one period.</p>
    </article>
    <article class="step-card">
      <h3>Add courses &amp; grades</h3>
      <p>Codes, credits, and assessments feed GPA without spreadsheet chaos.</p>
    </article>
    <article class="step-card">
      <h3>Track attendance</h3>
      <p>Log sessions or totals; risk views highlight courses under your threshold.</p>
    </article>
    <article class="step-card">
      <h3>Practice &amp; plan</h3>
      <p>Notes, quizzes, planner sessions, and optional AI recommendations.</p>
    </article>
  </div>
</section>

<section class="cta-band" aria-labelledby="home-cta">
  <h2 id="home-cta">Ready when you are</h2>
  <p>Register free, start with soft email verification, and unlock AI features after you verify. Your data stays yours.</p>
  <div class="hero-actions">
    <a class="btn btn-primary" href="/register">Create free account</a>
    <a class="btn btn-ghost" href="/how-it-works">See how it works</a>
  </div>
</section>

${mktMotionStyle}
<section class="section-stack mkt-add" aria-labelledby="home-coach-add">
  <p class="coach-line" role="status">
    <span class="typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>
    Study coach preview: after signup your dashboard shows GPA, attendance risks, deadlines, notes, boards, and PDF tools from what you enter — never invented numbers.
  </p>
</section>

<section class="section-stack mkt-add" aria-labelledby="home-who">
  <div class="section-intro">
    <h2 id="home-who">Who ${brand} is for</h2>
    <p class="muted">Built for students who want one free academic OS after login: dashboard, courses, grades, attendance, notes, study boards, PDF tools, and optional AI — without university SSO.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card mkt-animate">
      <h3>Undergrads juggling many courses</h3>
      <p>See GPA, attendance risk, assignments, and exams in one overview instead of hopping between LMS tabs.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Learners who want practice, not guesswork</h3>
      <p>Turn lecture notes into quizzes, follow topic mastery, and get AI recommendations grounded in your risks and weak topics.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Anyone who lives in PDFs &amp; whiteboards</h3>
      <p>Free on-device PDF tools plus infinite study boards for diagrams — without a paid conversion API.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Privacy-minded students</h3>
      <p>Soft verification unlocks core tracking first; AI waits until you confirm email. No paywall for personal student use in v1.</p>
    </article>
  </div>
</section>

<section class="section-stack mkt-add" aria-labelledby="home-recs">
  <div class="section-intro">
    <h2 id="home-recs">AI recommendation-style nudges after login</h2>
    <p class="muted">Illustrative examples of cards you can unlock once your account has real courses, grades, attendance, and notes.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card mkt-animate">
      <h3>Focus attendance on CS101</h3>
      <p>“Your bunk budget on CS101 is thin against the 75% threshold. Log today’s session and plan two make-up hours.”</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Quiz weak topics from Week 4 notes</h3>
      <p>“Topic mastery dipped on recursion. Open Notes → generate a short quiz, then schedule a planner block.”</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>What-if before the midterm</h3>
      <p>“Run the GPA simulator with a B+ on Midterm 2 to see semester impact before you commit study time.”</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>PDF + board for exam week</h3>
      <p>“Split the syllabus PDF, annotate must-know pages, and pin diagrams on a study board for that course.”</p>
    </article>
  </div>
</section>

<section class="section-stack mkt-add" aria-labelledby="home-free">
  <div class="section-intro">
    <h2 id="home-free">Why free — no paywall for core student tools</h2>
    <p class="muted">${brand} is free for personal student use. Core academic tracking works without AI. Soft email verification lets you start immediately; verify later for quiz generation, AI recommendations, and study coach chat.</p>
  </div>
</section>

<section class="cta-band cta-band--pulse mkt-add" aria-labelledby="home-cta-add">
  <h2 id="home-cta-add">Make the dashboard yours</h2>
  <p>Create a free account, add a semester and a course, then explore grades, attendance, notes, boards, and PDF tools. Unlock AI after you verify — your data stays yours.</p>
  <div class="hero-actions">
    <a class="btn btn-primary" href="/register">Create free account</a>
    <a class="btn btn-ghost" href="/features">Explore features</a>
  </div>
</section>`,
  },
  {
    path: '/features',
    title: `Features — ${brand}`,
    description: `Distinctive ${brand} capabilities for academic management and adaptive learning.`,
    bodyHtml: `
<section class="section-stack">
  <div class="marketing-grid">
    <article class="feature-card">
      <h3>AI recommendations</h3>
      <p>Suggestions from computed GPA, attendance, deadlines, and quiz topics. Numbers stay server-truth.</p>
    </article>
    <article class="feature-card">
      <h3>Adaptive study planner</h3>
      <p>Deterministic ranking packs exam prep, assignments, and weak topics into your available minutes.</p>
    </article>
    <article class="feature-card">
      <h3>Lecture → quiz cycle</h3>
      <p>Capture notes, generate practice questions when verified, and review topic mastery over time.</p>
    </article>
    <article class="feature-card">
      <h3>Attendance risk</h3>
      <p>Percentages, bunk budget, and next-step guidance against the threshold you set.</p>
    </article>
    <article class="feature-card">
      <h3>GPA &amp; simulator</h3>
      <p>Semester GPA, cumulative CGPA, and what-if scenarios before you commit to a grade plan.</p>
    </article>
    <article class="feature-card">
      <h3>Study coach chat</h3>
      <p>Ask for study strategies and concept help inside the app. Verified email required; grades stay authoritative.</p>
    </article>
  </div>
  <div class="cta-band">
    <h2>See it in your own data</h2>
    <p>Start with a semester and a course — the dashboard fills from what you enter, never from demos.</p>
    <a class="btn btn-primary" href="/register">Get started</a>
  </div>
</section>

${mktMotionStyle}
<section class="section-stack mkt-add" aria-labelledby="feat-coach-add">
  <p class="coach-line" role="status">
    <span class="typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>
    After register you also get Overview, Semesters, Courses, Grades, Attendance, Notes, Boards, PDF tools, Planner, Recs, Themes, and Notifications.
  </p>
</section>

<section class="section-stack mkt-add" aria-labelledby="feat-more">
  <div class="section-intro">
    <h2 id="feat-more">More of what logged-in students use</h2>
    <p class="muted">Additional capabilities that sit alongside the features above — matching the real app shell after login.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card mkt-animate">
      <h3>Dashboard overview</h3>
      <p>Action overview from your real academic data: GPA signals, attendance risks, upcoming deadlines, and shortcuts into courses, notes, boards, and PDF tools.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Study boards</h3>
      <p>Infinite boards for sketches, shapes, and exam diagrams — a visual workspace beside notes and courses.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>PDF toolkit</h3>
      <p>Merge, split, reorder, annotate, convert pages to images, and extract images — free, on-device in the browser.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Assignments &amp; exams calendar</h3>
      <p>Track assignments and exams alongside a calendar view so deadlines stay next to grades and attendance.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Topic mastery</h3>
      <p>See which topics you are strong or weak on from quiz history so revision time goes where it matters.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Theme customizer</h3>
      <p>Tune the look of your workspace for long study sessions, with reduced-motion respect built in.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Notifications</h3>
      <p>Stay aware of academic signals and activity without leaving the shell.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Semesters &amp; courses timeline</h3>
      <p>Organize by semester, attach credits and weighted assessments, and keep scores where GPA can trust them.</p>
    </article>
  </div>
</section>

<section class="section-stack mkt-add" aria-labelledby="feat-ai-vs">
  <div class="section-intro">
    <h2 id="feat-ai-vs">Deterministic academic truth vs optional AI</h2>
    <p class="muted">GPA, attendance percentages, bunk budgets, and planner packing are computed from your records. AI may generate quizzes, phrase recommendations, and chat about study strategy — it must not invent grades or deadlines as facts.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card mkt-animate">
      <h3>Always available without AI</h3>
      <p>Dashboard, semesters, courses, grades, GPA, simulator, attendance, assignments, exams, calendar, notes, boards, PDF tools, planner, theme, and security.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Unlocked after email verify</h3>
      <p>AI quiz generation from notes, AI recommendation phrasing, and study coach chat — still validated against your stored facts.</p>
    </article>
  </div>
</section>

<section class="section-stack mkt-add" aria-labelledby="feat-recs">
  <div class="section-intro">
    <h2 id="feat-recs">Sample recommendations that invite you to register</h2>
    <p class="muted">The kinds of actionable cards students see once data exists — register free to fill them with your courses.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card mkt-animate">
      <h3>Priority: attendance</h3>
      <p>“Two courses are near your threshold. Open Attendance, log today’s sessions, then add a planner block labeled make-up.”</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Priority: exam prep</h3>
      <p>“Exam in 6 days. Generate a quiz from your latest note, then split the revision PDF and annotate must-know pages.”</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Priority: GPA path</h3>
      <p>“Simulator shows you need ~82% on the final. Protect attendance and schedule three high-priority planner sessions.”</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>Priority: topic mastery</h3>
      <p>“Weak on linked lists. Revisit Topics, take a short quiz, and pin a board diagram before the lab.”</p>
    </article>
  </div>
  <div class="cta-band cta-band--pulse mkt-add">
    <h2>Bring your own semester</h2>
    <p>Boards, PDF tools, and AI wait in the same free account as grades and attendance.</p>
    <a class="btn btn-primary" href="/register">Get started free</a>
  </div>
</section>`,
  },
  {
    path: '/how-it-works',
    title: `How it works — ${brand}`,
    description: `Setup, track, practice, and plan with ${brand} in four clear steps.`,
    bodyHtml: `
<section class="section-stack">
  <div class="steps-grid">
    <article class="step-card">
      <h3>Setup</h3>
      <p>Create a semester and courses. Soft email verification lets you start immediately.</p>
    </article>
    <article class="step-card">
      <h3>Track</h3>
      <p>Log grades, attendance, assignments, and exams. GPA and risk stay deterministic.</p>
    </article>
    <article class="step-card">
      <h3>Practice</h3>
      <p>Add lecture notes, generate quizzes when verified, review weak topics.</p>
    </article>
    <article class="step-card">
      <h3>Plan</h3>
      <p>Generate a weekly study plan and optional AI recommendations from your facts.</p>
    </article>
  </div>
  <div class="cta-band">
    <h2>Create your account</h2>
    <p>Free for personal student use. No university SSO required.</p>
    <a class="btn btn-primary" href="/register">Create your account</a>
  </div>
</section>

${mktMotionStyle}
<section class="section-stack mkt-add" aria-labelledby="hiw-coach-add">
  <p class="coach-line" role="status">
    <span class="typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>
    Tip: soft verification unlocks dashboard, courses, grades, attendance, notes, boards, and PDF tools first; verify email when you want AI quizzes, recommendations, and study chat.
  </p>
</section>

<section class="section-stack mkt-add" aria-labelledby="hiw-expand">
  <div class="section-intro">
    <h2 id="hiw-expand">The same four steps — with more detail</h2>
    <p class="muted">Expanded bullets that mirror what you actually open after login, without changing the steps above.</p>
  </div>
  <div class="steps-grid">
    <article class="step-card mkt-animate">
      <h3>Setup in depth</h3>
      <p>Register free, land on Overview, create a semester with dates, add courses with codes and credits. No university SSO.</p>
      <ul class="feature-list">
        <li>Create account → open dashboard</li>
        <li>Activate a semester period</li>
        <li>Add courses under that semester</li>
        <li>Pick theme preferences anytime</li>
      </ul>
    </article>
    <article class="step-card mkt-animate">
      <h3>Track in depth</h3>
      <p>Log grades and assessments, attendance sessions or totals, assignments, and exams. GPA, CGPA, risk, and calendar stay deterministic.</p>
      <ul class="feature-list">
        <li>Weighted assessments → GPA &amp; simulator</li>
        <li>Attendance % and bunk budget</li>
        <li>Assignments &amp; exams on calendar</li>
        <li>Risks surface under-threshold courses</li>
      </ul>
    </article>
    <article class="step-card mkt-animate">
      <h3>Practice in depth</h3>
      <p>Capture lecture notes, generate quizzes when verified, review topic mastery, sketch on study boards, and use free in-browser PDF tools.</p>
      <ul class="feature-list">
        <li>Notes → quiz cycle (verified)</li>
        <li>Topic mastery from quiz results</li>
        <li>Study boards for diagrams</li>
        <li>PDF toolkit without paid APIs</li>
      </ul>
    </article>
    <article class="step-card mkt-animate">
      <h3>Plan in depth</h3>
      <p>Generate a weekly study plan from deadlines and weak topics, then optionally request AI recommendations and open study coach chat.</p>
      <ul class="feature-list">
        <li>Deterministic planner packing</li>
        <li>AI recommendation cards (verified)</li>
        <li>Study coach in the lower-right</li>
        <li>Notifications keep signals visible</li>
      </ul>
    </article>
  </div>
</section>

<section class="section-stack mkt-add" aria-labelledby="hiw-first10">
  <div class="section-intro">
    <h2 id="hiw-first10">First ten minutes after you register</h2>
    <p class="muted">A confident path that makes the product feel real immediately.</p>
  </div>
  <div class="marketing-grid">
    <article class="feature-card mkt-animate">
      <h3>1. Semester + one course</h3>
      <p>Name the term, add a course code and credits — your dashboard stops feeling empty.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>2. One grade &amp; attendance log</h3>
      <p>Enter an assessment score and today’s attendance so GPA and risk widgets wake up.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>3. Note, board, or PDF</h3>
      <p>Paste a lecture note, sketch a board, or try a free PDF tool — study surfaces beyond grades.</p>
    </article>
    <article class="feature-card mkt-animate">
      <h3>4. Verify when ready for AI</h3>
      <p>Confirm email to unlock quizzes from notes, recommendation phrasing, and the study coach.</p>
    </article>
  </div>
  <div class="cta-band cta-band--pulse mkt-add">
    <h2>Start the path</h2>
    <p>Free for personal student use. Open the dashboard and make it yours.</p>
    <a class="btn btn-primary" href="/register">Create your account</a>
  </div>
</section>`,
  },
  {
    path: '/privacy',
    title: `Privacy — ${brand}`,
    description: `How ${brand} handles account data, academic records, email, and AI processing.`,
    bodyHtml: `
<section class="panel">
  <h1>Privacy</h1>
  <p>We collect account credentials (hashed passwords), academic records you enter, theme preferences, and optional AI-generation logs.</p>
  <h2>AI processing</h2>
  <p>When you request quiz generation, recommendations, or study chat, relevant content or messages may be sent to a configured AI provider (for example Gemini). Do not paste secrets into notes or chat. Core features work when AI is unavailable.</p>
  <h2>Email</h2>
  <p>Verification and password-reset messages are sent via the configured email provider. Tokens are single-use and expire.</p>
  <h2>Retention</h2>
  <p>You can export or soft-delete your account from Security after email verification.</p>
  <h2>Cookies</h2>
  <p>HttpOnly refresh cookies authenticate sessions. CSRF tokens protect cookie endpoints.</p>
</section>`,
  },
  {
    path: '/terms',
    title: `Terms — ${brand}`,
    description: `Acceptable use of ${brand}. No guarantees about grades, admissions, or academic outcomes.`,
    bodyHtml: `
<section class="panel">
  <h1>Terms of use</h1>
  <p>${brand} is provided free for personal student use. You are responsible for the accuracy of data you enter.</p>
  <h2>No academic guarantees</h2>
  <p>GPA, attendance insights, quizzes, plans, recommendations, and study chat are tools — not advice, grades, or institutional records. Institutions may use different scales and policies.</p>
  <h2>Acceptable use</h2>
  <p>Do not abuse AI endpoints, attempt unauthorized access, or use the service to harass others. We may rate-limit or suspend abusive accounts.</p>
  <h2>Availability</h2>
  <p>The service is provided as-is. Hosting, email, and AI providers may experience outages.</p>
</section>`,
  },
  {
    path: '/help',
    title: `Help & FAQ — ${brand}`,
    description: `Get answers about ${brand} verification, GPA, attendance, AI, boards, and PDF tools.`,
    bodyHtml: `
<section aria-label="Help">
  <h1>We're here to help</h1>
  <p>Search common questions or browse topics — short answers for real student workflows.</p>
</section>
<section aria-labelledby="help-kb-title">
  <h2 id="help-kb-title">Knowledge base</h2>
  <p>Get answers fast through short, self-serve topic cards.</p>
  <ul>
    <li><strong>Getting started</strong> — Register, add a semester and course, then log a grade and attendance.</li>
    <li><strong>Grades &amp; attendance</strong> — Credits, weighted assessments, GPA, bunk budget, and risk signals.</li>
    <li><strong>Notes &amp; quizzes</strong> — Capture lectures, then practice after you verify email.</li>
    <li><strong>Study boards</strong> — Sketch diagrams and exam maps beside your courses.</li>
    <li><strong>Free PDF tools</strong> — Merge, split, annotate, and extract on-device.</li>
    <li><strong>Privacy &amp; security</strong> — Tokens, AI processing, export, and soft-delete.</li>
  </ul>
</section>
<section aria-labelledby="help-topics-title">
  <h2 id="help-topics-title">Trending topics</h2>
  <ul>
    <li><strong>Email verification</strong> — Soft verification first; AI unlocks after confirm.</li>
    <li><strong>Blank GPA</strong> — Needs credits and a scored weighted assessment.</li>
    <li><strong>Attendance risk</strong> — Percentages and bunk budget from your logs.</li>
    <li><strong>When AI is offline</strong> — Core academic tools keep working.</li>
    <li><strong>Study coach chat</strong> — Lower-right after verify; never rewrites grades.</li>
    <li><strong>Data &amp; privacy</strong> — No monetization in v1. See <a href="/privacy">Privacy</a>.</li>
  </ul>
</section>
<section>
  <h2>Need a next step?</h2>
  <p><a href="/privacy">Privacy</a> · <a href="/features">Browse features</a> · <a href="/register">Create account</a></p>
</section>`,
  },
];

export function getPublicPage(path: string): PublicPageContent | undefined {
  return publicPages.find((p) => p.path === path);
}
