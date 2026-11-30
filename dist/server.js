"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
process.env.NODE_ENV = process.env.NODE_ENV || "development";
const PORT = Number(process.env.PORT) || 3001;
app_1.default.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 Server running in [${process.env.NODE_ENV}] mode on http://0.0.0.0:${PORT}`);
    console.log(`📡 Healthcheck route: http://localhost:${PORT}/api/health\n`);
});
