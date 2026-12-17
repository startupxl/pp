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
const { applyWebhookEvent } = await import("../billingEvents.js");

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
