import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url(),
  ACCESS_TOKEN_SECRET: z.string().min(32),
  CORS_ORIGINS: z.string().min(1),
  UPLOAD_DIR: z.string().default("./uploads"),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(5_000_000),
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default("Aaryacloud Security <security@example.com>"),
  WEB_APP_URL: z.string().url().default("http://localhost:3000"),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(12).optional(),
  AI_BASE_URL: z.string().url().default("http://localhost:11434"),
  AI_MODEL: z.string().min(1).default("qwen2.5:1.5b-instruct"),
});

export const config = configSchema.parse(process.env);
export const allowedOrigins = config.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
export const isProduction = config.NODE_ENV === "production";
