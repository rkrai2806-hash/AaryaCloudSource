import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { allowedOrigins, config } from "./config.js";
import { errorHandler, HttpError } from "./http.js";
import { router } from "./routes.js";
import { purgeExpiredLeads } from "./lead-retention.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, "Origin is not allowed.", "ORIGIN_NOT_ALLOWED"));
    },
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use("/api/v1/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));
app.use("/api/v1/leads", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many enquiries. Please try again later." } },
}));
app.use("/api/v1/assistant", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many assistant requests. Please try again later." } },
}));
app.post("/api/v1/assistant", rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: () => "homepage-assistant-global",
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "The assistant is busy. Please try again shortly." } },
}));
app.use("/api/v1/chat", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many chat requests. Please try again later." } },
}));
app.use("/api/v1/chat", rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: () => "assistant-global",
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "The assistant is busy. Please try again shortly." } },
}));
app.use((request, _response, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    const origin = request.get("origin");
    if (origin && !allowedOrigins.includes(origin)) {
      next(new HttpError(403, "Origin is not allowed.", "ORIGIN_NOT_ALLOWED"));
      return;
    }
  }
  next();
});
app.use("/api/v1", router);
app.use((_request, response) => {
  response.status(404).json({
    error: { code: "NOT_FOUND", message: "API endpoint not found." },
  });
});
app.use(errorHandler);

const server = app.listen(config.PORT, config.HOST, () => {
  console.log(`Aaryacloud API listening on port ${config.PORT}`);
});

function runLeadRetention() {
  void purgeExpiredLeads().catch((error: unknown) => {
    console.error("Lead retention cleanup failed:", error);
  });
}

runLeadRetention();
const retentionTimer = setInterval(runLeadRetention, 60 * 60 * 1000);
retentionTimer.unref();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    clearInterval(retentionTimer);
    server.close(() => {
      console.log("API server closed.");
      process.exit(0);
    });
  });
}
