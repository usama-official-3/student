import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Alert, Badge, Button, Input, Label, Select } from './ui';
import {
  createAssessment,
  deleteAssessment,
  listAssessments,
  type Assessment,
} from '../lib/academic';

export function CourseAssessmentsPanel({ courseId }: { courseId: string }) {
  const { accessToken } = useAuth();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [title, setTitle] = useState('Final');
  const [type, setType] = useState('final');
  const [weightPct, setWeightPct] = useState('100');
  const [maxScore, setMaxScore] = useState('100');
  const [score, setScore] = useState('');
  const [gradeLabel, setGradeLabel] = useState('A');
  const [gradePoints, setGradePoints] = useState('4');

  const reload = useCallback(async () => {
    if (!accessToken) return;
    const data = await listAssessments(accessToken, courseId);
    setAssessments(data.assessments);
  }, [accessToken, courseId]);

  useEffect(() => {
    void reload().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load assessments'),
    );
  }, [reload]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      await createAssessment(accessToken, courseId, {
        title,
        type,
        weightPct: Number(weightPct),
        maxScore: Number(maxScore),
        score: score === '' ? null : Number(score),
        gradeLabel: gradeLabel || null,
        gradePoints: gradePoints === '' ? null : Number(gradePoints),
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add assessment');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel section-stack">
      <h2 style={{ margin: 0, fontSize: '1.1rem', fontFamily: 'var(--font-sans)' }}>
        Assessments & grades
      </h2>
      <p className="muted" style={{ margin: 0 }}>
        Prefer a <strong>final</strong> with letter/points for GPA, or weighted scores that map through
        your grade scale.
      </p>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {assessments.length === 0 ? (
        <p className="muted">No assessments yet.</p>
      ) : (
        <ul className="entity-list">
          {assessments.map((a) => (
            <li key={a.id} className="entity-card">
              <div className="entity-card-main">
                <strong>
                  {a.title} <Badge>{a.type}</Badge>
                </strong>
                <span className="muted">
                  weight {a.weightPct}%
                  {a.score !== null ? ` · score ${a.score}/${a.maxScore}` : ''}
                  {a.gradeLabel ? ` · ${a.gradeLabel}` : ''}
                  {a.gradePoints !== null ? ` · ${a.gradePoints} pts` : ''}
                  {a.isExcluded ? ' · excluded' : ''}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (!accessToken) return;
                  void (async () => {
                    await deleteAssessment(accessToken, a.id);
                    await reload();
                  })();
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form className="form" onSubmit={onCreate}>
        <h3 style={{ margin: 0, fontSize: '1rem', fontFamily: 'var(--font-sans)' }}>Add assessment</h3>
        <div className="form-row">
          <div className="form-field">
            <Label htmlFor="a-title">Title</Label>
            <Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="form-field">
            <Label htmlFor="a-type">Type</Label>
            <Select
              id="a-type"
              
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="final">Final</option>
              <option value="midterm">Midterm</option>
              <option value="quiz">Quiz</option>
              <option value="assignment">Assignment</option>
              <option value="project">Project</option>
              <option value="exam">Exam</option>
              <option value="other">Other</option>
            </Select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <Label htmlFor="a-weight">Weight %</Label>
            <Input
              id="a-weight"
              type="number"
              min={0}
              max={100}
              value={weightPct}
              onChange={(e) => setWeightPct(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <Label htmlFor="a-max">Max score</Label>
            <Input
              id="a-max"
              type="number"
              min={0.01}
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <Label htmlFor="a-score">Score (optional)</Label>
            <Input id="a-score" type="number" min={0} value={score} onChange={(e) => setScore(e.target.value)} />
          </div>
          <div className="form-field">
            <Label htmlFor="a-label">Grade label</Label>
            <Input id="a-label" value={gradeLabel} onChange={(e) => setGradeLabel(e.target.value)} />
          </div>
        </div>
        <div className="form-field">
          <Label htmlFor="a-points">Grade points</Label>
          <Input
            id="a-points"
            type="number"
            min={0}
            max={4.5}
            step={0.01}
            value={gradePoints}
            onChange={(e) => setGradePoints(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add assessment'}
        </Button>
      </form>
    </section>
  );
}
