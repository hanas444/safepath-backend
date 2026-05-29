import { Response } from 'express';
import { UserService } from './user.service.js';
import { AuthRequest } from '../../middleware/auth.middleware.js';

const userService = new UserService();

export class UserController {
  async listUsers(req: AuthRequest, res: Response) {
    try {
      const filters = {
        role: req.query.role as any,
        isActive: req.query.isActive === 'false' ? false : true,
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
      await userService.updateUserStatus(id, isActive);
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
