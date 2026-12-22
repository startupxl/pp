// Run: npm test. Checkout opens only when PayPal is set up so that later cancellations and failed payments reach us.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createSetupCheck, REQUIRED_EVENTS } from "../paypalSetup.js";
import { startServer } from "./helpers/server.js";

const ENV = { PAYPAL_CLIENT_ID: "a", PAYPAL_CLIENT_SECRET: "b", PAYPAL_WEBHOOK_ID: "WH", PAYPAL_PLAN_ID_PRO: "P1", PAYPAL_PLAN_ID_TEAM: "P2" };
const HOOK = { url: "https://app.example.com/api/billing/webhook", event_types: REQUIRED_EVENTS.map((name) => ({ name })) };
const failing = (status) => async () => { throw Object.assign(new Error("no"), { status }); };

function setup({ env = ENV, webhook = async () => HOOK, plan = async () => ({ status: "ACTIVE" }) } = {}) {
  const clock = { t: 0 };
  const calls = { webhook: 0, plan: 0 };
  const paypal = {
    getWebhook: (id) => (calls.webhook++, webhook(id)),
    getPlan: (id) => (calls.plan++, plan(id)),
  };
  return { check: createSetupCheck({ paypal, env, now: () => clock.t, log: () => {} }), clock, calls };
}

test("a complete setup has no problems", async () => {
  assert.deepEqual(await setup().check(), []);
  assert.deepEqual(await setup({ webhook: async () => ({ ...HOOK, event_types: [{ name: "*" }] }) }).check(), [], "a webhook sent every event");
});

test("each missing setting is named, and PayPal isn't asked", async () => {
  for (const name of Object.keys(ENV)) {
    const s = setup({ env: { ...ENV, [name]: "" } });
    const problems = await s.check();
    assert.equal(problems.length, 1, name);
    assert.match(problems[0], new RegExp(name));
    assert.deepEqual(s.calls, { webhook: 0, plan: 0 });
  }
});

test("a webhook PayPal doesn't know, that points elsewhere, or lacks an event is a problem", async () => {
  for (const status of [400, 404]) assert.match((await setup({ webhook: failing(status) }).check())[0], /PAYPAL_WEBHOOK_ID/);
  assert.match((await setup({ webhook: async () => ({ ...HOOK, url: "https://example.com/other" }) }).check())[0], /api\/billing\/webhook/);
  const without = REQUIRED_EVENTS.filter((e) => e !== "BILLING.SUBSCRIPTION.CANCELLED").map((name) => ({ name }));
  assert.match((await setup({ webhook: async () => ({ ...HOOK, event_types: without }) }).check())[0], /BILLING\.SUBSCRIPTION\.CANCELLED/);
});

test("a plan PayPal doesn't know or that's switched off is a problem, and so are wrong sign-in details", async () => {
  const problems = await setup({ plan: async (id) => (id === "P1" ? failing(404)() : { status: "INACTIVE" }) }).check();
  assert.equal(problems.length, 2);
  assert.match(problems[0], /PAYPAL_PLAN_ID_PRO/);
  assert.match(problems[1], /PAYPAL_PLAN_ID_TEAM/);
  assert.match((await setup({ webhook: failing(401), plan: failing(401) }).check())[0], /PAYPAL_CLIENT_SECRET/);
});

test("PayPal being unreachable doesn't close checkout", async () => {
  assert.deepEqual(await setup({ webhook: failing(undefined), plan: failing(503) }).check(), []);
});

test("the answer is remembered, a bad one only briefly", async () => {
  const good = setup();
  await Promise.all([good.check(), good.check()]);
  good.clock.t = 5 * 60_000;
  await good.check();
  assert.equal(good.calls.webhook, 1);
  good.clock.t = 11 * 60_000;
  await good.check();
  assert.equal(good.calls.webhook, 2);
  const bad = setup({ webhook: failing(404) });
  await bad.check();
  bad.clock.t = 31_000;
  await bad.check();
  assert.equal(bad.calls.webhook, 2);
});

let s;
after(() => s?.stop());
test("with the webhook id missing, the app says checkout is closed and won't start one", async () => {
  s = await startServer({ PAYPAL_WEBHOOK_ID: "", PAYPAL_PLAN_ID_PRO: "P1", PAYPAL_PLAN_ID_TEAM: "P2" });
  assert.equal((await s.as(null, "GET", "/api/billing/config")).body.configured, false);
  const res = await s.as("buyer", "POST", "/api/billing/subscribe", { plan: "pro" });
  assert.equal(res.status, 503);
  assert.match(res.body.error, /hello@principlepitch\.com/);
  assert.doesNotMatch(res.body.error, /PAYPAL_/);
  assert.ok(!s.paypalCalls().some((c) => c.startsWith("POST /v1/billing/subscriptions")));
});
