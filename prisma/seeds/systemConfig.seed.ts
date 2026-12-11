import { prisma } from "../../src/config/prisma";

export const DEFAULT_SYSTEM_CONFIGS = [
  {
    key: "PAYMENT_TTL_MINUTES",
    value: "120",
    description:
      "Tempo de expiração em minutos para reservas em PENDING_PAYMENT",
  },
  {
    key: "MIN_CANCELLATION_HOURS",
    value: "24",
    description:
      "Antecedência mínima em horas para cancelamento gratuito de reservas",
  },
  {
    key: "SERVICE_FEE_PERCENTAGE",
    value: "10",
    description: "Percentual da taxa de serviço aplicada às reservas",
  },
] as const;

export async function seedSystemConfigs(): Promise<void> {
  for (const config of DEFAULT_SYSTEM_CONFIGS) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: {},
      create: {
        key: config.key,
        value: config.value,
        description: config.description,
      },
    });
  }
}
