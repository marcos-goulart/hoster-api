import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";
import { logger } from "../utils/logger";
import { AuthenticatedRequest } from "./authMiddleware";

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const userId = (req as AuthenticatedRequest).user?.uid;

  if (err instanceof AppError) {
    const logPayload = {
      code: err.code,
      statusCode: err.statusCode,
      method: req.method,
      route: req.originalUrl,
      ...(userId ? { userId } : {}),
    };

    if (err.statusCode >= 500) {
      logger.error({ ...logPayload, err }, err.message);
    } else {
      logger.warn(logPayload, err.message);
    }

    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
    return;
  }

  logger.error(
    {
      err,
      method: req.method,
      route: req.originalUrl,
      ...(userId ? { userId } : {}),
    },
    "Unhandled error",
  );

  res.status(500).json({
    success: false,
    code: "INTERNAL_SERVER_ERROR",
    error: "Erro interno no servidor",
    ...(process.env.NODE_ENV === "development" &&
      err instanceof Error && { stack: err.stack }),
  });
};
