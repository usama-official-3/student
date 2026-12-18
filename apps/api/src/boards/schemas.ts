import { z } from 'zod';

export const createBoardSchema = z.object({
  title: z.string().trim().max(200).optional().default('Untitled board'),
  courseId: z.string().min(1).nullable().optional(),
  assignmentId: z.string().min(1).nullable().optional(),
  /** Optional board document when importing a .sosboard file. */
  documentJson: z.unknown().optional(),
});

export const updateBoardSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    courseId: z.string().min(1).nullable().optional(),
    assignmentId: z.string().min(1).nullable().optional(),
    documentJson: z.unknown().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No updates provided' });
