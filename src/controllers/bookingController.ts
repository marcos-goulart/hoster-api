import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { BookingService } from "../services/bookingService";

const bookingService = new BookingService();

export class BookingController {
  async create(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const userEmail = req.user!.email;

      const booking = await bookingService.createBooking({
        userId,
        userEmail,
        ...req.body,
      });

      res.status(201).json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  }

  async confirm(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const booking = await bookingService.confirmBooking(String(id), userId);
      res.status(200).json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  }

  async cancel(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const booking = await bookingService.cancelBooking(String(id), userId);
      res.status(200).json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  }

  async listMyBookings(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const bookings = await bookingService.getUserBookings(userId);
      res.status(200).json({ success: true, data: bookings });
    } catch (error) {
      next(error);
    }
  }

  async getById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const booking = await bookingService.getBookingById(String(id), userId);
      res.status(200).json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  }

  async paymentReminder(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const result = await bookingService.sendPaymentReminder(
        String(id),
        userId,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
