import assert from "node:assert/strict";
import test from "node:test";
import { detectAssistantLanguage, fetchPublishedServices, localizedPublishedServices, requestHomepageReply, selectPublishedServices } from "./home-assistant.js";
import { HttpError } from "./http.js";

const services = [{ slug: "software", title: "Software & Application Engineering", description: "Design business applications.", capabilities: ["Application design"], faq: [] }];

test("published service catalogue is validated and unavailable data fails explicitly", async () => {
  const ok: typeof fetch = async () => Response.json({ services });
  assert.deepEqual(await fetchPublishedServices("http://web:3000", ok), services);
  await assert.rejects(() => fetchPublishedServices("http://web:3000", async () => Response.json({ services: [] })), (e) => e instanceof HttpError && e.status === 503);
  await assert.rejects(() => fetchPublishedServices("http://web:3000", async () => { throw new Error("offline"); }), (e) => e instanceof HttpError && e.status === 503);
});

test("homepage assistant uses only the local model with published and approved context", async () => {
  const mock: typeof fetch = async (url, init) => {
    assert.equal(String(url), "http://ollama:11434/api/chat");
    const body = JSON.parse(String(init?.body)) as { messages: { role: string; content: string }[]; options: { num_ctx: number } };
    assert.match(body.messages[0]?.content ?? "", /Answer directly/);
    assert.match(body.messages[0]?.content ?? "", /Software & Application Engineering/);
    assert.match(body.messages[0]?.content ?? "", /Approved FAQ/);
    assert.equal(body.options.num_ctx, 4096);
    assert.equal(body.messages[1]?.content.length, 600);
    return Response.json({ message: { content: "Please share your requirements through the enquiry form." } });
  };
  const reply = await requestHomepageReply([{ role: "user", content: "x".repeat(700) }], "http://ollama:11434", "local", services, [{ title: "Approved FAQ", url: "/faq/example", excerpt: "Reviewed content" }], mock);
  assert.match(reply, /enquiry form/);
  await assert.rejects(() => requestHomepageReply([{ role: "user", content: "Hi" }], "http://ollama:11434", "local", services, [], async () => new Response("", { status: 503 })), (e) => e instanceof HttpError && e.status === 503);
});

test("service matching supports Hindi and Hinglish without unrelated categories", () => {
  const catalog = [services[0]!, { ...services[0]!, slug: "staffing", title: "IT Staffing" }, { ...services[0]!, slug: "database", title: "Database" }];
  assert.deepEqual(selectPublishedServices(catalog, "IT मैनपावर चाहिए").map((s) => s.slug), ["staffing"]);
  assert.deepEqual(selectPublishedServices(catalog, "software developer hire karna hai").map((s) => s.slug), ["staffing"]);
});

test("language detection and stale translation safeguards", () => {
  assert.equal(detectAssistantLanguage("मुझे सॉफ्टवेयर चाहिए"), "hi");
  assert.equal(detectAssistantLanguage("Mujhe developer chahiye"), "hinglish");
  assert.equal(detectAssistantLanguage("I need software"), "en");
  assert.throws(() => localizedPublishedServices(services, "hi"), (e) => e instanceof HttpError && e.status === 503);
});
