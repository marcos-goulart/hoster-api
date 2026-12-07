import "dotenv/config";
import app from "./app";
import { logger } from "./utils/logger";

process.env.NODE_ENV = process.env.NODE_ENV || "development";

const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, "0.0.0.0", () => {
  logger.info(
    {
      port: PORT,
      env: process.env.NODE_ENV,
      healthcheck: `http://localhost:${PORT}/api/health`,
    },
    `Server running in [${process.env.NODE_ENV}] mode`,
  );
});
