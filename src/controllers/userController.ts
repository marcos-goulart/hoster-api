import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { UserService } from "../services/userService";

const userService = new UserService();

export class UserController {
  async getMe(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { uid, email, name } = req.user!;
      const dbUser = await userService.syncUser(uid, email, name);

      res.status(200).json({
        success: true,
        message: "Token Firebase validado com sucesso!",
        role: dbUser.role,
        user: {
          ...req.user,
          id: dbUser.id,
          role: dbUser.role,
          phone: dbUser.phone,
          document: dbUser.document,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getFavorites(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const favorites = await userService.getFavorites(userId);
      res.status(200).json({ success: true, data: favorites });
    } catch (error) {
      next(error);
    }
  }

  async addFavorite(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { hotelId } = req.body;
      const favorite = await userService.addFavorite(userId, hotelId);
      res.status(201).json({ success: true, data: favorite });
    } catch (error) {
      next(error);
    }
  }

  async removeFavorite(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { hotelId } = req.params;
      await userService.removeFavorite(userId, String(hotelId));
      res
        .status(200)
        .json({ success: true, message: "Favorito removido com sucesso" });
    } catch (error) {
      next(error);
    }
  }
}
