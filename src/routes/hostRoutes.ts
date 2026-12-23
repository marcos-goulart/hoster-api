import { Router } from "express";
import { HostController } from "../controllers/hostController";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "../middlewares/authMiddleware";
import { requireHostOrAdmin } from "../middlewares/requireHostOrAdmin";
import { validateRequest } from "../middlewares/validateRequest";
import { createHostHotelSchema } from "../schemas/hostSchema";

const router = Router();
const hostController = new HostController();

router.use(authMiddleware, requireHostOrAdmin);

router.post(
  "/hotels",
  validateRequest({ body: createHostHotelSchema }),
  (req, res, next) =>
    hostController.createHotel(req as AuthenticatedRequest, res, next),
);

router.get("/hotels", (req, res, next) =>
  hostController.listMyHotels(req as AuthenticatedRequest, res, next),
);

export default router;
