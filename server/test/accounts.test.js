// Run: npm test. Two signed-in accounts against the running server: neither can reach the other's
// work, and only the fields the app edits can be written. Set TEST_MYSQL=1 plus DB_* to run on MySQL.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers/server.js";

const run = Date.now().toString(36);
const A = `ada-${run}`;
const B = `bob-${run}`;
let s, doc, session;

before(async () => {
  s = await startServer();
  doc = (await s.as(A, "POST", "/api/documents", { type: "okr", title: "Ada's plan", data: { secret: 1 } })).body;
  session = (await s.as(A, "POST", "/api/sessions", { title: "Ada's SWOT", frameworkId: 1, contextText: "private" })).body;
});
after(() => s.stop());

test("every route with someone's data refuses a request without a valid sign-in", async () => {
  const routes = [
    ["GET", "/api/sessions"], ["POST", "/api/sessions"], ["GET", `/api/sessions/${session.id}`], ["PATCH", `/api/sessions/${session.id}`],
    ["DELETE", `/api/sessions/${session.id}`], ["POST", `/api/sessions/${session.id}/generate`], ["POST", `/api/sessions/${session.id}/commit`],
    ["GET", "/api/documents"], ["POST", "/api/documents"], ["GET", `/api/documents/${doc.id}`], ["PATCH", `/api/documents/${doc.id}`], ["DELETE", `/api/documents/${doc.id}`],
    ["GET", "/api/ai/usage"], ["POST", "/api/ai/draft"], ["POST", "/api/ai/coach"], ["POST", "/api/ai/narrative"], ["POST", "/api/ai/recommend"],
    ["GET", "/api/billing/status"], ["POST", "/api/billing/subscribe"], ["POST", "/api/billing/confirm"], ["POST", "/api/billing/cancel"],
    ["POST", "/api/account/consent"], ["GET", "/api/account/export"], ["DELETE", "/api/account"],
  ];
  for (const [method, url] of routes) {
    const body = method === "GET" ? undefined : {};
    assert.equal((await s.as(null, method, url, body)).status, 401, `${method} ${url} signed out`);
    assert.equal((await s.as(A, method, url, body, { token: { aud: "another-app" } })).status, 401, `${method} ${url} with another app's token`);
  }
});

test("another account can't read, change, run or delete my work by guessing its number", async () => {
  const tries = [
    ["GET", `/api/documents/${doc.id}`], ["PATCH", `/api/documents/${doc.id}`, { title: "mine now" }], ["DELETE", `/api/documents/${doc.id}`],
    ["GET", `/api/sessions/${session.id}`], ["PATCH", `/api/sessions/${session.id}`, { title: "mine now" }],
    ["POST", `/api/sessions/${session.id}/generate`, { contextText: "x" }], ["POST", `/api/sessions/${session.id}/commit`], ["DELETE", `/api/sessions/${session.id}`],
  ];
  for (const [method, url, body] of tries) {
    const res = await s.as(B, method, url, body);
    assert.ok(res.status === 404 || (method === "DELETE" && res.status === 204), `${method} ${url} gave ${res.status}`);
    assert.ok(!res.text.includes("Ada"), `${method} ${url} showed Ada's work`);
  }
  assert.deepEqual((await s.as(B, "GET", "/api/documents")).body.documents, []);
  assert.deepEqual((await s.as(B, "GET", "/api/sessions")).body.sessions, []);
  assert.equal((await s.as(A, "GET", `/api/documents/${doc.id}`)).body.title, "Ada's plan");
  const mine = (await s.as(A, "GET", `/api/sessions/${session.id}`)).body;
  assert.equal(mine.title, "Ada's SWOT");
  assert.equal(mine.stage, "context");
  assert.equal(mine.analysis, null);
});

test("a save can't hand work to another account or write anything but the fields the app edits", async () => {
  const extra = { userId: B, user_id: B, id: 9999, createdAt: "2001-01-01T00:00:00.000Z", type: "swapped" };
  await s.as(A, "PATCH", `/api/documents/${doc.id}`, { title: "Renamed", ...extra });
  await s.as(A, "PATCH", `/api/sessions/${session.id}`, { title: "Renamed too", ...extra });
  const d = (await s.as(A, "GET", `/api/documents/${doc.id}`)).body;
  assert.deepEqual([d?.title, d?.userId, d?.id, d?.type, d?.createdAt], ["Renamed", A, doc.id, "okr", doc.createdAt]);
  const w = (await s.as(A, "GET", `/api/sessions/${session.id}`)).body;
  assert.deepEqual([w?.title, w?.userId, w?.id, w?.createdAt], ["Renamed too", A, session.id, session.createdAt]);
  assert.deepEqual((await s.as(B, "GET", "/api/documents")).body.documents, []);
});

test("a value of the wrong kind or size is refused with a plain message, not a server error", async () => {
  const D = `/api/documents/${doc.id}`;
  const S = `/api/sessions/${session.id}`;
  const bad = [
    ["PATCH", D, { title: { title: 1, user_id: B } }], ["PATCH", D, { title: "x".repeat(256) }], ["PATCH", D, { data: "text" }], ["PATCH", D, { data: [1] }],
    ["PATCH", S, { title: ["a"] }], ["PATCH", S, { contextText: { a: 1 } }], ["PATCH", S, { contextText: "x".repeat(100_001) }],
    ["PATCH", S, { stage: "x".repeat(40) }], ["PATCH", S, { frameworkId: "1; DROP" }], ["PATCH", S, { committed: "yes" }],
    ["POST", "/api/documents", { type: { a: 1 } }], ["POST", "/api/documents", { type: "not_a_tool" }], ["POST", "/api/documents", {}],
    ["POST", "/api/sessions", { title: 5 }], ["POST", `${S}/generate`, { contextText: 7 }],
  ];
  for (const [method, url, body] of bad) {
    const res = await s.as(A, method, url, body);
    assert.equal(res.status, 400, `${method} ${url} ${JSON.stringify(body).slice(0, 60)} gave ${res.status}`);
    assert.ok(res.body.error.length > 10);
  }
  for (const url of ["/api/frameworks?q[]=a", "/api/frameworks?category=a&category=b", "/api/frameworks?complexity[a]=1"]) {
    assert.equal((await s.as(null, "GET", url)).status, 200, url);
  }
  assert.equal((await s.as(A, "GET", D)).body.title, "Renamed");
});

test("a script can't fill the database: new documents are limited per minute", async () => {
  const statuses = [];
  for (let i = 0; i < 32; i++) statuses.push((await s.as(`flood-${run}`, "POST", "/api/documents", { type: "okr" })).status);
  assert.equal(statuses[0], 201);
  assert.equal(statuses.at(-1), 429);
});
