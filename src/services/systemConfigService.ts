import { prisma } from "../config/prisma";

export const SYSTEM_CONFIG_KEYS = {
  PAYMENT_TTL_MINUTES: "PAYMENT_TTL_MINUTES",
  MIN_CANCELLATION_HOURS: "MIN_CANCELLATION_HOURS",
  SERVICE_FEE_PERCENTAGE: "SERVICE_FEE_PERCENTAGE",
  AUTO_APPROVE_HOTELS: "AUTO_APPROVE_HOTELS",
} as const;

export type SystemConfigKey =
  (typeof SYSTEM_CONFIG_KEYS)[keyof typeof SYSTEM_CONFIG_KEYS];

export const DEFAULT_CONFIG_VALUES: Record<
  SystemConfigKey,
  { value: number; description: string }
> = {
  PAYMENT_TTL_MINUTES: {
    value: 120,
    description:
      "Tempo de expiração em minutos para reservas em PENDING_PAYMENT",
  },
  MIN_CANCELLATION_HOURS: {
    value: 24,
    description:
      "Antecedência mínima em horas para cancelamento gratuito de reservas",
  },
  SERVICE_FEE_PERCENTAGE: {
    value: 10,
    description: "Percentual da taxa de serviço aplicada às reservas",
  },
  AUTO_APPROVE_HOTELS: {
    value: 0,
    description: "Aprovação automática de novos hotéis cadastrados por hosts",
  },
};

export interface SystemSettingsDTO {
  paymentTtlMinutes: number;
  minCancellationHours: number;
  serviceFeePercentage: number;
}

export interface UpdateSystemSettingsInput {
  paymentTtlMinutes?: number;
  minCancellationHours?: number;
  serviceFeePercentage?: number;
}

function parseNumericConfig(rawValue: string | undefined, fallback: number): number {
  if (rawValue === undefined) return fallback;
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export class SystemConfigService {
  async getAllSettings(): Promise<SystemSettingsDTO> {
    const rows = await prisma.systemConfig.findMany({
      where: {
        key: {
          in: [
            SYSTEM_CONFIG_KEYS.PAYMENT_TTL_MINUTES,
            SYSTEM_CONFIG_KEYS.MIN_CANCELLATION_HOURS,
            SYSTEM_CONFIG_KEYS.SERVICE_FEE_PERCENTAGE,
          ],
        },
      },
    });

    const map = new Map(rows.map((row) => [row.key, row.value]));

    return {
      paymentTtlMinutes: parseNumericConfig(
        map.get(SYSTEM_CONFIG_KEYS.PAYMENT_TTL_MINUTES),
        DEFAULT_CONFIG_VALUES.PAYMENT_TTL_MINUTES.value,
      ),
      minCancellationHours: parseNumericConfig(
        map.get(SYSTEM_CONFIG_KEYS.MIN_CANCELLATION_HOURS),
        DEFAULT_CONFIG_VALUES.MIN_CANCELLATION_HOURS.value,
      ),
      serviceFeePercentage: parseNumericConfig(
        map.get(SYSTEM_CONFIG_KEYS.SERVICE_FEE_PERCENTAGE),
        DEFAULT_CONFIG_VALUES.SERVICE_FEE_PERCENTAGE.value,
      ),
    };
  }

  async getSystemRules(): Promise<{
    paymentTtlMs: number;
    minCancellationNoticeMs: number;
    serviceFeePercentage: number;
  }> {
    const settings = await this.getAllSettings();
    return {
      paymentTtlMs: settings.paymentTtlMinutes * 60 * 1000,
      minCancellationNoticeMs: settings.minCancellationHours * 60 * 60 * 1000,
      serviceFeePercentage: settings.serviceFeePercentage,
    };
  }

  async isAutoApproveHotelsEnabled(): Promise<boolean> {
    const row = await prisma.systemConfig.findUnique({
      where: { key: SYSTEM_CONFIG_KEYS.AUTO_APPROVE_HOTELS },
      select: { value: true },
    });

    if (!row) return false;
    const normalized = row.value.trim().toLowerCase();
    return normalized === "true" || normalized === "1";
  }

  async updateSettings(
    payload: UpdateSystemSettingsInput,
  ): Promise<SystemSettingsDTO> {
    const updates: Array<{
      key: SystemConfigKey;
      value: string;
      description: string;
    }> = [];

    if (payload.paymentTtlMinutes !== undefined) {
      updates.push({
        key: SYSTEM_CONFIG_KEYS.PAYMENT_TTL_MINUTES,
        value: String(payload.paymentTtlMinutes),
        description: DEFAULT_CONFIG_VALUES.PAYMENT_TTL_MINUTES.description,
      });
    }

    if (payload.minCancellationHours !== undefined) {
      updates.push({
        key: SYSTEM_CONFIG_KEYS.MIN_CANCELLATION_HOURS,
        value: String(payload.minCancellationHours),
        description: DEFAULT_CONFIG_VALUES.MIN_CANCELLATION_HOURS.description,
      });
    }

    if (payload.serviceFeePercentage !== undefined) {
      updates.push({
        key: SYSTEM_CONFIG_KEYS.SERVICE_FEE_PERCENTAGE,
        value: String(payload.serviceFeePercentage),
        description: DEFAULT_CONFIG_VALUES.SERVICE_FEE_PERCENTAGE.description,
      });
    }

    if (updates.length > 0) {
      await prisma.$transaction(
        updates.map((item) =>
          prisma.systemConfig.upsert({
            where: { key: item.key },
            update: { value: item.value },
            create: {
              key: item.key,
              value: item.value,
              description: item.description,
            },
          }),
        ),
      );
    }

    return await this.getAllSettings();
  }
}

export const systemConfigService = new SystemConfigService();
