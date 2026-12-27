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
  ASSISTANT_PROVIDER: z.enum(["openai", "ollama"]).default("openai"),
  AI_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  AI_BASE_URL: z.string().url().default("http://localhost:11434"),
  AI_MODEL: z.string().min(1).default("qwen2.5:1.5b-instruct"),
  OPENAI_API_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().trim().min(1).optional()),
  OPENAI_MODEL: z.preprocess((value) => value === "" ? undefined : value, z.string().trim().min(1).optional()),
  OPENAI_DAILY_REQUEST_LIMIT: z.coerce.number().int().min(1).max(10000).default(20),
}).refine((value) => !value.OPENAI_API_KEY || Boolean(value.OPENAI_MODEL), {
  path: ["OPENAI_MODEL"],
  message: "Set OPENAI_MODEL when OPENAI_API_KEY is configured.",
});

export const config = configSchema.parse(process.env);
export const allowedOrigins = config.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
export const isProduction = config.NODE_ENV === "production";
