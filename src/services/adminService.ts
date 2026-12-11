import { prisma } from "../config/prisma";
import {
  systemConfigService,
  type SystemSettingsDTO,
  type UpdateSystemSettingsInput,
} from "./systemConfigService";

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
}
