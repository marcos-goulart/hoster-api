import { z } from "zod";

const isValidDateString = (value: string): boolean => {
  const date = value.includes("T")
    ? new Date(value)
    : new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime());
};

export const bookingIdParamSchema = z.object({
  id: z.string().trim().min(1, "ID da reserva é obrigatório."),
});

export const createBookingSchema = z
  .object({
    hotelId: z.string().trim().min(1, "hotelId é obrigatório."),
    roomId: z.string().trim().min(1, "roomId é obrigatório."),
    checkIn: z
      .string()
      .trim()
      .min(1, "checkIn é obrigatório.")
      .refine(isValidDateString, "Data de check-in inválida."),
    checkOut: z
      .string()
      .trim()
      .min(1, "checkOut é obrigatório.")
      .refine(isValidDateString, "Data de check-out inválida."),
    period: z.string().trim().optional(),
    totalPrice: z.coerce
      .number()
      .positive("totalPrice deve ser maior que zero."),
    guestName: z.string().trim().min(2, "Nome do hóspede é obrigatório."),
    guestCpf: z.string().trim().min(3, "Documento do hóspede é obrigatório."),
    guestPhone: z.string().trim().min(5, "Telefone do hóspede é obrigatório."),
    guestsCount: z.coerce.number().int().positive().optional(),
    status: z
      .enum(["PENDING_PAYMENT", "CONFIRMED", "COMPLETED", "CANCELLED"])
      .optional(),
  })
  .refine(
    (data) => {
      const checkInDate = data.checkIn.includes("T")
        ? new Date(data.checkIn)
        : new Date(`${data.checkIn}T00:00:00.000Z`);
      const checkOutDate = data.checkOut.includes("T")
        ? new Date(data.checkOut)
        : new Date(`${data.checkOut}T00:00:00.000Z`);
      return checkOutDate > checkInDate;
    },
    {
      message: "A data de check-out deve ser posterior à data de check-in.",
      path: ["checkOut"],
    },
  );
