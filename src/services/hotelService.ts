import { BookingStatus, HotelStatus, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { NotificationService } from "./notificationService";
import { NotFoundError } from "../errors/AppError";
import { logger } from "../utils/logger";
import {
  filterHotelsByAvailability,
  formatHotelList,
  parseSearchDates,
} from "../utils/hotelFormatters";

const notificationService = new NotificationService();

export interface HotelSearchQuery {
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  amenities?: string[];
  checkIn?: string;
  checkOut?: string;
}

export interface CreateQuestionDTO {
  hotelId: string;
  userId: string;
  userName?: string;
  userAvatar?: string | null;
  question: string;
}

export class HotelService {
  /**
   * Monta o select enxuto para listagem de hotéis (GET /api/hotels),
   * trazendo reservas conflitantes apenas quando datas são informadas.
   */
  private buildListSelect(searchCheckIn?: Date, searchCheckOut?: Date) {
    return {
      id: true,
      name: true,
      description: true,
      address: true,
      city: true,
      state: true,
      ratingScore: true,
      reviewCount: true,
      photos: true,
      amenities: true,
      rooms: {
        where: { isAvailable: true },
        select: {
          id: true,
          pricePerNight: true,
          capacity: true,
          totalUnits: true,
          isAvailable: true,
          ...(searchCheckIn && searchCheckOut
            ? {
                bookings: {
                  where: {
                    OR: [
                      { status: BookingStatus.CONFIRMED },
                      {
                        status: {
                          in: [
                            BookingStatus.PENDING_PAYMENT,
                            BookingStatus.PENDING,
                          ],
                        },
                        createdAt: {
                          gte: new Date(Date.now() - 2 * 60 * 60 * 1000),
                        },
                      },
                    ],
                    checkIn: { lt: searchCheckOut },
                    checkOut: { gt: searchCheckIn },
                  },
                  select: { id: true },
                },
              }
            : {}),
        },
        orderBy: { pricePerNight: "asc" as const },
      },
    };
  }

  private async resolveRequesterVisibility(requesterUid?: string): Promise<{
    isAdmin: boolean;
    userId: string | null;
  }> {
    if (!requesterUid) {
      return { isAdmin: false, userId: null };
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ id: requesterUid }, { firebaseUid: requesterUid }],
      },
      select: { id: true, role: true },
    });

    return {
      isAdmin: user?.role === "ADMIN",
      userId: user?.id ?? null,
    };
  }

  private applyVisibilityFilter(
    whereClause: Prisma.HotelWhereInput,
    visibility: { isAdmin: boolean; userId: string | null },
  ): void {
    if (visibility.isAdmin) {
      return;
    }

    if (visibility.userId) {
      const existingAnd = Array.isArray(whereClause.AND)
        ? whereClause.AND
        : whereClause.AND
          ? [whereClause.AND]
          : [];
      whereClause.AND = [
        ...existingAnd,
        {
          OR: [
            { status: HotelStatus.APPROVED },
            { ownerId: visibility.userId },
          ],
        },
      ];
      return;
    }

    whereClause.status = HotelStatus.APPROVED;
  }

  async listHotels(filters: HotelSearchQuery, requesterUid?: string) {
    const { city, minPrice, maxPrice, guests, amenities, checkIn, checkOut } =
      filters;
    const searchTerm = city?.trim().toLowerCase() || "";
    const { searchCheckIn, searchCheckOut } = parseSearchDates(
      checkIn,
      checkOut,
    );
    const listSelect = this.buildListSelect(searchCheckIn, searchCheckOut);
    const visibility = await this.resolveRequesterVisibility(requesterUid);

    // CASO 1: Busca geral (Sem termo de cidade)
    if (!searchTerm) {
      const whereClause: Prisma.HotelWhereInput = {};
      this.applyVisibilityFilter(whereClause, visibility);
      this.applyFilters(whereClause, { minPrice, maxPrice, guests, amenities });

      const hotels = await prisma.hotel.findMany({
        where: whereClause,
        select: listSelect,
        orderBy: [{ ratingScore: "desc" }],
      });

      const availableHotels = filterHotelsByAvailability(
        hotels,
        searchCheckIn,
        searchCheckOut,
      );

      return {
        hotels: formatHotelList(availableHotels, true),
        searchScope: "all",
        searchTerm: "",
      };
    }

    // PASSO 1: Procura se a cidade/termo pesquisado já existe diretamente no banco
    const directMatchWhere: Prisma.HotelWhereInput = {
      OR: [
        { city: { contains: searchTerm, mode: "insensitive" } },
        { state: { equals: searchTerm, mode: "insensitive" } },
      ],
    };
    this.applyVisibilityFilter(directMatchWhere, visibility);

    const directMatch = await prisma.hotel.findFirst({
      where: directMatchWhere,
      select: { state: true },
    });

    const targetState = directMatch?.state || null;

    // PASSO 2: Puxa os resultados do estado no banco
    const whereClause: Prisma.HotelWhereInput = {
      state: { equals: targetState || "RJ", mode: "insensitive" },
    };

    this.applyVisibilityFilter(whereClause, visibility);
    this.applyFilters(whereClause, { minPrice, maxPrice, guests, amenities });

    let hotels = await prisma.hotel.findMany({
      where: whereClause,
      select: listSelect,
      orderBy: [{ ratingScore: "desc" }],
    });

    hotels = filterHotelsByAvailability(hotels, searchCheckIn, searchCheckOut);

    // PASSO 3: Ordena colocando a cidade pesquisada no topo
    if (hotels.length > 0) {
      hotels.sort((a, b) => {
        const aIsCity = a.city.toLowerCase().includes(searchTerm);
        const bIsCity = b.city.toLowerCase().includes(searchTerm);

        if (aIsCity && !bIsCity) return -1;
        if (!aIsCity && bIsCity) return 1;
        return (b.ratingScore ?? 0) - (a.ratingScore ?? 0);
      });

      return {
        hotels: formatHotelList(hotels, true),
        searchScope: "state_results",
        searchTerm: city || "",
      };
    }

    // PASSO 4: Fallback de segurança se não houver resultados no estado
    const fallbackWhere: Prisma.HotelWhereInput = {};
    this.applyVisibilityFilter(fallbackWhere, visibility);

    hotels = await prisma.hotel.findMany({
      where: fallbackWhere,
      take: 6,
      select: listSelect,
      orderBy: [{ ratingScore: "desc" }],
    });

    hotels = filterHotelsByAvailability(hotels, searchCheckIn, searchCheckOut);

    return {
      hotels: formatHotelList(hotels, true),
      searchScope: "fallback",
      searchTerm: city || "",
    };
  }

  private applyFilters(
    whereClause: Prisma.HotelWhereInput,
    filters: {
      minPrice?: number;
      maxPrice?: number;
      guests?: number;
      amenities?: string[];
    },
  ) {
    const { minPrice, maxPrice, guests, amenities } = filters;

    if (amenities && amenities.length > 0) {
      whereClause.amenities = { hasEvery: amenities };
    }

    if (
      minPrice !== undefined ||
      maxPrice !== undefined ||
      guests !== undefined
    ) {
      whereClause.rooms = {
        some: {
          isAvailable: true,
          ...(guests ? { capacity: { gte: Number(guests) } } : {}),
          ...(minPrice !== undefined || maxPrice !== undefined
            ? {
                pricePerNight: {
                  ...(minPrice !== undefined ? { gte: Number(minPrice) } : {}),
                  ...(maxPrice !== undefined ? { lte: Number(maxPrice) } : {}),
                },
              }
            : {}),
        },
      };
    }
  }

  async getHotelById(id: string, requesterUid?: string) {
    const hotel = await prisma.hotel.findUnique({
      where: { id },
      include: {
        rooms: { where: { isAvailable: true } },
        reviews: {
          take: 3,
          orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
        },
        questions: {
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { name: true, avatar: true },
            },
          },
        },
      },
    });

    if (!hotel) return null;

    if (hotel.status !== HotelStatus.APPROVED) {
      const visibility = await this.resolveRequesterVisibility(requesterUid);
      const isOwner =
        visibility.userId !== null && hotel.ownerId === visibility.userId;
      if (!visibility.isAdmin && !isOwner) {
        return null;
      }
    }

    const [formattedHotel] = formatHotelList([hotel]);
    return formattedHotel;
  }

  async createQuestion(data: CreateQuestionDTO) {
    await prisma.user.upsert({
      where: { id: data.userId },
      update: {
        ...(data.userName ? { name: data.userName } : {}),
        ...(data.userAvatar ? { avatar: data.userAvatar } : {}),
      },
      create: {
        id: data.userId,
        firebaseUid: data.userId,
        name: data.userName || "Hóspede",
        email: `${data.userId}@guest.com`,
        avatar: data.userAvatar || null,
      },
    });

    return await prisma.hotelQuestion.create({
      data: {
        hotelId: data.hotelId,
        userId: data.userId,
        question: data.question,
      },
      include: {
        user: {
          select: { name: true, avatar: true },
        },
      },
    });
  }

  async answerQuestion(questionId: string, answer: string) {
    const question = await prisma.hotelQuestion.findUnique({
      where: { id: questionId },
      include: { hotel: true },
    });

    if (!question) {
      throw new NotFoundError("Dúvida não encontrada.");
    }

    const updated = await prisma.hotelQuestion.update({
      where: { id: questionId },
      data: { answer },
      include: {
        hotel: true,
      },
    });

    try {
      await notificationService.createUserNotification({
        userId: question.userId,
        type: "QUESTION_ANSWERED",
        title: "Sua dúvida foi respondida!",
        message: `O anfitrião de ${question.hotel.name} respondeu à sua dúvida.`,
        actionUrl: `/hotel/${question.hotelId}`,
        metadata: {
          hotelId: question.hotelId,
          questionId: question.id,
          answer,
        },
      });
    } catch (err) {
      logger.warn(
        {
          err,
          hotelId: question.hotelId,
          questionId: question.id,
          userId: question.userId,
        },
        "Aviso ao disparar notificação de resposta à dúvida",
      );
    }

    return updated;
  }
}
