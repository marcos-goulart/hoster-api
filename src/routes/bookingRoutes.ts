import { Router } from "express";
import { BookingController } from "../controllers/bookingController";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validateRequest";
import {
  bookingIdParamSchema,
  createBookingSchema,
} from "../schemas/bookingSchema";

const router = Router();
const bookingController = new BookingController();

router.use(authMiddleware as any);

router.post(
  "/",
  validateRequest({ body: createBookingSchema }),
  (req, res, next) =>
    bookingController.create(req as AuthenticatedRequest, res, next),
);
router.patch(
  "/:id/confirm",
  validateRequest({ params: bookingIdParamSchema }),
  (req, res, next) =>
    bookingController.confirm(req as AuthenticatedRequest, res, next),
);
router.patch(
  "/:id/cancel",
  validateRequest({ params: bookingIdParamSchema }),
  (req, res, next) =>
    bookingController.cancel(req as AuthenticatedRequest, res, next),
);
router.get("/my-bookings", (req, res, next) =>
  bookingController.listMyBookings(req as AuthenticatedRequest, res, next),
);
router.get(
  "/:id",
  validateRequest({ params: bookingIdParamSchema }),
  (req, res, next) =>
    bookingController.getById(req as AuthenticatedRequest, res, next),
);
router.post(
  "/:id/payment-reminder",
  validateRequest({ params: bookingIdParamSchema }),
  (req, res, next) =>
    bookingController.paymentReminder(req as AuthenticatedRequest, res, next),
);

export default router;
