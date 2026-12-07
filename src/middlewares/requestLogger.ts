import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";
import { AuthenticatedRequest } from "./authMiddleware";

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const authReq = req as AuthenticatedRequest;

    logger.info(
      {
        method: req.method,
        route: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        ...(authReq.user?.uid ? { userId: authReq.user.uid } : {}),
      },
      "HTTP Request",
    );
  });

  next();
}
