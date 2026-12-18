import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../src');
const files = [
  'pages/ExamsPage.tsx',
  'pages/AssignmentsPage.tsx',
  'pages/CourseDetailPage.tsx',
  'pages/SimulatorPage.tsx',
  'pages/GpaPage.tsx',
  'pages/CourseFormPage.tsx',
  'components/CourseAttendancePanel.tsx',
  'components/CourseAssessmentsPanel.tsx',
];

for (const rel of files) {
  const path = join(root, rel);
  let src = readFileSync(path, 'utf8');
  if (!src.includes('<select')) continue;

  src = src.replace(/<select(\s[^>]*?)className="input"([^>]*)>/g, '<Select$1$2>');
  src = src.replace(/<\/select>/g, '</Select>');

  if (!src.includes('Select')) {
    // no-op
  } else if (/import\s*\{([^}]+)\}\s*from\s*['\"]\.\.\/components\/ui['\"]/.test(src)) {
    src = src.replace(
      /import\s*\{([^}]+)\}\s*from\s*['\"](\.\.\/components\/ui)['\"]/,
      (full, names, from) => {
        if (names.includes('Select')) return full;
        return `import {${names.replace(/\s+$/, '')}, Select } from '${from}'`;
      },
    );
  } else if (/import\s*\{([^}]+)\}\s*from\s*['\"]\.\/ui['\"]/.test(src)) {
    src = src.replace(/import\s*\{([^}]+)\}\s*from\s*['\"](\.\/ui)['\"]/, (full, names, from) => {
      if (names.includes('Select')) return full;
      return `import {${names.replace(/\s+$/, '')}, Select } from '${from}'`;
    });
  } else {
    // insert near other ui imports or after react import
    src = src.replace(
      /(import .+\n)/,
      `$1import { Select } from '${rel.startsWith('components/') ? './ui' : '../components/ui'}';\n`,
    );
  }

  writeFileSync(path, src);
  console.log('updated', rel);
}
