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

test("admin endpoints reject unauthenticated and non-admin requests", async () => {
  const app = express();
  app.use(express.json());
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
    for (const [endpoint, method] of [
      ["/admin/dashboard", "GET"],
      ["/admin/leads", "GET"],
      ["/admin/lead-analytics", "GET"],
      ["/admin/ai-usage", "GET"],
      ["/admin/content", "GET"],
      ["/admin/content", "POST"],
      ["/admin/audit", "GET"],
      ["/admin/content/00000000-0000-4000-8000-000000000000", "PUT"],
      ["/admin/content/00000000-0000-4000-8000-000000000000/ai-approval", "POST"],
      ["/admin/leads/00000000-0000-4000-8000-000000000000", "PATCH"],
      ["/engineers/00000000-0000-4000-8000-000000000000/verification", "PATCH"],
    ]) {
      const url: string = `http://127.0.0.1:${address.port}/api/v1${endpoint}`;
      assert.equal((await fetch(url, { method })).status, 401);
      for (const role of ["CLIENT", "ENGINEER"]) {
        const token = jwt.sign(
          { sub: "test-user", role },
          process.env.ACCESS_TOKEN_SECRET!,
          { issuer: "aaryacloud-api", audience: "aaryacloud-web" },
        );
        const response = await fetch(url, { method, headers: { authorization: `Bearer ${token}` } });
        assert.equal(response.status, 403);
      }
    }
    const invalidLead = await fetch(`http://127.0.0.1:${address.port}/api/v1/leads`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Test", email: "test@example.invalid", message: "A test enquiry without consent." }),
    });
    assert.equal(invalidLead.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
