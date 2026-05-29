import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import argon2 from 'argon2';
import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma.js';
import { studentImportSchema } from '../../shared/validators/import.validator.js';
import { AuthTokenPurpose, Role } from '@prisma/client';
import { hashToken } from '../../core/auth/jwt.utils.js';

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
      activationTokens: [] as Array<{ email: string; role: Role; token: string }>,
    };

    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!school) {
      throw new Error('School not found');
    }

    const createActivationToken = async (tx: Prisma.TransactionClient, userId: string) => {
      const token = crypto.randomBytes(32).toString('hex');
      await tx.authToken.create({
        data: {
          userId,
          purpose: AuthTokenPurpose.ACTIVATION,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      return token;
    };

    // Process in a transaction for atomicity
    await prisma.$transaction(async (tx) => {
      for (const row of rawData) {
        try {
          const validated = studentImportSchema.parse({ ...row, schoolId });
          
          const existingUser = await tx.user.findUnique({ where: { email: validated.email } });
          const existingStudent = await tx.student.findFirst({
            where: {
              schoolId,
              externalStudentId: validated.studentId,
            },
          });

          if (existingUser || existingStudent) {
            results.failed++;
            results.errors.push({ email: validated.email, error: 'Duplicate student record detected' });
            continue;
          }

          const schoolClass = await tx.schoolClass.upsert({
            where: {
              schoolId_externalClassId: {
                schoolId,
                externalClassId: validated.classId,
              },
            },
            update: {
              name: validated.classId,
            },
            create: {
              schoolId,
              externalClassId: validated.classId,
              name: validated.classId,
            },
          });

          const defaultPassword = crypto.randomBytes(16).toString('hex');
          const defaultPasswordHash = await argon2.hash(defaultPassword);
          const user = await tx.user.create({
            data: {
              email: validated.email,
              firstName: validated.firstName,
              lastName: validated.lastName,
              passwordHash: defaultPasswordHash,
              role: Role.STUDENT,
              isActive: false,
              mustChangePassword: true,
            },
          });

          const student = await tx.student.create({
            data: {
              userId: user.id,
              schoolId: validated.schoolId,
              classId: schoolClass.id,
              externalStudentId: validated.studentId,
            },
          });

          const activationToken = await createActivationToken(tx, user.id);
          results.activationTokens.push({ email: user.email, role: Role.STUDENT, token: activationToken });

          if (validated.parentEmail) {
            let parentUser = await tx.user.findUnique({ where: { email: validated.parentEmail } });
            
            if (!parentUser) {
                parentUser = await tx.user.create({
                    data: {
                        email: validated.parentEmail,
                        passwordHash: await argon2.hash(crypto.randomBytes(16).toString('hex')),
                        role: Role.PARENT,
                        isActive: false,
                        mustChangePassword: true,
                    }
                });
                await tx.parent.create({ data: { userId: parentUser.id } });
                const parentActivationToken = await createActivationToken(tx, parentUser.id);
                results.activationTokens.push({ email: parentUser.email, role: Role.PARENT, token: parentActivationToken });
            }

            const parentProfile = await tx.parent.findUnique({ where: { userId: parentUser.id } });
            if (parentProfile) {
                await tx.parentStudent.upsert({
                    where: {
                        parentId_studentId: {
                            parentId: parentProfile.id,
                    studentId: student.id
                        }
                    },
                    update: {},
                    create: {
                        parentId: parentProfile.id,
                  studentId: student.id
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
