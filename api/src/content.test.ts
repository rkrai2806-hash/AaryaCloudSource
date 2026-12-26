import assert from "node:assert/strict";
import test from "node:test";
import { contentInputSchema } from "./content.js";

const draft = {
  kind: "FAQ", slug: "cloud-migration", title: "How do I plan a cloud migration?",
  body: "Begin by identifying the applications and dependencies.",
  status: "DRAFT", publishedAt: null, authorName: null, authorBio: null,
  category: null, tags: [], featuredImageUrl: null, seoTitle: null,
  seoDescription: null, serviceSlug: "network",
};

test("content requires an explicit publication date and validates public fields", () => {
  assert.equal(contentInputSchema.safeParse(draft).success, true);
  assert.equal(contentInputSchema.safeParse({ ...draft, status: "PUBLISHED" }).success, false);
  assert.equal(contentInputSchema.safeParse({ ...draft, slug: "../bad" }).success, false);
  assert.equal(contentInputSchema.safeParse({ ...draft, featuredImageUrl: "http://example.invalid/x.png" }).success, false);
  assert.equal(contentInputSchema.safeParse({ ...draft, aiApproved: true }).success, false);
});
