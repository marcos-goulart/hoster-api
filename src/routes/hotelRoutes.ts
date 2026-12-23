import { Router } from "express";
import { HotelController } from "../controllers/hotelController";
import {
  authMiddleware,
  optionalAuthMiddleware,
} from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validateRequest";
import {
  addQuestionSchema,
  hotelIdParamSchema,
  listHotelsQuerySchema,
} from "../schemas/hotelSchema";

const router = Router();
const hotelController = new HotelController();

router.get(
  "/",
  optionalAuthMiddleware,
  validateRequest({ query: listHotelsQuerySchema }),
  (req, res, next) => {
    res.setHeader(
      "Cache-Control",
      req.headers.authorization
        ? "private, no-cache"
        : "public, max-age=60, stale-while-revalidate=300",
    );
    return hotelController.getHotels(req, res, next);
  },
);

router.get(
  "/:id",
  optionalAuthMiddleware,
  validateRequest({ params: hotelIdParamSchema }),
  (req, res, next) => {
    res.setHeader(
      "Cache-Control",
      req.headers.authorization
        ? "private, no-cache"
        : "public, max-age=60, stale-while-revalidate=300",
    );
    return hotelController.getHotelById(req, res, next);
  },
);

router.post(
  "/:id/questions",
  authMiddleware,
  validateRequest({ params: hotelIdParamSchema, body: addQuestionSchema }),
  (req, res, next) => hotelController.addQuestion(req, res, next),
);

export default router;
