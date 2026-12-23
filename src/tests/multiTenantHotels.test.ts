import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firebaseAuth } from "../config/firebase";

describe("Multi-Tenant Host Hotels & Admin Approval (Integration)", () => {
  const timestamp = Date.now();
  const guestUid = `test-mt-guest-${timestamp}`;
  const hostUid = `test-mt-host-${timestamp}`;
  const adminUid = `test-mt-admin-${timestamp}`;
  let createdHotelId: string | undefined;

  beforeAll(async () => {
    vi.spyOn(firebaseAuth, "verifyIdToken").mockImplementation(
      async (token: string) => {
        if (token === "token-mt-guest") {
          return {
            uid: guestUid,
            email: `mt-guest-${timestamp}@teste.com`,
            name: "MT Guest",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        if (token === "token-mt-host") {
          return {
            uid: hostUid,
            email: `mt-host-${timestamp}@teste.com`,
            name: "MT Host",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        if (token === "token-mt-admin") {
          return {
            uid: adminUid,
            email: `mt-admin-${timestamp}@teste.com`,
            name: "MT Admin",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        throw new Error("Token inválido");
      },
    );

    await Promise.all([
      prisma.user.upsert({
        where: { id: guestUid },
        update: { role: "GUEST" },
        create: {
          id: guestUid,
          firebaseUid: guestUid,
          name: "MT Guest",
          email: `mt-guest-${timestamp}@teste.com`,
          role: "GUEST",
        },
      }),
      prisma.user.upsert({
        where: { id: hostUid },
        update: { role: "HOST" },
        create: {
          id: hostUid,
          firebaseUid: hostUid,
          name: "MT Host",
          email: `mt-host-${timestamp}@teste.com`,
          role: "HOST",
        },
      }),
      prisma.user.upsert({
        where: { id: adminUid },
        update: { role: "ADMIN" },
        create: {
          id: adminUid,
          firebaseUid: adminUid,
          name: "MT Admin",
          email: `mt-admin-${timestamp}@teste.com`,
          role: "ADMIN",
        },
      }),
    ]);
  });

  afterAll(async () => {
    if (createdHotelId) {
      await prisma.room.deleteMany({ where: { hotelId: createdHotelId } });
      await prisma.hotel.deleteMany({ where: { id: createdHotelId } });
    }
    await prisma.notification.deleteMany({
      where: { userId: { in: [guestUid, hostUid, adminUid] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [guestUid, hostUid, adminUid] } },
    });
    vi.restoreAllMocks();
  });

  it("POST /api/host/hotels - deve bloquear usuário GUEST com 403", async () => {
    const response = await request(app)
      .post("/api/host/hotels")
      .set("Authorization", "Bearer token-mt-guest")
      .send({
        name: "Hotel Bloqueado",
        address: "Rua A, 10",
        city: "Paraty",
        state: "RJ",
        photos: ["https://images.unsplash.com/photo-1566073771259-6a8506099945"],
        rooms: [{ title: "Standard", pricePerNight: 300 }],
      });

    expect(response.status).toBe(403);
  });

  it("POST /api/host/hotels - deve validar payload com Zod e retornar 400", async () => {
    const response = await request(app)
      .post("/api/host/hotels")
      .set("Authorization", "Bearer token-mt-host")
      .send({
        name: "AB",
        address: "123",
        city: "A",
        state: "R",
        photos: [],
        rooms: [],
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/host/hotels - HOST cria hotel com status PENDING_APPROVAL", async () => {
    const response = await request(app)
      .post("/api/host/hotels")
      .set("Authorization", "Bearer token-mt-host")
      .send({
        name: `Pousada Multi-Tenant ${timestamp}`,
        description: "Pousada exclusiva para testes de aprovação.",
        address: "Rua das Palmeiras, 42",
        city: "Paraty",
        state: "RJ",
        photos: ["https://images.unsplash.com/photo-1566073771259-6a8506099945"],
        amenities: ["Wi-Fi", "Café da manhã"],
        rooms: [
          {
            title: "Suíte Jardim",
            pricePerNight: 450,
            capacity: 2,
            totalUnits: 3,
          },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("PENDING_APPROVAL");
    expect(response.body.data.ownerId).toBe(hostUid);
    expect(response.body.data.rooms).toHaveLength(1);

    createdHotelId = response.body.data.id;
  });

  it("GET /api/host/hotels - HOST lista seus hotéis incluindo PENDING_APPROVAL", async () => {
    const response = await request(app)
      .get("/api/host/hotels")
      .set("Authorization", "Bearer token-mt-host");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const found = response.body.data.find(
      (h: { id: string }) => h.id === createdHotelId,
    );
    expect(found).toBeDefined();
    expect(found.status).toBe("PENDING_APPROVAL");
  });

  it("GET /api/hotels e GET /api/hotels/:id - hotel PENDING_APPROVAL não aparece para público", async () => {
    const listRes = await request(app).get("/api/hotels");
    expect(listRes.status).toBe(200);
    const foundPublic = listRes.body.data.find(
      (h: { id: string }) => h.id === createdHotelId,
    );
    expect(foundPublic).toBeUndefined();

    const detailRes = await request(app).get(`/api/hotels/${createdHotelId}`);
    expect(detailRes.status).toBe(404);

    // Mas o próprio dono (HOST) ou ADMIN conseguem visualizar
    const ownerRes = await request(app)
      .get(`/api/hotels/${createdHotelId}`)
      .set("Authorization", "Bearer token-mt-host");
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.id).toBe(createdHotelId);
  });

  it("GET /api/admin/hotels/pending - ADMIN lista hotéis pendentes de aprovação", async () => {
    const response = await request(app)
      .get("/api/admin/hotels/pending")
      .set("Authorization", "Bearer token-mt-admin");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const found = response.body.data.find(
      (h: { id: string }) => h.id === createdHotelId,
    );
    expect(found).toBeDefined();
    expect(found.owner.id).toBe(hostUid);
  });

  it("PATCH /api/admin/hotels/:id/status - ADMIN rejeita e depois aprova, tornando visível no público", async () => {
    // 1. Rejeição com motivo
    const rejectRes = await request(app)
      .patch(`/api/admin/hotels/${createdHotelId}/status`)
      .set("Authorization", "Bearer token-mt-admin")
      .send({
        status: "REJECTED",
        rejectionReason: "Fotos em baixa resolução.",
      });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe("REJECTED");
    expect(rejectRes.body.data.rejectionReason).toBe(
      "Fotos em baixa resolução.",
    );

    // Continua oculto no público
    const hiddenRes = await request(app).get(`/api/hotels/${createdHotelId}`);
    expect(hiddenRes.status).toBe(404);

    // 2. Aprovação
    const approveRes = await request(app)
      .patch(`/api/admin/hotels/${createdHotelId}/status`)
      .set("Authorization", "Bearer token-mt-admin")
      .send({ status: "APPROVED" });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe("APPROVED");
    expect(approveRes.body.data.rejectionReason).toBeNull();

    // Notificações geradas para o ownerId
    const hostNotifications = await prisma.notification.findMany({
      where: { userId: hostUid },
    });
    expect(hostNotifications.length).toBeGreaterThanOrEqual(2);

    // Agora aparece no GET /api/hotels público e GET /api/hotels/:id
    const publicListRes = await request(app).get("/api/hotels");
    expect(publicListRes.status).toBe(200);
    const foundApproved = publicListRes.body.data.find(
      (h: { id: string }) => h.id === createdHotelId,
    );
    expect(foundApproved).toBeDefined();

    const publicDetailRes = await request(app).get(
      `/api/hotels/${createdHotelId}`,
    );
    expect(publicDetailRes.status).toBe(200);
    expect(publicDetailRes.body.data.id).toBe(createdHotelId);
  });
});
