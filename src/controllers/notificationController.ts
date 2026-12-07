import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { NotificationService } from "../services/notificationService";

const notificationService = new NotificationService();

export class NotificationController {
  async list(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const data = await notificationService.getUserNotifications(userId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;
      const data = await notificationService.markAsRead(userId, String(id));
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async markAllAsRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      await notificationService.markAllAsRead(userId);
      res.status(200).json({
        success: true,
        message: "Todas as notificações foram marcadas como lidas.",
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;
      await notificationService.deleteNotification(userId, String(id));
      res
        .status(200)
        .json({ success: true, message: "Notificação excluída com sucesso." });
    } catch (error) {
      next(error);
    }
  }

  async deleteAll(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      await notificationService.deleteAllNotifications(userId);
      res.status(200).json({
        success: true,
        message: "Todas as notificações foram excluídas com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  }

  async broadcast(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { type, title, message, actionUrl, metadata } = req.body;

      const notification =
        await notificationService.broadcastGlobalNotification({
          type,
          title,
          message,
          actionUrl,
          metadata,
        });

      res.status(201).json({ success: true, data: notification });
    } catch (error) {
      next(error);
    }
  }
}
