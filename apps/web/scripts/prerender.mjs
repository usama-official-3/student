/**
 * D5 Option B — Vite build-time prerender for public marketing/legal routes.
 * Injects crawlable HTML + meta into dist/{path}/index.html after `vite build`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, '..');
const distRoot = join(webRoot, 'dist');
const siteOrigin = (process.env.VITE_PUBLIC_SITE_URL ?? 'https://studentos.app').replace(/\/$/, '');
const brand = 'STUDENTOS';

/** Mirrors apps/web/src/content/publicPages.ts — keep paths/titles in sync. */
const pages = [
  {
    path: '/',
    title: 'STUDENTOS — Academic OS for students',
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
</section>`,
  },
  {
    path: '/features',
    title: 'Features — STUDENTOS',
    description:
      'Distinctive STUDENTOS capabilities for academic management and adaptive learning.',
    bodyHtml: `
<section class="section-stack">
  <div class="section-intro">
    <h1>Features</h1>
    <p class="muted">${brand} combines deterministic academic tools with optional AI assistance — so insights stay grounded in your data.</p>
  </div>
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
</section>`,
  },
  {
    path: '/how-it-works',
    title: 'How it works — STUDENTOS',
    description: 'Setup, track, practice, and plan with STUDENTOS in four clear steps.',
    bodyHtml: `
<section class="section-stack">
  <div class="section-intro">
    <h1>How it works</h1>
    <p class="muted">Four steps from empty workspace to an actionable academic week.</p>
  </div>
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
</section>`,
  },
  {
    path: '/privacy',
    title: 'Privacy — STUDENTOS',
    description: 'How STUDENTOS handles account data, academic records, email, and AI processing.',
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
    title: 'Terms — STUDENTOS',
    description:
      'Acceptable use of STUDENTOS. No guarantees about grades, admissions, or academic outcomes.',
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
    title: 'Help & FAQ — STUDENTOS',
    description:
      'Common questions about STUDENTOS accounts, verification, GPA, attendance, and AI features.',
    bodyHtml: `
<section class="panel">
  <h1>Help &amp; FAQ</h1>
  <h2>Do I need to verify email immediately?</h2>
  <p>No. Soft verification lets you use core academic features first. AI quiz generation, AI recommendations, and study chat require a verified email.</p>
  <h2>Why is my GPA blank?</h2>
  <p>Eligible assessments and credits are required. Check your grade scale and that scores are entered.</p>
  <h2>What if AI is down?</h2>
  <p>Notes, planner, GPA, and attendance keep working. Recommendations fall back to deterministic suggestions from your facts.</p>
  <h2>Where is study chat?</h2>
  <p>Inside the app, open the chat button in the lower-right corner after you verify your email.</p>
  <h2>Is my data sold?</h2>
  <p>No monetization in v1. See Privacy for processing details.</p>
  <p><a href="/privacy">Privacy policy</a> · <a href="/terms">Terms</a></p>
</section>`,
  },
];

function shellHtml(page, template) {
  const canonical = `${siteOrigin}${page.path === '/' ? '/' : page.path}`;
  const metaBlock = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeAttr(page.description)}" />`,
    `<meta name="robots" content="index,follow" />`,
    `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
    `<meta property="og:title" content="${escapeAttr(page.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(page.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join('\n    ');

  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/i, '');
  html = html.replace(
    /<meta\s+name="description"[^>]*>/i,
    '',
  );
  html = html.replace('</head>', `    ${metaBlock}\n  </head>`);

  const prerendered = `
<div id="root">
  <div class="marketing-shell">
    <header class="marketing-topbar">
      <a class="brand-mark" href="/">STUDENTOS</a>
      <nav class="marketing-nav" aria-label="Primary">
        <a href="/">Home</a>
        <a href="/features">Features</a>
        <a href="/how-it-works">How it works</a>
        <a href="/help">Help</a>
        <a href="/login">Login</a>
        <a href="/register">Register</a>
      </nav>
    </header>
    <main class="marketing-main">
      <div class="public-content">${page.bodyHtml}
      </div>
    </main>
    <footer class="marketing-footer">
      <p>Free for students. <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
    </footer>
  </div>
</div>`;

  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Expected empty #root in Vite index.html template');
  }
  return html.replace('<div id="root"></div>', prerendered);
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function outFileFor(path) {
  if (path === '/') return join(distRoot, 'index.html');
  return join(distRoot, path.replace(/^\//, ''), 'index.html');
}

async function writeSitemap() {
  const urls = pages
    .map(
      (p) => `  <url><loc>${siteOrigin}${p.path === '/' ? '/' : p.path}</loc><changefreq>weekly</changefreq></url>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  await writeFile(join(distRoot, 'sitemap.xml'), xml, 'utf8');
}

async function main() {
  const template = await readFile(join(distRoot, 'index.html'), 'utf8');
  for (const page of pages) {
    const out = outFileFor(page.path);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, shellHtml(page, template), 'utf8');
    console.log(`prerendered ${page.path} -> ${out}`);
  }
  await writeSitemap();
  console.log('wrote sitemap.xml');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
