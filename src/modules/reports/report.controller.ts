import { Response } from 'express';
import { ReportService, createReportSchema, reportStatusSchema } from './report.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';
import { prisma } from '../../shared/prisma.js';

const reportService = new ReportService();

export class ReportController {
  async createReport(req: AuthRequest, res: Response) {
    try {
      const validatedData = createReportSchema.parse(req.body);
      const student = await prisma.student.findUnique({ where: { userId: req.user?.userId } });
      
      if (!student) {
        return res.status(403).json({ message: 'Only students with profiles can submit reports' });
      }

      const report = await reportService.createReport(student.id, validatedData);
      res.status(201).json(report);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  async listReports(req: AuthRequest, res: Response) {
    try {
      const reports = await reportService.getReportsForUser(req.user!.userId, req.user!.role);
      res.status(200).json(reports);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async getReport(req: AuthRequest, res: Response) {
    const id = req.params.id as string;
    try {
      const report = await reportService.getReportDetails(id, req.user!.userId, req.user!.role);
      res.status(200).json(report);
    } catch (error: any) {
      res.status(403).json({ message: error.message });
    }
  }

  async assignReport(req: AuthRequest, res: Response) {
    const reportId = req.params.id as string;
    const { psychologistId } = req.body;
    try {
      const assignment = await reportService.assignReport(reportId, psychologistId, req.user!);
      res.status(200).json(assignment);
    } catch (error: any) {
      res.status(403).json({ message: error.message });
    }
  }

  async updateStatus(req: AuthRequest, res: Response) {
    const id = req.params.id as string;
    try {
      const status = reportStatusSchema.parse(req.body.status);
      const report = await reportService.updateStatus(id, status, req.user!);
      res.status(200).json(report);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
}
