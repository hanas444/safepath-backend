import { Role } from '@prisma/client';
import { prisma } from '../prisma.js';

export class TenantService {
  static async getUserSchoolId(userId: string, role: Role): Promise<string | null> {
    if (role === Role.SCHOOL_ADMIN) {
      const profile = await prisma.schoolAdmin.findUnique({ where: { userId }, select: { schoolId: true } });
      return profile?.schoolId ?? null;
    }

    if (role === Role.STUDENT) {
      const profile = await prisma.student.findUnique({ where: { userId }, select: { schoolId: true } });
      return profile?.schoolId ?? null;
    }

    if (role === Role.MENTOR) {
      const profile = await prisma.mentor.findUnique({ where: { userId }, select: { schoolId: true } });
      return profile?.schoolId ?? null;
    }

    if (role === Role.PSYCHOLOGIST) {
      const profile = await prisma.psychologist.findUnique({ where: { userId }, select: { schoolId: true } });
      return profile?.schoolId ?? null;
    }

    return null;
  }

  static async requireUserSchoolId(userId: string, role: Role): Promise<string> {
    const schoolId = await this.getUserSchoolId(userId, role);
    if (!schoolId) {
      throw new Error('School scope not found for user');
    }

    return schoolId;
  }

  static userSchoolWhere(schoolId: string) {
    return {
      OR: [
        { schoolAdmin: { schoolId } },
        { student: { schoolId } },
        { mentor: { schoolId } },
        { psychologist: { schoolId } },
        { parent: { students: { some: { student: { schoolId } } } } },
      ],
    };
  }
}
