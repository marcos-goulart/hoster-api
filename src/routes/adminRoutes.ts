import { Router } from "express";
import { AdminController } from "../controllers/adminController";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "../middlewares/authMiddleware";
import { requireAdmin } from "../middlewares/requireAdmin";
import { validateRequest } from "../middlewares/validateRequest";
import {
  adminCancelBookingSchema,
  adminIdParamSchema,
  auditQuerySchema,
  updateHotelStatusSchema,
  updateSettingsSchema,
  updateUserRoleSchema,
} from "../schemas/adminSchema";

const router = Router();
const adminController = new AdminController();

router.use(authMiddleware, requireAdmin);

router.get("/dashboard", (req, res, next) =>
  adminController.getDashboard(req as AuthenticatedRequest, res, next),
);

router.get(
  "/audit",
  validateRequest({ query: auditQuerySchema }),
  (req, res, next) =>
    adminController.audit(req as AuthenticatedRequest, res, next),
);

router.get("/settings", (req, res, next) =>
  adminController.getSettings(req as AuthenticatedRequest, res, next),
);

router.patch(
  "/settings",
  validateRequest({ body: updateSettingsSchema }),
  (req, res, next) =>
    adminController.updateSettings(req as AuthenticatedRequest, res, next),
);

router.put(
  "/settings",
  validateRequest({ body: updateSettingsSchema }),
  (req, res, next) =>
    adminController.updateSettings(req as AuthenticatedRequest, res, next),
);

router.patch(
  "/users/:id/role",
  validateRequest({ params: adminIdParamSchema, body: updateUserRoleSchema }),
  (req, res, next) =>
    adminController.updateUserRole(req as AuthenticatedRequest, res, next),
);

router.post(
  "/bookings/:id/cancel",
  validateRequest({ params: adminIdParamSchema, body: adminCancelBookingSchema }),
  (req, res, next) =>
    adminController.cancelBooking(req as AuthenticatedRequest, res, next),
);

router.get("/hotels/pending", (req, res, next) =>
  adminController.getPendingHotels(req as AuthenticatedRequest, res, next),
);

router.patch(
  "/hotels/:id/status",
  validateRequest({ params: adminIdParamSchema, body: updateHotelStatusSchema }),
  (req, res, next) =>
    adminController.updateHotelStatus(req as AuthenticatedRequest, res, next),
);

export default router;
