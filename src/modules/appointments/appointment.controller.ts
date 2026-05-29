import { Response } from 'express';
import { AppointmentService, appointmentStatusSchema, requestAppointmentSchema } from './appointment.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';
import { prisma } from '../../shared/prisma.js';

const appointmentService = new AppointmentService();

export class AppointmentController {
  async request(req: AuthRequest, res: Response) {
    try {
      const validatedData = requestAppointmentSchema.parse(req.body);
      const student = await prisma.student.findUnique({ where: { userId: req.user?.userId } });

      if (!student) {
        return res.status(403).json({ message: 'Only students can request appointments' });
      }

      const appointment = await appointmentService.requestAppointment(student.id, validatedData);
      res.status(201).json(appointment);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  async list(req: AuthRequest, res: Response) {
    try {
      const appointments = await appointmentService.getAppointmentsForUser(req.user!.userId, req.user!.role);
      res.status(200).json(appointments);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async updateStatus(req: AuthRequest, res: Response) {
    const id = req.params.id as string;
    try {
      const status = appointmentStatusSchema.parse(req.body.status);
      const appointment = await appointmentService.updateStatus(id, status, req.user!);
      res.status(200).json(appointment);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
}
