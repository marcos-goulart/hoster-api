import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./authMiddleware";
import { prisma } from "../config/prisma";
import { logger } from "../utils/logger";

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const uid = req.user?.uid;

  if (!uid) {
    res.status(401).json({
      success: false,
      error: "Token de autenticação não fornecido ou inválido.",
    });
    return;
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ id: uid }, { firebaseUid: uid }],
      },
      select: {
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      res.status(403).json({
        success: false,
        error: "Acesso negado. Apenas administradores podem executar esta ação.",
      });
      return;
    }

    next();
  } catch (error) {
    logger.error({ err: error, userId: uid }, "Erro no middleware requireAdmin");
    res.status(500).json({
      success: false,
      error: "Erro ao verificar permissões de administrador.",
    });
  }
}
