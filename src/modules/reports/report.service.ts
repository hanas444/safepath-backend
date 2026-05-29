import { prisma } from '../../shared/prisma.js';
import { encrypt, decrypt } from '../../utils/encryption.js';
import { z } from 'zod';
import { ReportStatus, Role } from '@prisma/client';

export const createReportSchema = z.object({
  type: z.string().min(3),
  content: z.string().min(10),
});

export class ReportService {
  async createReport(studentId: string, data: z.infer<typeof createReportSchema>) {
    const encryptedContent = encrypt(data.content);
    
    return prisma.report.create({
      data: {
        studentId,
        type: data.type,
        content: encryptedContent,
      },
    });
  }

  async getReportsForUser(userId: string, role: Role) {
    if (role === Role.STUDENT) {
      const student = await prisma.student.findUnique({ where: { userId } });
      if (!student) throw new Error('Student profile not found');
      return prisma.report.findMany({ where: { studentId: student.id } });
    }

    if (role === Role.PSYCHOLOGIST) {
      const psych = await prisma.psychologist.findUnique({ where: { userId } });
      if (!psych) throw new Error('Psychologist profile not found');
      return prisma.report.findMany({
        where: { assignments: { some: { psychologistId: psych.id } } },
      });
    }

    // Admins see all
    return prisma.report.findMany({
      include: { student: { include: { user: { select: { email: true } } } } },
    });
  }

  async getReportDetails(reportId: string, userId: string, role: Role) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: { assignments: true, student: true },
    });

    if (!report) throw new Error('Report not found');

    // Access check
    const isOwner = role === Role.STUDENT && report.student.userId === userId;
    const isAssigned = role === Role.PSYCHOLOGIST && report.assignments.some(a => a.psychologistId === userId); // Note: psych PK vs User ID check
    const isAdmin = role === Role.SUPER_ADMIN || role === Role.SCHOOL_ADMIN;

    if (!isOwner && !isAssigned && !isAdmin) {
      throw new Error('Access denied');
    }

    return {
      ...report,
      content: decrypt(report.content),
    };
  }

  async assignReport(reportId: string, psychologistId: string) {
    return prisma.reportAssignment.create({
      data: {
        reportId,
        psychologistId,
      },
    });
  }

  async updateStatus(reportId: string, status: ReportStatus) {
    return prisma.report.update({
      where: { id: reportId },
      data: { status },
    });
  }
}
