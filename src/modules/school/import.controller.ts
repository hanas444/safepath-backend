import { Response } from 'express';
import { ImportService } from './import.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';

const importService = new ImportService();

export class ImportController {
  async importStudents(req: AuthRequest, res: Response) {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    try {
      // For School Admin, use their own schoolId. For Super Admin, expect it in body.
      const schoolId = req.user?.role === 'SCHOOL_ADMIN' 
        ? 'SCHOOL_FROM_CONTEXT' // To be retrieved from SchoolAdmin profile
        : req.body.schoolId;

      if (!schoolId) {
        return res.status(400).json({ message: 'School ID is required' });
      }

      const results = await importService.importStudents(
        req.file.buffer,
        req.file.mimetype,
        schoolId
      );

      res.status(200).json({
        message: 'Import process completed',
        results,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Import failed' });
    }
  }
}
