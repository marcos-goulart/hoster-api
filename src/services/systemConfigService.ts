import { prisma } from "../config/prisma";

export const SYSTEM_CONFIG_KEYS = {
  PAYMENT_TTL_MINUTES: "PAYMENT_TTL_MINUTES",
  MIN_CANCELLATION_HOURS: "MIN_CANCELLATION_HOURS",
  SERVICE_FEE_PERCENTAGE: "SERVICE_FEE_PERCENTAGE",
  AUTO_APPROVE_HOTELS: "AUTO_APPROVE_HOTELS",
  MAINTENANCE_MODE: "MAINTENANCE_MODE",
} as const;

export type SystemConfigKey =
  (typeof SYSTEM_CONFIG_KEYS)[keyof typeof SYSTEM_CONFIG_KEYS];

export const DEFAULT_CONFIG_VALUES: Record<
  SystemConfigKey,
  { value: number | boolean; description: string }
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
    value: false,
    description: "Aprovação automática de novos hotéis cadastrados por hosts",
  },
  MAINTENANCE_MODE: {
    value: false,
    description: "Modo de manutenção global exibido para hóspedes no site",
  },
};

export interface SystemSettingsDTO {
  paymentTtlMinutes: number;
  minCancellationHours: number;
  serviceFeePercentage: number;
  autoApproveHotels: boolean;
  maintenanceMode: boolean;
}

export interface UpdateSystemSettingsInput {
  paymentTtlMinutes?: number;
  minCancellationHours?: number;
  serviceFeePercentage?: number;
  autoApproveHotels?: boolean;
  maintenanceMode?: boolean;
}

function parseNumericConfig(rawValue: string | undefined, fallback: number): number {
  if (rawValue === undefined) return fallback;
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseBooleanConfig(
  rawValue: string | undefined,
  fallback: boolean,
): boolean {
  if (rawValue === undefined) return fallback;
  const normalized = rawValue.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return fallback;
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
            SYSTEM_CONFIG_KEYS.AUTO_APPROVE_HOTELS,
            SYSTEM_CONFIG_KEYS.MAINTENANCE_MODE,
          ],
        },
      },
    });

    const map = new Map(rows.map((row) => [row.key, row.value]));

    return {
      paymentTtlMinutes: parseNumericConfig(
        map.get(SYSTEM_CONFIG_KEYS.PAYMENT_TTL_MINUTES),
        Number(DEFAULT_CONFIG_VALUES.PAYMENT_TTL_MINUTES.value),
      ),
      minCancellationHours: parseNumericConfig(
        map.get(SYSTEM_CONFIG_KEYS.MIN_CANCELLATION_HOURS),
        Number(DEFAULT_CONFIG_VALUES.MIN_CANCELLATION_HOURS.value),
      ),
      serviceFeePercentage: parseNumericConfig(
        map.get(SYSTEM_CONFIG_KEYS.SERVICE_FEE_PERCENTAGE),
        Number(DEFAULT_CONFIG_VALUES.SERVICE_FEE_PERCENTAGE.value),
      ),
      autoApproveHotels: parseBooleanConfig(
        map.get(SYSTEM_CONFIG_KEYS.AUTO_APPROVE_HOTELS),
        Boolean(DEFAULT_CONFIG_VALUES.AUTO_APPROVE_HOTELS.value),
      ),
      maintenanceMode: parseBooleanConfig(
        map.get(SYSTEM_CONFIG_KEYS.MAINTENANCE_MODE),
        Boolean(DEFAULT_CONFIG_VALUES.MAINTENANCE_MODE.value),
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

    return parseBooleanConfig(
      row?.value,
      Boolean(DEFAULT_CONFIG_VALUES.AUTO_APPROVE_HOTELS.value),
    );
  }

  async getPublicSettings(): Promise<{ maintenanceMode: boolean }> {
    const row = await prisma.systemConfig.findUnique({
      where: { key: SYSTEM_CONFIG_KEYS.MAINTENANCE_MODE },
      select: { value: true },
    });

    return {
      maintenanceMode: parseBooleanConfig(
        row?.value,
        Boolean(DEFAULT_CONFIG_VALUES.MAINTENANCE_MODE.value),
      ),
    };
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

    if (payload.autoApproveHotels !== undefined) {
      updates.push({
        key: SYSTEM_CONFIG_KEYS.AUTO_APPROVE_HOTELS,
        value: String(payload.autoApproveHotels),
        description: DEFAULT_CONFIG_VALUES.AUTO_APPROVE_HOTELS.description,
      });
    }

    if (payload.maintenanceMode !== undefined) {
      updates.push({
        key: SYSTEM_CONFIG_KEYS.MAINTENANCE_MODE,
        value: String(payload.maintenanceMode),
        description: DEFAULT_CONFIG_VALUES.MAINTENANCE_MODE.description,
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
