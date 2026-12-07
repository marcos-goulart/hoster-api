import { z } from "zod";

export const addFavoriteSchema = z.object({
  hotelId: z.string().trim().min(1, "hotelId é obrigatório."),
});

export const favoriteHotelParamSchema = z.object({
  hotelId: z.string().trim().min(1, "hotelId é obrigatório."),
});
