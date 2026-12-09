import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firebaseAuth } from "../config/firebase";
import { HotelService } from "../services/hotelService";
import { NotFoundError } from "../errors/AppError";

describe("Hotels API Routes (Integration)", () => {
  const hotelService = new HotelService();
  const questionUserUid = `test-hotel-q-${Date.now()}`;
  let createdHotelId: string | undefined;

  beforeAll(() => {
    vi.spyOn(firebaseAuth, "verifyIdToken").mockImplementation(
      async (token: string) => {
        if (token === "token-hotel-question") {
          return {
            uid: questionUserUid,
            email: "question@teste.com",
            name: "Hóspede Pergunta",
            email_verified: true,
            firebase: { sign_in_provider: "google.com" },
          } as Awaited<ReturnType<typeof firebaseAuth.verifyIdToken>>;
        }
        throw new Error("Token inválido");
      },
    );
  });

  afterAll(async () => {
    if (createdHotelId) {
      await prisma.hotelQuestion.deleteMany({
        where: { hotelId: createdHotelId },
      });
      await prisma.hotel.deleteMany({ where: { id: createdHotelId } });
    }
    await prisma.notification.deleteMany({
      where: { userId: questionUserUid },
    });
    await prisma.user.deleteMany({ where: { id: questionUserUid } });
    vi.restoreAllMocks();
  });
  it("GET /api/hotels - deve retornar a lista de hotéis com formato correto", async () => {
    const response = await request(app).get("/api/hotels");

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("success", true);
    expect(Array.isArray(response.body.data)).toBe(true);

    if (response.body.data.length > 0) {
      const hotel = response.body.data[0];
      expect(hotel).toHaveProperty("id");
      expect(hotel).toHaveProperty("name");
      expect(hotel).toHaveProperty("price");
    }
  });

  it("GET /api/hotels/:id - deve retornar 404 para um ID inexistente", async () => {
    const response = await request(app).get(
      "/api/hotels/00000000-0000-0000-0000-000000000000",
    );

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty("success", false);
    expect(response.body.error).toBe("Acomodação não encontrada.");
  });

  it("POST /api/hotels/:id/questions - deve exigir autenticação para enviar dúvida", async () => {
    const response = await request(app)
      .post("/api/hotels/some-id/questions")
      .send({ question: "O café da manhã está incluso?" });

    expect(response.status).toBe(401);
  });

  it("GET /api/hotels - não deve incluir hotel 100% ocupado no período de datas pesquisado", async () => {
    const timestamp = Date.now();

    // 1. Cria usuário e hotel temporários em paralelo para a reserva
    const [testUser, testHotel] = await Promise.all([
      prisma.user.create({
        data: {
          firebaseUid: `test-uid-${timestamp}`,
          name: "Hóspede Teste Ocupação",
          email: `test-occupancy-${timestamp}@test.com`,
        },
      }),
      prisma.hotel.create({
        data: {
          name: `Hotel Teste Ocupação ${timestamp}`,
          description: "Hotel para validação de filtro de disponibilidade",
          address: "Rua Teste, 100",
          city: "Cidade Teste Ocupacao",
          state: "TO",
          ratingScore: 4.8,
          reviewCount: 5,
          rooms: {
            create: [
              {
                title: "Quarto Teste Único",
                pricePerNight: 250,
                capacity: 2,
                totalUnits: 1,
                isAvailable: true,
                tags: ["Wi-Fi"],
              },
            ],
          },
        },
        include: {
          rooms: true,
        },
      }),
    ]);

    const roomId = testHotel.rooms[0].id;

    // 3. Cria reserva ativa ocupando a única unidade de 2026-12-10 a 2026-12-15
    const booking = await prisma.booking.create({
      data: {
        userId: testUser.id,
        roomId: roomId,
        checkIn: new Date("2026-12-10T00:00:00.000Z"),
        checkOut: new Date("2026-12-15T00:00:00.000Z"),
        nights: 5,
        guestsCount: 2,
        roomPricePerNight: 250,
        totalPrice: 1370,
        status: "CONFIRMED",
        guestFullName: "Hóspede Teste",
        guestEmail: testUser.email,
        guestDocument: "123.456.789-00",
        guestPhone: "(11) 99999-9999",
      },
    });

    try {
      // 4. Busca com período conflitante (checkIn < searchCheckOut AND checkOut > searchCheckIn)
      // Ex: 2026-12-11 a 2026-12-14
      const busyResponse = await request(app).get(
        "/api/hotels?checkIn=2026-12-11&checkOut=2026-12-14",
      );

      expect(busyResponse.status).toBe(200);
      const busyHotels = busyResponse.body.data as Array<{ id: string }>;
      const isHotelPresentWhenBusy = busyHotels.some(
        (h) => h.id === testHotel.id,
      );
      expect(isHotelPresentWhenBusy).toBe(false);

      // 5. Busca com período livre (sem sobreposição): 2026-12-16 a 2026-12-20
      const freeResponse = await request(app).get(
        "/api/hotels?checkIn=2026-12-16&checkOut=2026-12-20",
      );

      expect(freeResponse.status).toBe(200);
      const freeHotels = freeResponse.body.data as Array<{ id: string }>;
      const isHotelPresentWhenFree = freeHotels.some(
        (h) => h.id === testHotel.id,
      );
      expect(isHotelPresentWhenFree).toBe(true);
    } finally {
      // 6. Limpeza completa dos dados criados no teste em uma única transação
      await prisma.$transaction([
        prisma.booking.deleteMany({ where: { id: booking.id } }),
        prisma.room.deleteMany({ where: { id: roomId } }),
        prisma.hotel.deleteMany({ where: { id: testHotel.id } }),
        prisma.user.deleteMany({ where: { id: testUser.id } }),
      ]);
    }
  });

  it("GET /api/hotels - deve filtrar por cidade, preço, hóspedes, comodidades e usar fallback quando cidade não existir", async () => {
    const hotel = await prisma.hotel.create({
      data: {
        name: `Hotel Filtros ${Date.now()}`,
        description: "Hotel com piscina e wifi",
        address: "Av. Teste, 500",
        city: "Paraty",
        state: "RJ",
        ratingScore: 4.9,
        photos: [
          "https://images.unsplash.com/photo-1566073771259-6a8506099945",
        ],
        amenities: ["Wi-Fi", "Piscina"],
        rooms: {
          create: [
            {
              title: "Suíte Paraty",
              pricePerNight: 420,
              capacity: 3,
              totalUnits: 2,
              isAvailable: true,
            },
          ],
        },
      },
    });
    createdHotelId = hotel.id;

    const filteredRes = await request(app).get(
      "/api/hotels?city=Paraty&minPrice=300&maxPrice=600&guests=2&amenities=Wi-Fi,Piscina",
    );
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.searchScope).toBe("state_results");
    expect(
      (filteredRes.body.data as Array<{ id: string }>).some(
        (h) => h.id === hotel.id,
      ),
    ).toBe(true);

    const fallbackRes = await request(app).get(
      "/api/hotels?city=CidadeTotalmenteInexistente999&minPrice=999999",
    );
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.searchScope).toBe("fallback");
    expect(Array.isArray(fallbackRes.body.data)).toBe(true);
  });

  it("GET /api/hotels/:id e POST /api/hotels/:id/questions - deve retornar detalhes, criar dúvida e responder dúvida", async () => {
    const targetHotelId = createdHotelId!;

    const detailRes = await request(app).get(`/api/hotels/${targetHotelId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.success).toBe(true);
    expect(detailRes.body.data.id).toBe(targetHotelId);
    expect(detailRes.body.data.price).toBe(420);

    const invalidQuestion = await request(app)
      .post(`/api/hotels/${targetHotelId}/questions`)
      .set("Authorization", "Bearer token-hotel-question")
      .send({ question: "   " });
    expect(invalidQuestion.status).toBe(400);
    expect(invalidQuestion.body.code).toBe("VALIDATION_ERROR");

    const createQuestionRes = await request(app)
      .post(`/api/hotels/${targetHotelId}/questions`)
      .set("Authorization", "Bearer token-hotel-question")
      .send({ question: "O estacionamento é gratuito?" });
    expect(createQuestionRes.status).toBe(201);
    expect(createQuestionRes.body.success).toBe(true);
    const questionId = createQuestionRes.body.data.id as string;

    const answered = await hotelService.answerQuestion(
      questionId,
      "Sim, gratuito para hóspedes.",
    );
    expect(answered.answer).toBe("Sim, gratuito para hóspedes.");

    await expect(
      hotelService.answerQuestion("00000000-0000-0000-0000-000000000000", "Ok"),
    ).rejects.toThrow(NotFoundError);
  });
});
