import { Response } from "express";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { BookingService } from "../services/bookingService";

const bookingService = new BookingService();

export class BookingController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.uid;
      const userEmail = req.user!.email;

      const booking = await bookingService.createBooking({
        userId,
        userEmail,
        ...req.body,
      });

      res.status(201).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || "Erro ao processar reserva.",
      });
    }
  }

  async confirm(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const booking = await bookingService.confirmBooking(String(id), userId);
      res.status(200).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || "Erro ao confirmar pagamento da reserva.",
      });
    }
  }

  async cancel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const booking = await bookingService.cancelBooking(String(id), userId);
      res.status(200).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || "Erro ao cancelar reserva.",
      });
    }
  }

  async listMyBookings(
    req: AuthenticatedRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const bookings = await bookingService.getUserBookings(userId);
      res.status(200).json({ success: true, data: bookings });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Erro ao carregar histórico de viagens",
      });
    }
  }

  async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const booking = await bookingService.getBookingById(String(id), userId);
      res.status(200).json({ success: true, data: booking });
    } catch (error: any) {
      const statusCode = error.statusCode || 400;
      res.status(statusCode).json({
        success: false,
        error: error.message || "Erro ao carregar detalhes da reserva.",
      });
    }
  }

  async paymentReminder(
    req: AuthenticatedRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.uid;
      const { id } = req.params;

      const result = await bookingService.sendPaymentReminder(
        String(id),
        userId,
      );
      res.status(200).json({ success: true, data: result });
    } catch (error: any) {
      const statusCode = error.statusCode || 400;
      res.status(statusCode).json({
        success: false,
        error: error.message || "Erro ao registrar lembrete de pagamento.",
      });
    }
  }
}
