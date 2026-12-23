import { HotelStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { CreateHostHotelInput } from "../schemas/hostSchema";
import { systemConfigService } from "./systemConfigService";
import { formatHotelList } from "../utils/hotelFormatters";
import { logger } from "../utils/logger";

export class HostService {
  async createHotel(ownerId: string, payload: CreateHostHotelInput) {
    const autoApprove = await systemConfigService.isAutoApproveHotelsEnabled();
    const initialStatus = autoApprove
      ? HotelStatus.APPROVED
      : HotelStatus.PENDING_APPROVAL;

    const hotel = await prisma.hotel.create({
      data: {
        name: payload.name,
        description: payload.description ?? null,
        about: payload.about ?? null,
        address: payload.address,
        city: payload.city,
        state: payload.state,
        mapEmbedUrl: payload.mapEmbedUrl ?? null,
        photos: payload.photos,
        amenities: payload.amenities,
        status: initialStatus,
        ownerId,
        rooms: {
          create: payload.rooms.map((room) => ({
            title: room.title,
            subtitle: room.subtitle ?? null,
            pricePerNight: room.pricePerNight,
            capacity: room.capacity,
            totalUnits: room.totalUnits,
            tags: room.tags,
            isAvailable: true,
          })),
        },
      },
      include: {
        rooms: true,
      },
    });

    logger.info(
      { hotelId: hotel.id, ownerId, status: hotel.status },
      "Novo hotel cadastrado por anfitrião",
    );

    const [formattedHotel] = formatHotelList([hotel]);
    return formattedHotel;
  }

  async listMyHotels(ownerId: string) {
    const hotels = await prisma.hotel.findMany({
      where: { ownerId },
      include: {
        rooms: {
          orderBy: { pricePerNight: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return formatHotelList(hotels);
  }
}
