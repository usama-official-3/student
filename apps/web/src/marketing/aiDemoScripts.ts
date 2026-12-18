/**
 * Static sample scripts for the marketing AI preview.
 * These never call Gemini or any live AI provider — illustration only.
 */

export type CoachScenario = {
  id: string;
  label: string;
  question: string;
  answer: string;
  followUps: string[];
};

export type QuizItem = {
  topic: string;
  stem: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
};

export type PlannerDemo = {
  exam: string;
  priorities: string[];
  schedule: { day: string; blocks: string[] }[];
};

export const COACH_SCENARIOS: CoachScenario[] = [
  {
    id: 'attendance',
    label: 'Attendance risk',
    question: 'CS101 attendance is near 75%. What should I do this week?',
    answer:
      'Protect CS101 first: log today’s session, skip low-value bunks, and schedule two short make-up review blocks. Your bunk budget is computed from your logs — I only phrase the next step.',
    followUps: ['How do I raise attendance fast?', 'Should I drop another elective hour?'],
  },
  {
    id: 'gpa',
    label: 'GPA path',
    question: 'I need roughly 82% on the final. How should I plan?',
    answer:
      'Run the GPA simulator with your current assessments, then pack three high-priority planner sessions on weak topics from your notes. Keep attendance stable so eligibility is not the surprise variable.',
    followUps: ['Which topics should I quiz first?', 'Can you outline a 5-day final plan?'],
  },
  {
    id: 'notes-quiz',
    label: 'Weak topics',
    question: 'My quiz results say recursion is weak. What’s next?',
    answer:
      'Open that lecture note, generate a short practice quiz when verified, review explanations, then pin a board diagram. Add a 40-minute planner block labeled “recursion drills.”',
    followUps: ['Give me a recursion warm-up checklist', 'How do topic tags feed the planner?'],
  },
];

export const PLANNER_DEMO: PlannerDemo = {
  exam: 'Data Structures midterm · in 6 days (sample)',
  priorities: ['Exam prep', 'Weak topics', 'Assignment buffer'],
  schedule: [
    { day: 'Mon', blocks: ['Recursion drills · 40m', 'Notes review · 25m'] },
    { day: 'Wed', blocks: ['Practice quiz · 30m', 'Board diagrams · 20m'] },
    { day: 'Fri', blocks: ['Timed mixed set · 45m', 'Attendance catch-up log'] },
    { day: 'Sun', blocks: ['Light revise · 30m', 'Sleep-first buffer'] },
  ],
};

export const QUIZ_ITEMS: QuizItem[] = [
  {
    topic: 'Recursion',
    stem: 'What must a correct recursive function include?',
    options: [
      'Only a recursive call',
      'A base case and a recursive case that moves toward it',
      'A global counter',
      'An infinite loop with a break',
    ],
    correctIndex: 1,
    explanation:
      'Without a base case that is eventually reached, recursion never terminates. Sample item — not live AI.',
  },
  {
    topic: 'Big-O',
    stem: 'Binary search on a sorted array is typically…',
    options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(1) always'],
    correctIndex: 2,
    explanation: 'Each step halves the search space, giving logarithmic time on sorted input.',
  },
  {
    topic: 'Hash tables',
    stem: 'Average-case lookup in a well-sized hash table is…',
    options: ['O(n²)', 'O(log n)', 'O(n)', 'O(1)'],
    correctIndex: 3,
    explanation: 'With a good hash and load factor, expected lookup is constant time.',
  },
];
