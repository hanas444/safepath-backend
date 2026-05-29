import { prisma } from '../../shared/prisma.js';

export class UserService {
  async getAllUsers(filters: any) {
    const { role, schoolId, isActive } = filters;
    
    return prisma.user.findMany({
      where: {
        role,
        isActive,
        ...(schoolId
          ? {
              OR: [
                { schoolAdmin: { schoolId } },
                { student: { schoolId } },
                { mentor: { schoolId } },
                { psychologist: { schoolId } },
              ],
            }
          : {}),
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

  async updateUserStatus(id: string, isActive: boolean) {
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
