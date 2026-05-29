"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    PORT: zod_1.z.string().default('3000'),
    DATABASE_URL: zod_1.z.string(),
    JWT_ACCESS_SECRET: zod_1.z.string(),
    JWT_REFRESH_SECRET: zod_1.z.string(),
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    AES_KEY: zod_1.z.string(), // For encryption at rest
});
const env = envSchema.parse(process.env);
exports.config = {
    port: parseInt(env.PORT, 10),
    databaseUrl: env.DATABASE_URL,
    jwt: {
        accessSecret: env.JWT_ACCESS_SECRET,
        refreshSecret: env.JWT_REFRESH_SECRET,
        accessExpiresIn: '15m',
        refreshExpiresIn: '7d',
    },
    nodeEnv: env.NODE_ENV,
    aesKey: env.AES_KEY,
};
//# sourceMappingURL=index.js.map