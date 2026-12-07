import { Router } from "express";
import { NotificationController } from "../controllers/notificationController";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "../middlewares/authMiddleware";
import { requireAdmin } from "../middlewares/requireAdmin";
import { validateRequest } from "../middlewares/validateRequest";
import {
  broadcastNotificationSchema,
  notificationIdParamSchema,
} from "../schemas/notificationSchema";

const router = Router();
const notificationController = new NotificationController();

// Todas as rotas de notificações exigem autenticação
router.use(authMiddleware as any);

router.get("/", (req, res, next) =>
  notificationController.list(req as AuthenticatedRequest, res, next),
);

router.patch("/read-all", (req, res, next) =>
  notificationController.markAllAsRead(req as AuthenticatedRequest, res, next),
);

router.patch(
  "/:id/read",
  validateRequest({ params: notificationIdParamSchema }),
  (req, res, next) =>
    notificationController.markAsRead(req as AuthenticatedRequest, res, next),
);

router.delete(
  "/:id",
  validateRequest({ params: notificationIdParamSchema }),
  (req, res, next) =>
    notificationController.delete(req as AuthenticatedRequest, res, next),
);

router.delete("/", (req, res, next) =>
  notificationController.deleteAll(req as AuthenticatedRequest, res, next),
);

router.post(
  "/broadcast",
  requireAdmin as any,
  validateRequest({ body: broadcastNotificationSchema }),
  (req, res, next) =>
    notificationController.broadcast(req as AuthenticatedRequest, res, next),
);

export default router;
