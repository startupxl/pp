// Run: npm test. Getting a copy of your data, and deleting your account, through the running server.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers/server.js";

const run = Date.now().toString(36);
let s, store;

before(async () => {
  s = await startServer();
  for (const k of ["DB_HOST", "DB_USER", "DB_NAME", "JSON_DB_FILE"]) process.env[k] = s.env[k] || "";
  store = await import("../store.js"); // the same data store the server uses
});
after(async () => {
  s.stop();
  if (process.env.TEST_MYSQL === "1") (await import("../mysqlStore.js")).pool.end();
});

const person = async (name, sub) => {
  const uid = `${name}-${run}`;
  await s.as(uid, "POST", "/api/documents", { type: "okr", title: `${name}'s plan`, data: { goal: "Grow" } });
  const session = (await s.as(uid, "POST", "/api/sessions", { title: `${name}'s SWOT`, contextText: "We sell coffee" })).body;
  await s.as(uid, "POST", `/api/sessions/${session.id}/generate`, {});
  await s.as(uid, "POST", "/api/account/consent", { method: "signup", termsVersion: (await import("../legal.js")).TERMS_VERSION });
  await store.incrementUsage(uid, "2026-12", 3);
  await store.logAIUsage({ userId: uid, feature: "coach", tool: "okr", tokensIn: 5, tokensOut: 6 });
  if (sub) await store.upsertSubscription(uid, { plan: "pro", ...sub });
  return uid;
};

test("the export holds everything we store about the person, and nobody else's", async () => {
  const uid = await person("export", { status: "active", paypalSubscriptionId: `I-${run}` });
  await person("neighbour");
  const res = await s.as(uid, "GET", "/api/account/export");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-disposition"), /attachment; filename="principle-pitch-data-\d{4}-\d\d-\d\d\.json"/);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const e = res.body;
  assert.equal(e.account.email, `${uid}@example.com`);
  assert.deepEqual(e.documents.map((d) => [d.title, d.data.goal]), [["export's plan", "Grow"]]);
  assert.equal(e.swotSessions[0].contextText, "We sell coffee");
  assert.ok(e.swotSessions[0].analysis.executiveSummary);
  assert.equal(e.plan.paypalSubscriptionId, `I-${run}`);
  assert.deepEqual(e.aiUsage.byMonth.map((u) => [u.period, u.used]), [["2026-12", 3]]);
  assert.equal(e.aiUsage.requests[0].feature, "coach");
  assert.equal(e.termsAccepted.length, 1);
  assert.ok(!res.text.includes("neighbour"));
});

test("deleting needs a sign-in from the last few minutes, so an unlocked laptop isn't enough", async () => {
  const uid = await person("old-session");
  const res = await s.as(uid, "DELETE", "/api/account", undefined, { token: { signedInSecondsAgo: 3600 } });
  assert.equal(res.status, 401);
  assert.equal(res.body.code, "RECENT_SIGN_IN_REQUIRED");
  assert.equal((await store.listDocuments(null, uid)).length, 1);
});

test("deleting removes every copy and stops the PayPal payments, also after a failed one", async () => {
  for (const status of ["active", "suspended"]) {
    const sub = `I-${status}-${run}`;
    const uid = await person(status, { status, paypalSubscriptionId: sub });
    assert.equal((await s.as(uid, "DELETE", "/api/account")).status, 204);
    assert.ok(s.paypalCalls().some((c) => c.includes(`${sub}/cancel`)), `${status} was cancelled`);
    const left = (await s.as(uid, "GET", "/api/account/export")).body;
    assert.deepEqual([left.documents, left.swotSessions, left.plan, left.aiUsage.byMonth, left.aiUsage.requests, left.termsAccepted], [[], [], null, [], [], []]);
  }
});

test("a subscription already cancelled inside PayPal doesn't stop the deletion, a live one does", async () => {
  const gone = await person("gone", { status: "active", paypalSubscriptionId: "I-GONE" });
  assert.equal((await s.as(gone, "DELETE", "/api/account")).status, 204);
  const stuck = await person("stuck", { status: "active", paypalSubscriptionId: "I-STUCK" });
  const res = await s.as(stuck, "DELETE", "/api/account");
  assert.equal(res.status, 502);
  assert.match(res.body.error, /nothing was deleted/);
  assert.equal((await store.listDocuments(null, stuck)).length, 1);
});

test("a webhook without PayPal's signature headers is refused without asking PayPal", async () => {
  const before = s.paypalCalls().length;
  const res = await s.as(null, "POST", "/api/billing/webhook", { event_type: "BILLING.SUBSCRIPTION.ACTIVATED", resource: { id: "I-X", custom_id: "someone" } });
  assert.equal(res.status, 400);
  assert.equal(s.paypalCalls().length, before);
});
