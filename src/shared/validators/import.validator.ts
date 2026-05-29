import { z } from 'zod';

export const studentImportSchema = z.object({
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  studentId: z.string(),
  classId: z.string(),
  schoolId: z.string(),
  parentEmail: z.string().email().optional(),
});

export const parentImportSchema = z.object({
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  phoneNumber: z.string().optional(),
});

export type StudentImportData = z.infer<typeof studentImportSchema>;
export type ParentImportData = z.infer<typeof parentImportSchema>;
