import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.ACCESS_TOKEN_SECRET = "test-secret-for-dashboard-access-only";
process.env.CORS_ORIGINS = "http://localhost:3000";

const { router } = await import("./routes.js");
const { errorHandler } = await import("./http.js");

test("dashboard rejects unauthenticated and non-admin requests", async () => {
  const app = express();
  app.use("/api/v1", router);
  app.use(errorHandler);
  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}/api/v1/admin/dashboard`;

    assert.equal((await fetch(url)).status, 401);
    for (const role of ["CLIENT", "ENGINEER"]) {
      const token = jwt.sign(
        { sub: "test-user", role },
        process.env.ACCESS_TOKEN_SECRET!,
        { issuer: "aaryacloud-api", audience: "aaryacloud-web" },
      );
      const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
      assert.equal(response.status, 403);
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
