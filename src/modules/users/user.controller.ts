import { Response } from 'express';
import { UserService } from './user.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';
import { TenantService } from '../../shared/services/tenant.service.js';

const userService = new UserService();

export class UserController {
  async listUsers(req: AuthRequest, res: Response) {
    try {
      const schoolId = req.user?.role === 'SCHOOL_ADMIN'
        ? await TenantService.requireUserSchoolId(req.user.userId, req.user.role)
        : undefined;

      const filters = {
        role: req.query.role as any,
        isActive: req.query.isActive === undefined ? undefined : req.query.isActive === 'true',
        schoolId,
      };

      const users = await userService.getAllUsers(filters);
      res.status(200).json(users);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async toggleStatus(req: AuthRequest, res: Response) {
    const id = req.params.id as string;
    const { isActive } = req.body;

    try {
      if (typeof isActive !== 'boolean') {
        return res.status(400).json({ message: 'isActive must be a boolean' });
      }

      await userService.updateUserStatus(id, isActive, req.user!);
      res.status(200).json({ message: `User ${isActive ? 'activated' : 'deactivated'} successfully` });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async getMe(req: AuthRequest, res: Response) {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    try {
      const user = await userService.getUserById(req.user.userId);
      res.status(200).json(user);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
