import { NextFunction, Response } from "express";
import { UserRole } from "@prisma/client";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { AdminService } from "../services/adminService";
import type { UpdateSystemSettingsInput } from "../services/systemConfigService";

const adminService = new AdminService();

export class AdminController {
  async getDashboard(
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const data = await adminService.getDashboardMetrics();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async audit(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { q } = req.query as { q: string };
      const data = await adminService.searchAudit(q);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getSettings(
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const data = await adminService.getSettings();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async updateSettings(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const payload = req.body as UpdateSystemSettingsInput;
      const data = await adminService.updateSettings(payload);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async updateUserRole(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { role } = req.body as { role: UserRole };
      const requesterUid = req.user!.uid;

      const data = await adminService.updateUserRole(
        String(id),
        role,
        requesterUid,
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async cancelBooking(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { reason } = (req.body || {}) as { reason?: string };

      const data = await adminService.cancelBookingByAdmin(String(id), reason);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
