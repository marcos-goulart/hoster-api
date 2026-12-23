import { NextFunction, Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { HotelService } from "../services/hotelService";
import { NotFoundError } from "../errors/AppError";

const hotelService = new HotelService();

export class HotelController {
  async getHotels(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { city, minPrice, maxPrice, guests, amenities, checkIn, checkOut } =
        req.query as {
          city?: string;
          minPrice?: number;
          maxPrice?: number;
          guests?: number;
          amenities?: string | string[];
          checkIn?: string;
          checkOut?: string;
        };

      const parsedAmenities = amenities
        ? Array.isArray(amenities)
          ? amenities
          : amenities.split(",")
        : undefined;

      const result = await hotelService.listHotels(
        {
          city,
          minPrice,
          maxPrice,
          guests,
          amenities: parsedAmenities,
          checkIn,
          checkOut,
        },
        (req as AuthenticatedRequest).user?.uid,
      );

      res.status(200).json({
        success: true,
        count: result.hotels.length,
        searchScope: result.searchScope,
        searchTerm: result.searchTerm,
        data: result.hotels,
      });
    } catch (error) {
      next(error);
    }
  }

  async getHotelById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const hotel = await hotelService.getHotelById(
        String(id),
        (req as AuthenticatedRequest).user?.uid,
      );

      if (!hotel) {
        throw new NotFoundError("Acomodação não encontrada.");
      }

      res.status(200).json({
        success: true,
        data: hotel,
      });
    } catch (error) {
      next(error);
    }
  }

  async addQuestion(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id: hotelId } = req.params;
      const { question } = req.body as { question: string };
      const userId = req.user!.uid;
      const userName =
        req.user!.name || req.user!.email?.split("@")[0] || "Hóspede";
      const userAvatar = req.user!.picture || null;

      const newQuestion = await hotelService.createQuestion({
        hotelId: String(hotelId),
        userId,
        userName,
        userAvatar,
        question,
      });

      res.status(201).json({
        success: true,
        data: newQuestion,
      });
    } catch (error) {
      next(error);
    }
  }
}
