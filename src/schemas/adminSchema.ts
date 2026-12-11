import { z } from "zod";

export const updateSettingsSchema = z
  .object({
    paymentTtlMinutes: z
      .number()
      .int("paymentTtlMinutes deve ser um número inteiro.")
      .positive("paymentTtlMinutes deve ser maior que zero.")
      .optional(),
    minCancellationHours: z
      .number()
      .int("minCancellationHours deve ser um número inteiro.")
      .min(0, "minCancellationHours não pode ser negativo.")
      .optional(),
    serviceFeePercentage: z
      .number()
      .min(0, "serviceFeePercentage não pode ser negativo.")
      .max(100, "serviceFeePercentage não pode exceder 100.")
      .optional(),
  })
  .refine(
    (data) =>
      data.paymentTtlMinutes !== undefined ||
      data.minCancellationHours !== undefined ||
      data.serviceFeePercentage !== undefined,
    {
      message: "Informe ao menos uma configuração para atualização.",
    },
  );

export const auditQuerySchema = z.object({
  q: z
    .string({ error: "O parâmetro de busca 'q' é obrigatório." })
    .trim()
    .min(1, "O parâmetro de busca 'q' não pode estar vazio."),
});
