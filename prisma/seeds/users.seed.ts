import { prisma } from "../../src/config/prisma";

export async function seedUsers(): Promise<void> {
  const existingWelcomeNotification = await prisma.notification.findFirst({
    where: {
      isGlobal: true,
      type: "PROMOTION",
      title: "Bem-vindo à Hoster! 15% OFF na sua primeira reserva",
    },
  });

  if (!existingWelcomeNotification) {
    await prisma.notification.create({
      data: {
        isGlobal: true,
        type: "PROMOTION",
        title: "Bem-vindo à Hoster! 15% OFF na sua primeira reserva",
        message:
          "Aproveite até 15% de desconto nas melhores pousadas e resorts do Brasil utilizando o cupom BEMVINDO15.",
        actionUrl: "/#promocoes",
        metadata: {
          couponCode: "BEMVINDO15",
          discountPercent: 15,
        },
      },
    });
  }
}
