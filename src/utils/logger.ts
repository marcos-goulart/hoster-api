import pino from "pino";

const env = process.env.NODE_ENV || "development";
const isTest = env === "test";
const isDevelopment = env === "development";

export const logger = pino({
  level: isTest ? "silent" : process.env.LOG_LEVEL || "info",
  enabled: !isTest,
  ...(isDevelopment
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
});
