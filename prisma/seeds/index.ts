import { prisma } from "../../src/config/prisma";
import { logger } from "../../src/utils/logger";
import { seedHotels } from "./hotels.seed";
import { seedReviews } from "./reviews.seed";
import { seedSystemConfigs } from "./systemConfig.seed";
import { seedUsers } from "./users.seed";

export async function runSeeds(): Promise<void> {
  logger.info("Iniciando o seeding da base de dados do Hoster...");

  await prisma.booking.deleteMany();
  await prisma.review.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.hotelQuestion.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hotel.deleteMany();

  const { hotelIdByName, totalHotels, totalRooms } = await seedHotels();
  const totalReviews = await seedReviews(hotelIdByName);
  await seedUsers();
  await seedSystemConfigs();

  logger.info(
    { totalHotels, totalRooms, totalReviews },
    "Seeding concluído com sucesso no PostgreSQL",
  );
}
