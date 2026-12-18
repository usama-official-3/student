import { describe, expect, it } from 'vitest';
import { computeCgpa, computeSemesterGpa, simulateGpa } from './compute.js';
import { roundHalfUp } from './rounding.js';
import { pointsFromPercent, resolveCourseGrade } from './resolve.js';
import {
  DEFAULT_GPA_POLICY,
  DEFAULT_GRADE_SCALE,
  type CourseGradeInput,
} from './types.js';

function course(
  partial: Partial<CourseGradeInput> & Pick<CourseGradeInput, 'id' | 'code' | 'credits' | 'semesterId'>,
): CourseGradeInput {
  return {
    status: 'active',
    assessments: [],
    ...partial,
  };
}

function finalPoints(points: number, label = 'A'): CourseGradeInput['assessments'] {
  return [
    {
      id: 'f1',
      title: 'Final',
      type: 'final',
      weightPct: 100,
      maxScore: 100,
      score: null,
      gradeLabel: label,
      gradePoints: points,
      isExcluded: false,
    },
  ];
}

describe('roundHalfUp', () => {
  it('rounds .5 up', () => {
    expect(roundHalfUp(2.125, 2)).toBe(2.13);
    expect(roundHalfUp(2.5, 0)).toBe(3);
    expect(roundHalfUp(1.235, 2)).toBe(1.24);
  });
});

describe('pointsFromPercent', () => {
  it('maps boundaries', () => {
    expect(pointsFromPercent(90, DEFAULT_GRADE_SCALE)).toEqual({ points: 4, label: 'A' });
    expect(pointsFromPercent(89.9, DEFAULT_GRADE_SCALE)).toEqual({ points: 3, label: 'B' });
    expect(pointsFromPercent(0, DEFAULT_GRADE_SCALE)).toEqual({ points: 0, label: 'F' });
  });
});

describe('computeSemesterGpa', () => {
  it('computes weighted GPA', () => {
    const courses = [
      course({
        id: '1',
        code: 'CS101',
        credits: 3,
        semesterId: 's1',
        assessments: finalPoints(4, 'A'),
      }),
      course({
        id: '2',
        code: 'MATH',
        credits: 1,
        semesterId: 's1',
        assessments: finalPoints(2, 'C'),
      }),
    ];
    const result = computeSemesterGpa(courses, DEFAULT_GRADE_SCALE, DEFAULT_GPA_POLICY, 's1');
    // (3*4 + 1*2) / 4 = 3.5
    expect(result.gpa).toBe(3.5);
    expect(result.credits).toBe(4);
  });

  it('returns null for empty / zero credits', () => {
    expect(computeSemesterGpa([], DEFAULT_GRADE_SCALE, DEFAULT_GPA_POLICY).gpa).toBeNull();
    expect(
      computeSemesterGpa(
        [
          course({
            id: 'z',
            code: 'ZERO',
            credits: 0,
            semesterId: 's1',
            assessments: finalPoints(4),
          }),
        ],
        DEFAULT_GRADE_SCALE,
        DEFAULT_GPA_POLICY,
        's1',
      ).reason,
    ).toBe('NO_ELIGIBLE_CREDITS');
  });

  it('excludes W/I labels', () => {
    const courses = [
      course({
        id: '1',
        code: 'CS',
        credits: 3,
        semesterId: 's1',
        assessments: finalPoints(0, 'W'),
      }),
    ];
    // gradePoints 0 with label W — exclude by label
    courses[0]!.assessments[0]!.gradePoints = null;
    const result = computeSemesterGpa(courses, DEFAULT_GRADE_SCALE, DEFAULT_GPA_POLICY, 's1');
    expect(result.gpa).toBeNull();
    expect(result.courses[0]?.reason).toBe('EXCLUDED_LABEL');
  });

  it('omits missing grades', () => {
    const courses = [
      course({
        id: '1',
        code: 'CS',
        credits: 3,
        semesterId: 's1',
        assessments: [
          {
            id: 'a',
            title: 'Mid',
            type: 'midterm',
            weightPct: 50,
            maxScore: 100,
            score: null,
            gradeLabel: null,
            gradePoints: null,
            isExcluded: false,
          },
        ],
      }),
    ];
    const result = computeSemesterGpa(courses, DEFAULT_GRADE_SCALE, DEFAULT_GPA_POLICY, 's1');
    expect(result.reason).toBe('NO_ELIGIBLE_CREDITS');
    expect(result.courses[0]?.reason).toBe('MISSING_GRADE');
  });

  it('resolves weighted assessment percent', () => {
    const resolved = resolveCourseGrade(
      course({
        id: '1',
        code: 'CS',
        credits: 3,
        semesterId: 's1',
        assessments: [
          {
            id: 'a',
            title: 'Mid',
            type: 'midterm',
            weightPct: 40,
            maxScore: 100,
            score: 80,
            gradeLabel: null,
            gradePoints: null,
            isExcluded: false,
          },
          {
            id: 'b',
            title: 'Final exam',
            type: 'exam',
            weightPct: 60,
            maxScore: 100,
            score: 100,
            gradeLabel: null,
            gradePoints: null,
            isExcluded: false,
          },
        ],
      }),
      DEFAULT_GRADE_SCALE,
      DEFAULT_GPA_POLICY,
    );
    // (0.8*40 + 1*60) / 100 = 92 → A
    expect(resolved.percent).toBe(92);
    expect(resolved.points).toBe(4);
    expect(resolved.eligible).toBe(true);
  });
});

describe('computeCgpa repeats', () => {
  it('replace policy keeps latest by semester end', () => {
    const courses = [
      course({
        id: 'old',
        code: 'CS101',
        credits: 3,
        semesterId: 's1',
        semesterEndDate: '2025-12-01',
        assessments: finalPoints(2, 'C'),
      }),
      course({
        id: 'new',
        code: 'CS101',
        credits: 3,
        semesterId: 's2',
        semesterEndDate: '2026-05-01',
        assessments: finalPoints(4, 'A'),
      }),
    ];
    const result = computeCgpa(courses, DEFAULT_GRADE_SCALE, {
      ...DEFAULT_GPA_POLICY,
      repeatPolicy: 'replace',
    });
    expect(result.cgpa).toBe(4);
    expect(result.courses.find((c) => c.courseId === 'old')?.reason).toBe('REPEAT_REPLACED');
  });

  it('include_all counts both attempts', () => {
    const courses = [
      course({
        id: 'old',
        code: 'CS101',
        credits: 3,
        semesterId: 's1',
        semesterEndDate: '2025-12-01',
        assessments: finalPoints(2, 'C'),
      }),
      course({
        id: 'new',
        code: 'CS101',
        credits: 3,
        semesterId: 's2',
        semesterEndDate: '2026-05-01',
        assessments: finalPoints(4, 'A'),
      }),
    ];
    const result = computeCgpa(courses, DEFAULT_GRADE_SCALE, {
      ...DEFAULT_GPA_POLICY,
      repeatPolicy: 'include_all',
    });
    expect(result.cgpa).toBe(3);
  });
});

describe('simulateGpa', () => {
  it('projects delta without mutating inputs', () => {
    const courses = [
      course({
        id: '1',
        code: 'CS',
        credits: 3,
        semesterId: 's1',
        assessments: finalPoints(3, 'B'),
      }),
      course({
        id: '2',
        code: 'MATH',
        credits: 3,
        semesterId: 's1',
        assessments: [],
      }),
    ];
    const sim = simulateGpa({
      courses,
      semesterId: 's1',
      overrides: [{ courseId: '2', gradeLabel: 'A', gradePoints: 4 }],
    });
    expect(sim.current.semesterGpa.gpa).toBe(3);
    expect(sim.projected.semesterGpa.gpa).toBe(3.5);
    expect(sim.delta.semesterGpa).toBe(0.5);
    expect(courses[1]!.assessments).toHaveLength(0);
  });
});
