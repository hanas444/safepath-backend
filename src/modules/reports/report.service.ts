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
    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) {
      throw new Error('Student profile not found');
    }

    const encryptedContent = encrypt(data.content);
    
    return prisma.report.create({
      data: {
        studentId,
        schoolId: student.schoolId,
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

    if (role === Role.SCHOOL_ADMIN) {
      const admin = await prisma.schoolAdmin.findUnique({ where: { userId } });
      if (!admin) throw new Error('School admin profile not found');
      return prisma.report.findMany({
        where: { schoolId: admin.schoolId },
        include: { student: { include: { user: { select: { email: true, firstName: true, lastName: true } } } } },
      });
    }

    // Super admins see all
    return prisma.report.findMany({
      include: { student: { include: { user: { select: { email: true, firstName: true, lastName: true } } } } },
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
  const psychologist = role === Role.PSYCHOLOGIST ? await prisma.psychologist.findUnique({ where: { userId } }) : null;
  const isAssigned = Boolean(psychologist && report.assignments.some((a) => a.psychologistId === psychologist.id));
  const isAdmin = role === Role.SUPER_ADMIN || (role === Role.SCHOOL_ADMIN && (await prisma.schoolAdmin.findUnique({ where: { userId } }))?.schoolId === report.schoolId);

    if (!isOwner && !isAssigned && !isAdmin) {
      throw new Error('Access denied');
    }

    return {
      ...report,
      content: decrypt(report.content),
    };
  }

  async assignReport(reportId: string, psychologistId: string, assignedByUserId?: string) {
    return prisma.reportAssignment.create({
      data: {
        reportId,
        psychologistId,
        assignedByUserId,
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
