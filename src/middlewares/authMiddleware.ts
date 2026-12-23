import { Request, Response, NextFunction } from "express";
import { firebaseAuth } from "../config/firebase";
import { logger } from "../utils/logger";

export interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    uid: string;
    email?: string;
    name?: string;
    picture?: string;
  };
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      error: "Token de autenticação não fornecido ou inválido.",
    });
    return;
  }

  const token = authHeader.split("Bearer ")[1];

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token);

    // Validação de e-mail verificado para provedor de senha
    if (
      decodedToken.firebase.sign_in_provider === "password" &&
      !decodedToken.email_verified
    ) {
      res.status(403).json({
        success: false,
        error:
          "Acesso não autorizado. A conta de e-mail ainda não foi verificada.",
      });
      return;
    }

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name,
      picture: decodedToken.picture,
    };
    next();
  } catch (error) {
    logger.error(
      { err: error, route: req.originalUrl },
      "Erro na validação do token Firebase",
    );
    res.status(401).json({
      success: false,
      error: "Acesso não autorizado. Token expirado ou inválido.",
    });
  }
}

export async function optionalAuthMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next();
    return;
  }

  const token = authHeader.split("Bearer ")[1];

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token);

    if (
      decodedToken.firebase.sign_in_provider !== "password" ||
      decodedToken.email_verified
    ) {
      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
        name: decodedToken.name,
        picture: decodedToken.picture,
      };
    }
  } catch {
    // Em rotas públicas, ignora token inválido ou expirado
  }

  next();
}
