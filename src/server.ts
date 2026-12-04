import "dotenv/config";
import app from "./app";

process.env.NODE_ENV = process.env.NODE_ENV || "development";

const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, "0.0.0.0", () => {
  if (process.env.NODE_ENV !== "production") {
    console.log(
      `\n🚀 Server running in [${process.env.NODE_ENV}] mode on http://0.0.0.0:${PORT}`,
    );
    console.log(`📡 Healthcheck route: http://localhost:${PORT}/api/health\n`);
  }
});
