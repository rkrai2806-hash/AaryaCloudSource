import assert from "node:assert/strict";
import test from "node:test";
import { openAiRequestSchema, requestOpenAiReply } from "./openai-assistant.js";

const messages = [{ role: "user" as const, content: "How do I plan a cloud migration?" }];

test("OpenAI requests require explicit consent and a bounded visitor message", () => {
  assert.equal(openAiRequestSchema.safeParse({ consent: true, messages }).success, true);
  assert.equal(openAiRequestSchema.safeParse({ consent: false, messages }).success, false);
  assert.equal(openAiRequestSchema.safeParse({ consent: true, messages: [{ role: "user", content: "x".repeat(601) }] }).success, false);
});

test("OpenAI request disables stored responses and validates the reply", async () => {
  const mockFetch: typeof fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.store, false);
    assert.deepEqual(body.input, messages);
    return Response.json({
      output: [{ type: "message", content: [{ type: "output_text", text: "Start with an inventory." }] }],
      usage: { input_tokens: 10, output_tokens: 5 },
    });
  };
  assert.deepEqual(await requestOpenAiReply(messages, "test-key", "test-model", [], false, mockFetch), {
    reply: "Start with an inventory.",
    citations: [],
    usage: { input_tokens: 10, output_tokens: 5 },
  });
  await assert.rejects(() => requestOpenAiReply(messages, "test-key", "test-model", [], false, async () => Response.json({ output: [] })));
});

test("web search is opt-in and returns validated inline citations", async () => {
  const mockFetch: typeof fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.tools[0].type, "web_search");
    assert.equal(body.max_tool_calls, 1);
    return Response.json({ output: [
      { type: "web_search_call" },
      { type: "message", content: [{ type: "output_text", text: "See source.", annotations: [
        { type: "url_citation", url: "https://example.com/", title: "Source", start_index: 4, end_index: 10 },
      ] }] },
    ] });
  };
  const result = await requestOpenAiReply(messages, "test-key", "test-model", [], true, mockFetch);
  assert.deepEqual(result.citations, [{ start: 4, end: 10, url: "https://example.com/", title: "Source" }]);
});
