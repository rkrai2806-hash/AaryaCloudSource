import assert from "node:assert/strict";
import test from "node:test";
import { loginSchema, signupSchema } from "./validation.js";

test("signup normalizes email and defaults to client role", () => {
  const result = signupSchema.parse({
    email: "  CLIENT@EXAMPLE.COM ",
    password: "a-secure-password",
    name: "A Client",
  });
  assert.equal(result.email, "client@example.com");
  assert.equal(result.role, "CLIENT");
});

test("public signup cannot create administrator accounts", () => {
  const result = signupSchema.safeParse({
    email: "admin@example.com",
    password: "a-secure-password",
    name: "Admin",
    role: "ADMIN",
  });
  assert.equal(result.success, false);
});

test("login rejects malformed email and empty password", () => {
  const result = loginSchema.safeParse({ email: "not-an-email", password: "" });
  assert.equal(result.success, false);
});
