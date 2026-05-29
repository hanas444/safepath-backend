import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import argon2 from 'argon2';
import { prisma } from '../../shared/prisma.js';
import { studentImportSchema, parentImportSchema, StudentImportData } from '../../shared/validators/import.validator.js';
import { Role } from '@prisma/client';

export class ImportService {
  async importStudents(buffer: Buffer, fileType: string, schoolId: string) {
    let rawData: any[] = [];

    if (fileType === 'text/csv' || fileType === 'application/vnd.ms-excel') {
      rawData = parse(buffer, { columns: true, skip_empty_lines: true });
    } else {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      rawData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[],
    };

    // Process in a transaction for atomicity
    await prisma.$transaction(async (tx) => {
      for (const row of rawData) {
        try {
          const validated = studentImportSchema.parse({ ...row, schoolId });
          
          // Check if user already exists
          const existingUser = await tx.user.findUnique({ where: { email: validated.email } });
          if (existingUser) {
            results.failed++;
            results.errors.push({ email: validated.email, error: 'User already exists' });
            continue;
          }

          // Create User identity
          const defaultPasswordHash = await argon2.hash('SafePath2026!'); // Should be changed on first login
          const user = await tx.user.create({
            data: {
              email: validated.email,
              passwordHash: defaultPasswordHash,
              role: Role.STUDENT,
            },
          });

          // Create Student profile
          await tx.student.create({
            data: {
              userId: user.id,
              schoolId: validated.schoolId,
              classId: validated.classId,
              id: validated.studentId, // Using provided studentId as PK or identifier
            },
          });

          // Handle Parent link if provided
          if (validated.parentEmail) {
            let parentUser = await tx.user.findUnique({ where: { email: validated.parentEmail } });
            
            if (!parentUser) {
                // Auto-create parent user if doesn't exist (Simplified logic)
                parentUser = await tx.user.create({
                    data: {
                        email: validated.parentEmail,
                        passwordHash: defaultPasswordHash,
                        role: Role.PARENT,
                    }
                });
                await tx.parent.create({ data: { userId: parentUser.id } });
            }

            const parentProfile = await tx.parent.findUnique({ where: { userId: parentUser.id } });
            if (parentProfile) {
                await tx.parentStudent.upsert({
                    where: {
                        parentId_studentId: {
                            parentId: parentProfile.id,
                            studentId: validated.studentId
                        }
                    },
                    update: {},
                    create: {
                        parentId: parentProfile.id,
                        studentId: validated.studentId
                    }
                });
            }
          }

          results.success++;
        } catch (error: any) {
          results.failed++;
          results.errors.push({ row, error: error.message });
        }
      }
    });

    return results;
  }
}
