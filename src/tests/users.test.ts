import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firebaseAuth } from "../config/firebase";

describe("User API Routes (Security, Profile & Favorites)", () => {
  const timestamp = Date.now();
  const userUid = `test-user-fav-${timestamp}`;
  const adminUid = `test-user-admin-${timestamp}`;
  let hotelTestId: string;

  beforeAll(async () => {
    vi.spyOn(firebaseAuth, "verifyIdToken").mockImplementation(
      async (token: string) => {
        if (token === "token-user-fav") {
          return {
            uid: userUid,
            email: `fav-${timestamp}@teste.com`,
            name: "Usuário Favoritos",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        if (token === "token-user-admin") {
          return {
            uid: adminUid,
            email: `admin-me-${timestamp}@teste.com`,
            name: "Admin Me",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        if (token === "token-unverified") {
          return {
            uid: `unverified-${timestamp}`,
            email: `unverified-${timestamp}@teste.com`,
            name: "Não Verificado",
            email_verified: false,
            firebase: { sign_in_provider: "password" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        throw new Error("Token inválido");
      },
    );

    const hotel = await prisma.hotel.create({
      data: {
        name: `Hotel Favoritos ${timestamp}`,
        address: "Rua dos Favoritos, 10",
        city: "Búzios",
        state: "RJ",
        photos: [
          "https://images.unsplash.com/photo-1566073771259-6a8506099945",
        ],
        amenities: ["Wi-Fi"],
        rooms: {
          create: [
            {
              title: "Suíte Favorita",
              pricePerNight: 380,
              capacity: 2,
              totalUnits: 2,
            },
          ],
        },
      },
    });
    hotelTestId = hotel.id;
  });

  afterAll(async () => {
    await prisma.$transaction([
      prisma.favorite.deleteMany({ where: { userId: userUid } }),
      prisma.hotel.deleteMany({ where: { id: hotelTestId } }),
      prisma.user.deleteMany({ where: { id: { in: [userUid, adminUid] } } }),
    ]);
    vi.restoreAllMocks();
  });

  it("POST /api/user/favorites - deve bloquear inclusão de favorito sem token", async () => {
    const response = await request(app)
      .post("/api/user/favorites")
      .send({ hotelId: "some-hotel-id" });

    expect(response.status).toBe(401);
  });

  it("DELETE /api/user/favorites/:hotelId - deve bloquear remoção de favorito sem token", async () => {
    const response = await request(app).delete(
      "/api/user/favorites/some-hotel-id",
    );

    expect(response.status).toBe(401);
  });

  it("GET /api/auth/me - deve bloquear consulta de perfil autenticado sem token", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  it("GET /api/auth/me - deve rejeitar token inválido (401), conta não verificada (403) e retornar perfil válido (200)", async () => {
    const invalidRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-invalido");
    expect(invalidRes.status).toBe(401);

    const unverifiedRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-unverified");
    expect(unverifiedRes.status).toBe(403);

    const validRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-user-fav");
    expect(validRes.status).toBe(200);
    expect(validRes.body.success).toBe(true);
    expect(validRes.body.user.uid).toBe(userUid);
    expect(validRes.body.role).toBe("GUEST");
    expect(validRes.body.user.role).toBe("GUEST");
  });

  it("GET /api/auth/me - deve retornar role ADMIN quando o usuário no banco possuir papel administrativo", async () => {
    await prisma.user.upsert({
      where: { id: adminUid },
      update: { role: "ADMIN" },
      create: {
        id: adminUid,
        firebaseUid: adminUid,
        name: "Admin Me",
        email: `admin-me-${timestamp}@teste.com`,
        role: "ADMIN",
      },
    });

    const adminRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-user-admin");

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.success).toBe(true);
    expect(adminRes.body.role).toBe("ADMIN");
    expect(adminRes.body.user.role).toBe("ADMIN");
    expect(adminRes.body.user.id).toBe(adminUid);
  });

  it("POST/GET/DELETE /api/user/favorites - deve adicionar, listar e remover favoritos autenticados", async () => {
    const invalidAdd = await request(app)
      .post("/api/user/favorites")
      .set("Authorization", "Bearer token-user-fav")
      .send({ hotelId: "" });
    expect(invalidAdd.status).toBe(400);
    expect(invalidAdd.body.code).toBe("VALIDATION_ERROR");

    const addRes = await request(app)
      .post("/api/user/favorites")
      .set("Authorization", "Bearer token-user-fav")
      .send({ hotelId: hotelTestId });
    expect(addRes.status).toBe(201);
    expect(addRes.body.success).toBe(true);

    const listRes = await request(app)
      .get("/api/user/favorites")
      .set("Authorization", "Bearer token-user-fav");
    expect(listRes.status).toBe(200);
    expect(listRes.body.success).toBe(true);
    const favs = listRes.body.data as Array<{ id: string; price: number }>;
    expect(favs.some((h) => h.id === hotelTestId && h.price === 380)).toBe(
      true,
    );

    const delRes = await request(app)
      .delete(`/api/user/favorites/${hotelTestId}`)
      .set("Authorization", "Bearer token-user-fav");
    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    const listAfterDel = await request(app)
      .get("/api/user/favorites")
      .set("Authorization", "Bearer token-user-fav");
    expect(
      (listAfterDel.body.data as Array<{ id: string }>).some(
        (h) => h.id === hotelTestId,
      ),
    ).toBe(false);
  });
});
