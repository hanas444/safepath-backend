import { prisma } from '../../shared/prisma.js';
import { encrypt, decrypt } from '../../utils/encryption.js';
import { z } from 'zod';
import { ReportStatus, Role } from '@prisma/client';
import { TenantService } from '../../shared/services/tenant.service.js';

export const createReportSchema = z.object({
  type: z.string().min(3),
  content: z.string().min(10),
});

export const reportStatusSchema = z.nativeEnum(ReportStatus);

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

  async assignReport(reportId: string, psychologistId: string, actor: { userId: string; role: Role }) {
    const report = await prisma.report.findUnique({ where: { id: reportId }, select: { schoolId: true } });
    if (!report) {
      throw new Error('Report not found');
    }

    if (actor.role === Role.SCHOOL_ADMIN) {
      const actorSchoolId = await TenantService.requireUserSchoolId(actor.userId, actor.role);
      if (actorSchoolId !== report.schoolId) {
        throw new Error('Report not found in your school scope');
      }
    }

    const psychologist = await prisma.psychologist.findUnique({
      where: { id: psychologistId },
      select: { id: true, schoolId: true },
    });

    if (!psychologist || psychologist.schoolId !== report.schoolId) {
      throw new Error('Psychologist not found in report school scope');
    }

    return prisma.reportAssignment.create({
      data: {
        reportId,
        schoolId: report.schoolId,
        psychologistId,
        assignedByUserId: actor.userId,
      },
    });
  }

  async updateStatus(reportId: string, status: ReportStatus, actor: { userId: string; role: Role }) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: { assignments: true },
    });

    if (!report) {
      throw new Error('Report not found');
    }

    if (actor.role === Role.SCHOOL_ADMIN) {
      const schoolId = await TenantService.requireUserSchoolId(actor.userId, actor.role);
      if (schoolId !== report.schoolId) {
        throw new Error('Report not found in your school scope');
      }
    }

    if (actor.role === Role.PSYCHOLOGIST) {
      const psychologist = await prisma.psychologist.findUnique({ where: { userId: actor.userId } });
      const isAssigned = Boolean(psychologist && report.assignments.some((assignment) => assignment.psychologistId === psychologist.id));
      if (!isAssigned) {
        throw new Error('Report is not assigned to this psychologist');
      }
    }

    return prisma.report.update({
      where: { id: reportId },
      data: { status },
    });
  }
}
