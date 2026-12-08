import { prisma } from "../src/config/prisma";
import { logger } from "../src/utils/logger";
import { runSeeds } from "./seeds";

runSeeds()
  .catch((err) => {
    logger.error({ err }, "Erro durante o seeding");
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
