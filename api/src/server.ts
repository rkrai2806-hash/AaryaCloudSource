import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { allowedOrigins, config } from "./config.js";
import { errorHandler, HttpError } from "./http.js";
import { router } from "./routes.js";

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

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      console.log("API server closed.");
      process.exit(0);
    });
  });
}
