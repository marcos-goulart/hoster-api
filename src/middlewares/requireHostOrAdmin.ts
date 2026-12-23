import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "./authMiddleware";
import { prisma } from "../config/prisma";
import { logger } from "../utils/logger";

export async function requireHostOrAdmin(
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
        id: true,
        role: true,
      },
    });

    if (!user || (user.role !== "HOST" && user.role !== "ADMIN")) {
      res.status(403).json({
        success: false,
        error:
          "Acesso negado. Apenas anfitriões ou administradores podem executar esta ação.",
      });
      return;
    }

    req.user = {
      ...req.user!,
      id: user.id,
    };

    next();
  } catch (error) {
    logger.error(
      { err: error, userId: uid },
      "Erro no middleware requireHostOrAdmin",
    );
    res.status(500).json({
      success: false,
      error: "Erro ao verificar permissões de anfitrião.",
    });
  }
}
