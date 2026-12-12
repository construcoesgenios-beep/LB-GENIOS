import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "./admin-worker.js";

test("admin Worker autentica, protege endpoints e consulta candidaturas sem expor segredos", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes("/rest/v1/candidaturas") && init.method === "PATCH") {
      return new Response(null, { status: 204 });
    }
    if (url.includes("/rest/v1/candidaturas")) {
      return Response.json([{ id: "d2f4cba3-7210-4b78-976d-b0a23c1e3559", nome: "Candidata de Teste", email: "teste@example.com", telefone: "+244900000000", area: "OBRA", status: "pendente", created_at: "2026-12-12T00:00:00Z", foto_url: null, curriculo_url: null }]);
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  try {
    const env = {
      ADMIN_EMAIL: "admin@example.com",
      ADMIN_PASSWORD: "uma-palavra-passe-de-teste-longa",
      SUPABASE_URL: "https://project.supabase.co/",
      SUPABASE_ANON_KEY: "anon-key-test",
      SUPABASE_SERVICE_ROLE_KEY: "service-key-test",
    };

    let response = await worker.fetch(new Request("https://lbgenios.online/api/admin/session"), {});
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { configured: false, authenticated: false });

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/session"), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { configured: true, authenticated: false });

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/login", {
      method: "POST",
      headers: { Origin: "https://attacker.example", "Content-Type": "application/json" },
      body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
    }), env);
    assert.equal(response.status, 403);

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/login", {
      method: "POST",
      headers: { Origin: "https://lbgenios.online", "Content-Type": "application/json" },
      body: JSON.stringify({ email: env.ADMIN_EMAIL, password: "wrong-password" }),
    }), env);
    assert.equal(response.status, 401);

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/login", {
      method: "POST",
      headers: { Origin: "https://lbgenios.online", "Content-Type": "application/json" },
      body: JSON.stringify({ email: "ADMIN@example.com", password: env.ADMIN_PASSWORD }),
    }), env);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
    const cookie = response.headers.get("set-cookie").split(";")[0];

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/session", { headers: { Cookie: cookie } }), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { configured: true, authenticated: true, email: "admin@example.com" });

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/candidaturas?search=Teste", { headers: { Cookie: cookie } }), env);
    assert.equal(response.status, 200);
    const records = await response.json();
    assert.equal(records.records.length, 1);
    assert.equal(records.records[0].nome, "Candidata de Teste");
    assert.equal(records.records[0].curriculoUrl, null);
    const candidateRead = calls.find((call) => call.url.includes("/rest/v1/candidaturas"));
    assert.ok(candidateRead.url.startsWith("https://project.supabase.co/rest/v1/candidaturas"));
    assert.equal(new Headers(candidateRead.init.headers).get("authorization"), `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`);

    response = await worker.fetch(new Request("https://lbgenios.online/api/admin/candidaturas/d2f4cba3-7210-4b78-976d-b0a23c1e3559/status", {
      method: "PATCH",
      headers: { Origin: "https://lbgenios.online", Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "em_analise" }),
    }), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(calls.find((call) => call.init.method === "PATCH").init.body, JSON.stringify({ status: "em_analise", updated_at: JSON.parse(calls.find((call) => call.init.method === "PATCH").init.body).updated_at }));

    response = await worker.fetch(new Request("https://lbgenios.online/admin"), env);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("X-Robots-Tag"), /noindex/);
    assert.match(await response.text(), /Entrar no painel/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
