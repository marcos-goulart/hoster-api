import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firebaseAuth } from "../config/firebase";

describe("Admin API & SystemConfig (Integration, RBAC & Dynamic Rules)", () => {
  const timestamp = Date.now();
  const guestUid = `test-admin-guest-${timestamp}`;
  const adminUid = `test-admin-root-${timestamp}`;
  let hotelTestId: string;
  let roomTestId: string;
  let bookingTestId: string;
  let originalSettings: {
    paymentTtlMinutes: number;
    minCancellationHours: number;
    serviceFeePercentage: number;
    autoApproveHotels: boolean;
    maintenanceMode: boolean;
  };

  beforeAll(async () => {
    vi.spyOn(firebaseAuth, "verifyIdToken").mockImplementation(
      async (token: string) => {
        if (token === "token-admin-test-guest") {
          return {
            uid: guestUid,
            email: `guest-admin-${timestamp}@teste.com`,
            name: "Guest Admin Test",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        if (token === "token-admin-test-root") {
          return {
            uid: adminUid,
            email: `root-admin-${timestamp}@teste.com`,
            name: "Root Admin Test",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        throw new Error("Token inválido");
      },
    );

    const [, , hotel] = await Promise.all([
      prisma.user.upsert({
        where: { id: guestUid },
        update: { role: "GUEST" },
        create: {
          id: guestUid,
          firebaseUid: guestUid,
          name: "Guest Admin Test",
          email: `guest-admin-${timestamp}@teste.com`,
          role: "GUEST",
          document: `999.${timestamp.toString().slice(-6)}-00`,
        },
      }),
      prisma.user.upsert({
        where: { id: adminUid },
        update: { role: "ADMIN" },
        create: {
          id: adminUid,
          firebaseUid: adminUid,
          name: "Root Admin Test",
          email: `root-admin-${timestamp}@teste.com`,
          role: "ADMIN",
        },
      }),
      prisma.hotel.create({
        data: {
          name: `Hotel Admin Test ${timestamp}`,
          address: "Av. Admin, 100",
          city: "Curitiba",
          state: "PR",
          photos: [
            "https://images.unsplash.com/photo-1566073771259-6a8506099945",
          ],
          amenities: ["Wi-Fi"],
          rooms: {
            create: [
              {
                title: "Suíte Admin",
                pricePerNight: 500,
                capacity: 2,
                totalUnits: 2,
              },
            ],
          },
        },
        include: { rooms: true },
      }),
    ]);

    hotelTestId = hotel.id;
    roomTestId = hotel.rooms[0].id;

    // Reserva com check-in em 36 horas para testar regra dinâmica de cancelamento
    const checkIn = new Date(Date.now() + 36 * 60 * 60 * 1000);
    const checkOut = new Date(Date.now() + 60 * 60 * 60 * 1000);
    const booking = await prisma.booking.create({
      data: {
        userId: guestUid,
        roomId: roomTestId,
        checkIn,
        checkOut,
        nights: 1,
        guestsCount: 2,
        roomPricePerNight: 500,
        totalPrice: 620,
        status: "CONFIRMED",
        guestFullName: "Guest Admin Test",
        guestEmail: `guest-admin-${timestamp}@teste.com`,
        guestDocument: `888.${timestamp.toString().slice(-6)}-11`,
        guestPhone: "(41) 99999-8888",
      },
    });
    bookingTestId = booking.id;

    const initialRes = await request(app)
      .get("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root");
    originalSettings = initialRes.body.data as typeof originalSettings;
  });

  afterAll(async () => {
    if (originalSettings) {
      await request(app)
        .patch("/api/admin/settings")
        .set("Authorization", "Bearer token-admin-test-root")
        .send(originalSettings);
    }

    await prisma.$transaction([
      prisma.notification.deleteMany({
        where: { userId: { in: [guestUid, adminUid] } },
      }),
      prisma.booking.deleteMany({ where: { id: bookingTestId } }),
      prisma.hotel.deleteMany({ where: { id: hotelTestId } }),
      prisma.user.deleteMany({ where: { id: { in: [guestUid, adminUid] } } }),
    ]);
    vi.restoreAllMocks();
  });

  it("deve bloquear acesso sem token (401) e com usuário GUEST (403)", async () => {
    const noTokenDash = await request(app).get("/api/admin/dashboard");
    expect(noTokenDash.status).toBe(401);

    const guestDash = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", "Bearer token-admin-test-guest");
    expect(guestDash.status).toBe(403);

    const guestSettings = await request(app)
      .get("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-guest");
    expect(guestSettings.status).toBe(403);

    const guestAudit = await request(app)
      .get("/api/admin/audit?q=teste")
      .set("Authorization", "Bearer token-admin-test-guest");
    expect(guestAudit.status).toBe(403);
  });

  it("GET /api/admin/dashboard - deve retornar KPIs e receita consolidada para ADMIN", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", "Bearer token-admin-test-root");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const data = res.body.data;
    expect(typeof data.totalHotels).toBe("number");
    expect(typeof data.totalUsers).toBe("number");
    expect(typeof data.averageRating).toBe("number");
    expect(data.occupancy).toHaveProperty("occupiedUnits");
    expect(data.occupancy).toHaveProperty("totalUnits");
    expect(data.occupancy).toHaveProperty("occupancyRate");
    expect(data.revenue).toHaveProperty("total");
    expect(data.revenue.byStatus).toHaveProperty("CONFIRMED");
    expect(data.revenue.byStatus).toHaveProperty("PENDING_PAYMENT");
    expect(data.revenue.byStatus).toHaveProperty("CANCELLED");
    expect(Array.isArray(data.revenue.monthly)).toBe(true);
    expect(data.revenue.monthly).toHaveLength(12);
  });

  it("GET e PATCH /api/admin/settings - deve validar entrada, persistir e refletir regra no cancelamento", async () => {
    const invalidRes = await request(app)
      .patch("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root")
      .send({
        paymentTtlMinutes: -10,
        minCancellationHours: -1,
        serviceFeePercentage: 150,
      });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.code).toBe("VALIDATION_ERROR");

    const emptyRes = await request(app)
      .patch("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root")
      .send({});
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.code).toBe("VALIDATION_ERROR");

    // Aumenta antecedência mínima para 48h -> reserva em 36h não pode ser cancelada
    const updateTo48 = await request(app)
      .patch("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root")
      .send({ minCancellationHours: 48 });
    expect(updateTo48.status).toBe(200);
    expect(updateTo48.body.data.minCancellationHours).toBe(48);

    const blockedCancel = await request(app)
      .patch(`/api/bookings/${bookingTestId}/cancel`)
      .set("Authorization", "Bearer token-admin-test-guest");
    expect(blockedCancel.status).toBe(400);
    expect(blockedCancel.body.error).toContain("48 horas");

    // Restaura antecedência para 24h -> reserva em 36h agora pode ser cancelada
    const updateTo24 = await request(app)
      .patch("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root")
      .send({ minCancellationHours: 24 });
    expect(updateTo24.status).toBe(200);
    expect(updateTo24.body.data.minCancellationHours).toBe(24);

    const allowedCancel = await request(app)
      .patch(`/api/bookings/${bookingTestId}/cancel`)
      .set("Authorization", "Bearer token-admin-test-guest");
    expect(allowedCancel.status).toBe(200);
    expect(allowedCancel.body.data.status).toBe("CANCELLED");
  });

  it("GET /api/admin/audit - deve buscar por e-mail, documento, ID e validar parâmetro q", async () => {
    const missingQuery = await request(app)
      .get("/api/admin/audit")
      .set("Authorization", "Bearer token-admin-test-root");
    expect(missingQuery.status).toBe(400);
    expect(missingQuery.body.code).toBe("VALIDATION_ERROR");

    const byEmail = await request(app)
      .get(`/api/admin/audit?q=guest-admin-${timestamp}@teste.com`)
      .set("Authorization", "Bearer token-admin-test-root");
    expect(byEmail.status).toBe(200);
    expect(
      (byEmail.body.data.users as Array<{ id: string }>).some(
        (u) => u.id === guestUid,
      ),
    ).toBe(true);
    expect(
      (byEmail.body.data.bookings as Array<{ id: string }>).some(
        (b) => b.id === bookingTestId,
      ),
    ).toBe(true);

    const byDocument = await request(app)
      .get(`/api/admin/audit?q=888.${timestamp.toString().slice(-6)}-11`)
      .set("Authorization", "Bearer token-admin-test-root");
    expect(byDocument.status).toBe(200);
    expect(
      (byDocument.body.data.bookings as Array<{ id: string }>).some(
        (b) => b.id === bookingTestId,
      ),
    ).toBe(true);

    const byHotelId = await request(app)
      .get(`/api/admin/audit?q=${hotelTestId}`)
      .set("Authorization", "Bearer token-admin-test-root");
    expect(byHotelId.status).toBe(200);
    const matchedHotel = (
      byHotelId.body.data.hotels as Array<{
        id: string;
        status?: string;
        rejectionReason?: string | null;
      }>
    ).find((h) => h.id === hotelTestId);
    expect(matchedHotel).toBeDefined();
    expect(matchedHotel?.status).toBe("APPROVED");
    expect(matchedHotel).toHaveProperty("rejectionReason");
  });

  it("GET/PATCH/PUT /api/admin/settings e GET /api/settings/public - deve gerenciar AUTO_APPROVE_HOTELS e MAINTENANCE_MODE", async () => {
    const initialGet = await request(app)
      .get("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root");
    expect(initialGet.status).toBe(200);
    expect(typeof initialGet.body.data.autoApproveHotels).toBe("boolean");
    expect(typeof initialGet.body.data.maintenanceMode).toBe("boolean");

    const updateRes = await request(app)
      .put("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root")
      .send({
        autoApproveHotels: true,
        maintenanceMode: true,
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.autoApproveHotels).toBe(true);
    expect(updateRes.body.data.maintenanceMode).toBe(true);

    const publicRes = await request(app).get("/api/settings/public");
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.maintenanceMode).toBe(true);
    expect(publicRes.body.data.maintenanceMode).toBe(true);

    // Garante que rotas admin continuam funcionando mesmo em modo manutenção
    const adminDash = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", "Bearer token-admin-test-root");
    expect(adminDash.status).toBe(200);

    // Restaura flags para false
    const resetRes = await request(app)
      .patch("/api/admin/settings")
      .set("Authorization", "Bearer token-admin-test-root")
      .send({
        autoApproveHotels: false,
        maintenanceMode: false,
      });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.autoApproveHotels).toBe(false);
    expect(resetRes.body.data.maintenanceMode).toBe(false);

    const publicAfterReset = await request(app).get("/api/settings/public");
    expect(publicAfterReset.status).toBe(200);
    expect(publicAfterReset.body.maintenanceMode).toBe(false);
  });

  it("PATCH /api/admin/users/:id/role - deve alterar papel por ADMIN e bloquear auto-rebaixamento (400)", async () => {
    const promoteRes = await request(app)
      .patch(`/api/admin/users/${guestUid}/role`)
      .set("Authorization", "Bearer token-admin-test-root")
      .send({ role: "HOST" });

    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.success).toBe(true);
    expect(promoteRes.body.data.role).toBe("HOST");

    const revertRes = await request(app)
      .patch(`/api/admin/users/${guestUid}/role`)
      .set("Authorization", "Bearer token-admin-test-root")
      .send({ role: "GUEST" });
    expect(revertRes.status).toBe(200);
    expect(revertRes.body.data.role).toBe("GUEST");

    const selfDemoteRes = await request(app)
      .patch(`/api/admin/users/${adminUid}/role`)
      .set("Authorization", "Bearer token-admin-test-root")
      .send({ role: "GUEST" });

    expect(selfDemoteRes.status).toBe(400);
    expect(selfDemoteRes.body.code).toBe("VALIDATION_ERROR");

    const invalidRoleRes = await request(app)
      .patch(`/api/admin/users/${guestUid}/role`)
      .set("Authorization", "Bearer token-admin-test-root")
      .send({ role: "SUPERUSER" });

    expect(invalidRoleRes.status).toBe(400);
    expect(invalidRoleRes.body.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/admin/bookings/:id/cancel - deve cancelar reserva manualmente (mesmo <24h) e bloquear se já cancelada", async () => {
    // Reserva com check-in em apenas 6 horas (bloqueada para hóspede, permitida para admin)
    const urgentBooking = await prisma.booking.create({
      data: {
        userId: guestUid,
        roomId: roomTestId,
        checkIn: new Date(Date.now() + 6 * 60 * 60 * 1000),
        checkOut: new Date(Date.now() + 30 * 60 * 60 * 1000),
        nights: 1,
        guestsCount: 1,
        roomPricePerNight: 500,
        totalPrice: 620,
        status: "CONFIRMED",
        guestFullName: "Guest Urgent Test",
        guestEmail: `guest-admin-${timestamp}@teste.com`,
        guestDocument: "000.000.000-00",
        guestPhone: "(41) 99999-8888",
      },
    });

    try {
      const cancelRes = await request(app)
        .post(`/api/admin/bookings/${urgentBooking.id}/cancel`)
        .set("Authorization", "Bearer token-admin-test-root")
        .send({ reason: "Solicitação de suporte prioritário" });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.success).toBe(true);
      expect(cancelRes.body.data.status).toBe("CANCELLED");

      const notif = await prisma.notification.findFirst({
        where: {
          userId: guestUid,
          type: "BOOKING_CANCELLED",
          title: "Reserva cancelada pela administração",
        },
      });
      expect(notif).not.toBeNull();
      expect(notif?.message).toContain("Solicitação de suporte prioritário");

      const cancelAgainRes = await request(app)
        .post(`/api/admin/bookings/${urgentBooking.id}/cancel`)
        .set("Authorization", "Bearer token-admin-test-root")
        .send({});

      expect(cancelAgainRes.status).toBe(400);
      expect(cancelAgainRes.body.code).toBe("VALIDATION_ERROR");
    } finally {
      await prisma.booking.deleteMany({ where: { id: urgentBooking.id } });
    }
  });
});
