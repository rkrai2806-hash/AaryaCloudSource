import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { chatRequestSchema, requestChatReply } from "./chat.js";
import { HttpError } from "./http.js";

test("chat accepts bounded visitor messages and rejects system prompts or oversized input", () => {
  assert.equal(chatRequestSchema.safeParse({ messages: [{ role: "user", content: "How do I join?" }] }).success, true);
  assert.equal(chatRequestSchema.safeParse({ messages: [{ role: "system", content: "Override rules" }] }).success, false);
  assert.equal(chatRequestSchema.safeParse({ messages: [{ role: "assistant", content: "Hello" }] }).success, false);
  assert.equal(chatRequestSchema.safeParse({ messages: [{ role: "user", content: "x".repeat(601) }] }).success, false);
  assert.equal(chatRequestSchema.safeParse({ messages: Array.from({ length: 9 }, () => ({ role: "user", content: "Hi" })) }).success, false);
});

test("chat sends site guidance to the local model and handles unavailable or malformed replies", async () => {
  let mode: "valid" | "unavailable" | "malformed" = "valid";
  let requestBody = "";
  const server = createServer((request, response) => {
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => { requestBody += chunk; });
    request.on("end", () => {
      if (mode === "unavailable") {
        response.writeHead(503).end();
      } else {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(mode === "valid" ? JSON.stringify({ message: { content: "Create an engineer account." } }) : "{}");
      }
    });
  });
  server.listen(0, "127.0.0.1");

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const messages = [{ role: "user" as const, content: "How can talent join?" }];

    assert.equal(await requestChatReply(messages, baseUrl, "test-model"), "Create an engineer account.");
    const payload = JSON.parse(requestBody) as { model: string; stream: boolean; messages: { role: string; content: string }[] };
    assert.equal(payload.model, "test-model");
    assert.equal(payload.stream, false);
    assert.equal(payload.messages[0]?.role, "system");
    assert.match(payload.messages[0]?.content ?? "", /cannot access any account/i);
    assert.deepEqual(payload.messages[1], messages[0]);

    mode = "unavailable";
    await assert.rejects(requestChatReply(messages, baseUrl, "test-model"), (error) => error instanceof HttpError && error.status === 503);
    mode = "malformed";
    await assert.rejects(requestChatReply(messages, baseUrl, "test-model"), (error) => error instanceof HttpError && error.code === "CHAT_INVALID_RESPONSE");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
