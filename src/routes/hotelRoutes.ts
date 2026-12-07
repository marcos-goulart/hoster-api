import { Router } from "express";
import { HotelController } from "../controllers/hotelController";
import { authMiddleware } from "../middlewares/authMiddleware";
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
  validateRequest({ query: listHotelsQuerySchema }),
  (req, res, next) => {
    res.setHeader(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=300",
    );
    return hotelController.getHotels(req, res, next);
  },
);

router.get(
  "/:id",
  validateRequest({ params: hotelIdParamSchema }),
  (req, res, next) => {
    res.setHeader(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=300",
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
