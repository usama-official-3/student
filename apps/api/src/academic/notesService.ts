import { AcademicError, getAcademicStore } from './service.js';
import { toPublicLectureNote, type PublicLectureNote } from './types.js';

async function assertCourseOptional(userId: string, courseId: string | null | undefined) {
  if (!courseId) return;
  const course = await getAcademicStore().getCourse(courseId);
  if (!course || course.userId !== userId) {
    throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
  }
}

function notFound(): never {
  throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
}

export async function listNotesForUser(userId: string, courseId?: string) {
  if (courseId) await assertCourseOptional(userId, courseId);
  const rows = await getAcademicStore().listLectureNotes(userId, courseId);
  return rows.map(toPublicLectureNote);
}

export async function getNoteForUser(userId: string, id: string): Promise<PublicLectureNote> {
  const row = await getAcademicStore().getLectureNote(id);
  if (!row || row.userId !== userId) notFound();
  return toPublicLectureNote(row);
}

export async function createNoteForUser(
  userId: string,
  input: {
    courseId?: string | null;
    title: string;
    contentText: string;
    topicTags?: string[];
  },
) {
  await assertCourseOptional(userId, input.courseId);
  const row = await getAcademicStore().createLectureNote({
    userId,
    courseId: input.courseId ?? null,
    title: input.title.trim(),
    contentText: input.contentText,
    topicTagsJson: input.topicTags ?? [],
  });
  return toPublicLectureNote(row);
}

export async function updateNoteForUser(
  userId: string,
  id: string,
  input: Partial<{
    courseId: string | null;
    title: string;
    contentText: string;
    topicTags: string[];
  }>,
) {
  const store = getAcademicStore();
  const existing = await store.getLectureNote(id);
  if (!existing || existing.userId !== userId) notFound();
  if (input.courseId !== undefined) await assertCourseOptional(userId, input.courseId);
  const row = await store.updateLectureNote(id, {
    courseId: input.courseId,
    title: input.title?.trim(),
    contentText: input.contentText,
    topicTagsJson: input.topicTags,
  });
  return toPublicLectureNote(row);
}

export async function deleteNoteForUser(userId: string, id: string) {
  const row = await getAcademicStore().getLectureNote(id);
  if (!row || row.userId !== userId) notFound();
  await getAcademicStore().deleteLectureNote(id);
}
