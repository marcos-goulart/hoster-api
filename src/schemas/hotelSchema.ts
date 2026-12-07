import { z } from "zod";

const optionalPositiveInt = z.preprocess(
  (val) => (val === "" || val === undefined || val === null ? undefined : val),
  z.coerce
    .number()
    .int("O número de hóspedes deve ser inteiro.")
    .positive("O número de hóspedes deve ser maior que zero.")
    .optional(),
);

const optionalNonNegativeNumber = z.preprocess(
  (val) => (val === "" || val === undefined || val === null ? undefined : val),
  z.coerce.number().nonnegative("O preço não pode ser negativo.").optional(),
);

export const hotelIdParamSchema = z.object({
  id: z.string().trim().min(1, "ID do hotel é obrigatório."),
});

export const listHotelsQuerySchema = z.object({
  city: z.string().trim().optional(),
  minPrice: optionalNonNegativeNumber,
  maxPrice: optionalNonNegativeNumber,
  guests: optionalPositiveInt,
  amenities: z.union([z.string(), z.array(z.string())]).optional(),
  checkIn: z.string().trim().optional(),
  checkOut: z.string().trim().optional(),
});

export const addQuestionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "A pergunta deve ser informada e não pode estar vazia.")
    .max(1000, "A pergunta deve ter no máximo 1000 caracteres."),
});
