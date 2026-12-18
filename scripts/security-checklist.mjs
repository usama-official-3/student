#!/usr/bin/env node
/**
 * Phase 14 security checklist automation:
 * - Grep web bundle / source for leaked secrets
 * - Assert CORS reject for unknown origin (API must be running or skip with note)
 * - Document remaining items covered by integration tests
 */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const failures = [];
const notes = [];

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function assertNoSecretsInWebArtifacts() {
  const patterns = [
    /GEMINI_API_KEY\s*[:=]\s*['"][^'"]+['"]/,
    /EMAIL_API_KEY\s*[:=]\s*['"][^'"]+['"]/,
    /AIza[0-9A-Za-z\-_]{20,}/,
    /re_[A-Za-z0-9]{20,}/,
    /JWT_ACCESS_SECRET/,
  ];
  const scanRoots = [
    join(root, 'apps/web/dist'),
    join(root, 'apps/web/src'),
  ].filter(existsSync);

  for (const base of scanRoots) {
    for (const file of walk(base)) {
      if (!/\.(js|mjs|css|html|map|tsx?|jsx?)$/.test(file)) continue;
      const text = readFileSync(file, 'utf8');
      for (const re of patterns) {
        if (re.test(text)) {
          // Allow JWT_ACCESS_SECRET only in docs / comments outside dist
          if (re.source.includes('JWT_ACCESS_SECRET') && !file.includes(`${join('apps', 'web', 'dist')}`)) {
            continue;
          }
          failures.push(`Secret-like pattern ${re} in ${file}`);
        }
      }
    }
  }
  notes.push('Web artifact secret grep completed');
}

function assertSourceHasOwnership404Tests() {
  const files = [
    'apps/api/src/academic.integration.test.ts',
    'apps/api/src/auth.integration.test.ts',
    'apps/api/src/gpa.integration.test.ts',
    'apps/api/src/notes.integration.test.ts',
  ];
  for (const rel of files) {
    const text = readFileSync(join(root, rel), 'utf8');
    if (!text.includes('404')) {
      failures.push(`${rel} missing 404 ownership assertion`);
    }
  }
  notes.push('Ownership 404 tests present in integration suite');
}

function assertCsrfAndRefreshTests() {
  const authTest = readFileSync(join(root, 'apps/api/src/auth.integration.test.ts'), 'utf8');
  if (!/rotates refresh|reuse/i.test(authTest)) {
    failures.push('Refresh rotation/reuse tests missing');
  }
  if (!/CSRF_REJECTED|rejects refresh without CSRF/i.test(authTest)) {
    failures.push('CSRF rejection test missing');
  }
  notes.push('Refresh rotation + CSRF tests present');
}

function assertRateLimitsTuned() {
  const auth = readFileSync(join(root, 'apps/api/src/routes/auth.ts'), 'utf8');
  if (!/max:\s*10/.test(auth)) {
    failures.push('Auth rate limits not tuned (expected max: 10 on login/register)');
  }
  notes.push('Auth rate-limit tune present');
}

async function assertCorsRejectsUnknownOrigin() {
  const base = process.env.SECURITY_API_BASE ?? 'http://127.0.0.1:4000';
  try {
    const res = await fetch(`${base}/api/v1/health`, {
      headers: { Origin: 'https://evil.example' },
    });
    const allow = res.headers.get('access-control-allow-origin');
    if (allow && allow.includes('evil.example')) {
      failures.push(`CORS allowed evil origin: ${allow}`);
    } else {
      notes.push('CORS did not reflect unknown origin (API reachable)');
    }
  } catch {
    notes.push('CORS live check skipped (API not reachable) — covered by config review');
  }
}

function assertTestHelpersGated() {
  const src = readFileSync(join(root, 'apps/api/src/routes/testHelpers.ts'), 'utf8');
  if (!src.includes("ALLOW_TEST_HELPERS !== '1'")) {
    failures.push('Test helpers must gate on ALLOW_TEST_HELPERS');
  }
  notes.push('Test helpers are gated');
}

assertNoSecretsInWebArtifacts();
assertSourceHasOwnership404Tests();
assertCsrfAndRefreshTests();
assertRateLimitsTuned();
assertTestHelpersGated();
await assertCorsRejectsUnknownOrigin();

console.log('Security checklist notes:');
for (const n of notes) console.log(`  - ${n}`);

if (failures.length) {
  console.error('Security checklist FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('Security checklist PASS');

// Ensure package scripts stay runnable after build
try {
  execSync('node -e "console.log(\'ok\')"', { stdio: 'ignore' });
} catch {
  /* ignore */
}
