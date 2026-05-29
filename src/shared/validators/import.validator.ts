import { z } from 'zod';

export const studentImportSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  studentId: z.string(),
  classId: z.string(),
  schoolId: z.string(),
  parentEmail: z.string().email().optional(),
});

export const parentImportSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phoneNumber: z.string().optional(),
});

export type StudentImportData = z.infer<typeof studentImportSchema>;
export type ParentImportData = z.infer<typeof parentImportSchema>;
