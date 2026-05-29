import { prisma } from '../../shared/prisma.js';
import { Role } from '@prisma/client';
import { TenantService } from '../../shared/services/tenant.service.js';

export class UserService {
  async getAllUsers(filters: any) {
    const { role, schoolId, isActive } = filters;
    
    return prisma.user.findMany({
      where: {
        role,
        isActive,
        ...(schoolId ? TenantService.userSchoolWhere(schoolId) : {}),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
      },
    });
  }

  async updateUserStatus(id: string, isActive: boolean, actor: { userId: string; role: Role }) {
    if (actor.role === Role.SCHOOL_ADMIN) {
      const schoolId = await TenantService.requireUserSchoolId(actor.userId, actor.role);
      const target = await prisma.user.findFirst({
        where: {
          id,
          ...TenantService.userSchoolWhere(schoolId),
        },
        select: { id: true },
      });

      if (!target) {
        throw new Error('User not found in your school scope');
      }
    }

    return prisma.user.update({
      where: { id },
      data: { isActive },
    });
  }

  async getUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: {
        student: true,
        parent: true,
        mentor: true,
        psychologist: true,
        schoolAdmin: true,
      },
    });
  }
}
