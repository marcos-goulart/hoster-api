import { NotificationType } from "@prisma/client";
import { z } from "zod";

export const notificationIdParamSchema = z.object({
  id: z.string().trim().min(1, "ID da notificação é obrigatório."),
});

export const broadcastNotificationSchema = z.object({
  type: z.enum(NotificationType),
  title: z.string().trim().min(1, "O título da notificação é obrigatório."),
  message: z.string().trim().min(1, "A mensagem da notificação é obrigatória."),
  actionUrl: z.string().trim().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});
