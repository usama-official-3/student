import { MAX_NOTE_CHARS_FOR_AI, MAX_QUIZ_QUESTIONS } from '@studentos/shared';
import { getAiProvider } from '../ai/index.js';
import { AcademicError, getAcademicStore } from './service.js';
import {
  toPublicQuiz,
  toPublicQuizAttempt,
  toPublicTopicScore,
  type PublicQuiz,
  type QuizQuestionRecord,
} from './types.js';

function notFound(): never {
  throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
}

function toPlayableQuestion(q: QuizQuestionRecord) {
  return {
    id: q.id,
    ordinal: q.ordinal,
    topic: q.topic,
    difficulty: q.difficulty,
    stem: q.stem,
    options: q.optionsJson,
  };
}

export async function generateQuizFromNote(
  userId: string,
  noteId: string,
  input: { questionCount: number; difficulty?: 'easy' | 'medium' | 'hard' | 'mixed' },
) {
  const store = getAcademicStore();
  const note = await store.getLectureNote(noteId);
  if (!note || note.userId !== userId) notFound();

  const questionCount = Math.min(Math.max(input.questionCount, 1), MAX_QUIZ_QUESTIONS);
  const truncated = note.contentText.length > MAX_NOTE_CHARS_FOR_AI;

  const ai = getAiProvider();
  const generated = await ai.generateQuiz({
    noteTitle: note.title,
    noteContent: note.contentText,
    questionCount,
    difficulty: input.difficulty,
  });

  const title =
    generated.output.title?.trim() || `Quiz: ${note.title}`.slice(0, 200);

  const { quiz, questions } = await store.createQuizWithQuestions(
    {
      userId,
      lectureNoteId: note.id,
      courseId: note.courseId,
      title,
      provider: generated.provider,
      model: generated.model,
      promptVersion: generated.promptVersion,
      status: 'ready',
    },
    generated.output.questions.map((q, index) => ({
      ordinal: index + 1,
      topic: q.topic,
      difficulty: q.difficulty,
      stem: q.stem,
      optionsJson: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    })),
  );

  return {
    quiz: toPublicQuiz(quiz),
    questionCount: questions.length,
    truncated: truncated || generated.truncated,
  };
}

export async function listQuizzesForUser(userId: string, lectureNoteId?: string) {
  if (lectureNoteId) {
    const note = await getAcademicStore().getLectureNote(lectureNoteId);
    if (!note || note.userId !== userId) notFound();
  }
  const rows = await getAcademicStore().listQuizzes(userId, lectureNoteId);
  return rows.map(toPublicQuiz);
}

export async function getQuizForUser(
  userId: string,
  id: string,
  opts?: { includeAnswers?: boolean },
): Promise<{ quiz: PublicQuiz; questions: ReturnType<typeof toPlayableQuestion>[] | Array<QuizQuestionRecord & { options: string[] }> }> {
  const store = getAcademicStore();
  const quiz = await store.getQuiz(id);
  if (!quiz || quiz.userId !== userId) notFound();
  const questions = await store.listQuizQuestions(id);
  if (opts?.includeAnswers) {
    return {
      quiz: toPublicQuiz(quiz),
      questions: questions.map((q) => ({ ...q, options: q.optionsJson })),
    };
  }
  return {
    quiz: toPublicQuiz(quiz),
    questions: questions.map(toPlayableQuestion),
  };
}

export async function startQuizAttempt(userId: string, quizId: string) {
  const store = getAcademicStore();
  const quiz = await store.getQuiz(quizId);
  if (!quiz || quiz.userId !== userId) notFound();
  if (quiz.status !== 'ready') {
    throw new AcademicError('Quiz is not ready', 'CONFLICT', 409);
  }
  const attempt = await store.createQuizAttempt({ userId, quizId });
  const questions = await store.listQuizQuestions(quizId);
  return {
    attempt: toPublicQuizAttempt(attempt),
    quiz: toPublicQuiz(quiz),
    questions: questions.map(toPlayableQuestion),
  };
}

export async function submitQuizAttempt(
  userId: string,
  attemptId: string,
  answers: Array<{ questionId: string; selectedIndex: number | null }>,
) {
  const store = getAcademicStore();
  const attempt = await store.getQuizAttempt(attemptId);
  if (!attempt || attempt.userId !== userId) notFound();
  if (attempt.completedAt) {
    throw new AcademicError('Attempt already submitted', 'CONFLICT', 409);
  }
  const quiz = await store.getQuiz(attempt.quizId);
  if (!quiz || quiz.userId !== userId) notFound();
  const questions = await store.listQuizQuestions(attempt.quizId);
  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedIndex]));

  let correctCount = 0;
  const graded = questions.map((q) => {
    const selectedIndex = answerMap.has(q.id) ? (answerMap.get(q.id) ?? null) : null;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      selectedIndex,
      isCorrect,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      topic: q.topic,
      stem: q.stem,
      options: q.optionsJson,
    };
  });

  const totalCount = questions.length;
  const scorePct = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 1000) / 10;

  const completed = await store.completeQuizAttempt(attemptId, {
    scorePct,
    correctCount,
    totalCount,
    answers: graded.map((g) => ({
      questionId: g.questionId,
      selectedIndex: g.selectedIndex,
      isCorrect: g.isCorrect,
    })),
  });

  for (const g of graded) {
    await store.bumpTopicScore({
      userId,
      courseId: quiz.courseId,
      topic: g.topic,
      correct: g.isCorrect,
    });
  }

  return {
    attempt: toPublicQuizAttempt(completed.attempt),
    results: graded,
  };
}

export async function listAttemptsForUser(userId: string) {
  const rows = await getAcademicStore().listQuizAttempts(userId);
  return rows.map(toPublicQuizAttempt);
}

export async function getAttemptForUser(userId: string, attemptId: string) {
  const store = getAcademicStore();
  const attempt = await store.getQuizAttempt(attemptId);
  if (!attempt || attempt.userId !== userId) notFound();
  const answers = await store.listAttemptAnswers(attemptId);
  const questions = await store.listQuizQuestions(attempt.quizId);
  const qMap = new Map(questions.map((q) => [q.id, q]));
  return {
    attempt: toPublicQuizAttempt(attempt),
    answers: answers.map((a) => {
      const q = qMap.get(a.questionId);
      return {
        ...a,
        correctIndex: q?.correctIndex ?? null,
        explanation: q?.explanation ?? null,
        stem: q?.stem ?? null,
        topic: q?.topic ?? null,
        options: q?.optionsJson ?? [],
      };
    }),
  };
}

export async function listTopicsForUser(userId: string) {
  const rows = await getAcademicStore().listTopicScores(userId);
  return rows.map(toPublicTopicScore);
}
