import { HotelStatus, UserRole } from "@prisma/client";
import { prisma } from "../config/prisma";
import { NotFoundError, ValidationError } from "../errors/AppError";
import { formatBookingDTO } from "../utils/bookingCalculations";
import { logger } from "../utils/logger";
import { NotificationService } from "./notificationService";
import {
  systemConfigService,
  type SystemSettingsDTO,
  type UpdateSystemSettingsInput,
} from "./systemConfigService";

const notificationService = new NotificationService();

export interface MonthlyRevenuePoint {
  month: string;
  revenue: number;
}

export interface DashboardMetricsDTO {
  totalHotels: number;
  totalUsers: number;
  averageRating: number;
  totalReviews: number;
  occupancy: {
    occupiedUnits: number;
    totalUnits: number;
    occupancyRate: number;
  };
  revenue: {
    total: number;
    byStatus: {
      CONFIRMED: number;
      PENDING_PAYMENT: number;
      CANCELLED: number;
    };
    monthly: MonthlyRevenuePoint[];
  };
}

export class AdminService {
  async getDashboardMetrics(): Promise<DashboardMetricsDTO> {
    const now = new Date();
    const twelveMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
    );

    const [
      totalHotels,
      totalUsers,
      reviewStats,
      roomStats,
      occupiedUnits,
      groupedBookings,
      recentConfirmedBookings,
    ] = await Promise.all([
      prisma.hotel.count(),
      prisma.user.count(),
      prisma.review.aggregate({
        _avg: { rating: true },
        _count: { id: true },
      }),
      prisma.room.aggregate({
        where: { isAvailable: true },
        _sum: { totalUnits: true },
      }),
      prisma.booking.count({
        where: {
          status: { in: ["CONFIRMED", "PENDING_PAYMENT", "PENDING"] },
          checkIn: { lte: now },
          checkOut: { gt: now },
        },
      }),
      prisma.booking.groupBy({
        by: ["status"],
        _sum: { totalPrice: true },
      }),
      prisma.booking.findMany({
        where: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
          createdAt: { gte: twelveMonthsAgo },
        },
        select: {
          totalPrice: true,
          createdAt: true,
        },
      }),
    ]);

    const totalUnits = roomStats._sum.totalUnits ?? 0;
    const occupancyRate =
      totalUnits > 0
        ? Number(((occupiedUnits / totalUnits) * 100).toFixed(2))
        : 0;

    const byStatus = {
      CONFIRMED: 0,
      PENDING_PAYMENT: 0,
      CANCELLED: 0,
    };

    let totalRevenue = 0;

    for (const group of groupedBookings) {
      const amount = Number((group._sum.totalPrice ?? 0).toFixed(2));
      if (group.status === "CONFIRMED" || group.status === "COMPLETED") {
        byStatus.CONFIRMED = Number((byStatus.CONFIRMED + amount).toFixed(2));
        totalRevenue = Number((totalRevenue + amount).toFixed(2));
      } else if (
        group.status === "PENDING_PAYMENT" ||
        group.status === "PENDING"
      ) {
        byStatus.PENDING_PAYMENT = Number(
          (byStatus.PENDING_PAYMENT + amount).toFixed(2),
        );
      } else if (group.status === "CANCELLED") {
        byStatus.CANCELLED = Number((byStatus.CANCELLED + amount).toFixed(2));
      }
    }

    const monthlyMap = new Map<string, number>();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
      );
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, 0);
    }

    for (const b of recentConfirmedBookings) {
      const d = new Date(b.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      if (monthlyMap.has(key)) {
        monthlyMap.set(
          key,
          Number(((monthlyMap.get(key) ?? 0) + b.totalPrice).toFixed(2)),
        );
      }
    }

    const monthly: MonthlyRevenuePoint[] = Array.from(
      monthlyMap.entries(),
    ).map(([month, revenue]) => ({ month, revenue }));

    return {
      totalHotels,
      totalUsers,
      averageRating: Number((reviewStats._avg.rating ?? 0).toFixed(2)),
      totalReviews: reviewStats._count.id,
      occupancy: {
        occupiedUnits,
        totalUnits,
        occupancyRate,
      },
      revenue: {
        total: totalRevenue,
        byStatus,
        monthly,
      },
    };
  }

  async searchAudit(query: string) {
    const q = query.trim();

    const [users, bookings, hotels] = await Promise.all([
      prisma.user.findMany({
        where: {
          OR: [
            { id: q },
            { firebaseUid: q },
            { email: { contains: q, mode: "insensitive" } },
            { document: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          firebaseUid: true,
          name: true,
          email: true,
          role: true,
          document: true,
          phone: true,
          createdAt: true,
        },
        take: 25,
        orderBy: { createdAt: "desc" },
      }),
      prisma.booking.findMany({
        where: {
          OR: [
            { id: q },
            { userId: q },
            { guestEmail: { contains: q, mode: "insensitive" } },
            { guestDocument: { contains: q, mode: "insensitive" } },
            { guestFullName: { contains: q, mode: "insensitive" } },
          ],
        },
        include: {
          room: {
            include: {
              hotel: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                  state: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        take: 25,
        orderBy: { createdAt: "desc" },
      }),
      prisma.hotel.findMany({
        where: {
          OR: [
            { id: q },
            { name: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          city: true,
          state: true,
          status: true,
          rejectionReason: true,
          ratingScore: true,
          reviewCount: true,
          createdAt: true,
        },
        take: 25,
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      query: q,
      users,
      bookings,
      hotels,
    };
  }

  async getSettings(): Promise<SystemSettingsDTO> {
    return await systemConfigService.getAllSettings();
  }

  async updateSettings(
    payload: UpdateSystemSettingsInput,
  ): Promise<SystemSettingsDTO> {
    return await systemConfigService.updateSettings(payload);
  }

  async updateUserRole(
    targetUserId: string,
    newRole: UserRole,
    requesterUid: string,
  ) {
    const targetUser = await prisma.user.findFirst({
      where: {
        OR: [{ id: targetUserId }, { firebaseUid: targetUserId }],
      },
    });

    if (!targetUser) {
      throw new NotFoundError("Usuário não encontrado.");
    }

    if (
      (targetUser.id === requesterUid ||
        targetUser.firebaseUid === requesterUid) &&
      newRole !== "ADMIN"
    ) {
      throw new ValidationError(
        "Você não pode rebaixar seu próprio papel de administrador.",
      );
    }

    return await prisma.user.update({
      where: { id: targetUser.id },
      data: { role: newRole },
      select: {
        id: true,
        firebaseUid: true,
        name: true,
        email: true,
        role: true,
        document: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async cancelBookingByAdmin(bookingId: string, reason?: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        room: {
          include: {
            hotel: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundError("Reserva não encontrada.");
    }

    if (booking.status === "CANCELLED") {
      throw new ValidationError("Esta reserva já se encontra cancelada.");
    }

    if (booking.status === "COMPLETED") {
      throw new ValidationError(
        "Não é possível cancelar uma reserva já concluída.",
      );
    }

    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: { status: "CANCELLED" },
      include: {
        room: {
          include: {
            hotel: true,
          },
        },
      },
    });

    try {
      const hotelName = updated.room.hotel?.name || "hotel";
      const reasonSuffix = reason ? ` Motivo: ${reason}` : "";

      await notificationService.createUserNotification({
        userId: updated.userId,
        type: "BOOKING_CANCELLED",
        title: "Reserva cancelada pela administração",
        message: `Sua reserva no ${hotelName} foi cancelada pela equipe administrativa.${reasonSuffix}`,
        actionUrl: "/minhas-viagens",
        metadata: {
          bookingId: updated.id,
          hotelName,
          cancelledByAdmin: true,
          ...(reason ? { reason } : {}),
        },
      });
    } catch (err) {
      logger.warn(
        { err, bookingId: updated.id, userId: updated.userId },
        "Aviso ao disparar notificação de cancelamento administrativo",
      );
    }

    return formatBookingDTO(updated);
  }

  async getPendingHotels() {
    return await prisma.hotel.findMany({
      where: { status: HotelStatus.PENDING_APPROVAL },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        rooms: {
          orderBy: { pricePerNight: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async updateHotelStatus(
    hotelId: string,
    status: "APPROVED" | "REJECTED" | "PAUSED",
    rejectionReason?: string,
  ) {
    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
    });

    if (!hotel) {
      throw new NotFoundError("Hotel não encontrado.");
    }

    const updated = await prisma.hotel.update({
      where: { id: hotelId },
      data: {
        status,
        rejectionReason: status === "REJECTED" ? (rejectionReason ?? null) : null,
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        rooms: true,
      },
    });

    if (updated.ownerId) {
      try {
        const statusMessages: Record<
          "APPROVED" | "REJECTED" | "PAUSED",
          { title: string; message: string }
        > = {
          APPROVED: {
            title: "Hotel aprovado!",
            message: `Seu estabelecimento "${updated.name}" foi aprovado e já está visível para reservas na Hoster.`,
          },
          REJECTED: {
            title: "Anúncio de hotel não aprovado",
            message: `O cadastro do estabelecimento "${updated.name}" foi rejeitado pela administração.${rejectionReason ? ` Motivo: ${rejectionReason}` : ""}`,
          },
          PAUSED: {
            title: "Anúncio de hotel pausado",
            message: `O estabelecimento "${updated.name}" foi pausado temporariamente pela administração.`,
          },
        };

        const notif = statusMessages[status];

        await notificationService.createUserNotification({
          userId: updated.ownerId,
          type: "SYSTEM_ANNOUNCEMENT",
          title: notif.title,
          message: notif.message,
          actionUrl: "/anunciar",
          metadata: {
            hotelId: updated.id,
            status,
            ...(rejectionReason ? { rejectionReason } : {}),
          },
        });
      } catch (err) {
        logger.warn(
          { err, hotelId: updated.id, ownerId: updated.ownerId },
          "Aviso ao disparar notificação de alteração de status do hotel",
        );
      }
    }

    return updated;
  }
}
