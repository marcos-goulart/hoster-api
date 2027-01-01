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
    autoApproveHotels: z.boolean().optional(),
    maintenanceMode: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.paymentTtlMinutes !== undefined ||
      data.minCancellationHours !== undefined ||
      data.serviceFeePercentage !== undefined ||
      data.autoApproveHotels !== undefined ||
      data.maintenanceMode !== undefined,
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

export const adminIdParamSchema = z.object({
  id: z.string().trim().min(1, "ID é obrigatório."),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["GUEST", "HOST", "ADMIN"]),
});

export const adminCancelBookingSchema = z.preprocess(
  (val) => val ?? {},
  z.object({
    reason: z
      .string()
      .trim()
      .min(1, "O motivo não pode estar vazio.")
      .max(500, "O motivo deve ter no máximo 500 caracteres.")
      .optional(),
  }),
);

export const updateHotelStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "PAUSED"]),
  rejectionReason: z
    .string()
    .trim()
    .min(1, "O motivo da rejeição não pode estar vazio.")
    .max(500, "O motivo da rejeição deve ter no máximo 500 caracteres.")
    .optional(),
});
