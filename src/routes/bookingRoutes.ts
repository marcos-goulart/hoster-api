import { Router } from "express";
import { BookingController } from "../controllers/bookingController";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "../middlewares/authMiddleware";

const router = Router();
const bookingController = new BookingController();

router.use(authMiddleware as any);

router.post("/", (req, res) =>
  bookingController.create(req as AuthenticatedRequest, res),
);
router.patch("/:id/confirm", (req, res) =>
  bookingController.confirm(req as AuthenticatedRequest, res),
);
router.patch("/:id/cancel", (req, res) =>
  bookingController.cancel(req as AuthenticatedRequest, res),
);
router.get("/my-bookings", (req, res) =>
  bookingController.listMyBookings(req as AuthenticatedRequest, res),
);
router.get("/:id", (req, res) =>
  bookingController.getById(req as AuthenticatedRequest, res),
);
router.post("/:id/payment-reminder", (req, res) =>
  bookingController.paymentReminder(req as AuthenticatedRequest, res),
);

export default router;
