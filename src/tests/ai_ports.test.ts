import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";

let server: Server;
let base = "";

before(async () => {
  process.env.NODE_ENV = "test";
  const { app } = await import("../../server");
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
after(() => server.close());

const post = (ruta: string, body: object) =>
  fetch(base + ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("sin GEMINI_API_KEY las rutas dan error, nunca texto inventado", async () => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.AI_PROVIDER;
  for (const [ruta, body] of [
    ["/api/transcribe-audio", { audioBase64: "AAAA" }],
    ["/api/chat", { message: "hola" }],
    ["/api/analyze-image", { imageBase64: "AAAA" }],
  ] as const) {
    const res = await post(ruta, body);
    assert.equal(res.status, 503, ruta);
    const data = await res.json();
    assert.equal(data.code, "AI_NOT_CONFIGURED");
    assert.equal(data.transcript ?? data.reply ?? data.analysis, undefined);
  }
});

test("con AI_PROVIDER=simulated las respuestas se marcan como simuladas", async () => {
  process.env.AI_PROVIDER = "simulated";
  for (const [ruta, body] of [
    ["/api/transcribe-audio", { audioBase64: "AAAA" }],
    ["/api/chat", { message: "hola" }],
    ["/api/analyze-image", { imageBase64: "AAAA" }],
  ] as const) {
    const data = await (await post(ruta, body)).json();
    assert.equal(data.source, "simulated", ruta);
  }
});
