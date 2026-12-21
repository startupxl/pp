// Run: npm test. PayPal webhook events, run against the JSON store with a fake PayPal client.
// The promise under test: cancelling (in the app or inside PayPal) keeps paid access
// until the end of the period already paid for, including after renewals.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pp-webhook-"));
process.env.JSON_DB_FILE = path.join(tmp, "db.json");
for (const k of ["DB_HOST", "DB_USER", "DB_NAME"]) delete process.env[k];

const store = await import("../store.js");
const { planLimitsFor } = await import("../plans.js");
process.env.PAYPAL_PLAN_ID_PRO = "P-PRO";
process.env.PAYPAL_PLAN_ID_TEAM = "P-TEAM";
const { applyWebhookEvent, confirmSubscription } = await import("../billingEvents.js");

function fakePaypal(nextBillingTime) {
  return { getSubscription: async () => ({ billing_info: { next_billing_time: nextBillingTime } }) };
}

const firstEnd = "2027-02-01T10:00:00Z";
const renewedEnd = "2027-03-01T10:00:00Z";

describe("PayPal webhook events", () => {
  test("a renewal payment moves the paid-until date to PayPal's next billing time", async () => {
    await store.upsertSubscription("user-renew", { plan: "pro", status: "active", paypalSubscriptionId: "I-RENEW", currentPeriodEnd: firstEnd });
    await applyWebhookEvent(
      { event_type: "PAYMENT.SALE.COMPLETED", resource: { id: "SALE-1", billing_agreement_id: "I-RENEW" } },
      { store, paypal: fakePaypal(renewedEnd) },
    );
    const sub = await store.getSubscription("user-renew");
    assert.equal(new Date(sub.currentPeriodEnd).toISOString(), new Date(renewedEnd).toISOString());
  });

  test("cancelling inside PayPal after a renewal keeps access until the renewed period ends", async () => {
    await store.upsertSubscription("user-late", { plan: "pro", status: "active", paypalSubscriptionId: "I-LATE", currentPeriodEnd: firstEnd });
    await applyWebhookEvent(
      { event_type: "PAYMENT.SALE.COMPLETED", resource: { id: "SALE-2", billing_agreement_id: "I-LATE" } },
      { store, paypal: fakePaypal(renewedEnd) },
    );
    await applyWebhookEvent(
      { event_type: "BILLING.SUBSCRIPTION.CANCELLED", resource: { id: "I-LATE", billing_info: {} } },
      { store, paypal: fakePaypal(undefined) },
    );
    const sub = await store.getSubscription("user-late");
    assert.equal(sub.status, "cancelled");
    assert.equal(planLimitsFor(sub, new Date("2027-02-15T00:00:00Z")).plan, "pro");
    assert.equal(planLimitsFor(sub, new Date("2027-03-02T00:00:00Z")).plan, "free");
  });

  test("a sale for an unknown subscription changes nothing", async () => {
    await applyWebhookEvent(
      { event_type: "PAYMENT.SALE.COMPLETED", resource: { id: "SALE-3", billing_agreement_id: "I-NOBODY" } },
      { store, paypal: fakePaypal(renewedEnd) },
    );
    assert.equal(await store.getSubscriptionByPaypalId("I-NOBODY"), null);
  });

  test("suspended and expired events move the account to Free", async () => {
    for (const [type, uid] of [["BILLING.SUBSCRIPTION.SUSPENDED", "user-sus"], ["BILLING.SUBSCRIPTION.EXPIRED", "user-exp"]]) {
      await store.upsertSubscription(uid, { plan: "pro", status: "active", paypalSubscriptionId: "I-" + uid, currentPeriodEnd: renewedEnd });
      await applyWebhookEvent({ event_type: type, resource: { id: "I-" + uid } }, { store, paypal: fakePaypal(undefined) });
      assert.equal(planLimitsFor(await store.getSubscription(uid), new Date("2027-02-15T00:00:00Z")).plan, "free", type);
    }
  });
});

// Someone starts Pro, then starts Team without paying for it, then pays for the Pro one.
const startBoth = async (user, tag) => {
  await store.upsertSubscription(user, { plan: "pro", status: "pending", paypalSubscriptionId: `I-PRO-${tag}`, paypalPlanId: "P-PRO" });
  await store.upsertSubscription(user, { plan: "team", status: "pending", paypalSubscriptionId: `I-TEAM-${tag}`, paypalPlanId: "P-TEAM" });
};

describe("the plan given is the plan paid for", () => {
  test("confirming a paid Pro subscription gives Pro, whatever was started last", async () => {
    await startBoth("user-mix", "1");
    const paypal = { getSubscription: async (id) => ({ id, status: "ACTIVE", custom_id: "user-mix", plan_id: "P-PRO", billing_info: { next_billing_time: firstEnd } }) };
    const res = await confirmSubscription({ userId: "user-mix", subscriptionId: "I-PRO-1" }, { store, paypal });
    assert.deepEqual(res, { status: 200, body: { plan: "pro", status: "active" } });
    assert.equal((await store.getSubscription("user-mix")).plan, "pro");
  });

  test("the activation webhook gives the paid plan too", async () => {
    await startBoth("user-mix2", "2");
    await applyWebhookEvent({ event_type: "BILLING.SUBSCRIPTION.ACTIVATED", resource: { id: "I-PRO-2", custom_id: "user-mix2", plan_id: "P-PRO" } }, { store, paypal: fakePaypal() });
    const sub = await store.getSubscription("user-mix2");
    assert.equal(sub.plan, "pro");
    assert.equal(sub.status, "active");
  });

  test("a subscription that isn't this account's, or names no account, is refused", async () => {
    for (const custom_id of ["someone-else", undefined]) {
      const paypal = { getSubscription: async (id) => ({ id, status: "ACTIVE", custom_id, plan_id: "P-TEAM" }) };
      const res = await confirmSubscription({ userId: "user-thief", subscriptionId: "I-X" }, { store, paypal });
      assert.equal(res.status, 403);
    }
    assert.equal(await store.getSubscription("user-thief"), null);
  });

  test("a plan we don't sell gives nothing", async () => {
    const paypal = { getSubscription: async (id) => ({ id, status: "ACTIVE", custom_id: "user-odd", plan_id: "P-OTHER" }) };
    assert.equal((await confirmSubscription({ userId: "user-odd", subscriptionId: "I-ODD" }, { store, paypal })).status, 400);
    await applyWebhookEvent({ event_type: "BILLING.SUBSCRIPTION.ACTIVATED", resource: { id: "I-ODD", custom_id: "user-odd", plan_id: "P-OTHER" } }, { store, paypal });
    assert.equal(await store.getSubscription("user-odd"), null);
  });

  test("an existing subscriber keeps their plan if PayPal's plan ids change later", async () => {
    await store.upsertSubscription("user-old", { plan: "team", status: "suspended", paypalSubscriptionId: "I-OLD", paypalPlanId: "P-2025" });
    await applyWebhookEvent({ event_type: "BILLING.SUBSCRIPTION.RE-ACTIVATED", resource: { id: "I-OLD", custom_id: "user-old", plan_id: "P-2025" } }, { store, paypal: fakePaypal() });
    const sub = await store.getSubscription("user-old");
    assert.deepEqual([sub.plan, sub.status], ["team", "active"]);
  });
});

test("an abandoned checkout can't end or change the subscription being paid for", async () => {
  await store.upsertSubscription("user-two", { plan: "pro", status: "active", paypalSubscriptionId: "I-LIVE", paypalPlanId: "P-PRO", currentPeriodEnd: firstEnd });
  for (const type of ["CANCELLED", "EXPIRED", "SUSPENDED", "CREATED", "UPDATED"]) {
    await applyWebhookEvent({ event_type: `BILLING.SUBSCRIPTION.${type}`, resource: { id: "I-ABANDONED", custom_id: "user-two", plan_id: "P-TEAM", billing_info: { next_billing_time: renewedEnd } } }, { store, paypal: fakePaypal() });
  }
  const sub = await store.getSubscription("user-two");
  assert.deepEqual([sub.plan, sub.status, sub.paypalSubscriptionId], ["pro", "active", "I-LIVE"]);
  assert.equal(new Date(sub.currentPeriodEnd).toISOString(), new Date(firstEnd).toISOString());

  const paypal = { getSubscription: async (id) => ({ id, status: "CANCELLED", custom_id: "user-two", plan_id: "P-TEAM" }) };
  await confirmSubscription({ userId: "user-two", subscriptionId: "I-ABANDONED" }, { store, paypal });
  assert.equal((await store.getSubscription("user-two")).status, "active");
});
