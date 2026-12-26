import assert from "node:assert/strict";
import { after, test } from "node:test";
import { GET } from "./route.ts";

const original = process.env.WHATSAPP_BUSINESS_NUMBER;
after(() => {
  if (original === undefined) delete process.env.WHATSAPP_BUSINESS_NUMBER;
  else process.env.WHATSAPP_BUSINESS_NUMBER = original;
});

test("accepts an international number and encodes the prefilled message", async () => {
  for (const number of ["+14155550123", "14155550123"]) {
    process.env.WHATSAPP_BUSINESS_NUMBER = number;
    const response = GET();
    const { url } = await response.json();
    const link = new URL(url);
    assert.equal(link.origin, "https://wa.me");
    assert.equal(link.pathname, "/14155550123");
    assert.equal(link.searchParams.get("text"), "Hello AaryaCloud, I would like to discuss my IT requirements.");
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("does not provide a link for missing or invalid numbers", async (t) => {
  t.mock.method(console, "warn", () => {});
  for (const number of ["", "1234567", "0123456789", "+1234567890123456", "+1 415 555 0123", "12345678?text=test"]) {
    process.env.WHATSAPP_BUSINESS_NUMBER = number;
    assert.equal((await GET().json()).url, null);
  }
  delete process.env.WHATSAPP_BUSINESS_NUMBER;
  assert.equal((await GET().json()).url, null);
});
