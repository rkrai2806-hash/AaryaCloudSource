import assert from "node:assert/strict";
import test from "node:test";
import { leadInputSchema, leadStatusSchema } from "./leads.js";

const lead = {
  name: "  Example Customer  ",
  email: "  CUSTOMER@example.com ",
  service: "Cloud",
  message: "We need help planning our infrastructure.",
  consent: true,
};

test("lead input requires consent and normalizes contact details", () => {
  const parsed = leadInputSchema.parse(lead);
  assert.equal(parsed.name, "Example Customer");
  assert.equal(parsed.email, "customer@example.com");
  assert.equal(parsed.source, "DIRECT");
  assert.equal(leadInputSchema.safeParse({ ...lead, consent: false }).success, false);
  assert.equal(leadInputSchema.safeParse({ ...lead, message: "short" }).success, false);
  assert.equal(leadInputSchema.safeParse({ ...lead, unexpected: true }).success, false);
});

test("lead status rejects values outside the supported workflow", () => {
  assert.equal(leadStatusSchema.safeParse({ status: "CONTACTED" }).success, true);
  assert.equal(leadStatusSchema.safeParse({ status: "CONVERTED" }).success, true);
  assert.equal(leadStatusSchema.safeParse({ status: "DELETED" }).success, false);
});
