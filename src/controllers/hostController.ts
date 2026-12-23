import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { HostService } from "../services/hostService";
import { CreateHostHotelInput } from "../schemas/hostSchema";

const hostService = new HostService();

export class HostController {
  async createHotel(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const ownerId = req.user!.id || req.user!.uid;
      const payload = req.body as CreateHostHotelInput;

      const hotel = await hostService.createHotel(ownerId, payload);

      res.status(201).json({
        success: true,
        data: hotel,
      });
    } catch (error) {
      next(error);
    }
  }

  async listMyHotels(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const ownerId = req.user!.id || req.user!.uid;
      const hotels = await hostService.listMyHotels(ownerId);

      res.status(200).json({
        success: true,
        count: hotels.length,
        data: hotels,
      });
    } catch (error) {
      next(error);
    }
  }
}
