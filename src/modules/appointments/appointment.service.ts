import { prisma } from '../../shared/prisma.js';
import { z } from 'zod';
import { AppointmentStatus, Role } from '@prisma/client';
import { NotificationService } from '../notifications/notification.service.js';

const notificationService = new NotificationService();

export const requestAppointmentSchema = z.object({
  date: z.string().datetime(),
  reason: z.string().optional(),
});

export class AppointmentService {
  async requestAppointment(studentId: string, data: z.infer<typeof requestAppointmentSchema>) {
    const appointmentDate = new Date(data.date);
    
    if (appointmentDate < new Date()) {
      throw new Error('Cannot request an appointment in the past');
    }

    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) {
      throw new Error('Student profile not found');
    }

    const appointment = await prisma.appointment.create({
      data: {
        studentId,
        schoolId: student.schoolId,
        scheduledAt: appointmentDate,
        reason: data.reason,
      },
    });

    const admins = await prisma.user.findMany({
      where: {
        role: Role.SCHOOL_ADMIN,
        schoolAdmin: {
          schoolId: student.schoolId,
        },
      },
    });

    for (const admin of admins) {
      await notificationService.notify(
        admin.id,
        'New Appointment Request',
        `A student has requested an appointment for ${appointmentDate.toLocaleString()}`
      );
    }

    return appointment;
  }

  async getAppointmentsForUser(userId: string, role: Role) {
    if (role === Role.STUDENT) {
      const student = await prisma.student.findUnique({ where: { userId } });
      if (!student) throw new Error('Student profile not found');
      return prisma.appointment.findMany({ where: { studentId: student.id } });
    }

    if (role === Role.SCHOOL_ADMIN) {
      const admin = await prisma.schoolAdmin.findUnique({ where: { userId } });
      if (!admin) throw new Error('School admin profile not found');

      return prisma.appointment.findMany({
        where: { schoolId: admin.schoolId },
        include: { student: { include: { user: { select: { email: true, firstName: true, lastName: true } } } } },
      });
    }

    return prisma.appointment.findMany({
      include: { student: { include: { user: { select: { email: true, firstName: true, lastName: true } } } } },
    });
  }

  async updateStatus(appointmentId: string, status: AppointmentStatus, userId: string) {
    const appointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status, handledByUserId: userId },
      include: { student: true },
    });

    // Notify student about the status change
    await notificationService.notify(
      appointment.student.userId,
      'Appointment Update',
      `Your appointment status has been updated to: ${status}`
    );

    return appointment;
  }
}
