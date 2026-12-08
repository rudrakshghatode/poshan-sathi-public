"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { createServer, extractAnswer, toGeminiInput, validateAssistantRequest } = require("../server");

test("validates a bilingual user/assistant conversation and maps Gemini input steps", () => {
  const request = validateAssistantRequest({
    language: "hi",
    messages: [
      { role: "user", text: "भोजन समूहों के बारे में बताएं।" },
      { role: "assistant", text: "मैं सामान्य जानकारी साझा कर सकता हूँ।" },
      { role: "user", text: "यह जाँच का सवाल क्या पूछता है?" }
    ]
  });

  assert.equal(request.language, "hi");
  assert.deepEqual(toGeminiInput(request.messages), [
    { type: "user_input", content: [{ type: "text", text: "भोजन समूहों के बारे में बताएं।" }] },
    { type: "model_output", content: [{ type: "text", text: "मैं सामान्य जानकारी साझा कर सकता हूँ।" }] },
    { type: "user_input", content: [{ type: "text", text: "यह जाँच का सवाल क्या पूछता है?" }] }
  ]);
});

test("rejects unsupported language, malformed roles, oversized messages, and empty input", () => {
  const invalidRequests = [
    { language: "fr", messages: [{ role: "user", text: "Question" }] },
    { language: "en", messages: [{ role: "assistant", text: "Not a user turn" }] },
    { language: "en", messages: [{ role: "user", text: " " }] },
    { language: "en", messages: [{ role: "user", text: "x".repeat(1201) }] },
    {
      language: "en",
      messages: [
        { role: "user", text: "u".repeat(1200) },
        { role: "assistant", text: "a".repeat(1200) },
        { role: "user", text: "u".repeat(1200) },
        { role: "assistant", text: "a".repeat(1200) },
        { role: "user", text: "u".repeat(1200) },
        { role: "assistant", text: "a".repeat(1200) },
        { role: "user", text: "Last question" }
      ]
    },
    { language: "en", messages: [] }
  ];

  for (const request of invalidRequests) {
    assert.throws(() => validateAssistantRequest(request), (error) => error.status === 400);
  }
});

test("extracts only text from Gemini model output steps", () => {
  assert.equal(extractAnswer({
    steps: [
      { type: "user_input", content: [{ type: "text", text: "Question" }] },
      { type: "model_output", content: [{ type: "text", text: "General " }, { type: "text", text: "awareness." }] },
      { type: "function_call", content: [{ type: "text", text: "ignore this" }] }
    ]
  }), "General awareness.");
  assert.equal(extractAnswer({ steps: [] }), "");
});

test("reports missing Gemini configuration without exposing credentials or calling Google", async (t) => {
  const server = createServer({
    apiKeyProvider: () => "",
    fetch: () => {
      throw new Error("Google must not be called without a configured key.");
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const origin = `http://127.0.0.1:${server.address().port}`;
  const statusResponse = await fetch(`${origin}/api/status`);
  assert.deepEqual(await statusResponse.json(), { configured: false });

  const assistantResponse = await fetch(`${origin}/api/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: "en",
      messages: [{ role: "user", text: "Explain a general nutrition check-in question." }]
    })
  });
  assert.equal(assistantResponse.status, 503);
  assert.match((await assistantResponse.json()).error, /requires configuration/i);

  const invalidResponse = await fetch(`${origin}/api/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language: "fr", messages: [{ role: "user", text: "Question" }] })
  });
  assert.equal(invalidResponse.status, 400);

  const backendSourceResponse = await fetch(`${origin}/server.js`);
  assert.equal(backendSourceResponse.status, 404);
  assert.deepEqual(await backendSourceResponse.json(), { error: "Not found." });
});
