export const DEFAULT_SERVICE_FEE = 120.0;

export function parseUtcDate(value: string): Date {
  return value.includes("T")
    ? new Date(value)
    : new Date(`${value}T00:00:00.000Z`);
}

export function calculateBookingNightsAndRate(
  checkIn: string,
  checkOut: string,
  totalPrice: number,
  serviceFee = DEFAULT_SERVICE_FEE,
): {
  checkInDate: Date;
  checkOutDate: Date;
  nights: number;
  roomPricePerNight: number;
} {
  const checkInDate = parseUtcDate(checkIn);
  const checkOutDate = parseUtcDate(checkOut);

  const diffTime = Math.abs(checkOutDate.getTime() - checkInDate.getTime());
  const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
  const computedRate = (totalPrice - serviceFee) / nights;

  return {
    checkInDate,
    checkOutDate,
    nights,
    roomPricePerNight: computedRate > 0 ? computedRate : totalPrice,
  };
}

export function isBookingPaymentExpired(
  status: string,
  createdAt: Date,
  expirationMs: number,
  nowMs = Date.now(),
): boolean {
  return (
    ["PENDING_PAYMENT", "PENDING"].includes(status) &&
    nowMs - createdAt.getTime() > expirationMs
  );
}

export function formatBookingDTO<
  T extends { guestsCount: number; room: { hotel: unknown } },
>(booking: T): T & { hotel: T["room"]["hotel"]; guests: number } {
  return {
    ...booking,
    hotel: booking.room.hotel,
    guests: booking.guestsCount,
  };
}
