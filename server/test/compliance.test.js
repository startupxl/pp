// Run: npm test (Node's built-in runner, no extra packages).
// Covers the promises in the principlepitch.com policies: AI is Pro/Team only,
// cancelling keeps paid access until the period ends, account deletion removes
// every row for the account, and terms acceptance is recorded.
// Set TEST_MYSQL=1 plus DB_* variables to run the MySQL tests against a scratch database.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pp-test-"));
process.env.JSON_DB_FILE = path.join(tmp, "db.json");
const useMysql = process.env.TEST_MYSQL === "1";
if (!useMysql) for (const k of ["DB_HOST", "DB_USER", "DB_NAME"]) delete process.env[k];

const { planLimitsFor, hasPaidAccess } = await import("../plans.js");
const store = await import("../store.js");
const { requireAIQuota } = await import("../aiQuota.js");

const now = new Date("2027-03-10T00:00:00Z");
const future = "2027-04-01T00:00:00Z";
const past = "2027-03-01T00:00:00Z";

describe("plans", () => {
  test("Free has no AI features", () => {
    const free = planLimitsFor(null, now);
    assert.equal(free.plan, "free");
    assert.equal(free.aiIncluded, false);
    assert.equal(free.monthlyActions, 0);
  });

  test("an active Pro or Team plan includes AI", () => {
    assert.equal(planLimitsFor({ plan: "pro", status: "active" }, now).aiIncluded, true);
    const team = planLimitsFor({ plan: "team", status: "active", seats: 3 }, now);
    assert.equal(team.monthlyActions, 1200);
  });

  test("cancelled keeps paid access until the paid period ends", () => {
    assert.equal(planLimitsFor({ plan: "pro", status: "cancelled", currentPeriodEnd: future }, now).plan, "pro");
    assert.equal(planLimitsFor({ plan: "pro", status: "cancelled", currentPeriodEnd: past }, now).plan, "free");
    assert.equal(planLimitsFor({ plan: "pro", status: "cancelled", currentPeriodEnd: null }, now).plan, "free");
  });

  test("pending, suspended and expired give no paid access", () => {
    for (const status of ["pending", "suspended", "expired"]) {
      assert.equal(hasPaidAccess({ plan: "pro", status, currentPeriodEnd: future }, now), false, status);
    }
  });
});

function runQuota(userId) {
  return new Promise((resolve) => {
    const req = { user: { uid: userId } };
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(body) { resolve({ status: this.statusCode, body }); },
    };
    requireAIQuota(1)(req, res, () => resolve({ status: 200, next: true, req }));
  });
}

describe(`stores (${useMysql ? "MySQL" : "JSON file"})`, () => {
  before(async () => { await store.init(); });
  after(async () => {
    if (useMysql) (await import("../mysqlStore.js")).pool.end();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  test("the AI quota check refuses Free and lets Pro through", async () => {
    const free = await runQuota("user-free");
    assert.equal(free.status, 402);
    assert.equal(free.body.code, "AI_PAID_ONLY");

    await store.upsertSubscription("user-pro", { plan: "pro", status: "active" });
    const pro = await runQuota("user-pro");
    assert.equal(pro.next, true);
  });

  test("a used-up allowance still says so", async () => {
    await store.upsertSubscription("user-busy", { plan: "pro", status: "active" });
    const period = `${new Date().getUTCFullYear()}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}`;
    await store.incrementUsage("user-busy", period, 150);
    const res = await runQuota("user-busy");
    assert.equal(res.status, 402);
    assert.equal(res.body.code, "AI_QUOTA_EXCEEDED");
  });

  test("an update without a period end keeps the stored one", async () => {
    await store.upsertSubscription("user-keep", { plan: "pro", status: "active", currentPeriodEnd: future });
    const sub = await store.upsertSubscription("user-keep", { status: "cancelled", currentPeriodEnd: null });
    assert.equal(new Date(sub.currentPeriodEnd).toISOString(), new Date(future).toISOString());
  });

  test("terms acceptance is recorded per account", async () => {
    await store.recordConsent({ userId: "user-a", termsVersion: "2026-12-16", method: "signup" });
    const rows = await store.listConsents("user-a");
    assert.equal(rows.length, 1);
    assert.equal(rows[0].termsVersion, "2026-12-16");
  });

  test("deleting an account removes all its data and nobody else's", async () => {
    for (const uid of ["user-a", "user-b"]) {
      const s = await store.createSession({ userId: uid, title: `${uid} swot`, frameworkId: 1, contextText: "x" });
      await store.saveAnalysis(s.id, { quadrants: {}, metrics: {}, insights: [], executiveSummary: "", generatedAt: new Date().toISOString() });
      await store.createDocument({ userId: uid, type: "issue_tree", title: `${uid} tree`, data: { a: 1 } });
      await store.upsertSubscription(uid, { plan: "pro", status: "active" });
      await store.incrementUsage(uid, "2027-03", 2);
      await store.logAIUsage({ userId: uid, feature: "coach" });
    }
    await store.recordConsent({ userId: "user-b", termsVersion: "2026-12-16", method: "google" });

    const counts = await store.deleteUserData("user-a");
    assert.deepEqual(counts, { sessions: 1, documents: 1 });

    assert.equal((await store.listSessions("user-a")).length, 0);
    assert.equal((await store.listDocuments("issue_tree", "user-a")).length, 0);
    assert.equal(await store.getSubscription("user-a"), null);
    assert.equal((await store.getUsage("user-a", "2027-03")).used, 0);
    assert.equal((await store.listConsents("user-a")).length, 0);

    assert.equal((await store.listSessions("user-b")).length, 1);
    assert.equal((await store.listDocuments("issue_tree", "user-b")).length, 1);
    assert.equal((await store.getSubscription("user-b")).plan, "pro");
    assert.equal((await store.listConsents("user-b")).length, 1);
  });
});
