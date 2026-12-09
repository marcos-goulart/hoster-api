import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firebaseAuth } from "../config/firebase";

describe("Validation, Typed Errors & Health Check", () => {
  const userUid = "test-user-validation-1";
  const adminUid = "test-admin-validation-1";
  let hotelTestId: string;
  let roomTestId: string;
  let createdBookingId: string | undefined;

  beforeAll(async () => {
    vi.spyOn(firebaseAuth, "verifyIdToken").mockImplementation(
      async (token: string) => {
        if (token === "token-validation-user") {
          return {
            uid: userUid,
            email: "validation-user@teste.com",
            name: "Usuário Validação",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        if (token === "token-validation-admin") {
          return {
            uid: adminUid,
            email: "validation-admin@teste.com",
            name: "Admin Validação",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        throw new Error("Token inválido");
      },
    );

    const [, , hotel] = await Promise.all([
      prisma.user.upsert({
        where: { id: userUid },
        update: {},
        create: {
          id: userUid,
          firebaseUid: userUid,
          name: "Usuário Validação",
          email: "validation-user@teste.com",
          role: "GUEST",
        },
      }),
      prisma.user.upsert({
        where: { id: adminUid },
        update: { role: "ADMIN" },
        create: {
          id: adminUid,
          firebaseUid: adminUid,
          name: "Admin Validação",
          email: "validation-admin@teste.com",
          role: "ADMIN",
        },
      }),
      prisma.hotel.create({
        data: {
          name: "Hotel Teste Validação",
          address: "Rua da Validação, 100",
          city: "São Paulo",
          state: "SP",
          photos: [
            "https://images.unsplash.com/photo-1566073771259-6a8506099945",
          ],
          amenities: ["Wi-Fi"],
          rooms: {
            create: [
              {
                title: "Quarto Único Validação",
                pricePerNight: 300,
                capacity: 2,
                totalUnits: 1,
              },
            ],
          },
        },
        include: { rooms: true },
      }),
    ]);

    hotelTestId = hotel.id;
    roomTestId = hotel.rooms[0].id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany({
      where: { roomId: roomTestId },
    });
    await prisma.hotel.deleteMany({
      where: { id: hotelTestId },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [userUid, adminUid] } },
    });
    vi.restoreAllMocks();
  });

  describe("Zod Validation Middleware (400 VALIDATION_ERROR)", () => {
    it("POST /api/bookings - deve retornar 400 VALIDATION_ERROR com detalhes dos campos inválidos", async () => {
      const response = await request(app)
        .post("/api/bookings")
        .set("Authorization", "Bearer token-validation-user")
        .send({
          hotelId: "",
          roomId: roomTestId,
          checkIn: "2026-12-10",
          checkOut: "data-invalida",
          totalPrice: -50,
          guestName: "A",
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("VALIDATION_ERROR");
      expect(Array.isArray(response.body.details)).toBe(true);

      const fields = (
        response.body.details as Array<{ field: string; message: string }>
      ).map((d) => d.field);
      expect(fields).toContain("hotelId");
      expect(fields).toContain("checkOut");
      expect(fields).toContain("totalPrice");
      expect(fields).toContain("guestName");
    });

    it("POST /api/hotels/:id/questions - deve retornar 400 VALIDATION_ERROR quando question for vazia", async () => {
      const response = await request(app)
        .post(`/api/hotels/${hotelTestId}/questions`)
        .set("Authorization", "Bearer token-validation-user")
        .send({ question: "   " });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("VALIDATION_ERROR");
      expect(response.body.details[0].field).toBe("question");
    });

    it("POST /api/notifications/broadcast - deve retornar 400 VALIDATION_ERROR para payload incompleto", async () => {
      const response = await request(app)
        .post("/api/notifications/broadcast")
        .set("Authorization", "Bearer token-validation-admin")
        .send({
          type: "INVALID_TYPE",
          title: "",
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("VALIDATION_ERROR");
      const fields = (
        response.body.details as Array<{ field: string; message: string }>
      ).map((d) => d.field);
      expect(fields).toContain("type");
      expect(fields).toContain("title");
      expect(fields).toContain("message");
    });

    it("POST /api/user/favorites - deve retornar 400 VALIDATION_ERROR quando hotelId não for enviado", async () => {
      const response = await request(app)
        .post("/api/user/favorites")
        .set("Authorization", "Bearer token-validation-user")
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("VALIDATION_ERROR");
      expect(response.body.details[0].field).toBe("hotelId");
    });
  });

  describe("Typed AppErrors (404 NotFoundError & 409 ConflictError)", () => {
    it("GET /api/hotels/:id - deve retornar 404 com code NOT_FOUND para ID inexistente", async () => {
      const response = await request(app).get(
        "/api/hotels/00000000-0000-0000-0000-000000000000",
      );

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("NOT_FOUND");
    });

    it("GET /api/bookings/:id - deve retornar 404 com code NOT_FOUND para reserva inexistente", async () => {
      const response = await request(app)
        .get("/api/bookings/00000000-0000-0000-0000-000000000000")
        .set("Authorization", "Bearer token-validation-user");

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("NOT_FOUND");
    });

    it("POST /api/bookings - deve retornar 409 ConflictError quando o quarto atingir capacidade máxima", async () => {
      const firstBooking = await request(app)
        .post("/api/bookings")
        .set("Authorization", "Bearer token-validation-user")
        .send({
          hotelId: hotelTestId,
          roomId: roomTestId,
          checkIn: "2027-01-10",
          checkOut: "2027-01-15",
          totalPrice: 1500,
          guestName: "Usuário Validação",
          guestCpf: "111.111.111-11",
          guestPhone: "(11) 99999-9999",
          status: "CONFIRMED",
        });

      expect(firstBooking.status).toBe(201);
      createdBookingId = firstBooking.body.data.id;

      const conflictingBooking = await request(app)
        .post("/api/bookings")
        .set("Authorization", "Bearer token-validation-admin")
        .send({
          hotelId: hotelTestId,
          roomId: roomTestId,
          checkIn: "2027-01-12",
          checkOut: "2027-01-14",
          totalPrice: 720,
          guestName: "Admin Validação",
          guestCpf: "222.222.222-22",
          guestPhone: "(11) 98888-8888",
        });

      expect(conflictingBooking.status).toBe(409);
      expect(conflictingBooking.body.success).toBe(false);
      expect(conflictingBooking.body.code).toBe("CONFLICT");

      if (createdBookingId) {
        await prisma.booking.deleteMany({ where: { id: createdBookingId } });
      }
    });

    it("PATCH /api/bookings/:id/confirm e cancel - deve retornar 404 para reserva inexistente e 400 para reserva já cancelada", async () => {
      const missingId = "00000000-0000-0000-0000-000000000000";

      const confirmMissing = await request(app)
        .patch(`/api/bookings/${missingId}/confirm`)
        .set("Authorization", "Bearer token-validation-user");
      expect(confirmMissing.status).toBe(404);
      expect(confirmMissing.body.code).toBe("NOT_FOUND");

      const cancelMissing = await request(app)
        .patch(`/api/bookings/${missingId}/cancel`)
        .set("Authorization", "Bearer token-validation-user");
      expect(cancelMissing.status).toBe(404);
      expect(cancelMissing.body.code).toBe("NOT_FOUND");

      const reminderMissing = await request(app)
        .post(`/api/bookings/${missingId}/payment-reminder`)
        .set("Authorization", "Bearer token-validation-user");
      expect(reminderMissing.status).toBe(404);
      expect(reminderMissing.body.code).toBe("NOT_FOUND");

      const cancelledBooking = await prisma.booking.create({
        data: {
          userId: userUid,
          roomId: roomTestId,
          checkIn: new Date("2027-03-10T00:00:00.000Z"),
          checkOut: new Date("2027-03-12T00:00:00.000Z"),
          nights: 2,
          guestsCount: 1,
          roomPricePerNight: 300,
          totalPrice: 720,
          status: "CANCELLED",
          guestFullName: "Usuário Validação",
          guestEmail: "validation-user@teste.com",
          guestDocument: "111.111.111-11",
          guestPhone: "(11) 99999-9999",
        },
      });

      const confirmCancelled = await request(app)
        .patch(`/api/bookings/${cancelledBooking.id}/confirm`)
        .set("Authorization", "Bearer token-validation-user");
      expect(confirmCancelled.status).toBe(400);
      expect(confirmCancelled.body.code).toBe("VALIDATION_ERROR");

      const cancelCancelled = await request(app)
        .patch(`/api/bookings/${cancelledBooking.id}/cancel`)
        .set("Authorization", "Bearer token-validation-user");
      expect(cancelCancelled.status).toBe(400);
      expect(cancelCancelled.body.code).toBe("VALIDATION_ERROR");

      await prisma.booking.deleteMany({ where: { id: cancelledBooking.id } });
    });

    it("PATCH /api/notifications/:id/read e DELETE /api/notifications/:id - deve retornar 404 e 403", async () => {
      const missingNotif = await request(app)
        .patch("/api/notifications/00000000-0000-0000-0000-000000000000/read")
        .set("Authorization", "Bearer token-validation-user");
      expect(missingNotif.status).toBe(404);
      expect(missingNotif.body.code).toBe("NOT_FOUND");

      const adminNotif = await prisma.notification.create({
        data: {
          userId: adminUid,
          isGlobal: false,
          type: "SYSTEM_ANNOUNCEMENT",
          title: "Privada Admin",
          message: "Somente admin",
        },
      });

      const forbiddenRead = await request(app)
        .patch(`/api/notifications/${adminNotif.id}/read`)
        .set("Authorization", "Bearer token-validation-user");
      expect(forbiddenRead.status).toBe(403);
      expect(forbiddenRead.body.code).toBe("FORBIDDEN");

      const forbiddenDelete = await request(app)
        .delete(`/api/notifications/${adminNotif.id}`)
        .set("Authorization", "Bearer token-validation-user");
      expect(forbiddenDelete.status).toBe(403);
      expect(forbiddenDelete.body.code).toBe("FORBIDDEN");

      await prisma.notification.deleteMany({ where: { id: adminNotif.id } });
    });
  });

  describe("Health Check (GET /api/health)", () => {
    it("deve retornar 200 OK com status do banco conectado", async () => {
      const response = await request(app).get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ok");
      expect(response.body.database).toBe("connected");
      expect(response.body).toHaveProperty("timestamp");
    });

    it("deve retornar 503 Service Unavailable quando o banco de dados falhar", async () => {
      vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(
        new Error("Database connection lost"),
      );

      const response = await request(app).get("/api/health");

      expect(response.status).toBe(503);
      expect(response.body.status).toBe("error");
      expect(response.body.database).toBe("disconnected");
    });
  });
});
