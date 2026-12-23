import { z } from "zod";

export const createHostRoomSchema = z.object({
  title: z
    .string({ error: "O título do quarto é obrigatório." })
    .trim()
    .min(2, "O título do quarto deve ter ao menos 2 caracteres.")
    .max(120, "O título do quarto deve ter no máximo 120 caracteres."),
  subtitle: z
    .string()
    .trim()
    .max(200, "O subtítulo deve ter no máximo 200 caracteres.")
    .optional(),
  pricePerNight: z
    .number({ error: "O preço por diária é obrigatório." })
    .positive("O preço por diária deve ser maior que zero."),
  capacity: z
    .number()
    .int("A capacidade deve ser um número inteiro.")
    .min(1, "A capacidade mínima é de 1 hóspede.")
    .max(20, "A capacidade máxima por quarto é 20 hóspedes.")
    .default(2),
  totalUnits: z
    .number()
    .int("A quantidade de unidades deve ser um número inteiro.")
    .min(1, "Informe ao menos 1 unidade disponível.")
    .max(500, "Quantidade de unidades excede o limite permitido.")
    .default(1),
  tags: z.array(z.string().trim().min(1)).default([]),
});

export const createHostHotelSchema = z.object({
  name: z
    .string({ error: "O nome do hotel é obrigatório." })
    .trim()
    .min(3, "O nome do hotel deve ter ao menos 3 caracteres.")
    .max(150, "O nome do hotel deve ter no máximo 150 caracteres."),
  description: z
    .string()
    .trim()
    .max(2000, "A descrição deve ter no máximo 2000 caracteres.")
    .optional(),
  about: z
    .string()
    .trim()
    .max(3000, "As informações adicionais devem ter no máximo 3000 caracteres.")
    .optional(),
  address: z
    .string({ error: "O endereço é obrigatório." })
    .trim()
    .min(5, "O endereço deve ter ao menos 5 caracteres.")
    .max(250, "O endereço deve ter no máximo 250 caracteres."),
  city: z
    .string({ error: "A cidade é obrigatória." })
    .trim()
    .min(2, "A cidade deve ter ao menos 2 caracteres.")
    .max(100, "A cidade deve ter no máximo 100 caracteres."),
  state: z
    .string({ error: "O estado (UF) é obrigatório." })
    .trim()
    .min(2, "Informe a sigla ou nome do estado.")
    .max(50, "O estado deve ter no máximo 50 caracteres."),
  mapEmbedUrl: z.string().trim().optional(),
  photos: z
    .array(z.string().trim().url("Informe URLs válidas para as fotos."))
    .min(1, "Adicione ao menos 1 foto do hotel."),
  amenities: z.array(z.string().trim().min(1)).default([]),
  rooms: z
    .array(createHostRoomSchema)
    .min(1, "Cadastre ao menos 1 categoria de quarto."),
});

export type CreateHostHotelInput = z.infer<typeof createHostHotelSchema>;
