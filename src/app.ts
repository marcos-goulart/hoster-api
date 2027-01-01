import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import hotelRoutes from "./routes/hotelRoutes";
import userRoutes from "./routes/userRoutes";
import bookingRoutes from "./routes/bookingRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import adminRoutes from "./routes/adminRoutes";
import hostRoutes from "./routes/hostRoutes";
import { errorHandler } from "./middlewares/errorHandler";
import { requestLogger } from "./middlewares/requestLogger";
import { prisma } from "./config/prisma";
import { logger } from "./utils/logger";
import { SuggestionController } from "./controllers/suggestionController";
import { UserController } from "./controllers/userController";
import { systemConfigService } from "./services/systemConfigService";
import {
  authMiddleware,
  AuthenticatedRequest,
} from "./middlewares/authMiddleware";

process.env.NODE_ENV = process.env.NODE_ENV || "development";

const suggestionController = new SuggestionController();
const userController = new UserController();
const app = express();

// Lê URLs de produção da variável de ambiente (ex: "https://hoster.pages.dev,https://www.hoster.com")
const envAllowedDomains = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

// Middlewares Globais de Segurança e Compressão
app.use(helmet());
app.use(compression());

app.use(
  cors({
    origin: (origin, callback) => {
      // Permite requisições sem Origin (ex: UptimeRobot, curl, server-to-server)
      if (!origin) return callback(null, true);

      const normalizedOrigin = origin.replace(/\/$/, "");

      const isLocalhost =
        normalizedOrigin.startsWith("http://localhost") ||
        normalizedOrigin.startsWith("http://127.0.0.1");

      if (isLocalhost || envAllowedDomains.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`Origem bloqueada pelo CORS: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());
app.use(requestLogger);

// Rota Raiz & Healthcheck
app.get("/", (req, res) => {
  res.status(200).json({
    name: "Hoster API",
    version: "1.0.0",
    status: "Active",
    endpoints: {
      health: "/api/health",
      hotels: "/api/hotels",
      user: "/api/user/* (Protected)",
      bookings: "/api/bookings/* (Protected)",
      notifications: "/api/notifications/* (Protected)",
      me: "/api/auth/me (Protected)",
    },
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: "ok",
      message: "Hoster api is running smoothly",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "Healthcheck database failure");
    res.status(503).json({
      status: "error",
      message: "Service unavailable",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

// Módulos de Rotas da API
app.use("/api/hotels", hotelRoutes);
app.use("/api/user", userRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/host", hostRoutes);

// Rotas Auxiliares e de Autenticação
app.get("/api/settings/public", async (_req, res, next) => {
  try {
    const settings = await systemConfigService.getPublicSettings();
    res.status(200).json({
      success: true,
      maintenanceMode: settings.maintenanceMode,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/searchSuggestions", (req, res, next) =>
  suggestionController.getSuggestions(req, res, next),
);

app.get("/api/auth/me", authMiddleware, (req, res, next) =>
  userController.getMe(req as AuthenticatedRequest, res, next),
);

// Middleware Global de Erros (Sempre no final)
app.use(errorHandler);

export default app;
