import { Router } from "express";
import { UserController } from "../controllers/userController";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validateRequest";
import {
  addFavoriteSchema,
  favoriteHotelParamSchema,
} from "../schemas/userSchema";

const router = Router();
const userController = new UserController();

router.use(authMiddleware as any);

router.get("/favorites", (req, res, next) =>
  userController.getFavorites(req as AuthenticatedRequest, res, next),
);
router.post(
  "/favorites",
  validateRequest({ body: addFavoriteSchema }),
  (req, res, next) =>
    userController.addFavorite(req as AuthenticatedRequest, res, next),
);
router.delete(
  "/favorites/:hotelId",
  validateRequest({ params: favoriteHotelParamSchema }),
  (req, res, next) =>
    userController.removeFavorite(req as AuthenticatedRequest, res, next),
);

export default router;
