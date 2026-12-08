export interface RoomSummary {
  id: string;
  pricePerNight: number;
  capacity: number;
  totalUnits: number;
  isAvailable: boolean;
  bookings?: Array<{ id: string }>;
}

export interface HotelWithRooms<TRoom extends RoomSummary = RoomSummary> {
  id: string;
  city: string;
  ratingScore: number | null;
  photos: string[];
  rooms: TRoom[];
}

export function formatHotelList<
  TRoom extends RoomSummary,
  THotel extends HotelWithRooms<TRoom>,
>(hotels: THotel[], isSummary = false): Array<THotel & { price: number }> {
  return hotels.map((hotel) => {
    const lowestRoomPrice =
      hotel.rooms && hotel.rooms.length > 0
        ? Math.min(...hotel.rooms.map((r) => r.pricePerNight))
        : 0;

    if (isSummary) {
      const firstPhoto =
        Array.isArray(hotel.photos) && hotel.photos.length > 0
          ? [hotel.photos[0]]
          : [];

      return {
        ...hotel,
        photos: firstPhoto,
        price: lowestRoomPrice,
      };
    }

    return {
      ...hotel,
      price: lowestRoomPrice,
    };
  });
}

export function parseSearchDates(
  checkIn?: string,
  checkOut?: string,
): {
  searchCheckIn?: Date;
  searchCheckOut?: Date;
} {
  if (!checkIn || !checkOut) return {};

  const checkInStr = String(checkIn).trim();
  const checkOutStr = String(checkOut).trim();

  if (!checkInStr || !checkOutStr) return {};

  const dIn = checkInStr.includes("T")
    ? new Date(checkInStr)
    : new Date(`${checkInStr}T00:00:00.000Z`);

  const dOut = checkOutStr.includes("T")
    ? new Date(checkOutStr)
    : new Date(`${checkOutStr}T00:00:00.000Z`);

  if (
    Number.isNaN(dIn.getTime()) ||
    Number.isNaN(dOut.getTime()) ||
    dIn >= dOut
  ) {
    return {};
  }

  return { searchCheckIn: dIn, searchCheckOut: dOut };
}

export function filterHotelsByAvailability<
  TRoom extends RoomSummary,
  THotel extends HotelWithRooms<TRoom>,
>(
  hotels: THotel[],
  searchCheckIn?: Date,
  searchCheckOut?: Date,
): THotel[] {
  if (!searchCheckIn || !searchCheckOut) {
    return hotels;
  }

  return hotels
    .map((hotel) => {
      const availableRooms = (hotel.rooms || []).filter((room) => {
        const conflictingCount = Array.isArray(room.bookings)
          ? room.bookings.length
          : 0;
        const totalUnits =
          typeof room.totalUnits === "number" && room.totalUnits > 0
            ? room.totalUnits
            : 1;

        return conflictingCount < totalUnits;
      });

      const sanitizedRooms = availableRooms.map((room) => {
        const { bookings: _bookings, ...rest } = room;
        return rest as unknown as TRoom;
      });

      return {
        ...hotel,
        rooms: sanitizedRooms,
      };
    })
    .filter((hotel) => hotel.rooms.length > 0);
}
